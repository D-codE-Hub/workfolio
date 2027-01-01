import frappe
from frappe.api.v1 import update_doc
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, today

from workfolio.tests.factories import amendment_of, make_client, make_payment, make_project


class TestWFPayment(IntegrationTestCase):
	def test_client_comes_from_the_project(self):
		"""TM-Y1: the client comes from the project, whatever is sent."""
		project = make_project()
		payment = make_payment(project=project.name, client=make_client("Someone Else").name)
		self.assertRegex(payment.name, r"^WF-PAY-\d{5,}$")
		self.assertEqual(payment.client, project.client)

		payment.client = make_client("Someone Else").name
		payment.save()
		self.assertEqual(frappe.db.get_value("WF Payment", payment.name, "client"), project.client)

	def test_amount_must_be_above_zero(self):
		"""TM-Y2: zero and negative amounts are refused."""
		for amount in (0, -1, None):
			with self.subTest(amount=amount):
				with self.assertRaisesRegex(frappe.ValidationError, "Amount.*greater than zero"):
					make_payment(amount)

	def test_future_date_is_refused(self):
		"""TM-Y3: a future payment date is refused. Today is the default, and the past is allowed."""
		with self.assertRaisesRegex(frappe.ValidationError, "Payment Date.*future"):
			make_payment(payment_date=add_days(today(), 1))

		self.assertEqual(str(make_payment().payment_date), today())
		make_payment(payment_date=add_days(today(), -30))

	def test_submitted_payment_cannot_be_edited(self):
		"""TM-Y6: no field can be edited, by the controller or by the function behind REST's PUT."""
		payment = make_payment()
		payment.submit()
		changes = {
			"project": make_project().name,
			"client": make_client().name,
			"payment_date": add_days(today(), -1),
			"amount": 5,
			"payment_mode": "UPI",
			"transaction_reference": "changed",
			"notes": "changed",
		}
		for fieldname, value in changes.items():
			with self.subTest(fieldname=fieldname):
				doc = frappe.get_doc("WF Payment", payment.name)
				doc.set(fieldname, value)
				with self.assertRaises(frappe.UpdateAfterSubmitError):
					doc.save()
				with self.assertRaises(frappe.UpdateAfterSubmitError):
					rest_put(payment.name, {fieldname: value})

		self.assertEqual([f.fieldname for f in payment.meta.fields if f.allow_on_submit], [])

	def test_amending_keeps_the_original(self):
		"""TM-Y7: amending a cancelled payment creates a linked draft, and the original stays."""
		payment = make_payment(500)
		payment.submit()
		payment.cancel()

		amendment = amendment_of(payment.name)
		amendment.amount = 700
		amendment.insert()

		self.assertEqual((amendment.docstatus, amendment.amended_from), (0, payment.name))
		original = frappe.get_doc("WF Payment", payment.name)
		self.assertEqual((original.docstatus, original.amount), (2, 500))

	def test_only_a_draft_can_be_deleted(self):
		"""TM-Y8: a submitted or cancelled payment cannot be deleted. A draft can."""
		payment = make_payment()
		payment.submit()
		with self.assertRaisesRegex(frappe.ValidationError, "Submitted Record cannot be deleted"):
			frappe.delete_doc("WF Payment", payment.name)
		payment.cancel()
		with self.assertRaisesRegex(frappe.ValidationError, "Only a draft can be deleted"):
			frappe.delete_doc("WF Payment", payment.name)

		draft = make_payment()
		draft.delete()
		self.assertFalse(frappe.db.exists("WF Payment", draft.name))


class TestRepeatedReference(IntegrationTestCase):
	"""TM-Y10: a warning that never blocks."""

	def setUp(self):
		self.reference = f"wf-test-{frappe.generate_hash()}"
		self.first = make_payment(transaction_reference=self.reference)

	def test_a_repeat_warns_and_saves(self):
		"""TM-Y10: the warning names the other payment, which may be a draft or submitted."""
		self.assertEqual(warnings_of(lambda: make_payment(transaction_reference=f" {self.reference} ")), 1)
		self.assertIn(self.first.name, frappe.message_log[-1].message)

		self.first.submit()
		self.assertEqual(warnings_of(lambda: make_payment(transaction_reference=self.reference)), 1)

	def test_no_warning_without_a_repeat(self):
		"""TM-Y10: none for the payment itself, a cancelled payment or an empty reference."""
		self.assertEqual(warnings_of(self.first.save), 0)
		self.assertEqual(warnings_of(lambda: [make_payment(), make_payment(transaction_reference=" ")]), 0)

		self.first.submit()
		self.first.cancel()
		self.assertEqual(warnings_of(lambda: make_payment(transaction_reference=self.reference)), 0)


def warnings_of(action) -> int:
	frappe.clear_messages()
	action()
	return len([row for row in frappe.message_log if row.get("title") == "Repeated Reference"])


def rest_put(name: str, values: dict) -> None:
	form_dict = frappe.local.form_dict
	frappe.local.form_dict = frappe._dict(data=frappe.as_json(values))
	try:
		update_doc("WF Payment", name)
	finally:
		frappe.local.form_dict = form_dict
