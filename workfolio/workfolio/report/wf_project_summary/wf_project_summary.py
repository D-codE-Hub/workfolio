from frappe import _

from workfolio.services.reports import (
	client_column,
	column,
	conditions,
	money_columns,
	project_rows,
	record_column,
)


def execute(filters: dict) -> tuple[list[dict], list[dict]]:
	"""The date range is on Start Date (PD-23)."""
	rows = project_rows(
		conditions(filters, {"client": "client", "status": "status"}, "start_date"), "creation desc"
	)
	return get_columns(), rows


def get_columns() -> list[dict]:
	return [
		record_column(_("Project ID"), "project", "WF Project", "project", 130),
		column(_("Project Name"), "project_name", width=200),
		client_column(),
		column(_("Project Status"), "status", "Select"),
		column(_("Start Date"), "start_date", "Date"),
		column(_("Expected End Date"), "expected_end_date", "Date", 170),
		column(_("Project Cost"), "project_cost", "Currency"),
		column(_("Total Tasks"), "total_tasks", "Int", 100),
		column(_("Completed Tasks"), "completed_tasks", "Int", 140),
		column(_("Progress %"), "progress", "Percent", 110),
		*money_columns(),
	]
