"""The payments of a project, and questions other records ask about payments."""

import frappe


def get_payments(project: str, limit: int = 0) -> list[dict]:
	"""The payments the user may read, in any status, newest first. A limit of 0 means all of them."""
	return frappe.get_list(
		"WF Payment",
		filters={"project": project},
		fields=["name", "payment_date", "amount", "payment_mode", "docstatus"],
		order_by="payment_date desc, creation desc",
		limit=limit,
	)


def has_payments(project: str) -> bool:
	"""A draft or cancelled payment counts too (PD-3)."""
	return bool(frappe.db.exists("WF Payment", {"project": project}))


def payments_with_reference(reference: str, other_than: str | None) -> list[str]:
	"""The payments that use this transaction reference, without cancelled ones (PD-28)."""
	return frappe.get_all(
		"WF Payment",
		filters={
			"transaction_reference": reference,
			"docstatus": ["!=", 2],
			"name": ["!=", other_than or ""],
		},
		pluck="name",
		order_by="creation",
	)
