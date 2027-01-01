from frappe import _

from workfolio.services.reports import (
	client_column,
	column,
	conditions,
	money_columns,
	project_column,
	project_rows,
)


def execute(filters: dict) -> tuple[list[dict], list[dict]]:
	"""Projects of one client are together. Frappe adds the total row."""
	rows = project_rows(
		conditions(filters, {"client": "client", "project": "name", "status": "status"}),
		"client asc",
		"creation asc",
	)
	return get_columns(), rows


def get_columns() -> list[dict]:
	return [
		client_column(),
		project_column(),
		column(_("Project Cost"), "project_cost", "Currency"),
		*money_columns(),
	]
