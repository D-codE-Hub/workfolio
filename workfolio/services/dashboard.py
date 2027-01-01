"""The dashboard's figures and lists. Each figure is a sum of what services/summary.py returns (FC9)."""

import frappe
from frappe.utils import add_days, flt, getdate, today

from workfolio.services.sorting import sort_by
from workfolio.services.summary import get_summaries

ACTIVE = ("In Progress", "On Hold")
PENDING = ("To Do", "In Progress", "On Hold")
DUE_SOON_DAYS = 7
LIST_LENGTH = 10


def get_figures() -> dict:
	"""Over every project the user may read. The definitions are PD-19 to PD-22."""
	projects = frappe.get_list("WF Project", fields=["name", "status", "project_cost"], limit=0)
	summaries = get_summaries([project.name for project in projects])
	everything = list(summaries.values())
	not_cancelled = [project for project in projects if project.status != "Cancelled"]
	wanted = [summaries[project.name] for project in not_cancelled]
	return {
		"total_projects": len(projects),
		"active_projects": sum(project.status in ACTIVE for project in projects),
		"completed_projects": sum(project.status == "Completed" for project in projects),
		"pending_tasks": total(wanted, "open_tasks"),
		"completed_tasks": total(everything, "completed_tasks"),
		"total_value": total(not_cancelled, "project_cost"),
		# Money received stays received when its project is cancelled (PD-19).
		"received": total(everything, "received"),
		"outstanding": total(wanted, "outstanding"),
		"credit": total(wanted, "credit"),
	}


def total(rows: list[dict], figure: str) -> float:
	# A Currency column keeps 9 decimals. Rounding to them removes the error of adding floats.
	return flt(sum(row[figure] for row in rows), 9)


def get_tasks_due_soon() -> dict:
	"""The first pending tasks that are overdue or due within 7 days, and how many there are (PD-22)."""
	filters = [
		["status", "in", PENDING],
		["project", "not in", get_cancelled_projects()],
		# Frappe treats an empty date as the earliest one.
		["due_date", "is", "set"],
		["due_date", "<=", add_days(today(), DUE_SOON_DAYS)],
	]
	rows = frappe.get_list(
		"WF Task",
		filters=filters,
		fields=[
			"name",
			"task_title",
			"project",
			"project.project_name as project_name",
			"status",
			"priority",
			"due_date",
		],
		order_by=sort_by("WF Task", "due_date asc", "creation asc"),
		limit=LIST_LENGTH,
	)
	[count] = frappe.get_list("WF Task", filters=filters, fields=["count(name) as tasks"], order_by=None)
	tasks = [{**row, "overdue": row.due_date < getdate(today())} for row in rows]
	return {"total": count.tasks, "tasks": tasks}


def get_cancelled_projects() -> list[str]:
	"""Only ever leaves records out, so it needs no permission check. Frappe v15 cannot filter on a field of a
	linked record."""
	return frappe.get_all("WF Project", filters={"status": "Cancelled"}, pluck="name")


def get_recent_updates(project: str | None = None) -> list[dict]:
	"""The newest updates of one project or of all, internal ones included. This list is for the team and never for a client."""
	return frappe.get_list(
		"WF Task Update",
		filters={"project": project} if project else None,
		fields=[
			"name",
			"update_date",
			"update_title",
			"client_visible",
			"task",
			"task.task_title as task_title",
			"project",
			"project.project_name as project_name",
		],
		order_by=sort_by("WF Task Update", "update_date desc", "creation desc"),
		limit=LIST_LENGTH,
	)
