"""Builds the records tests need (FC22). Nothing here commits, so everything is rolled back after the test class."""

import frappe
from frappe.model.document import Document


def make_client(client_name: str = "Test Client", **values) -> Document:
	return frappe.get_doc({"doctype": "WF Client", "client_name": client_name, **values}).insert()


def make_project(project_name: str = "Test Project", **values) -> Document:
	"""Makes a client too, unless one is given."""
	if "client" not in values:
		values["client"] = make_client().name
	return frappe.get_doc({"doctype": "WF Project", "project_name": project_name, **values}).insert()


def make_user(role: str) -> str:
	email = f"wf-test-{frappe.scrub(role)}@example.com"
	user = frappe.get_doc(
		{
			"doctype": "User",
			"email": email,
			"first_name": role,
			"send_welcome_email": 0,
			"roles": [{"role": role}],
		}
	)
	return user.insert(ignore_permissions=True).name
