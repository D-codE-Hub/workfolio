from frappe.model.document import Document

from workfolio.services.deletion import refuse_delete_all


class WFClient(Document):
	def on_trash(self):
		refuse_delete_all(self)
