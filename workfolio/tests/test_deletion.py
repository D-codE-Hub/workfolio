import frappe
from frappe.desk.form.linked_with import (
	delete_all_linked_docs,
	get_linked_docs_to_delete,
	process_linked_docs_in_background,
)
from frappe.tests import IntegrationTestCase

from workfolio.tests.factories import make_client, make_project


class TestDeleteAll(IntegrationTestCase):
	"""TM-X6: Desk's Delete All is refused, and nothing is deleted."""

	def setUp(self):
		self.client = make_client()
		self.projects = [make_project(client=self.client.name) for _ in range(2)]

	def test_the_button_is_refused(self):
		"""TM-X6: the call behind the button, with the list Desk sends."""
		linked = get_linked_docs_to_delete("WF Client", self.client.name)["docs"]
		self.assertEqual(len(linked), 2)

		with self.assertRaisesRegex(frappe.LinkExistsError, "one by one"):
			delete_all_linked_docs(linked, "WF Client", self.client.name)

	def test_the_background_job_deletes_nothing(self):
		"""TM-X6: a long list goes to a job, which undoes its own work when refused."""
		process_linked_docs_in_background([], "delete", ("WF Client", self.client.name), discover=True)

		self.assertTrue(frappe.db.exists("WF Client", self.client.name))
		for project in self.projects:
			self.assertTrue(frappe.db.exists("WF Project", project.name))

	def test_one_by_one_still_works(self):
		"""TM-X6: once the projects are gone in earlier transactions, the client can be deleted."""
		for project in self.projects:
			project.delete()
		# Stands in for the commit at the end of each request, as tests never commit (FC22).
		frappe.db.after_commit.run()

		self.client.delete()
		self.assertFalse(frappe.db.exists("WF Client", self.client.name))
