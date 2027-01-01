import frappe

from workfolio.api.access import check_access, check_records
from workfolio.services import client_report


@frappe.whitelist()
def get_task_report(task: str) -> dict:
	"""What the client may see of a task. The same data as the WF Task Completion print format."""
	check_access()
	check_records("WF Task", [task])
	return client_report.get_task_report(task)
