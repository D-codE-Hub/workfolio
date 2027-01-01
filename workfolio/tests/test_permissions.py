"""Who may do what (domain model §7). Each phase adds its DocTypes to the table."""

import frappe
from frappe.api.v1 import delete_doc
from frappe.tests import IntegrationTestCase

from workfolio.services.permissions import MANAGER, ROLES, USER
from workfolio.tests.factories import make_client, make_project, make_task, make_user

OUTSIDER = "Desk User"
ACTIONS = ("create", "read", "write", "delete")
EDIT = {"create", "read", "write"}
ALLOWED = {
	"WF Client": {MANAGER: {*EDIT, "delete"}, USER: EDIT, OUTSIDER: set()},
	"WF Project": {MANAGER: {*EDIT, "delete"}, USER: EDIT, OUTSIDER: set()},
	"WF Task": {MANAGER: {*EDIT, "delete"}, USER: EDIT, OUTSIDER: set()},
}
FACTORIES = {"WF Client": make_client, "WF Project": make_project, "WF Task": make_task}


class TestPermissions(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		# Once for the class, because Frappe rolls back after the class and not after each test.
		cls.users = {role: make_user(role) for role in (*ROLES, OUTSIDER)}

	def test_every_role_doctype_and_action(self):
		"""TM-X1: the table above is exactly what the server allows."""
		for doctype, roles in ALLOWED.items():
			record = FACTORIES[doctype]()
			for role, allowed in roles.items():
				with self.subTest(doctype=doctype, role=role), self.set_user(self.users[role]):
					granted = {action for action in ACTIONS if frappe.has_permission(doctype, action, record)}
					self.assertEqual(granted, allowed)

	def test_both_roles_create_and_edit(self):
		"""TM-X1: the same, by really saving records."""
		for role in ROLES:
			with self.subTest(role=role), self.set_user(self.users[role]):
				project = make_project()
				project.status = "On Hold"
				project.save()

	def test_both_roles_see_the_project_cost(self):
		"""TM-X3: money is not hidden from either role."""
		project = make_project(project_cost=100000)
		for role in ROLES:
			with self.subTest(role=role), self.set_user(self.users[role]):
				rows = frappe.get_list("WF Project", {"name": project.name}, ["project_cost"])
				self.assertEqual([row.project_cost for row in rows], [100000])

	def test_only_the_manager_deletes(self):
		"""TM-X5: the function behind REST's DELETE refuses a WF User."""
		for doctype, factory in FACTORIES.items():
			name = factory().name
			with self.subTest(doctype=doctype):
				with self.set_user(self.users[USER]), self.assertRaises(frappe.PermissionError):
					delete_doc(doctype, name)
				with self.set_user(self.users[MANAGER]):
					delete_doc(doctype, name)
				self.assertFalse(frappe.db.exists(doctype, name))
