import frappe


def execute() -> None:
	"""The workspace no longer shows the two lists, and nothing else used their block."""
	frappe.delete_doc("Custom HTML Block", "WF Dashboard Lists", force=True, ignore_missing=True)
