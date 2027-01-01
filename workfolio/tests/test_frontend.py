"""The page at /workfolio and the first thing it loads."""

import frappe
from frappe.tests import IntegrationTestCase
from frappe.utils import set_request
from frappe.website.path_resolver import resolve_path

from workfolio.api.session import get_boot
from workfolio.services.permissions import MANAGER, RECORDS, ROLES, USER
from workfolio.tests.factories import make_user
from workfolio.www import workfolio as page


class TestPage(IntegrationTestCase):
	def tearDown(self):
		frappe.local.request = None

	def test_every_address_below_it_opens_the_frontend(self):
		"""Slice 6.2: reloading a screen must not give Frappe's own "not found" page."""
		for path in ("workfolio", "workfolio/clients", "workfolio/projects/WF-PRJ-0001"):
			with self.subTest(path=path):
				set_request(path=f"/{path}")
				self.assertEqual(resolve_path(path), "workfolio")

	def test_a_guest_signs_in_and_returns_to_the_same_page(self):
		"""TM-F1"""
		login = self.login_url_for("/workfolio/clients", "status=Active&q=a%20b")
		self.assertEqual(login, "/login?redirect-to=%2Fworkfolio%2Fclients%3Fstatus%3DActive%26q%3Da%2520b")
		self.assertEqual(self.login_url_for("/workfolio", ""), "/login?redirect-to=%2Fworkfolio")

	def test_a_user_gets_the_page(self):
		with self.set_user(make_user(USER)):
			context = frappe._dict()
			page.get_context(context)
		self.assertEqual(list(context.boot), ["csrf_token"])

	def login_url_for(self, path: str, query: str) -> str:
		set_request(path=path, query_string=query)
		with self.set_user("Guest"), self.assertRaises(frappe.Redirect):
			page.get_context(frappe._dict())
		return frappe.local.flags.redirect_location


class TestBoot(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.users = {role: make_user(role) for role in ROLES}

	def test_has_the_documented_fields(self):
		"""TM-A4"""
		user = self.users[USER]
		with self.set_user(user):
			boot = get_boot()
		self.assertEqual(
			set(boot),
			{"user", "permissions", "currency", "number_format", "date_format", "csrf_token"},
		)
		self.assertEqual(set(boot["user"]), {"name", "full_name", "image"})
		self.assertEqual(boot["user"]["name"], user)
		self.assertEqual(set(boot["permissions"]), set(RECORDS))

	def test_permissions_are_those_of_the_role(self):
		"""TM-F4, PD-5: the two roles differ in deleting, and only payments are submitted."""
		for role, may_delete in ((MANAGER, True), (USER, False)):
			with self.subTest(role=role), self.set_user(self.users[role]):
				permissions = get_boot()["permissions"]
				for doctype, allowed in permissions.items():
					is_payment = doctype == "WF Payment"
					self.assertEqual(
						allowed,
						{
							"read": True,
							"create": True,
							"write": True,
							"delete": may_delete,
							"submit": is_payment,
							"cancel": is_payment,
							"amend": is_payment,
						},
					)
