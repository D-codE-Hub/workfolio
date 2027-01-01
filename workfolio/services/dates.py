import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import getdate, today


def refuse_future_date(doc: Document, fieldname: str) -> None:
	if doc.get(fieldname) and getdate(doc.get(fieldname)) > getdate(today()):
		frappe.throw(_("{0} cannot be in the future.").format(frappe.bold(_(doc.meta.get_label(fieldname)))))
