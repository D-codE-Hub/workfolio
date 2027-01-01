"""Install hooks. Everything here is safe to run again, because `after_migrate` runs on every migrate."""

import frappe

from workfolio.services.permissions import ROLES
from workfolio.setup.dashboard_block import sync_dashboard_block


def after_install() -> None:
	create_roles()
	sync_dashboard_block()


def after_migrate() -> None:
	create_roles()
	sync_dashboard_block()


def create_roles() -> None:
	"""Adds the missing roles only, so a site's own changes to a role are kept."""
	for role in ROLES:
		if not frappe.db.exists("Role", role):
			frappe.get_doc({"doctype": "Role", "role_name": role, "desk_access": 1}).insert(
				ignore_permissions=True
			)
