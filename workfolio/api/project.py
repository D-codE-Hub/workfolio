import json

import frappe
from frappe import _

from workfolio.api.access import check_access, check_records
from workfolio.services import project as project_service
from workfolio.services import summary


@frappe.whitelist()
def get_overview(project: str) -> dict:
	"""The project, its figures, and its latest tasks, updates and payments."""
	check_access()
	check_records("WF Project", [project])
	return project_service.get_overview(project)


@frappe.whitelist()
def get_summaries(projects: list[str] | str) -> dict[str, dict]:
	"""The figures of each project, by name. One call serves a whole page of a list."""
	check_access()
	names = parse_names(projects)
	check_records("WF Project", names)
	return summary.get_summaries(names)


def parse_names(names: list[str] | str) -> list[str]:
	"""Desk and a GET request send a list as JSON text."""
	if isinstance(names, str):
		try:
			names = json.loads(names)
		except ValueError:
			names = None
	if not isinstance(names, list) or not all(isinstance(name, str) for name in names):
		frappe.throw(_("{0} must be a list of project numbers.").format(frappe.bold("projects")))
	return names
