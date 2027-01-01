import frappe
from frappe.exceptions import InvalidDates, LinkExistsError, MandatoryError, NonNegativeError
from frappe.tests import IntegrationTestCase

from workfolio.tests.factories import make_client, make_payment, make_project, make_task


class TestWFProject(IntegrationTestCase):
	def test_needs_a_name_and_an_existing_client(self):
		"""TM-P1: a project needs a name and an existing client."""
		project = make_project()
		self.assertRegex(project.name, r"^WF-PRJ-\d{4,}$")
		self.assertEqual((project.status, project.project_cost), ("Not Started", 0))

		with self.assertRaises(MandatoryError):
			make_project("")
		with self.assertRaises(MandatoryError):
			make_project(client="")
		with self.assertRaises(frappe.LinkValidationError):
			make_project(client="WF-CLI-none")

	def test_inactive_client_is_refused(self):
		"""TM-P2: refused on a new project, and when changing a project's client."""
		inactive = make_client("Closed Shop", status="Inactive").name
		with self.assertRaisesRegex(frappe.ValidationError, "Closed Shop.*inactive"):
			make_project(client=inactive)

		project = make_project()
		project.client = inactive
		with self.assertRaisesRegex(frappe.ValidationError, "Closed Shop.*inactive"):
			project.save()

	def test_project_of_a_deactivated_client_can_be_saved(self):
		"""TM-P3: a project whose client became inactive later can still be saved."""
		client = make_client()
		project = make_project(client=client.name)
		client.status = "Inactive"
		client.save()

		project = frappe.get_doc("WF Project", project.name)
		project.status = "In Progress"
		project.save()

		self.assertEqual(frappe.db.get_value("WF Project", project.name, "status"), "In Progress")

	def test_negative_cost_is_refused(self):
		"""TM-P4: a negative cost is refused. Zero is allowed."""
		with self.assertRaises(NonNegativeError):
			make_project(project_cost=-1)
		self.assertEqual(make_project(project_cost=0).project_cost, 0)

	def test_end_before_start_is_refused(self):
		"""TM-P5: the message names the field. Equal dates, or only one date, are allowed."""
		with self.assertRaisesRegex(InvalidDates, "Expected End Date"):
			make_project(start_date="2027-01-02", expected_end_date="2027-01-01")

		make_project(start_date="2027-01-01", expected_end_date="2027-01-01")
		make_project(start_date="2027-01-01")
		make_project(expected_end_date="2027-01-01")

	def test_client_with_a_project_cannot_be_deleted(self):
		"""TM-C4: a client with a project cannot be deleted, and the message names it. One without can."""
		project = make_project()
		with self.assertRaisesRegex(LinkExistsError, project.name):
			frappe.delete_doc("WF Client", project.client)

		free = make_client()
		free.delete()
		self.assertFalse(frappe.db.exists("WF Client", free.name))

	def test_project_with_a_task_cannot_be_deleted(self):
		"""TM-P6: a project with a task cannot be deleted, and the message names the task."""
		task = make_task()
		with self.assertRaisesRegex(LinkExistsError, task.name):
			frappe.delete_doc("WF Project", task.project)

	def test_project_with_a_payment_cannot_be_deleted(self):
		"""TM-P7: refused for a draft, a submitted and a cancelled payment, and the message names it."""
		payment = make_payment()
		for change in (None, payment.submit, payment.cancel):
			if change:
				change()
			with self.subTest(docstatus=payment.docstatus):
				with self.assertRaisesRegex(LinkExistsError, payment.name):
					frappe.delete_doc("WF Project", payment.project)

	def test_client_is_kept_after_the_first_payment(self):
		"""TM-P8: the client can change before the first payment and not after, whatever its status."""
		project = make_project()
		project.client = make_client("Second Client").name
		project.save()

		payment = make_payment(project=project.name)
		for change in (None, payment.submit, payment.cancel):
			if change:
				change()
			with self.subTest(docstatus=payment.docstatus):
				project = frappe.get_doc("WF Project", project.name)
				project.client = make_client("Third Client").name
				with self.assertRaisesRegex(frappe.ValidationError, "Client.*has payments"):
					project.save()

		project = frappe.get_doc("WF Project", project.name)
		project.status = "Completed"
		project.save()
