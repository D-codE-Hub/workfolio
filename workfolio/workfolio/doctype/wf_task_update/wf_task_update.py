import re

import frappe
from frappe import _
from frappe.model.document import Document

from workfolio.services.dates import refuse_future_date
from workfolio.services.deletion import refuse_delete_all
from workfolio.services.text import clean_formatted_text


class WFTaskUpdate(Document):
	def validate(self):
		self.set_project()
		refuse_future_date(self, "update_date")
		clean_formatted_text(self)

	def on_update(self):
		self.mark_images_in_text()

	def on_trash(self):
		refuse_delete_all(self)

	def set_project(self):
		"""The project always comes from the task. Another one is refused, not replaced (INV-6)."""
		if not self.task:
			return
		project = frappe.db.get_value("WF Task", self.task, "project")
		if self.project and self.project != project:
			frappe.throw(
				_("{0} must be {1}, the project of the task. Leave it empty to have it filled in.").format(
					frappe.bold(_("Project")), frappe.bold(project)
				)
			)
		self.project = project

	def mark_images_in_text(self):
		"""Frappe stores an image placed in a text field as one more attachment. Each is marked with its field,
		so the client report does not list an image of the technical notes, even after it is removed from them."""
		for fieldname in ("work_summary", "technical_notes"):
			files = re.findall(r"[?&;]fid=(\w+)", self.get(fieldname) or "")
			if files:
				frappe.db.set_value(
					"File",
					{
						"name": ["in", files],
						"attached_to_doctype": self.doctype,
						"attached_to_name": self.name,
					},
					"attached_to_field",
					fieldname,
				)
