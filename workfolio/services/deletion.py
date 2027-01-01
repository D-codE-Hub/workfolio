"""Keeps INV-3 true in Desk. Every Workfolio DocType that links to another calls this from `on_trash`,
and so does every DocType that is linked to."""

import frappe
from frappe import _
from frappe.model.document import Document

PREFIX = "WF "


def refuse_delete_all(doc: Document) -> None:
	"""Desk's Delete All removes the linked records first, so Frappe's own link check then finds nothing.
	It does so in one transaction. A record is refused when a record that linked to it was deleted in the
	same transaction, and the error undoes the whole deletion."""
	for (doctype, name), target in links_deleted():
		if target == (doc.doctype, doc.name):
			frappe.throw(
				_(
					"{0} {1} cannot be deleted together with {2} {3}. Delete the linked records one by one first."
				).format(_(doc.doctype), frappe.bold(doc.name), _(doctype), frappe.bold(name)),
				frappe.LinkExistsError,
			)
	remember_links(doc)


def remember_links(doc: Document) -> None:
	"""Each link is forgotten when the transaction ends. Delete All may also undo and retry one record,
	so a rollback forgets that record's links only."""
	for field in doc.meta.get_link_fields():
		if doc.get(field.fieldname) and field.options.startswith(PREFIX):
			link = ((doc.doctype, doc.name), (field.options, doc.get(field.fieldname)))
			links_deleted().add(link)
			for transaction_end in (frappe.db.after_commit, frappe.db.after_rollback):
				transaction_end.add(lambda link=link: links_deleted().discard(link))


def links_deleted() -> set[tuple]:
	"""Pairs of (deleted record, record it linked to) in this transaction."""
	if not hasattr(frappe.local, "workfolio_links_deleted"):
		frappe.local.workfolio_links_deleted = set()
	return frappe.local.workfolio_links_deleted
