import frappe
from frappe import _

from workfolio.services.reports import (
	client_condition,
	column,
	conditions,
	project_column,
	record_column,
)
from workfolio.services.sorting import sort_by


def execute(filters: dict) -> tuple[list[dict], list[dict]]:
	return get_columns(), get_rows(filters)


def get_columns() -> list[dict]:
	return [
		project_column(),
		record_column(_("Task ID"), "task", "WF Task", "task", 140),
		column(_("Task Title"), "task_title", width=240),
		column(_("Priority"), "priority", "Select", 100),
		column(_("Status"), "status", "Select"),
		column(_("Start Date"), "start_date", "Date"),
		column(_("Due Date"), "due_date", "Date"),
		column(_("Completed Date"), "completed_date", "Date", 140),
	]


def get_rows(filters: dict) -> list[dict]:
	"""The tasks of one project are together. The date range is on Due Date."""
	fields = {"project": "project", "status": "status", "priority": "priority"}
	return frappe.get_list(
		"WF Task",
		filters=[*conditions(filters, fields, "due_date"), *client_condition(filters)],
		fields=[
			"project",
			"project.project_name as project_name",
			"name as task",
			"task_title",
			"priority",
			"status",
			"start_date",
			"due_date",
			"completed_date",
		],
		order_by=sort_by("WF Task", "project asc", "creation asc"),
		limit=0,
	)
