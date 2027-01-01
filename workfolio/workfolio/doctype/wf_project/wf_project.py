import frappe
from frappe import _
from frappe.model.document import Document

from workfolio.services.client_report import get_project_report
from workfolio.services.deletion import refuse_delete_all
from workfolio.services.payments import get_payments, has_payments
from workfolio.services.summary import get_summaries
from workfolio.services.text import clean_formatted_text


class WFProject(Document):
	def onload(self):
		"""Desk checks that the user may read the project before it calls this."""
		self.set_onload("summary", get_summaries([self.name])[self.name])
		self.set_onload("payments", get_payments(self.name))

	def validate(self):
		self.validate_client_is_kept()
		self.validate_client_is_active()
		self.validate_from_to_dates("start_date", "expected_end_date")
		clean_formatted_text(self)

	def on_trash(self):
		refuse_delete_all(self)

	def get_client_report(self) -> dict:
		"""For the WF Project Progress print format, which uses nothing else of the project (FC10)."""
		return get_project_report(self.name)

	def validate_client_is_kept(self):
		"""Each payment holds its project's client, so a paid project stays with that client (INV-7)."""
		if not self.is_new() and self.has_value_changed("client") and has_payments(self.name):
			frappe.throw(
				_(
					"{0} cannot be changed, because this project has payments. Create a new project instead."
				).format(frappe.bold(_("Client")))
			)

	def validate_client_is_active(self):
		"""Only a newly chosen client is checked, so projects of a deactivated client stay editable (INV-1)."""
		if not self.client or not self.has_value_changed("client"):
			return
		client = frappe.db.get_value("WF Client", self.client, ["client_name", "status"], as_dict=True)
		if client.status != "Active":
			frappe.throw(
				_("Client {0} is inactive. Choose an active client, or make this one active first.").format(
					frappe.bold(frappe.utils.escape_html(client.client_name))
				)
			)
