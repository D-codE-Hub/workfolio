"""What the frontend loads first: who is signed in, what they may do, and how the site writes values."""

import frappe

from workfolio.services.permissions import RECORDS

ACTIONS = ("read", "create", "write", "delete", "submit", "cancel", "amend")


def get_boot() -> dict:
	return {
		"user": get_user(),
		"permissions": {doctype: get_permissions(doctype) for doctype in RECORDS},
		"currency": frappe.db.get_default("currency"),
		"number_format": frappe.get_system_settings("number_format"),
		"date_format": frappe.get_system_settings("date_format"),
		# Also read again after signing in on another tab, when the page holds the old session's token.
		"csrf_token": frappe.sessions.get_csrf_token(),
	}


def get_user() -> dict:
	user = frappe.get_cached_doc("User", frappe.session.user)
	return {"name": user.name, "full_name": user.full_name, "image": user.user_image}


def get_permissions(doctype: str) -> dict[str, bool]:
	"""Only decides which buttons show. The server checks every action again."""
	return {action: bool(frappe.has_permission(doctype, action)) for action in ACTIONS}
