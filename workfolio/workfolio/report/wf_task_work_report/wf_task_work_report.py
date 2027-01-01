import re

from frappe import _

from workfolio.services.client_report import get_work_report
from workfolio.services.reports import client_column, column, project_column, record_column


def execute(filters: dict) -> tuple[list[dict], list[dict]]:
	"""May be sent to a client, so its rows come from the client report and nowhere else (FC10)."""
	return get_columns(), [as_row(update) for update in get_work_report(filters)]


def get_columns() -> list[dict]:
	return [
		client_column(),
		column(_("Company"), "company_name", width=150),
		project_column(),
		record_column(_("Task"), "task_title", "WF Task", "task", 200),
		column(_("Task Status"), "task_status", "Select"),
		column(_("Update Date"), "update_date", "Date"),
		column(_("Update Title"), "update_title", width=200),
		column(_("Work Summary"), "work_summary", "Text Editor", 300),
		column(_("Steps"), "steps", width=250),
		column(_("Attachments"), "attachments", width=180),
	]


def as_row(update: dict) -> dict:
	"""A cell holds text, so the steps are numbered and the file names joined. Images are left to the print
	format, because an export would show the path of the private file instead."""
	steps = (f"{number}. {step}" for number, step in enumerate(update["steps"], start=1))
	return {
		**update,
		"work_summary": re.sub(r"<img[^>]*>", "", update["work_summary"]),
		"steps": "\n".join(steps),
		"attachments": ", ".join(update["attachments"]),
	}
