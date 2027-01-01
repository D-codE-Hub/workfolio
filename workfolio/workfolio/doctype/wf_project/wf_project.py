import frappe
from frappe import _
from frappe.model.document import Document

from workfolio.services.deletion import refuse_delete_all


class WFProject(Document):
	def validate(self):
		self.validate_client_is_active()
		self.validate_from_to_dates("start_date", "expected_end_date")

	def on_trash(self):
		refuse_delete_all(self)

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
