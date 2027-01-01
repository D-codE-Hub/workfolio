import frappe
from frappe.apps import get_apps
from frappe.desk.desktop import get_workspaces
from frappe.tests import IntegrationTestCase

from workfolio import hooks
from workfolio.services.permissions import ROLES


class TestRoles(IntegrationTestCase):
	def test_install_creates_both_roles(self):
		"""TM-S7: both roles exist after installing, before any migrate."""
		for role in ROLES:
			frappe.db.delete("Role", {"name": role})

		frappe.get_attr(hooks.after_install)()

		for role in ROLES:
			self.assertEqual(frappe.db.get_value("Role", role, "desk_access"), 1)

	def test_migrate_keeps_changes_made_on_the_site(self):
		"""TM-S7: a migrate never overwrites a role the site has changed (FC6)."""
		frappe.db.set_value("Role", ROLES[0], "desk_access", 0)

		frappe.get_attr(hooks.after_migrate)()

		self.assertEqual(frappe.db.get_value("Role", ROLES[0], "desk_access"), 0)


class TestWorkspaceAccess(IntegrationTestCase):
	"""Slice 0.4: only a user with a WF role sees the workspace and the app entry."""

	def test_each_wf_role_sees_workfolio(self):
		for role in ROLES:
			with self.subTest(role=role), self.set_user(make_user(role)):
				self.assertTrue(sees_workspace())
				self.assertTrue(sees_app_entry())

	def test_a_user_without_a_wf_role_does_not(self):
		with self.set_user(make_user("Desk User")):
			self.assertFalse(sees_workspace())
			self.assertFalse(sees_app_entry())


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


def sees_workspace() -> bool:
	forget_request()
	return "Workfolio" in [page["name"] for page in get_workspaces()["pages"]]


def sees_app_entry() -> bool:
	forget_request()
	return "workfolio" in [app["name"] for app in get_apps()]


def forget_request() -> None:
	"""Both answers are cached for one request, and a whole test run is one request."""
	frappe.local.request_cache.clear()
