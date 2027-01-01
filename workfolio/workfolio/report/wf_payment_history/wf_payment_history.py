import frappe
from frappe import _

from workfolio.services.reports import client_column, column, conditions, project_column, record_column
from workfolio.services.sorting import sort_by

# In the order of docstatus, which is the payment's only status.
STATUSES = ("Draft", "Submitted", "Cancelled")


def execute(filters: dict) -> tuple[list[dict], list[dict]]:
	"""Every payment in any status, newest first. There is no total, because only submitted ones count."""
	return get_columns(), get_rows(filters)


def get_columns() -> list[dict]:
	return [
		record_column(_("Payment ID"), "payment", "WF Payment", "payment", 160),
		column(_("Payment Date"), "payment_date", "Date"),
		client_column(),
		project_column(),
		column(_("Amount"), "amount", "Currency"),
		column(_("Payment Mode"), "payment_mode", "Select", 140),
		column(_("Transaction Reference"), "transaction_reference", width=180),
		column(_("Status"), "status", "Select"),
	]


def get_rows(filters: dict) -> list[dict]:
	fields = {"client": "client", "project": "project", "payment_mode": "payment_mode"}
	payment_filters = conditions(filters, fields, "payment_date")
	if filters.get("status"):
		payment_filters.append(["docstatus", "=", STATUSES.index(filters["status"])])
	payments = frappe.get_list(
		"WF Payment",
		filters=payment_filters,
		fields=[
			"name as payment",
			"payment_date",
			"client",
			"client.client_name as client_name",
			"project",
			"project.project_name as project_name",
			"amount",
			"payment_mode",
			"transaction_reference",
			"docstatus",
		],
		order_by=sort_by("WF Payment", "payment_date desc", "creation desc"),
		limit=0,
	)
	return [{**payment, "status": STATUSES[payment.docstatus]} for payment in payments]
