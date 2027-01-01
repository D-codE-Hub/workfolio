import frappe

from workfolio.api.access import check_access, check_records


@frappe.whitelist(methods=["POST"])
def reopen(task: str, reason: str) -> dict:
	"""Puts a completed task back in progress and records the reason."""
	check_access()
	check_records("WF Task", [task])
	# Locked, so two people reopening at once leave one record of it.
	doc = frappe.get_doc("WF Task", task, for_update=True)
	doc.check_permission("write")
	doc.reopen(reason)
	return {"name": doc.name, "status": doc.status}
