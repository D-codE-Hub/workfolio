"""Serves the frontend. Its page, workfolio.html, is written here by `bench build`."""

from urllib.parse import quote

import frappe

no_cache = 1


def get_context(context):
	if frappe.session.user == "Guest":
		frappe.local.flags.redirect_location = f"/login?redirect-to={quote(requested_page(), safe='')}"
		raise frappe.Redirect
	# The frontend reads everything else from `workfolio.api.session.get_boot`.
	context.boot = {"csrf_token": frappe.sessions.get_csrf_token()}


def requested_page() -> str:
	"""With its query, so a link to a filtered list survives signing in."""
	request = frappe.local.request
	query = request.query_string.decode()
	return f"{request.path}?{query}" if query else request.path
