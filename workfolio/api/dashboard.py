import frappe
from frappe import _

from workfolio.api.access import check_access
from workfolio.services import charts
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
def get_charts() -> dict:
	"""What the dashboard draws: money and work by month, projects by status, and who owes most."""
	check_access()
	return charts.get_charts()


@frappe.whitelist()
def get_card(filters: dict | str) -> dict:
	"""One figure, in the form a Number Card needs. Each card names its figure in its filters."""
	check_access()
	figure = frappe.parse_json(filters).get("figure")
	figures = get_figures()
	if figure not in figures:
		frappe.throw(_("There is no dashboard figure with this name."))
	return {"value": figures[figure], "fieldtype": "Currency" if figure in MONEY else "Int"}
