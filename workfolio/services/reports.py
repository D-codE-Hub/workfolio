"""What the Desk reports share: their filters, their columns, and the project rows two of them show."""

import frappe
from frappe import _

from workfolio.services.sorting import sort_by
from workfolio.services.summary import get_summaries


def conditions(filters: dict, fields: dict[str, str], date_field: str | None = None) -> list[list]:
	"""List filters for the report filters that are set. `fields` maps each report filter to the field it
	compares. From Date and To Date apply to `date_field`."""
	rows = [[field, "=", filters[name]] for name, field in fields.items() if filters.get(name)]
	dates = [[">=", filters.get("from_date")], ["<=", filters.get("to_date")]]
	dates = [[date_field, operator, date] for operator, date in dates if date_field and date]
	if dates:
		# Frappe treats an empty date as the earliest one, so To Date alone would let it through (PD-23).
		dates.append([date_field, "is", "set"])
	return rows + dates


def client_condition(filters: dict) -> list[list]:
	"""For a record that has a project and no client. Frappe v15 cannot filter on a field of a linked record.
	The caller's own query still checks permissions."""
	if not filters.get("client"):
		return []
	projects = frappe.get_all("WF Project", filters={"client": filters["client"]}, pluck="name")
	return [["project", "in", projects]]


def column(label: str, fieldname: str, fieldtype: str = "Data", width: int = 120, **values) -> dict:
	"""Desk draws text as HTML, so the report's script escapes every column marked `is_text` (FC17)."""
	values = {"label": label, "fieldname": fieldname, "fieldtype": fieldtype, "width": width, **values}
	if fieldtype in ("Data", "Text Editor"):
		values.update(is_text=True, align="left")
	return values


def record_column(label: str, fieldname: str, doctype: str, id_field: str, width: int = 180) -> dict:
	"""Shows `fieldname` and opens the record in `id_field`. The report's script draws the link. A Link column
	would put the record's number in exports, where its name is needed (PD-2)."""
	return column(label, fieldname, width=width, record_doctype=doctype, record_field=id_field)


def client_column() -> dict:
	return record_column(_("Client"), "client_name", "WF Client", "client")


def project_column() -> dict:
	return record_column(_("Project"), "project_name", "WF Project", "project")


def money_columns() -> list[dict]:
	"""Outstanding and credit stay apart, so one never hides the other (PD-20)."""
	return [
		column(_("Total Received"), "received", "Currency", 140),
		column(_("Outstanding"), "outstanding", "Currency"),
		column(_("Credit"), "credit", "Currency"),
	]


def project_rows(filters: list[list], *order: str) -> list[dict]:
	"""The projects the user may read, each with its figures."""
	projects = frappe.get_list(
		"WF Project",
		filters=filters,
		fields=[
			"name as project",
			"project_name",
			"client",
			"client.client_name as client_name",
			"status",
			"start_date",
			"expected_end_date",
			"project_cost",
		],
		order_by=sort_by("WF Project", *order),
		limit=0,
	)
	summaries = get_summaries([row.project for row in projects])
	return [{**row, **summaries[row.project]} for row in projects]
