import frappe
from frappe.desk.form.load import run_onload
from frappe.tests import IntegrationTestCase

from workfolio.services.summary import get_summaries
from workfolio.tests.factories import make_client, make_payment, make_project, make_task, make_tasks

# Worked examples (domain model §5): tasks by status, and the progress expected.
EXAMPLES = {
	"E1": ({}, 0),
	"E2": ({"Completed": 2, "To Do": 3}, 40),
	"E3": ({"Completed": 2, "In Progress": 3}, 40),
	"E4": ({"Completed": 5}, 100),
	"E5": ({"Completed": 1, "On Hold": 2}, 33.3),
	"E6": ({"Completed": 2, "To Do": 1, "Cancelled": 1}, 66.6),
	"E7": ({"Completed": 1999, "To Do": 1}, 99.9),
}

# The money columns: cost, payments as (amount, last status), and received, outstanding and credit expected.
MONEY_EXAMPLES = {
	"E1": (100000, [], (0, 100000, 0)),
	"E2": (100000, [(20000, "Draft")], (0, 100000, 0)),
	"E3": (100000, [(20000, "Submitted"), (30000, "Submitted")], (50000, 50000, 0)),
	"E4": (100000, [(20000, "Submitted"), (30000, "Cancelled")], (20000, 80000, 0)),
	"E5": (100000, [(120000, "Submitted")], (120000, 0, 20000)),
	"E6": (0, [(5000, "Submitted")], (5000, 0, 5000)),
	"E7": (1000, [], (0, 1000, 0)),
}


class TestTaskFigures(IntegrationTestCase):
	def test_worked_examples(self):
		"""TM-T8, the progress column: all seven in one call, so projects are not mixed up."""
		client = make_client().name
		projects = {example: make_project(example, client=client).name for example in EXAMPLES}
		for example, (tasks, _) in EXAMPLES.items():
			make_tasks(projects[example], tasks)

		summaries = get_summaries(list(projects.values()))

		for example, (_, progress) in EXAMPLES.items():
			with self.subTest(example=example):
				self.assertEqual(summaries[projects[example]]["progress"], progress)

	def test_cancelling_and_reopening(self):
		"""TM-T9: cancelling a task changes both counts. Reopening it restores them."""
		project = make_project().name
		make_task(project=project)
		task = make_task(project=project, status="Completed")
		self.assertEqual(figures(project), (2, 1, 1, 50))

		task.status = "Cancelled"
		task.save()
		self.assertEqual(figures(project), (1, 0, 1, 0))

		task.status = "Completed"
		task.save()
		self.assertEqual(figures(project), (2, 1, 1, 50))

	def test_moving_a_task(self):
		"""TM-T10: moving a task changes both projects' progress."""
		old, new = make_project().name, make_project().name
		make_task(project=old)
		task = make_task(project=old, status="Completed")

		task.project = new
		task.save()

		self.assertEqual(figures(old), (1, 0, 1, 0))
		self.assertEqual(figures(new), (1, 1, 0, 100))

	def test_many_projects_cost_the_same_queries(self):
		"""TM-T11: one query for tasks and one for money, for 1 project and for 50."""
		client = make_client().name
		projects = [make_project(client=client).name for _ in range(50)]
		for names in (projects[:1], projects):
			with self.subTest(projects=len(names)), self.assertQueryCount(2):
				self.assertEqual(len(get_summaries(names)), len(names))

	def test_no_projects(self):
		self.assertEqual(get_summaries([]), {})


class TestMoneyFigures(IntegrationTestCase):
	def test_worked_examples(self):
		"""TM-Y5: E1 to E7 in one call. TM-Y9: they have several tasks and several payments too, and the
		totals do not repeat."""
		client = make_client().name
		projects = {}
		for example, (cost, payments, _) in MONEY_EXAMPLES.items():
			projects[example] = make_project(example, client=client, project_cost=cost).name
			make_tasks(projects[example], EXAMPLES[example][0])
			for amount, status in payments:
				make_payment_with_status(projects[example], amount, status)

		summaries = get_summaries(list(projects.values()))

		for example, (_, _, expected) in MONEY_EXAMPLES.items():
			with self.subTest(example=example):
				summary = summaries[projects[example]]
				self.assertEqual((summary["received"], summary["outstanding"], summary["credit"]), expected)
				self.assertEqual(summary["progress"], EXAMPLES[example][1])

	def test_only_a_submitted_payment_counts(self):
		"""TM-Y4: drafts do not count. Submitting adds to received. Cancelling removes it."""
		project = make_project(project_cost=100).name
		payment = make_payment(30, project=project)
		self.assertEqual(money(project), (0, 100, 0))
		payment.submit()
		self.assertEqual(money(project), (30, 70, 0))
		payment.cancel()
		self.assertEqual(money(project), (0, 100, 0))

	def test_paying_in_full_leaves_nothing(self):
		"""TM-Y5: parts of a whole add up, without a rest from float arithmetic."""
		project = make_project(project_cost=0.3).name
		for amount in (0.1, 0.2):
			make_payment_with_status(project, amount, "Submitted")
		self.assertEqual(money(project)[1:], (0, 0))


class TestProjectForm(IntegrationTestCase):
	def test_the_form_gets_the_summary(self):
		"""Slice 2.4: the figures are sent with the form, and are not fields of the project (INV-11)."""
		project = make_project()
		make_tasks(project.name, {"Completed": 2, "To Do": 3})

		run_onload(project)

		self.assertEqual(project.get_onload("summary"), get_summaries([project.name])[project.name])
		self.assertFalse(project.meta.has_field("progress"))

	def test_the_form_gets_every_payment(self):
		"""Slice 4.4: newest first, in any status, and none of another project."""
		project = make_project()
		old = make_payment_with_status(project.name, 10, "Cancelled", payment_date="2026-01-01")
		new = make_payment(20, project=project.name, payment_date="2026-02-01")
		make_payment()

		run_onload(project)

		rows = [(row.name, row.amount, row.docstatus) for row in project.get_onload("payments")]
		self.assertEqual(rows, [(new.name, 20, 0), (old.name, 10, 2)])

	def test_project_can_be_completed_while_money_is_outstanding(self):
		"""TM-P9, second half: and a payment does not move the status either (INV-10)."""
		project = make_project(project_cost=100)
		make_payment_with_status(project.name, 40, "Submitted")
		self.assertEqual(frappe.db.get_value("WF Project", project.name, "status"), "Not Started")

		project.status = "Completed"
		project.save()

		self.assertEqual(frappe.db.get_value("WF Project", project.name, "status"), "Completed")
		self.assertEqual(money(project.name), (40, 60, 0))

	def test_completing_every_task_leaves_the_project_status(self):
		"""TM-P9, first half: progress is 100, and the project status has not moved (INV-10)."""
		project = make_project(status="In Progress").name
		task = make_task(project=project)
		task.status = "Completed"
		task.save()

		self.assertEqual(figures(project), (1, 1, 0, 100))
		self.assertEqual(frappe.db.get_value("WF Project", project, "status"), "In Progress")


def make_payment_with_status(project: str, amount: float, status: str, **values):
	payment = make_payment(amount, project=project, **values)
	if status != "Draft":
		payment.submit()
	if status == "Cancelled":
		payment.cancel()
	return payment


def figures(project: str) -> tuple:
	"""Total, completed, open and progress."""
	summary = get_summaries([project])[project]
	return tuple(summary[figure] for figure in ("total_tasks", "completed_tasks", "open_tasks", "progress"))


def money(project: str) -> tuple:
	"""Received, outstanding and credit."""
	summary = get_summaries([project])[project]
	return tuple(summary[figure] for figure in ("received", "outstanding", "credit"))
