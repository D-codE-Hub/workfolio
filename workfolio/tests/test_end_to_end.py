"""Requirement §12.3, by the functions that Desk and REST call."""

import frappe
from frappe.client import cancel, insert, submit
from frappe.desk.form.load import getdoc
from frappe.desk.form.save import savedocs
from frappe.tests import IntegrationTestCase

from workfolio.api.project import get_overview
from workfolio.services.permissions import ROLES
from workfolio.tests.factories import make_user


class TestEndToEnd(IntegrationTestCase):
	def test_the_acceptance_scenario(self):
		"""TM-E1: steps 1 to 15, once as each role."""
		for role in ROLES:
			with self.subTest(role=role), self.set_user(make_user(role)):
				project = self.create_project()
				tasks = self.work_on_tasks(project)
				self.document_work(tasks[0])
				self.take_payments(project)
				self.finish(project, tasks)

	def create_project(self) -> str:
		"""Steps 1 and 2."""
		client = create("WF Client", client_name="Acceptance Client")
		return create("WF Project", project_name="Acceptance", client=client, project_cost=100000)

	def work_on_tasks(self, project: str) -> list[str]:
		"""Steps 3 to 5."""
		tasks = [create("WF Task", task_title=f"Task {number}", project=project) for number in range(1, 6)]
		complete(tasks[:2])
		self.assertEqual(figures(project, "total_tasks", "completed_tasks", "progress"), (5, 2, 40))
		return tasks

	def document_work(self, task: str) -> None:
		"""Steps 6 to 8. One update is internal, and the client's report leaves it out."""
		create("WF Task Update", task=task, update_title="Internal one", work_summary="Secret")
		steps = [{"description": "First step"}, {"description": "Second step"}]
		create(
			"WF Task Update",
			task=task,
			update_title="Visible one",
			work_summary="<p>Shop is live</p>",
			client_visible=1,
			steps=steps,
		)
		history = [row.update_title for row in open_form("WF Task", task).get_onload("history")]
		self.assertEqual(history, ["Visible one", "Internal one"])

		report = frappe.get_print("WF Task", task, "WF Task Completion")
		for text in ("Acceptance Client", "Visible one", "Shop is live", "Second step"):
			self.assertIn(text, report)
		self.assertNotIn("Internal one", report)
		self.assertNotIn("Secret", report)

	def take_payments(self, project: str) -> None:
		"""Steps 9 to 13."""
		first = create("WF Payment", project=project, amount=20000, payment_mode="UPI")
		self.assertEqual(money(project), (0, 100000, 0))
		submit_payment(first)
		self.assertEqual(money(project), (20000, 80000, 0))

		second = create("WF Payment", project=project, amount=30000, payment_mode="Cash")
		submit_payment(second)
		self.assertEqual(money(project), (50000, 50000, 0))
		cancel("WF Payment", second)
		self.assertEqual(money(project), (20000, 80000, 0))

	def finish(self, project: str, tasks: list[str]) -> None:
		"""Steps 14 and 15."""
		complete(tasks[2:])
		self.assertEqual(figures(project, "progress"), (100,))
		self.assertEqual(frappe.db.get_value("WF Project", project, "status"), "Not Started")
		save("WF Project", project, status="Completed")
		self.assertEqual(frappe.db.get_value("WF Project", project, "status"), "Completed")
		self.assertEqual(money(project), (20000, 80000, 0))


def create(doctype: str, **values) -> str:
	return insert({"doctype": doctype, **values})["name"]


def save(doctype: str, name: str, **values) -> None:
	"""The form's Save button."""
	savedocs(frappe.as_json({**frappe.get_doc(doctype, name).as_dict(), **values}), "Save")


def complete(tasks: list[str]) -> None:
	for task in tasks:
		save("WF Task", task, status="Completed")


def submit_payment(name: str) -> None:
	submit(frappe.get_doc("WF Payment", name).as_dict())


def open_form(doctype: str, name: str):
	getdoc(doctype, name)
	return frappe.response.docs[-1]


def figures(project: str, *names: str) -> tuple:
	"""As the project form shows them. The API must give the same."""
	summary = open_form("WF Project", project).get_onload("summary")
	assert summary == get_overview(project)["summary"]
	return tuple(summary[name] for name in names)


def money(project: str) -> tuple:
	return figures(project, "received", "outstanding", "credit")
