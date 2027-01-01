"""One project with everything around it, for its overview page."""

import frappe

from workfolio.services.dashboard import LIST_LENGTH, get_recent_updates
from workfolio.services.payments import get_payments
from workfolio.services.summary import get_summaries


def get_overview(project: str) -> dict:
	"""The lists hold the latest records only. Pass only a project the user may read (FC11)."""
	return {
		"project": get_details(project),
		"summary": get_summaries([project])[project],
		"recent_tasks": get_recent_tasks(project),
		"recent_updates": get_recent_updates(project),
		"recent_payments": get_payments(project, limit=LIST_LENGTH),
	}


def get_details(project: str) -> dict:
	[details] = frappe.get_list(
		"WF Project",
		filters={"name": project},
		fields=[
			"name",
			"project_name",
			"client",
			"client.client_name as client_name",
			"status",
			"start_date",
			"expected_end_date",
			"project_cost",
			"description",
		],
	)
	return details


def get_recent_tasks(project: str) -> list[dict]:
	"""The tasks changed last, in any status."""
	return frappe.get_list(
		"WF Task",
		filters={"project": project},
		fields=["name", "task_title", "status", "priority", "due_date"],
		order_by="modified desc",
		limit=LIST_LENGTH,
	)
