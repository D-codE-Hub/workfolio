import frappe
from frappe.tests.utils import FrappeTestCase

from workfolio.tests.factories import make_client, make_project


class TestDeletingTogether(FrappeTestCase):
	"""TM-X6: one request cannot delete a record together with what links to it."""

	def setUp(self):
		self.client = make_client()
		self.projects = [make_project(client=self.client.name) for _ in range(2)]

	def test_a_record_with_links_is_refused(self):
		"""TM-X6: by Frappe itself."""
		with self.assertRaises(frappe.LinkExistsError):
			self.client.delete()

	def test_deleting_the_links_first_is_refused(self):
		"""TM-X6: Frappe's own check finds no link any more."""
		for project in self.projects:
			project.delete()
		with self.assertRaisesRegex(frappe.LinkExistsError, "one by one"):
			self.client.delete()

	def test_one_by_one_still_works(self):
		"""TM-X6: once the projects are gone in earlier transactions, the client can be deleted."""
		for project in self.projects:
			project.delete()
		# Stands in for the commit at the end of each request, as tests never commit (FC22).
		frappe.db.after_commit.run()

		self.client.delete()
		self.assertFalse(frappe.db.exists("WF Client", self.client.name))
