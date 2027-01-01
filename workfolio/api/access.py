"""What every API function checks before it does anything (FC13)."""

import frappe
from frappe import _

RECORDS = ("WF Client", "WF Project", "WF Task", "WF Task Update", "WF Payment")


def check_access() -> None:
	"""Every function returns data of several record types, so the user must be able to read them all."""
	for doctype in RECORDS:
		frappe.has_permission(doctype, "read", throw=True)


def check_records(doctype: str, names: list[str]) -> None:
	"""Refuses a name that does not exist and one the user may not read in the same words, so the error does
	not tell which it is (TM-A2)."""
	if set(names) - set(frappe.get_list(doctype, filters={"name": ["in", names]}, pluck="name", limit=0)):
		frappe.throw(
			_("This {0} does not exist, or you are not permitted to open it.").format(_(doctype)),
			frappe.DoesNotExistError,
		)
