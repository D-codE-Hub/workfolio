import frappe
from frappe.desk.form.linked_with import delete_all_linked_docs, get_linked_docs_to_delete
from frappe.exceptions import CannotChangeConstantError, LinkExistsError, MandatoryError
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, getdate, today

from workfolio.services.permissions import USER
from workfolio.tests.factories import make_file, make_project, make_task, make_update, make_user


class TestWFTaskUpdate(IntegrationTestCase):
	def test_needs_a_task_title_summary_and_date(self):
		"""TM-U1: the four are required, and the project is filled in."""
		task = make_task()
		update = make_update(task=task.name)
		self.assertRegex(update.name, r"^WF-UPD-\d{5,}$")
		self.assertEqual(update.project, task.project)
		self.assertEqual(getdate(update.update_date), getdate(today()))

		for field in ("task", "update_title", "work_summary"):
			with self.subTest(field=field), self.assertRaisesRegex(MandatoryError, field):
				make_update(**{"task": task.name, field: ""})
		update.update_date = None
		with self.assertRaisesRegex(MandatoryError, "update_date"):
			update.save()

	def test_another_project_is_refused(self):
		"""TM-U2: refused on a new update and on a saved one. The task's own project is accepted."""
		task, other = make_task(), make_project()
		with self.assertRaisesRegex(frappe.ValidationError, "Project.*must be"):
			make_update(task=task.name, project=other.name)

		update = make_update(task=task.name, project=task.project)
		update.project = other.name
		with self.assertRaisesRegex(frappe.ValidationError, "Project.*must be"):
			update.save()

	def test_steps_keep_their_order(self):
		"""TM-U4: the order after a step is moved is the order that is stored, numbered from 1."""
		update = make_update(steps=[{"description": step} for step in ("One", "Two", "Three")])
		update.steps.insert(0, update.steps.pop())
		for number, step in enumerate(update.steps, start=1):
			step.idx = number
		update.save()

		steps = frappe.get_doc("WF Task Update", update.name).steps
		self.assertEqual([(s.idx, s.description) for s in steps], [(1, "Three"), (2, "One"), (3, "Two")])

	def test_future_date_is_refused(self):
		"""TM-U6: the message names the field. An earlier date is allowed."""
		make_update(update_date=add_days(today(), -30))
		with self.assertRaisesRegex(frappe.ValidationError, "Update Date.*future"):
			make_update(update_date=add_days(today(), 1))

	def test_task_cannot_change(self):
		"""TM-U6: not even to another task of the same project. Everything else stays editable (PD-14)."""
		task = make_task()
		update = make_update(task=task.name)
		update.work_summary = "Corrected"
		update.save()

		update.task = make_task(project=task.project).name
		with self.assertRaises(CannotChangeConstantError):
			update.save()

	def test_attached_file_is_private(self):
		"""TM-U7: Desk uploads as private, and only a user with a WF role can open the file."""
		self.assertFalse(frappe.get_meta("WF Task Update").make_attachments_public)
		file = make_file(make_update().name)
		self.assertTrue(file.file_url.startswith("/private/"))

		for role, allowed in ((USER, True), ("Desk User", False)):
			with self.subTest(role=role), self.set_user(make_user(role)):
				self.assertEqual(file.is_downloadable(), allowed)

	def test_hidden_from_the_client_by_default(self):
		"""TM-U10: a new update is not client-visible until it is ticked."""
		self.assertEqual(frappe.new_doc("WF Task Update").client_visible, 0)
		self.assertEqual(make_update().client_visible, 0)
		visible = make_update(client_visible=1)
		self.assertEqual(visible.client_visible, 1)
		# Desk's Duplicate starts hidden too.
		self.assertFalse(frappe.copy_doc(visible, ignore_no_copy=False).client_visible)

	def test_delete_all_is_refused(self):
		"""TM-X6: Delete All on a task does not take its updates with it."""
		update = make_update()
		linked = get_linked_docs_to_delete("WF Task", update.task)["docs"]
		with self.assertRaisesRegex(LinkExistsError, "one by one"):
			delete_all_linked_docs(linked, "WF Task", update.task)
