from unittest.mock import patch

import frappe
from frappe.api.v1 import update_doc
from frappe.desk.doctype.bulk_update.bulk_update import submit_cancel_or_update_docs
from frappe.desk.form.linked_with import delete_all_linked_docs, get_linked_docs_to_delete
from frappe.exceptions import InvalidDates, LinkExistsError, MandatoryError
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, getdate, today

from workfolio.tests.factories import make_task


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
		"""TM-T4, the date half: every status other than Completed clears it."""
		for status in ("To Do", "In Progress", "On Hold", "Cancelled"):
			with self.subTest(status=status):
				task = make_task(status="Completed")
				task.status = status
				task.save()
				self.assertIsNone(completed_date(task))

	def test_saving_a_completed_task_keeps_its_date(self):
		"""TM-T5, the date half: saving again does not move the date to today."""
		yesterday = add_days(today(), -1)
		task = make_task(status="Completed", completed_date=yesterday)
		task.remarks = "Checked"
		task.save()
		self.assertEqual(completed_date(task), getdate(yesterday))

	def test_bulk_edit_and_rest_follow_the_same_rules(self):
		"""TM-T6, the date half: the calls behind list bulk edit and REST's PUT."""
		for change in (bulk_edit, rest_put):
			with self.subTest(change=change.__name__):
				task = make_task()
				change(task.name, {"status": "Completed"})
				self.assertEqual(completed_date(task), getdate(today()))
				change(task.name, {"status": "In Progress"})
				self.assertIsNone(completed_date(task))

	def test_date_of_an_unfinished_task_is_dropped(self):
		"""TM-T7: a Completed Date sent with an unfinished task is dropped."""
		self.assertIsNone(completed_date(make_task(completed_date=today())))

	def test_delete_all_is_refused(self):
		"""TM-X6: Delete All on a project does not take its tasks with it."""
		task = make_task()
		linked = get_linked_docs_to_delete("WF Project", task.project)["docs"]
		with self.assertRaisesRegex(LinkExistsError, "one by one"):
			delete_all_linked_docs(linked, "WF Project", task.project)


def completed_date(task):
	"""As stored, not as held in memory."""
	return frappe.db.get_value("WF Task", task.name, "completed_date")


def bulk_edit(name: str, values: dict) -> None:
	# Bulk edit commits after each record, and tests never commit (FC22).
	with patch.object(frappe.db, "commit"):
		submit_cancel_or_update_docs("WF Task", [name], "update", values)


def rest_put(name: str, values: dict) -> None:
	with patch.dict(frappe.local.form_dict, {"data": frappe.as_json(values)}):
		update_doc("WF Task", name)
