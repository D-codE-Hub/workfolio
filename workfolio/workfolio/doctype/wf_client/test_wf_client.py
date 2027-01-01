import frappe
from frappe.desk.search import search_link
from frappe.tests import IntegrationTestCase

from workfolio.tests.factories import make_client


class TestWFClient(IntegrationTestCase):
	def test_a_name_is_enough(self):
		"""TM-C1: a client is created with a name only, is Active, and gets a WF-CLI- number."""
		client = make_client("Asha Traders")

		self.assertEqual(client.status, "Active")
		self.assertRegex(client.name, r"^WF-CLI-\d{4,}$")

	def test_a_name_is_required(self):
		"""Slice 1.1: the one thing a client cannot be created without."""
		with self.assertRaises(frappe.MandatoryError):
			make_client("")

	def test_bad_email_is_refused(self):
		"""TM-C2: a badly formed email is refused."""
		with self.assertRaises(frappe.InvalidEmailAddressError):
			make_client(email="not-an-email")

	def test_two_clients_may_share_a_name(self):
		"""TM-C3: two clients with the same name can exist."""
		self.assertNotEqual(make_client("Same Name").name, make_client("Same Name").name)

	def test_found_by_name_company_email_and_phone(self):
		"""Slice 1.1: each of the four finds the client."""
		client = make_client(
			"Zyxname", company_name="Zyxcompany", email="zyxmail@example.com", phone="+91 9000012345"
		)

		for text in ("Zyxname", "Zyxcompany", "zyxmail", "9000012345"):
			with self.subTest(text=text):
				found = [row["value"] for row in search_link("WF Client", text)]
				self.assertEqual(found, [client.name])
