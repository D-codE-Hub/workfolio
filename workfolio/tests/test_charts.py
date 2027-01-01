"""The dashboard's charts. The site has records of its own, so values are compared before and after (FC22)."""

from unittest.mock import patch

from frappe.permissions import add_user_permission
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, add_months, get_first_day, today

from workfolio.api.dashboard import get_charts, get_summary
from workfolio.services.charts import MONTHS, MOST_OUTSTANDING
from workfolio.services.permissions import USER
from workfolio.tests.factories import make_client, make_payment, make_project, make_task, make_user

# More than any project of the site owes, so the tests' projects come first.
HUGE = 10**11


class TestMonths(IntegrationTestCase):
	def setUp(self):
		self.this_month = get_first_day(today())
		self.first_month = add_months(self.this_month, 1 - MONTHS)

	def test_received(self):
		"""TM-R9, PD-48: submitted payments only, a cancelled project's too, and nothing older than 12 months."""
		before = get_charts()["received_by_month"]
		project = make_project().name
		cancelled = make_project(status="Cancelled").name
		make_payment(100, project=project, payment_date=self.this_month).submit()
		make_payment(20, project=cancelled, payment_date=today()).submit()
		make_payment(3, project=project, payment_date=self.first_month).submit()
		make_payment(5000, project=project, payment_date=add_days(self.first_month, -1)).submit()
		make_payment(7000, project=project)
		withdrawn = make_payment(9000, project=project).submit()
		withdrawn.cancel()

		self.assertEqual(
			added_since(before, get_charts()["received_by_month"], "amount"), [3, *[0] * (MONTHS - 2), 120]
		)

	def test_completed(self):
		"""TM-R9, PD-48: by completed date, and not by any other date of the task."""
		before = get_charts()["completed_by_month"]
		project = make_project(status="Cancelled").name
		for day in (self.this_month, self.first_month, add_days(self.first_month, -1)):
			make_task(project=project, status="Completed", completed_date=day)
		make_task(project=project, due_date=today())

		self.assertEqual(
			added_since(before, get_charts()["completed_by_month"], "tasks"), [1, *[0] * (MONTHS - 2), 1]
		)

	def test_the_year_changes_between_months(self):
		"""TM-R9"""
		with patch("workfolio.services.charts.today", return_value="2026-03-31"):
			months = [row["month"] for row in get_charts()["completed_by_month"]]
		self.assertEqual((len(months), months[0]), (12, "2025-04"))
		self.assertEqual(months[-4:], ["2025-12", "2026-01", "2026-02", "2026-03"])


class TestProjects(IntegrationTestCase):
	def test_statuses_add_up_to_the_figure(self):
		"""TM-R9, PD-50"""
		before = get_charts()["projects_by_status"]
		client = make_client().name
		statuses = ["Not Started", "In Progress", "On Hold", "Completed", "Cancelled"]
		for status in statuses:
			make_project(client=client, status=status)
		rows = get_charts()["projects_by_status"]

		self.assertEqual([row["status"] for row in rows], statuses)
		self.assertEqual(added_since(before, rows, "projects"), [1] * 5)
		self.assertEqual(sum(row["projects"] for row in rows), get_summary()["figures"]["total_projects"])

	def test_most_outstanding(self):
		"""TM-R9, PD-49: the largest first, without cancelled projects, and no more than the list holds."""
		client = make_client("Acme").name
		wanted = [
			make_project(f"Owes {rank}", client=client, project_cost=HUGE - rank).name
			for rank in range(MOST_OUTSTANDING + 1)
		]
		make_project(client=client, project_cost=HUGE * 2, status="Cancelled")
		make_payment(HUGE - 3, project=wanted[0]).submit()

		rows = get_charts()["most_outstanding"]

		self.assertEqual([row["name"] for row in rows], wanted[1:])
		self.assertEqual(
			rows[0],
			{
				"name": wanted[1],
				"project_name": "Owes 1",
				"client_name": "Acme",
				"project_cost": HUGE - 1,
				"received": 0,
				"outstanding": HUGE - 1,
			},
		)

	def test_only_projects_the_user_may_read(self):
		"""TM-X2, FC11: a project that owes nothing is not listed either."""
		own = make_project().name
		secret = make_project("SECRET", project_cost=HUGE).name
		make_payment(50, project=secret).submit()
		make_task(project=secret, status="Completed")
		user = make_user(USER)
		add_user_permission("WF Project", own, user, ignore_permissions=True)

		with self.set_user(user):
			charts = get_charts()

		self.assertEqual(charts["most_outstanding"], [])
		self.assertEqual(sum(row["amount"] for row in charts["received_by_month"]), 0)
		self.assertEqual(sum(row["tasks"] for row in charts["completed_by_month"]), 0)
		self.assertEqual(sum(row["projects"] for row in charts["projects_by_status"]), 1)


def added_since(before: list[dict], now: list[dict], value: str) -> list[float]:
	return [new[value] - old[value] for old, new in zip(before, now, strict=True)]
