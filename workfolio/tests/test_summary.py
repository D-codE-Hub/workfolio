import frappe
from frappe.desk.form.load import run_onload
from frappe.tests import IntegrationTestCase

from workfolio.services.summary import get_summaries
from workfolio.tests.factories import make_client, make_project, make_task, make_tasks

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
		"""TM-T11: one query for 1 project and for 50."""
		client = make_client().name
		projects = [make_project(client=client).name for _ in range(50)]
		for names in (projects[:1], projects):
			with self.subTest(projects=len(names)), self.assertQueryCount(1):
				self.assertEqual(len(get_summaries(names)), len(names))

	def test_no_projects(self):
		self.assertEqual(get_summaries([]), {})


class TestProjectForm(IntegrationTestCase):
	def test_the_form_gets_the_summary(self):
		"""Slice 2.4: the figures are sent with the form, and are not fields of the project (INV-11)."""
		project = make_project()
		make_tasks(project.name, {"Completed": 2, "To Do": 3})

		run_onload(project)

		self.assertEqual(project.get_onload("summary"), get_summaries([project.name])[project.name])
		self.assertFalse(project.meta.has_field("progress"))

	def test_completing_every_task_leaves_the_project_status(self):
		"""TM-P9, first half: progress is 100, and the project status has not moved (INV-10)."""
		project = make_project(status="In Progress").name
		task = make_task(project=project)
		task.status = "Completed"
		task.save()

		self.assertEqual(figures(project), (1, 1, 0, 100))
		self.assertEqual(frappe.db.get_value("WF Project", project, "status"), "In Progress")


def figures(project: str) -> tuple:
	"""Total, completed, open and progress."""
	return tuple(get_summaries([project])[project].values())
