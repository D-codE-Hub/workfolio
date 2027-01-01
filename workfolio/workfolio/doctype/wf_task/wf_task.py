import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import getdate, today

from workfolio.services.deletion import refuse_delete_all


class WFTask(Document):
	def validate(self):
		self.validate_from_to_dates("start_date", "due_date")
		self.set_completed_date()

	def on_trash(self):
		refuse_delete_all(self)

	def set_completed_date(self):
		"""The date is set exactly when the task is Completed (INV-4), so reopening clears it."""
		if self.status != "Completed":
			self.completed_date = None
			return
		self.completed_date = self.completed_date or today()
		if getdate(self.completed_date) > getdate(today()):
			frappe.throw(_("{0} cannot be in the future.").format(frappe.bold(_("Completed Date"))))
