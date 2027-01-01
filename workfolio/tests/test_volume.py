"""Speed at a size this team will not reach for years. Nothing is committed, so no sample data stays."""

from datetime import timedelta
from time import perf_counter

import frappe
from frappe.desk.query_report import run
from frappe.tests import IntegrationTestCase
from frappe.utils import getdate, now_datetime, today

from workfolio.api.dashboard import get_card, get_summary
from workfolio.api.project import get_overview, get_summaries
from workfolio.services.permissions import USER
from workfolio.tests.factories import make_client, make_user

PROJECTS, TASKS, PAYMENTS, UPDATES = 500, 10_000, 2_000, 5_000
LIMIT_SECONDS = 2
REPORTS = (
	"WF Project Summary",
	"WF Project Payment Summary",
	"WF Payment History",
	"WF Task Report",
	"WF Task Work Report",
)


class TestVolume(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.projects = fill()
		cls.user = make_user(USER)

	def test_everything_answers_in_time(self):
		"""TM-R8: as a WF User, because Administrator skips the permission checks that also take time."""
		calls = {report: lambda report=report: run(report, {}) for report in REPORTS}
		calls["dashboard"] = get_summary
		calls["number card"] = lambda: get_card({"figure": "outstanding"})
		calls["project overview"] = lambda: get_overview(self.projects[0])
		calls["page of summaries"] = lambda: get_summaries(self.projects[:100])
		with self.set_user(self.user):
			for name, call in calls.items():
				with self.subTest(call=name):
					start = perf_counter()
					call()
					seconds = perf_counter() - start
					print(f"   {name}: {seconds:.2f}s")
					self.assertLess(seconds, LIMIT_SECONDS)

	def test_the_reports_hold_all_of_it(self):
		"""TM-R8: guards the timing above, which an empty report would pass."""
		for report, rows in (
			("WF Project Summary", PROJECTS),
			("WF Task Report", TASKS),
			("WF Payment History", PAYMENTS),
			("WF Task Work Report", UPDATES),
		):
			with self.subTest(report=report):
				self.assertGreaterEqual(len(run(report, {})["result"]), rows)


def fill() -> list[str]:
	"""Written straight to the database, for speed. Returns the names of the projects."""
	client = make_client().name
	projects = insert(
		"WF Project",
		PROJECTS,
		lambda n: {
			"project_name": f"Project {n}",
			"client": client,
			"status": "In Progress",
			"project_cost": 1000,
		},
	)
	tasks = insert(
		"WF Task",
		TASKS,
		lambda n: {
			"task_title": f"Task {n}",
			"project": projects[n % PROJECTS],
			"status": "Completed" if n % 3 else "To Do",
			"priority": "Medium",
			"due_date": getdate(today()) + timedelta(days=n % 60),
		},
	)
	insert(
		"WF Payment",
		PAYMENTS,
		lambda n: {
			"project": projects[n % PROJECTS],
			"client": client,
			"payment_date": today(),
			"amount": 100,
			"payment_mode": "Cash",
			"docstatus": 1,
		},
	)
	insert(
		"WF Task Update",
		UPDATES,
		lambda n: {
			"task": tasks[n],
			"project": projects[n % PROJECTS],
			"update_date": today(),
			"update_title": f"Update {n}",
			"work_summary": "<p>Work</p>" * 20,
			"client_visible": 1,
		},
	)
	return projects


def insert(doctype: str, count: int, values_of) -> list[str]:
	names = [frappe.generate_hash() for _ in range(count)]
	now = now_datetime()
	rows = [
		{"name": name, "creation": now, "modified": now, "owner": "Administrator", **values_of(number)}
		for number, name in enumerate(names)
	]
	frappe.db.bulk_insert(doctype, list(rows[0]), [tuple(row.values()) for row in rows])
	return names
