"""The dated work history of a task, made of its WF Task Updates."""

import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import escape_html, formatdate, today


def get_history(task: str) -> list[dict]:
	"""Every update the user may read, newest first."""
	return frappe.get_list(
		"WF Task Update",
		filters={"task": task},
		fields=["name", "update_date", "update_title", "client_visible"],
		order_by="update_date desc, creation desc",
		limit=0,
	)


def has_updates(task: str) -> bool:
	return bool(frappe.db.exists("WF Task Update", {"task": task}))


def record_reopening(task: Document, completed_date: str, reason: str | None) -> None:
	"""Adds the internal update that says when the task had been completed and why it was reopened (PD-7)."""
	summary = [
		_("The task was completed on {0}. Its status is now {1}.").format(
			formatdate(completed_date), _(task.status)
		),
		_("Reason: {0}").format(reason) if reason else _("The status was changed without a reason."),
	]
	update = frappe.get_doc(
		{
			"doctype": "WF Task Update",
			"task": task.name,
			"update_date": today(),
			"update_title": _("Task reopened"),
			"work_summary": "".join(f"<p>{escape_html(line)}</p>" for line in summary),
			"client_visible": 0,
		}
	)
	# Part of a task save that was already allowed, so it needs no permission of its own.
	update.insert(ignore_permissions=True)
