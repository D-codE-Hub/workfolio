import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import escape_html, flt, get_link_to_form

from workfolio.services.dates import refuse_future_date
from workfolio.services.deletion import refuse_delete_all
from workfolio.services.payments import payments_with_reference


class WFPayment(Document):
	def validate(self):
		self.set_client()
		self.validate_amount()
		refuse_future_date(self, "payment_date")
		self.warn_about_repeated_reference()

	def on_trash(self):
		self.refuse_deleting_cancelled()
		refuse_delete_all(self)

	def set_client(self):
		"""Whatever was sent is replaced (INV-7)."""
		if self.project:
			self.client = frappe.db.get_value("WF Project", self.project, "client")

	def validate_amount(self):
		if flt(self.amount, self.precision("amount")) <= 0:
			frappe.throw(_("{0} must be greater than zero.").format(frappe.bold(_("Amount"))))

	def warn_about_repeated_reference(self):
		"""Only a warning, because one transfer may cover two projects (PD-28)."""
		self.transaction_reference = (self.transaction_reference or "").strip()
		if not self.transaction_reference:
			return
		payments = payments_with_reference(self.transaction_reference, other_than=self.name)
		if payments:
			frappe.msgprint(
				_("{0} {1} is already used on {2}. Check that this payment is not entered twice.").format(
					_("Transaction Reference"),
					frappe.bold(escape_html(self.transaction_reference)),
					", ".join(get_link_to_form("WF Payment", name) for name in payments),
				),
				title=_("Repeated Reference"),
				indicator="orange",
			)

	def refuse_deleting_cancelled(self):
		"""Frappe refuses a submitted record itself, but would delete a cancelled one (PD-18)."""
		if self.docstatus.is_cancelled():
			frappe.throw(
				_("Payment {0} is cancelled and stays in the history. Only a draft can be deleted.").format(
					frappe.bold(self.name)
				)
			)
