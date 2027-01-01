import frappe
from frappe import _

from workfolio.services.dashboard import get_figures, get_recent_updates, get_tasks_due_soon

MONEY = ("total_value", "received", "outstanding", "credit")


@frappe.whitelist()
def get_summary() -> dict:
	"""Every dashboard figure and both lists."""
	check_access()
	return {
		"figures": get_figures(),
		"due_soon": get_tasks_due_soon(),
		"recent_updates": get_recent_updates(),
	}


@frappe.whitelist()
def get_card(filters: dict | str) -> dict:
	"""One figure, in the form a Number Card needs. Each card names its figure in its filters."""
	check_access()
	figure = frappe.parse_json(filters).get("figure")
	figures = get_figures()
	if figure not in figures:
		frappe.throw(_("There is no dashboard figure with this name."))
	return {"value": figures[figure], "fieldtype": "Currency" if figure in MONEY else "Int"}


def check_access() -> None:
	"""The dashboard shows something of each of these."""
	for doctype in ("WF Project", "WF Task", "WF Task Update", "WF Payment"):
		frappe.has_permission(doctype, "read", throw=True)
