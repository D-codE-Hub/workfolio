import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import today

from workfolio.services.client_report import get_task_report
from workfolio.services.dates import refuse_future_date
from workfolio.services.deletion import refuse_delete_all
from workfolio.services.task_history import get_history, has_updates, record_reopening
from workfolio.services.text import clean_formatted_text


class WFTask(Document):
	def onload(self):
		self.set_onload("history", get_history(self.name))

	def validate(self):
		self.validate_from_to_dates("start_date", "due_date")
		self.validate_project_is_kept()
		self.set_completed_date()
		clean_formatted_text(self)

	def on_update(self):
		before = self.get_doc_before_save()
		if before and before.status == "Completed" and self.status != "Completed":
			record_reopening(self, before.completed_date, self.flags.reopen_reason)

	def on_trash(self):
		refuse_delete_all(self)

	def get_client_report(self) -> dict:
		"""For the WF Task Completion print format, which uses nothing else of the task (FC10)."""
		return get_task_report(self.name)

	def reopen(self, reason: str) -> None:
		if self.status != "Completed":
			frappe.throw(_("Only a completed task can be reopened. Reload the task to see its status."))
		if not reason.strip():
			frappe.throw(_("{0} is required to reopen a task.").format(frappe.bold(_("Reason"))))
		self.flags.reopen_reason = reason.strip()
		self.status = "In Progress"
		self.save()

	def validate_project_is_kept(self):
		"""Each update holds its task's project, so a documented task stays where it is (INV-6)."""
		if not self.is_new() and self.has_value_changed("project") and has_updates(self.name):
			frappe.throw(
				_("{0} cannot be changed, because this task has updates. Create a new task instead.").format(
					frappe.bold(_("Project"))
				)
			)

	def set_completed_date(self):
		"""The date is set exactly when the task is Completed (INV-4), so reopening clears it."""
		if self.status != "Completed":
			self.completed_date = None
			return
		self.completed_date = self.completed_date or today()
		refuse_future_date(self, "completed_date")
