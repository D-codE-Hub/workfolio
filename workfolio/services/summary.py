"""The only place project figures are calculated (domain model §5). Nothing here is stored."""

from collections import Counter, defaultdict

import frappe


def get_summaries(projects: list[str]) -> dict[str, dict]:
	"""The figures of each project, by name. The cost is the same number of queries for one project or many.
	Permissions are not checked here. Pass only projects the user may read (FC11)."""
	tasks = count_tasks(projects)
	return {project: task_figures(tasks[project]) for project in projects}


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
