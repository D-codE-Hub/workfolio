"""Who may do what (domain model §7). Each phase adds its DocTypes to the table."""

from functools import partial

import frappe
from frappe.api.v1 import delete_doc
from frappe.client import cancel, delete, get, get_count, get_list, insert, set_value, submit
from frappe.desk.form.load import run_onload
from frappe.desk.search import search_link
from frappe.tests import IntegrationTestCase
from frappe.utils.print_format import download_pdf

from workfolio.services.permissions import MANAGER, ROLES, USER
from workfolio.tests.factories import (
	amendment_of,
	make_client,
	make_file,
	make_payment,
	make_project,
	make_task,
	make_update,
	make_user,
)

OUTSIDER = "Desk User"
ACTIONS = ("create", "read", "write", "delete", "submit", "cancel", "amend")
EDIT = {"create", "read", "write"}
SUBMIT = {*EDIT, "submit", "cancel", "amend"}
ALLOWED = {
	"WF Client": {MANAGER: {*EDIT, "delete"}, USER: EDIT, OUTSIDER: set()},
	"WF Project": {MANAGER: {*EDIT, "delete"}, USER: EDIT, OUTSIDER: set()},
	"WF Task": {MANAGER: {*EDIT, "delete"}, USER: EDIT, OUTSIDER: set()},
	"WF Task Update": {MANAGER: {*EDIT, "delete"}, USER: EDIT, OUTSIDER: set()},
	"WF Payment": {MANAGER: {*SUBMIT, "delete"}, USER: SUBMIT, OUTSIDER: set()},
}
FACTORIES = {
	"WF Client": make_client,
	"WF Project": make_project,
	"WF Task": make_task,
	"WF Task Update": make_update,
	"WF Payment": make_payment,
}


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

	def test_nobody_prints_or_emails_an_update(self):
		"""TM-X1: clients get the report, which filters updates. An email would carry a print of the record."""
		update = make_update()
		for role in ROLES:
			for action in ("print", "email"):
				with self.subTest(role=role, action=action), self.set_user(self.users[role]):
					self.assertFalse(frappe.has_permission("WF Task Update", action, update))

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

	def test_both_roles_see_the_payment_position(self):
		"""TM-X3: the project form gives both roles the money figures and the payments."""
		project = make_project(project_cost=100)
		payment = make_payment(40, project=project.name)
		payment.submit()
		for role in ROLES:
			with self.subTest(role=role), self.set_user(self.users[role]):
				doc = frappe.get_doc("WF Project", project.name)
				run_onload(doc)
				summary = doc.get_onload("summary")
				self.assertEqual((summary["received"], summary["outstanding"]), (40, 60))
				self.assertEqual([row.name for row in doc.get_onload("payments")], [payment.name])

	def test_both_roles_submit_cancel_and_amend(self):
		"""TM-X4: by the functions REST calls."""
		for role in ROLES:
			with self.subTest(role=role), self.set_user(self.users[role]):
				payment = submit(make_payment().as_dict())
				self.assertEqual(payment.docstatus, 1)
				self.assertEqual(cancel("WF Payment", payment.name).docstatus, 2)

				amendment = insert(amendment_of(payment.name).as_dict())
				self.assertEqual(amendment.amended_from, payment.name)
				self.assertEqual(submit(amendment).docstatus, 1)

	def test_others_are_refused_every_standard_method(self):
		"""TM-X2: by the functions the frontend calls, with the exact number of each record."""
		update = make_update(steps=[{"description": "Secret step"}])
		file = make_file(update.name)
		records = {"WF Task Update": update.name, "WF Task": update.task, "WF Project": update.project}
		records["WF Client"] = frappe.db.get_value("WF Project", update.project, "client")
		records["WF Payment"] = make_payment(project=update.project).name
		payment = frappe.get_doc("WF Payment", records["WF Payment"]).as_dict()
		calls = {
			"file": lambda: delete("File", file.name),
			"submit": lambda: submit(payment),
			"cancel": lambda: cancel("WF Payment", payment.name),
			"steps": lambda: get_list("WF Task Update Step", parent="WF Task Update"),
			"task pdf": lambda: download_pdf("WF Task", update.task, "WF Task Completion"),
			"project pdf": lambda: download_pdf("WF Project", update.project, "WF Project Progress"),
		}
		for doctype, name in records.items():
			copy = frappe.copy_doc(frappe.get_doc(doctype, name)).as_dict()
			calls |= {
				f"list {doctype}": partial(get_list, doctype),
				f"count {doctype}": partial(get_count, doctype),
				f"search {doctype}": partial(search_link, doctype, ""),
				f"read {doctype}": partial(get, doctype, name),
				f"create {doctype}": partial(insert, copy),
				f"update {doctype}": partial(set_value, doctype, name, {"notes": "Changed"}),
				f"delete {doctype}": partial(delete, doctype, name),
			}
		for user in ("Guest", self.users[OUTSIDER]):
			for name, call in calls.items():
				with self.subTest(user=user, call=name), self.set_user(user):
					with self.assertRaises(frappe.PermissionError):
						call()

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
