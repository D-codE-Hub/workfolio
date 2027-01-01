"""The only place project figures are calculated (domain model §5). Nothing here is stored."""

from collections import Counter, defaultdict

import frappe
from frappe.query_builder.functions import Sum
from frappe.utils import flt


def get_summaries(projects: list[str]) -> dict[str, dict]:
	"""The figures of each project, by name. The cost is the same number of queries for one project or many.
	Permissions are not checked here. Pass only projects the user may read (FC11)."""
	tasks = count_tasks(projects)
	money = total_payments(projects)
	return {
		project: {**task_figures(tasks[project]), **money_figures(*money[project])} for project in projects
	}


def count_tasks(projects: list[str]) -> defaultdict[str, Counter]:
	"""Number of tasks by project and status."""
	counts = defaultdict(Counter)
	if not projects:
		return counts
	rows = frappe.get_all(
		"WF Task",
		filters={"project": ["in", projects]},
		fields=["project", "status", {"COUNT": "name", "as": "tasks"}],
		group_by="project, status",
		order_by=None,
	)
	for row in rows:
		counts[row.project][row.status] = row.tasks
	return counts


def total_payments(projects: list[str]) -> defaultdict[str, tuple[float, float]]:
	"""Cost and submitted payments by project. Tasks stay out of this query, because joining them would count
	each payment once per task."""
	totals = defaultdict(lambda: (0, 0))
	if not projects:
		return totals
	project = frappe.qb.DocType("WF Project")
	payment = frappe.qb.DocType("WF Payment")
	rows = (
		frappe.qb.from_(project)
		.left_join(payment)
		.on((payment.project == project.name) & (payment.docstatus == 1))
		.where(project.name.isin(projects))
		.groupby(project.name, project.project_cost)
		.select(project.name, project.project_cost, Sum(payment.amount).as_("received"))
	).run(as_dict=True)
	totals.update({row.name: (flt(row.project_cost), flt(row.received)) for row in rows})
	return totals


def task_figures(tasks: Counter) -> dict:
	"""Cancelled tasks are left out of every figure (PD-6)."""
	total = tasks.total() - tasks["Cancelled"]
	completed = tasks["Completed"]
	return {
		"total_tasks": total,
		"completed_tasks": completed,
		"open_tasks": total - completed,
		"progress": progress(completed, total),
	}


def progress(completed: int, total: int) -> float:
	"""Rounded down to one decimal, so 100 means every task is complete (PD-8). Whole numbers keep it exact."""
	return completed * 1000 // total / 10 if total else 0


def money_figures(cost: float, received: float) -> dict:
	"""An overpayment is a credit, never a negative outstanding (PD-20)."""
	# A Currency column keeps 9 decimals. Rounding to them removes the error of subtracting floats.
	balance = flt(cost - received, 9)
	return {
		"received": received,
		"outstanding": max(balance, 0),
		# 0 first, because Python keeps the first of two equals and -balance can be -0.0.
		"credit": max(0, -balance),
	}
