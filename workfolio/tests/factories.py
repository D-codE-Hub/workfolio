"""Builds the records tests need (FC22). Nothing here commits, so everything is rolled back after the test class."""

import frappe
from frappe.model.document import Document


def make_client(client_name: str = "Test Client", **values) -> Document:
	return frappe.get_doc({"doctype": "WF Client", "client_name": client_name, **values}).insert()


def make_project(project_name: str = "Test Project", **values) -> Document:
	"""Makes a client too, unless one is given."""
	if "client" not in values:
		values["client"] = make_client().name
	return frappe.get_doc({"doctype": "WF Project", "project_name": project_name, **values}).insert()


def make_task(task_title: str = "Test Task", **values) -> Document:
	"""Makes a project too, unless one is given."""
	if "project" not in values:
		values["project"] = make_project().name
	return frappe.get_doc({"doctype": "WF Task", "task_title": task_title, **values}).insert()


def make_update(update_title: str = "Test Update", **values) -> Document:
	"""Makes a task too, unless one is given."""
	if "task" not in values:
		values["task"] = make_task().name
	values = {"work_summary": "Test summary", **values}
	return frappe.get_doc({"doctype": "WF Task Update", "update_title": update_title, **values}).insert()


def make_payment(amount: float = 1000, **values) -> Document:
	"""A draft. Makes a project too, unless one is given."""
	if "project" not in values:
		values["project"] = make_project().name
	values = {"payment_mode": "Cash", **values}
	return frappe.get_doc({"doctype": "WF Payment", "amount": amount, **values}).insert()


def amendment_of(payment: str) -> Document:
	"""The unsaved draft that Desk's Amend button opens."""
	draft = frappe.copy_doc(frappe.get_doc("WF Payment", payment))
	draft.update({"docstatus": 0, "amended_from": payment})
	return draft


def make_file(update: str, file_name: str = "wf-test.txt") -> Document:
	"""Attaches a private file to an update, as Desk's sidebar does."""
	return frappe.get_doc(
		{
			"doctype": "File",
			"file_name": file_name,
			"content": frappe.generate_hash(),
			"is_private": 1,
			"attached_to_doctype": "WF Task Update",
			"attached_to_name": update,
		}
	).insert()


def make_tasks(project: str, statuses: dict[str, int]) -> None:
	"""Makes many tasks at once, given how many of each status. Skips the controller, for speed."""
	rows = [
		(frappe.generate_hash(), f"{status} {number}", project, status)
		for status, count in statuses.items()
		for number in range(count)
	]
	if rows:
		frappe.db.bulk_insert("WF Task", ["name", "task_title", "project", "status"], rows)


def make_user(role: str) -> str:
	email = f"wf-test-{frappe.scrub(role)}@example.com"
	user = frappe.get_doc(
		{
			"doctype": "User",
			"email": email,
			"first_name": role,
			"send_welcome_email": 0,
			"roles": [{"role": role}],
		}
	)
	return user.insert(ignore_permissions=True).name
