"""The dashboard's charts (PD-48 to PD-50). Project figures come from services/summary.py (FC9)."""

from collections import Counter

import frappe
from frappe.utils import add_months, flt, get_first_day, today

from workfolio.services.summary import get_summaries

MONTHS = 12
MOST_OUTSTANDING = 5


def get_charts() -> dict:
	"""Over every project the user may read."""
	projects = frappe.get_list(
		"WF Project",
		fields=["name", "project_name", "client.client_name as client_name", "status", "project_cost"],
		limit=0,
	)
	names = [project.name for project in projects]
	return {
		"received_by_month": received_by_month(names),
		"completed_by_month": completed_by_month(names),
		"projects_by_status": projects_by_status(projects),
		"most_outstanding": most_outstanding(projects),
	}


def received_by_month(projects: list[str]) -> list[dict]:
	totals = total_by_month(
		"WF Payment", "payment_date", {"SUM": "amount"}, {"project": ["in", projects], "docstatus": 1}
	)
	# A Currency column keeps 9 decimals. Rounding to them removes the error of adding floats.
	return [{"month": month, "amount": flt(totals[month], 9)} for month in last_months()]


def completed_by_month(projects: list[str]) -> list[dict]:
	totals = total_by_month(
		"WF Task", "completed_date", {"COUNT": "name"}, {"project": ["in", projects], "status": "Completed"}
	)
	return [{"month": month, "tasks": totals[month]} for month in last_months()]


def projects_by_status(projects: list[dict]) -> list[dict]:
	"""Every status, also one without projects."""
	counts = Counter(project.status for project in projects)
	statuses = frappe.get_meta("WF Project").get_field("status").options.split("\n")
	return [{"status": status, "projects": counts[status]} for status in statuses]


def most_outstanding(projects: list[dict]) -> list[dict]:
	wanted = [project for project in projects if project.status != "Cancelled"]
	summaries = get_summaries([project.name for project in wanted])
	rows = [
		{
			"name": project.name,
			"project_name": project.project_name,
			"client_name": project.client_name,
			"project_cost": project.project_cost,
			"received": summaries[project.name]["received"],
			"outstanding": summaries[project.name]["outstanding"],
		}
		for project in wanted
	]
	owing = [row for row in rows if row["outstanding"] > 0]
	return sorted(owing, key=lambda row: row["outstanding"], reverse=True)[:MOST_OUTSTANDING]


def total_by_month(doctype: str, date_field: str, total: dict, filters: dict) -> Counter:
	"""The total of each month that has one. Grouped by day, which every database does alike."""
	rows = frappe.get_all(
		doctype,
		filters={**filters, date_field: [">=", f"{last_months()[0]}-01"]},
		fields=[date_field, {**total, "as": "total"}],
		group_by=date_field,
		order_by=None,
	)
	totals = Counter()
	for row in rows:
		totals[row[date_field].strftime("%Y-%m")] += row.total
	return totals


def last_months() -> list[str]:
	"""The last 12 calendar months, oldest first and this one included, as YYYY-MM."""
	this_month = get_first_day(today())
	return [add_months(this_month, -ago).strftime("%Y-%m") for ago in reversed(range(MONTHS))]
