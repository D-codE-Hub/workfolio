"""The only source of client-facing data (FC10). Every field is named here, and none of them is internal (INV-9)."""

from collections import defaultdict

import frappe


def get_task_report(task: str) -> dict:
	"""The task, its project and client, and its client-visible updates, oldest first.
	Permissions are not checked here. Pass only a task the user may read (FC11)."""
	task_row = read("WF Task", task, ["name", "task_title", "status", "completed_date", "project"])
	project = read("WF Project", task_row.pop("project"), ["project_name", "client"])
	client = read("WF Client", project.pop("client"), ["client_name", "company_name"])
	return {"client": client, "project": project, "task": task_row, "updates": visible_updates(task)}


def read(doctype: str, name: str, fields: list[str]) -> dict:
	return frappe.db.get_value(doctype, name, fields, as_dict=True)


def visible_updates(task: str) -> list[dict]:
	updates = frappe.get_all(
		"WF Task Update",
		filters={"task": task, "client_visible": 1},
		fields=["name", "update_date", "update_title", "work_summary"],
		order_by="update_date asc, creation asc",
	)
	names = [update.name for update in updates]
	steps, attachments = steps_of(names), attachments_of(names)
	return [
		{
			"update_date": update.update_date,
			"update_title": update.update_title,
			"work_summary": update.work_summary,
			"steps": steps[update.name],
			"attachments": attachments[update.name],
		}
		for update in updates
	]


def steps_of(updates: list[str]) -> dict[str, list[str]]:
	"""Step descriptions in order, by update."""
	rows = frappe.get_all(
		"WF Task Update Step",
		filters={"parenttype": "WF Task Update", "parent": ["in", updates]},
		fields=["parent", "description"],
		order_by="idx asc",
	)
	return group(rows, "parent", "description")


def attachments_of(updates: list[str]) -> dict[str, list[str]]:
	"""File names, by update (PD-13). Images placed inside a text field are left out, because one may be in
	the technical notes. WF Task Update marks them with the name of their field."""
	rows = frappe.get_all(
		"File",
		filters={
			"attached_to_doctype": "WF Task Update",
			"attached_to_name": ["in", updates],
			"attached_to_field": ["is", "not set"],
		},
		fields=["attached_to_name", "file_name"],
		order_by="creation asc",
	)
	return group(rows, "attached_to_name", "file_name")


def group(rows: list[dict], key: str, value: str) -> dict[str, list[str]]:
	groups = defaultdict(list)
	for row in rows:
		groups[row[key]].append(row[value])
	return groups
