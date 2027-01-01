"""The five reports, run through the function Desk calls, so their roles and permissions apply too."""

import frappe
from frappe.desk.query_report import run
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, getdate, today

from workfolio.services.permissions import ROLES
from workfolio.services.summary import get_summaries
from workfolio.tests.factories import (
	make_client,
	make_file,
	make_payment,
	make_project,
	make_task,
	make_tasks,
	make_update,
	make_user,
)

MARKER = "INTERNALMARKER"
# Requirement §9. Outstanding / Credit is two columns (slice 5.1).
COLUMNS = {
	"WF Project Summary": [
		"Project ID",
		"Project Name",
		"Client",
		"Project Status",
		"Start Date",
		"Expected End Date",
		"Project Cost",
		"Total Tasks",
		"Completed Tasks",
		"Progress %",
		"Total Received",
		"Outstanding",
		"Credit",
	],
	"WF Task Report": [
		"Project",
		"Task ID",
		"Task Title",
		"Priority",
		"Status",
		"Start Date",
		"Due Date",
		"Completed Date",
	],
	"WF Task Work Report": [
		"Client",
		"Company",
		"Project",
		"Task",
		"Task Status",
		"Update Date",
		"Update Title",
		"Work Summary",
		"Steps",
		"Attachments",
	],
	"WF Project Payment Summary": [
		"Client",
		"Project",
		"Project Cost",
		"Total Received",
		"Outstanding",
		"Credit",
	],
	"WF Payment History": [
		"Payment ID",
		"Payment Date",
		"Client",
		"Project",
		"Amount",
		"Payment Mode",
		"Transaction Reference",
		"Status",
	],
}


class ReportTestCase(IntegrationTestCase):
	def assert_filters(self, report: str, field: str, cases: list[tuple[dict, set]], **always):
		"""Each case is a set of filters, and the records expected in `field`."""
		for filters, expected in cases:
			with self.subTest(report=report, filters=filters):
				found = [row[field] for row in rows(report, **always, **filters)]
				self.assertCountEqual(found, expected)


class TestEveryReport(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.users = {role: make_user(role) for role in (*ROLES, "Desk User")}

	def test_columns(self):
		"""TM-R1: the columns of requirement §9, in order."""
		for report, labels in COLUMNS.items():
			with self.subTest(report=report):
				self.assertEqual([column["label"] for column in run(report)["columns"]], labels)

	def test_no_matching_data(self):
		"""TM-R6: an empty result, and no error."""
		client = make_client().name
		for report in COLUMNS:
			with self.subTest(report=report):
				self.assertEqual(rows(report, client=client), [])

	def test_both_roles_run_every_report(self):
		"""TM-X3: with the money."""
		project = make_project(project_cost=100)
		make_payment(40, project=project.name).submit()
		for role in ROLES:
			with self.set_user(self.users[role]):
				for report in COLUMNS:
					with self.subTest(role=role, report=report):
						run(report)
				[row] = rows("WF Project Summary", client=project.client)
				self.assertEqual((row["project_cost"], row["received"], row["outstanding"]), (100, 40, 60))

	def test_others_run_none(self):
		"""TM-X2: a user without a WF role is refused."""
		with self.set_user(self.users["Desk User"]):
			for report in COLUMNS:
				with self.subTest(report=report), self.assertRaises(frappe.PermissionError):
					run(report)


class TestProjectReports(ReportTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.client, cls.other_client = make_client("Asha").name, make_client("Binu").name
		cls.owing = make_project(
			"Owing", client=cls.client, project_cost=100000, status="In Progress", start_date="2026-03-10"
		).name
		cls.overpaid = make_project(
			"Overpaid", client=cls.client, project_cost=100000, status="On Hold", start_date="2026-05-10"
		).name
		cls.undated = make_project("Undated", client=cls.client, status="In Progress").name
		cls.other = make_project("Other", client=cls.other_client).name
		make_tasks(cls.owing, {"Completed": 2, "To Do": 3, "Cancelled": 1})
		for project, amount in ((cls.owing, 20000), (cls.owing, 30000), (cls.overpaid, 120000)):
			make_payment(amount, project=project).submit()
		make_payment(999, project=cls.owing)

	def test_figures_equal_the_form(self):
		"""TM-R3: both reports show what the project form gets."""
		projects = [self.owing, self.overpaid, self.undated]
		summaries = get_summaries(projects)
		for report in ("WF Project Summary", "WF Project Payment Summary"):
			found = {row["project"]: row for row in rows(report, client=self.client)}
			self.assertEqual(set(found), set(projects))
			for project in projects:
				with self.subTest(report=report, project=project):
					figures = summaries[project]
					self.assertEqual({name: found[project][name] for name in figures}, figures)

	def test_project_summary_filters(self):
		"""TM-R2, and PD-23: a project without a start date is left out while either date is set."""
		owing, overpaid, undated = self.owing, self.overpaid, self.undated
		cases = [
			({}, {owing, overpaid, undated}),
			({"status": "In Progress"}, {owing, undated}),
			({"from_date": "2026-04-01"}, {overpaid}),
			({"to_date": "2026-04-01"}, {owing}),
			({"from_date": "2026-03-10", "to_date": "2026-05-10"}, {owing, overpaid}),
			({"status": "On Hold", "from_date": "2026-03-10", "to_date": "2026-05-10"}, {overpaid}),
		]
		self.assert_filters("WF Project Summary", "project", cases, client=self.client)

	def test_payment_summary_filters(self):
		"""TM-R2"""
		cases = [
			({"client": self.other_client}, {self.other}),
			({"project": self.owing}, {self.owing}),
			({"client": self.client, "status": "On Hold"}, {self.overpaid}),
			({"client": self.client, "project": self.owing, "status": "In Progress"}, {self.owing}),
			({"client": self.other_client, "project": self.owing}, set()),
		]
		self.assert_filters("WF Project Payment Summary", "project", cases)

	def test_outstanding_and_credit_are_totalled_separately(self):
		"""TM-R5: E3 and E5 together are 50,000 and 20,000, never 30,000."""
		result = run("WF Project Payment Summary", {"client": self.client})
		names = [column["fieldname"] for column in result["columns"]]
		total = dict(zip(names, result["result"][-1], strict=True))
		self.assertEqual((total["received"], total["outstanding"], total["credit"]), (170000, 50000, 20000))


class TestPaymentHistory(ReportTestCase):
	def test_filters(self):
		"""TM-R2: and every status is listed."""
		project = make_project()
		draft = make_payment(10, project=project.name, payment_date="2026-01-10").name
		paid = make_payment(20, project=project.name, payment_date="2026-02-10", payment_mode="UPI")
		paid.submit()
		cancelled = make_payment(30, project=project.name, payment_date="2026-03-10", payment_mode="UPI")
		cancelled.submit()
		cancelled.cancel()
		second = make_project(client=project.client).name
		other = make_payment(40, project=second, payment_date="2026-04-10").name
		paid, cancelled = paid.name, cancelled.name
		cases = [
			({}, {draft, paid, cancelled, other}),
			({"project": project.name}, {draft, paid, cancelled}),
			({"from_date": "2026-02-10"}, {paid, cancelled, other}),
			({"to_date": "2026-02-10"}, {draft, paid}),
			({"payment_mode": "UPI"}, {paid, cancelled}),
			({"status": "Draft"}, {draft, other}),
			({"status": "Submitted"}, {paid}),
			({"status": "Cancelled"}, {cancelled}),
			(
				{
					"project": project.name,
					"from_date": "2026-02-01",
					"to_date": "2026-03-31",
					"payment_mode": "UPI",
					"status": "Cancelled",
				},
				{cancelled},
			),
		]
		self.assert_filters("WF Payment History", "payment", cases, client=project.client)
		statuses = {
			row["payment"]: row["status"] for row in rows("WF Payment History", client=project.client)
		}
		self.assertEqual(
			statuses, {draft: "Draft", paid: "Submitted", cancelled: "Cancelled", other: "Draft"}
		)


class TestTaskReport(ReportTestCase):
	def test_filters(self):
		"""TM-R2: a task without a due date is left out while either date is set."""
		project = make_project()
		early = make_task(project=project.name, due_date="2026-01-10", priority="High").name
		late = make_task(project=project.name, due_date="2026-03-10", status="On Hold").name
		undated = make_task(project=project.name, priority="High", status="On Hold").name
		second = make_project(client=project.client).name
		other = make_task(project=second, due_date="2026-03-10", priority="High", status="On Hold").name
		cases = [
			({}, {early, late, undated, other}),
			({"project": project.name}, {early, late, undated}),
			({"status": "On Hold"}, {late, undated, other}),
			({"priority": "High"}, {early, undated, other}),
			({"from_date": "2026-02-01"}, {late, other}),
			({"to_date": "2026-02-01"}, {early}),
			(
				{
					"project": second,
					"status": "On Hold",
					"priority": "High",
					"from_date": "2026-03-10",
					"to_date": "2026-03-10",
				},
				{other},
			),
		]
		self.assert_filters("WF Task Report", "task", cases, client=project.client)


class TestTaskWorkReport(ReportTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.client = make_client("Asha", company_name="Asha Ltd", notes=MARKER).name
		cls.project = make_project("Shop", client=cls.client, notes=MARKER).name
		cls.task = make_task("Build shop", project=cls.project, remarks=MARKER).name
		update = make_update(
			"New",
			task=cls.task,
			client_visible=1,
			work_summary='<p>Cart works<img src="/private/files/cart.png"></p>',
			technical_notes=MARKER,
			steps=[{"description": "Add cart", "remarks": MARKER}, {"description": "Test cart"}],
		)
		make_file(update.name, "invoice.txt")
		make_update("Old", task=cls.task, client_visible=1, update_date=add_days(today(), -9))
		second = make_project(client=cls.client).name
		cls.other_task = make_task(project=second).name
		make_update("Other", task=cls.other_task, client_visible=1)
		hidden = make_update(MARKER, task=cls.task, work_summary=MARKER, steps=[{"description": MARKER}])
		make_file(hidden.name, f"{MARKER}.txt")

	def test_row(self):
		"""TM-R1: one row per update, oldest first, with exactly the fields a client may see.
		An image in the summary is left to the print format."""
		old, new = rows("WF Task Work Report", task=self.task)
		self.assertEqual(old["update_title"], "Old")
		self.assertEqual(
			new,
			{
				"client": self.client,
				"client_name": "Asha",
				"company_name": "Asha Ltd",
				"project": self.project,
				"project_name": "Shop",
				"task": self.task,
				"task_title": "Build shop",
				"task_status": "To Do",
				"update_date": getdate(today()),
				"update_title": "New",
				"work_summary": "<p>Cart works</p>",
				"steps": "1. Add cart\n2. Test cart",
				"attachments": "invoice.txt",
			},
		)

	def test_nothing_internal(self):
		"""TM-U8 on the report's output."""
		self.assertNotIn(MARKER, frappe.as_json(run("WF Task Work Report", {"client": self.client})))

	def test_filters(self):
		"""TM-R2"""
		week_ago = add_days(today(), -7)
		cases = [
			({}, {"Old", "New", "Other"}),
			({"project": self.project}, {"Old", "New"}),
			({"task": self.other_task}, {"Other"}),
			({"from_date": week_ago}, {"New", "Other"}),
			({"to_date": week_ago}, {"Old"}),
			(
				{"project": self.project, "task": self.task, "from_date": week_ago, "to_date": today()},
				{"New"},
			),
		]
		self.assert_filters("WF Task Work Report", "update_title", cases, client=self.client)


def rows(report: str, **filters) -> list[dict]:
	"""Without the total row, which is a list."""
	return [row for row in run(report, filters)["result"] if isinstance(row, dict)]
