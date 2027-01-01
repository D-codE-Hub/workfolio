"""The functions in specs/api-contract.md, which the frontend is built on."""

import json
from unittest.mock import patch

import frappe
from frappe.api.v1 import update_doc
from frappe.client import delete, get_list, set_value
from frappe.desk.form.load import run_onload
from frappe.desk.query_report import export_query, run
from frappe.permissions import add_user_permission
from frappe.tests.utils import FrappeTestCase
from frappe.utils import add_days, today

from workfolio.api import dashboard, project, report, session, task
from workfolio.services.dashboard import LIST_LENGTH
from workfolio.services.permissions import ROLES, USER
from workfolio.services.sorting import sort_by
from workfolio.tests.factories import (
	make_client,
	make_file,
	make_payment,
	make_project,
	make_task,
	make_update,
	make_user,
)

FIGURES = {
	"total_tasks",
	"completed_tasks",
	"open_tasks",
	"progress",
	"received",
	"outstanding",
	"credit",
}
UPDATE = {
	"name",
	"update_date",
	"update_title",
	"client_visible",
	"task",
	"task_title",
	"project",
	"project_name",
}
POST_ONLY = {task.reopen}


class TestAccess(FrappeTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.task = make_task(status="Completed")
		cls.outsider = make_user("Desk User")
		cls.calls = {
			dashboard.get_summary: {},
			dashboard.get_charts: {},
			dashboard.get_card: {"filters": {"figure": "received"}},
			project.get_overview: {"project": cls.task.project},
			project.get_summaries: {"projects": [cls.task.project]},
			task.reopen: {"task": cls.task.name, "reason": "Again"},
			report.get_task_report: {"task": cls.task.name},
			session.get_boot: {},
		}

	def test_every_function_is_covered(self):
		"""TM-A1: a new function must be added to the calls above, and to the contract."""
		own = {function for function in frappe.whitelisted if function.__module__.startswith("workfolio.")}
		self.assertEqual(own, set(self.calls))

	def test_guests_and_others_are_refused(self):
		"""TM-A1, TM-X2: by Frappe for a guest, and by the function itself for both."""
		for user in ("Guest", self.outsider):
			for function, arguments in self.calls.items():
				with self.subTest(user=user, function=function.__name__), self.set_user(user):
					self.assertNotIn(function, frappe.guest_methods)
					with self.assertRaises(frappe.PermissionError):
						function(**arguments)

	def test_both_roles_are_allowed(self):
		"""TM-X3: reopen is called by each role in its own test."""
		for role in ROLES:
			user = make_user(role)
			for function, arguments in self.calls.items():
				if function in POST_ONLY:
					continue
				with self.subTest(role=role, function=function.__name__), self.set_user(user):
					function(**arguments)

	def test_changes_need_a_post(self):
		"""FC13: a link cannot change a record."""
		for function in POST_ONLY:
			# A list in Frappe 16.61 and a tuple in 16.69.
			methods = tuple(frappe.allowed_http_methods_for_whitelisted_func[function])
			self.assertEqual(methods, ("POST",))


class TestUnknownAndForbidden(FrappeTestCase):
	"""TM-A2"""

	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.own = make_task(status="Completed")
		cls.forbidden = make_task("SECRET", project=make_project("SECRET").name, status="Completed")
		cls.user = make_user(USER)
		# The roles see every record. A site can still limit one user with Frappe's User Permissions.
		add_user_permission("WF Project", cls.own.project, cls.user, ignore_permissions=True)
		cls.outsider = make_user("Desk User")

	def test_the_user_can_open_their_own(self):
		"""Guards the test below: the user is refused the record, and not everything."""
		with self.set_user(self.user):
			project.get_overview(self.own.project)
			project.get_summaries([self.own.project])
			report.get_task_report(self.own.name)
			self.assertEqual(
				task.reopen(self.own.name, "Again"), {"name": self.own.name, "status": "In Progress"}
			)

	def test_both_give_the_same_error(self):
		for function, forbidden in (
			(project.get_overview, self.forbidden.project),
			(lambda name: project.get_summaries([self.own.project, name]), self.forbidden.project),
			(report.get_task_report, self.forbidden.name),
			(lambda name: task.reopen(name, "Again"), self.forbidden.name),
		):
			with self.subTest(forbidden=forbidden), self.set_user(self.user):
				errors = {error_of(function, name) for name in (forbidden, "WF-none")}
				[(error, message)] = errors
				self.assertIs(error, frappe.DoesNotExistError)
				self.assertNotIn("SECRET", message)

	def test_others_cannot_tell_which_names_exist(self):
		with self.set_user(self.outsider):
			for function, name in (
				(project.get_overview, self.own.project),
				(report.get_task_report, self.own.name),
				(lambda name: task.reopen(name, "Again"), self.own.name),
			):
				errors = {error_of(function, each) for each in (name, "WF-none")}
				[(error, _)] = errors
				self.assertIs(error, frappe.PermissionError)


class TestProject(FrappeTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.project = make_project("Shop", project_cost=100000, notes="INTERNAL")
		cls.task = make_task(project=cls.project.name, status="Completed")
		make_task(project=cls.project.name)
		make_update(task=cls.task.name)
		make_payment(30000, project=cls.project.name).submit()
		make_payment(5000, project=cls.project.name)
		# Another project's records, which must not appear.
		cls.other = make_update().project
		make_payment(project=cls.other)

	def test_overview_has_the_documented_fields(self):
		"""TM-A4"""
		overview = project.get_overview(self.project.name)
		self.assertEqual(
			set(overview), {"project", "summary", "recent_tasks", "recent_updates", "recent_payments"}
		)
		self.assertEqual(
			set(overview["project"]),
			{
				"name",
				"project_name",
				"client",
				"client_name",
				"status",
				"start_date",
				"expected_end_date",
				"project_cost",
				"description",
			},
		)
		self.assertEqual(set(overview["summary"]), FIGURES)
		for rows, count, fields in (
			("recent_tasks", 2, {"name", "task_title", "status", "priority", "due_date"}),
			("recent_updates", 1, UPDATE),
			("recent_payments", 2, {"name", "payment_date", "amount", "payment_mode", "docstatus"}),
		):
			with self.subTest(rows=rows):
				self.assertEqual(len(overview[rows]), count)
				self.assertEqual(set(overview[rows][0]), fields)

	def test_figures_equal_the_form(self):
		"""TM-A3"""
		run_onload(self.project)
		form = self.project.get_onload("summary")
		self.assertEqual((form["progress"], form["received"], form["outstanding"]), (50, 30000, 70000))
		self.assertEqual(project.get_overview(self.project.name)["summary"], form)
		self.assertEqual(project.get_summaries([self.project.name])[self.project.name], form)

	def test_lists_hold_the_latest(self):
		"""Slice 5.5: no more than the dashboard's lists, newest first."""
		name = make_project().name
		tasks = [make_task(project=name).name for _ in range(LIST_LENGTH + 1)]
		payments = [make_payment(project=name).name for _ in range(LIST_LENGTH + 1)]
		updates = [make_update(task=tasks[0]).name for _ in range(LIST_LENGTH + 1)]
		overview = project.get_overview(name)
		for rows, names in (
			("recent_tasks", tasks),
			("recent_payments", payments),
			("recent_updates", updates),
		):
			with self.subTest(rows=rows):
				self.assertEqual([row["name"] for row in overview[rows]], names[:0:-1])

	def test_summaries_of_a_page(self):
		"""TM-A4: one entry for each project asked for. A GET request sends the list as JSON text."""
		names = [self.project.name, self.other]
		summaries = project.get_summaries(names)
		self.assertEqual(set(summaries), set(names))
		for figures in summaries.values():
			self.assertEqual(set(figures), FIGURES)
		self.assertEqual(project.get_summaries(json.dumps(names)), summaries)
		self.assertEqual(project.get_summaries([]), {})

	def test_summaries_need_a_list_of_names(self):
		for wrong in (self.project.name, '"text"', "[1]", "{}"):
			with self.subTest(wrong=wrong), self.assertRaisesRegex(frappe.ValidationError, "list"):
				project.get_summaries(wrong)


class TestOtherResponses(FrappeTestCase):
	"""TM-A4"""

	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.user = make_user(USER)

	def test_dashboard(self):
		make_update(task=make_task(due_date="1990-01-01").name)
		summary = dashboard.get_summary()
		self.assertEqual(set(summary), {"figures", "due_soon", "recent_updates"})
		self.assertEqual(
			set(summary["figures"]),
			{
				"total_projects",
				"active_projects",
				"completed_projects",
				"pending_tasks",
				"completed_tasks",
				"total_value",
				"received",
				"outstanding",
				"credit",
			},
		)
		self.assertEqual(set(summary["due_soon"]), {"total", "tasks"})
		self.assertEqual(
			set(summary["due_soon"]["tasks"][0]),
			{"name", "task_title", "project", "project_name", "status", "priority", "due_date", "overdue"},
		)
		self.assertEqual(set(summary["recent_updates"][0]), UPDATE)
		self.assertEqual(set(dashboard.get_card({"figure": "credit"})), {"value", "fieldtype"})

	def test_charts(self):
		"""TM-A4"""
		make_project(project_cost=1000)
		charts = dashboard.get_charts()
		self.assertEqual(
			{name: set(rows[0]) for name, rows in charts.items()},
			{
				"received_by_month": {"month", "amount"},
				"completed_by_month": {"month", "tasks"},
				"projects_by_status": {"status", "projects"},
				"most_outstanding": {
					"name",
					"project_name",
					"client_name",
					"project_cost",
					"received",
					"outstanding",
				},
			},
		)

	def test_task_report(self):
		"""TM-U8 covers what it must not contain, on the service behind it."""
		update = make_update(client_visible=1)
		result = report.get_task_report(update.task)
		self.assertEqual(set(result), {"client", "project", "task", "updates"})
		self.assertEqual(set(result["client"]), {"client_name", "company_name"})
		self.assertEqual(set(result["project"]), {"project_name"})
		self.assertEqual(set(result["task"]), {"name", "task_title", "status", "completed_date"})
		self.assertEqual(
			set(result["updates"][0]),
			{"update_date", "update_title", "work_summary", "steps", "attachments"},
		)

	def test_tasks_without_a_due_date_come_last(self):
		"""TM-F5: the task list of the frontend, with the title of its project."""
		project = make_project().name
		due = [None, add_days(today(), 3), today()]
		undated, later, sooner = (make_task(project=project, due_date=date).name for date in due)
		with self.set_user(self.user):
			rows = get_list(
				"WF Task",
				fields=["name", "project.project_name as project_name"],
				filters=[["project", "=", project]],
				order_by=sort_by(
					"WF Task", "due_date is null asc", "due_date asc", "creation desc", "name desc"
				),
			)
		self.assertEqual([row.name for row in rows], [sooner, later, undated])

	def test_payments_are_listed_with_their_names(self):
		"""TM-F5: the payment list of the frontend, searched by the title of a linked record."""
		project = make_project("Findable Shop").name
		payment = make_payment(project=project).name
		make_payment(project=project).submit()
		with self.set_user(self.user):
			rows = get_list(
				"WF Payment",
				fields=[
					"name",
					"project.project_name as project_name",
					"client.client_name as client_name",
				],
				filters=[["docstatus", "=", 0], ["project", "=", project]],
				or_filters=[["name", "like", "%Findable%"], ["project", "in", find_projects("Findable")]],
			)
		self.assertEqual(
			[dict(row) for row in rows],
			[{"name": payment, "project_name": "Findable Shop", "client_name": "Test Client"}],
		)

	def test_a_list_is_counted_with_its_search(self):
		"""TM-F5: the total under a table of the frontend, which `get_count` cannot search for."""
		project = make_project("Countable Shop").name
		for _ in range(3):
			make_payment(project=project)
		make_payment(project=project).submit()
		with self.set_user(self.user):
			rows = get_list(
				"WF Payment",
				fields=["count(name) as total"],
				filters=[["docstatus", "=", 0]],
				or_filters=[["name", "like", "%Countable%"], ["project", "in", find_projects("Countable")]],
				limit_page_length=1,
			)
		self.assertEqual([dict(row) for row in rows], [{"total": 3}])

	def test_a_report_with_totals_and_its_export(self):
		"""TM-R1, TM-X3: the last row is a list of cells, and the export is a file of the same rows."""
		client = make_client("Report Client").name
		make_project(client=client, project_cost=70)
		name, filters = "WF Project Payment Summary", {"client": client}
		with self.set_user(self.user):
			result = run(name, filters)
			form = {
				"report_name": name,
				"file_format_type": "CSV",
				"filters": json.dumps(filters),
				"visible_idx": "[]",
			}
			with patch.object(frappe.local, "form_dict", frappe._dict(form)):
				export_query()
		self.assertTrue(result["add_total_row"])
		row, total = result["result"]
		self.assertEqual((row["client"], row["project_cost"]), (client, 70))
		self.assertEqual(len(total), len(result["columns"]))
		self.assertEqual(total[2], 70)
		self.assertIn("Report Client", frappe.response["filecontent"].decode())

	def test_a_stale_save_is_refused(self):
		"""The contract's rule for two people editing one record: send back `modified`, and it is checked."""
		doc = make_task()
		stale = {"task_title": "Mine", "modified": "2020-01-01 00:00:00", "due_date": today()}
		with (
			patch.dict(frappe.local.form_dict, {"data": frappe.as_json(stale)}),
			self.assertRaises(frappe.TimestampMismatchError),
		):
			update_doc("WF Task", doc.name)
		# The frontend uses this method for the same thing.
		with self.assertRaises(frappe.TimestampMismatchError):
			set_value("WF Task", doc.name, stale)

	def test_an_update_with_its_steps_and_files(self):
		"""TM-U4, TM-F7: what the update form of the frontend does, with standard methods, as a WF User."""
		doc = make_update(steps=[{"description": "One", "remarks": "Note"}, {"description": "Two"}])
		one, two = doc.steps
		with self.set_user(self.user):
			file = make_file(doc.name)
			delete("File", make_file(doc.name, "wf-other.txt").name)
			# Files do not count as a change of the update, or the save below would be refused.
			steps = [
				{"description": "New"},
				{"name": two.name, "description": "Two"},
				{"name": one.name, "description": "One", "remarks": "Note"},
			]
			set_value(
				"WF Task Update",
				doc.name,
				{"steps": steps, "client_visible": 0, "modified": str(doc.modified)},
			)
			rows = get_list(
				"WF Task Update Step",
				parent="WF Task Update",
				fields=["name", "parent", "description", "remarks"],
				filters=[["parent", "in", [doc.name]], ["parenttype", "=", "WF Task Update"]],
				order_by="idx asc",
				limit_page_length=0,
			)
			files = get_list(
				"File",
				fields=["name", "attached_to_name"],
				filters=[
					["attached_to_doctype", "=", "WF Task Update"],
					["attached_to_name", "in", [doc.name]],
					["attached_to_field", "is", "not set"],
				],
			)
		self.assertEqual([row.description for row in rows], ["New", "Two", "One"])
		self.assertEqual([row.name for row in rows[1:]], [two.name, one.name])
		self.assertEqual(rows[2].remarks, "Note")
		self.assertEqual([row.name for row in files], [file.name])


def find_projects(text: str) -> list[str]:
	"""The first step of a search by the title of a linked record."""
	rows = get_list("WF Project", filters=[["project_name", "like", f"%{text}%"]], limit_page_length=0)
	return [row.name for row in rows]


def error_of(function, name: str) -> tuple[type, str]:
	try:
		function(name)
	except Exception as error:
		return type(error), str(error).replace(name, "")
	raise AssertionError(f"{name} was not refused")
