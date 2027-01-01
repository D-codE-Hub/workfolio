import frappe

MANAGER = "WF Manager"
USER = "WF User"
ROLES = (MANAGER, USER)
RECORDS = ("WF Client", "WF Project", "WF Task", "WF Task Update", "WF Payment")


def has_app_permission() -> bool:
	"""Whether the current user gets the Workfolio entry on the apps screen."""
	return not set(ROLES).isdisjoint(frappe.get_roles())
