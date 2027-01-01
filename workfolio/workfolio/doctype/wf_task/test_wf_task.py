from unittest.mock import patch

import frappe
from frappe.api.v1 import update_doc
from frappe.desk.doctype.bulk_update.bulk_update import submit_cancel_or_update_docs
from frappe.desk.form.linked_with import delete_all_linked_docs, get_linked_docs_to_delete
from frappe.desk.form.load import getdoc
from frappe.desk.form.save import savedocs
from frappe.exceptions import InvalidDates, LinkExistsError, MandatoryError
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, formatdate, getdate, today

from workfolio.api.task import reopen
from workfolio.tests.factories import make_project, make_task, make_update


class TestWFTask(IntegrationTestCase):
	def test_needs_a_title_and_an_existing_project(self):
		"""TM-T1: a task needs a title and an existing project."""
		task = make_task()
		self.assertRegex(task.name, r"^WF-TSK-\d{5,}$")
		self.assertEqual((task.status, task.priority), ("To Do", "Medium"))

		with self.assertRaises(MandatoryError):
			make_task("")
		with self.assertRaises(MandatoryError):
			make_task(project="")
		with self.assertRaises(frappe.LinkValidationError):
			make_task(project="WF-PRJ-none")

	def test_due_before_start_is_refused(self):
		"""TM-T2: the message names the field. Equal dates are allowed."""
		with self.assertRaisesRegex(InvalidDates, "Due Date"):
			make_task(start_date="2027-01-02", due_date="2027-01-01")
		make_task(start_date="2027-01-01", due_date="2027-01-01")

	def test_completing_sets_the_date(self):
		"""TM-T3: today when empty. A date already given is kept, even before the start date (PD-10)."""
		self.assertEqual(completed_date(make_task(status="Completed")), getdate(today()))

		yesterday = add_days(today(), -1)
		early = make_task(status="Completed", completed_date=yesterday, start_date=today())
		self.assertEqual(completed_date(early), getdate(yesterday))

	def test_future_completed_date_is_refused(self):
		"""TM-T3: a future date is refused, and the message names the field."""
		with self.assertRaisesRegex(frappe.ValidationError, "Completed Date.*future"):
			make_task(status="Completed", completed_date=add_days(today(), 1))

	def test_reopening_clears_the_date(self):
		"""TM-T4: every status other than Completed clears the date, and adds one internal update."""
		for status in ("To Do", "In Progress", "On Hold", "Cancelled"):
			with self.subTest(status=status):
				task = make_task(status="Completed")
				task.status = status
				task.save()
				self.assertIsNone(completed_date(task))
				self.assertEqual([update.client_visible for update in updates_of(task)], [0])

	def test_reopening_records_the_old_date_and_the_reason(self):
		"""TM-T4: the Reopen button's call adds exactly one internal update, with both in it."""
		yesterday = add_days(today(), -1)
		task = make_task(status="Completed", completed_date=yesterday)
		reopen(task.name, "Client found a <bug>")

		[update] = updates_of(task)
		self.assertEqual((update.client_visible, update.update_date), (0, getdate(today())))
		self.assertIn(formatdate(yesterday), update.work_summary)
		self.assertIn("Client found a &lt;bug&gt;", update.work_summary)
		self.assertEqual(frappe.db.get_value("WF Task", task.name, "status"), "In Progress")
		self.assertIsNone(completed_date(task))

	def test_reopen_needs_a_reason_and_a_completed_task(self):
		"""Slice 3.3: refused otherwise, and nothing is recorded."""
		done, unfinished = make_task(status="Completed"), make_task()
		with self.assertRaisesRegex(frappe.ValidationError, "Reason"):
			reopen(done.name, "  ")
		with self.assertRaisesRegex(frappe.ValidationError, "completed task"):
			reopen(unfinished.name, "Again")
		self.assertEqual(updates_of(done) + updates_of(unfinished), [])

	def test_saving_a_completed_task_keeps_its_date(self):
		"""TM-T5: saving again does not move the date to today, and adds no update."""
		yesterday = add_days(today(), -1)
		task = make_task(status="Completed", completed_date=yesterday)
		task.remarks = "Checked"
		task.save()
		self.assertEqual(completed_date(task), getdate(yesterday))
		self.assertEqual(updates_of(task), [])

	def test_form_bulk_edit_and_rest_follow_the_same_rules(self):
		"""TM-T6: the calls behind the form's Save, list bulk edit and REST's PUT."""
		for change in (form_save, bulk_edit, rest_put):
			with self.subTest(change=change.__name__):
				task = make_task()
				change(task.name, {"status": "Completed"})
				self.assertEqual(completed_date(task), getdate(today()))
				change(task.name, {"status": "In Progress"})
				self.assertIsNone(completed_date(task))
				[update] = updates_of(task)
				self.assertEqual(update.client_visible, 0)
				self.assertIn(formatdate(today()), update.work_summary)

	def test_date_of_an_unfinished_task_is_dropped(self):
		"""TM-T7: a Completed Date sent with an unfinished task is dropped."""
		self.assertIsNone(completed_date(make_task(completed_date=today())))

	def test_task_with_updates_keeps_its_project(self):
		"""TM-U5: it cannot move or be deleted, and can still be edited. One without updates can move."""
		task = make_task()
		task.project = make_project().name
		task.save()

		update = make_update(task=task.name)
		task.priority = "High"
		task.save()
		with self.assertRaisesRegex(LinkExistsError, update.name):
			frappe.delete_doc("WF Task", task.name)
		task.project = make_project().name
		with self.assertRaisesRegex(frappe.ValidationError, "Project.*has updates"):
			task.save()

	def test_form_shows_every_update_newest_first(self):
		"""TM-U3: by date, and then by the order they were added. More than one list page is kept."""
		task = make_task()
		middle = [make_update(task=task.name, update_date=add_days(today(), -1)).name for _ in range(21)]
		newest = make_update(task=task.name, client_visible=1).name
		oldest = make_update(task=task.name, update_date=add_days(today(), -2)).name

		getdoc("WF Task", task.name)
		history = frappe.response.docs[-1].get_onload("history")
		self.assertEqual([row.name for row in history], [newest, *reversed(middle), oldest])
		self.assertEqual([row.client_visible for row in history[:2]], [1, 0])

	def test_delete_all_is_refused(self):
		"""TM-X6: Delete All on a project does not take its tasks with it."""
		task = make_task()
		linked = get_linked_docs_to_delete("WF Project", task.project)["docs"]
		with self.assertRaisesRegex(LinkExistsError, "one by one"):
			delete_all_linked_docs(linked, "WF Project", task.project)


def completed_date(task):
	"""As stored, not as held in memory."""
	return frappe.db.get_value("WF Task", task.name, "completed_date")


def updates_of(task) -> list:
	names = frappe.get_all("WF Task Update", filters={"task": task.name}, pluck="name")
	return [frappe.get_doc("WF Task Update", name) for name in names]


def form_save(name: str, values: dict) -> None:
	doc = frappe.get_doc("WF Task", name).as_dict()
	savedocs(frappe.as_json({**doc, **values}), "Save")


def bulk_edit(name: str, values: dict) -> None:
	# Bulk edit commits after each record, and tests never commit (FC22).
	with patch.object(frappe.db, "commit"):
		submit_cancel_or_update_docs("WF Task", [name], "update", values)


def rest_put(name: str, values: dict) -> None:
	with patch.dict(frappe.local.form_dict, {"data": frappe.as_json(values)}):
		update_doc("WF Task", name)
