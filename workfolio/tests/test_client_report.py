"""Nothing internal reaches a client (INV-9). Every internal text holds a marker, and no output may contain it."""

import frappe
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, getdate, today

from workfolio.services.client_report import get_project_report, get_task_report
from workfolio.tests.factories import (
	make_client,
	make_file,
	make_payment,
	make_project,
	make_task,
	make_update,
)

MARKER = "INTERNALMARKER"
PRINT_FORMAT = "WF Task Completion"
PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="


class TestClientReport(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.client = make_client("Asha & Sons", company_name="Asha Ltd", notes=MARKER)
		cls.project = make_project("Shop", client=cls.client.name, notes=MARKER)
		cls.task = make_task("Build shop", project=cls.project.name, remarks=MARKER)
		cls.visible = make_update(
			"Second update",
			task=cls.task.name,
			client_visible=1,
			work_summary="<p>Cart works</p>",
			technical_notes=f"<p>{MARKER}</p>{image(MARKER)}",
			steps=[{"description": "Add cart", "remarks": MARKER}, {"description": "Test cart & pay"}],
		)
		make_file(cls.visible.name, "invoice.txt")
		make_update("First update", task=cls.task.name, client_visible=1, update_date=add_days(today(), -1))
		hidden = make_update(
			f"{MARKER} title",
			task=cls.task.name,
			work_summary=MARKER,
			technical_notes=MARKER,
			steps=[{"description": MARKER, "remarks": MARKER}],
		)
		make_file(hidden.name, f"{MARKER}.txt")

	def test_service_returns_the_named_fields(self):
		"""TM-U8: exactly these, with the updates oldest first."""
		report = get_task_report(self.task.name)
		first, second = report["updates"]

		self.assertEqual(report["client"], {"client_name": "Asha & Sons", "company_name": "Asha Ltd"})
		self.assertEqual(report["project"], {"project_name": "Shop"})
		self.assertEqual(set(report["task"]), {"name", "task_title", "status", "completed_date"})
		self.assertEqual(first["update_title"], "First update")
		self.assertEqual(
			second,
			{
				"update_date": getdate(today()),
				"update_title": "Second update",
				"work_summary": "<p>Cart works</p>",
				"steps": ["Add cart", "Test cart & pay"],
				"attachments": ["invoice.txt"],
			},
		)

	def test_service_returns_nothing_internal(self):
		"""TM-U8: no marker in the data, so no template can print one."""
		self.assertNotIn(MARKER, frappe.as_json(get_task_report(self.task.name)))

	def test_image_removed_from_the_notes_is_still_not_listed(self):
		"""TM-U8: its file stays attached to the update, and its name must stay internal."""
		update = make_update(client_visible=1, technical_notes=image(MARKER))
		update.technical_notes = ""
		update.save()

		[reported] = get_task_report(update.task)["updates"]
		self.assertEqual(reported["attachments"], [])

	def test_printed_report_contains_nothing_internal(self):
		"""TM-U8: on the rendered page, which also shows what the client should see, with its text escaped."""
		html = frappe.get_print("WF Task", self.task.name, PRINT_FORMAT)

		self.assertNotIn(MARKER, html)
		for text in ("Asha &amp; Sons", "Shop", "Cart works", "Test cart &amp; pay", "invoice.txt"):
			with self.subTest(text=text):
				self.assertIn(text, html)
		self.assertLess(html.index("First update"), html.index("Second update"))

	def test_report_is_what_desk_prints_by_default(self):
		"""Slice 3.5: a client is not sent Frappe's own format by mistake."""
		self.assertEqual(frappe.get_meta("WF Task").default_print_format, PRINT_FORMAT)

	def test_standard_format_hides_internal_fields(self):
		"""TM-U9: Frappe's Standard format of a task, project and client."""
		for doc, text in ((self.task, "Build shop"), (self.project, "Shop"), (self.client, "Asha Ltd")):
			with self.subTest(doctype=doc.doctype):
				html = frappe.get_print(doc.doctype, doc.name, "Standard")
				self.assertIn(text, html)
				self.assertNotIn(MARKER, html)

	def test_task_without_visible_updates(self):
		"""TM-U12: a clear message, and not an empty page. An internal update changes nothing."""
		update = make_update(MARKER)
		html = frappe.get_print("WF Task", update.task, PRINT_FORMAT)

		self.assertIn("There are no work updates to report", html)
		self.assertNotIn(MARKER, html)


class TestProjectReport(IntegrationTestCase):
	"""TM-R7"""

	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.project = make_project(
			"Shop & more", status="In Progress", notes=MARKER, project_cost=98765, start_date="2026-01-01"
		).name
		make_payment(43210, project=cls.project).submit()
		cls.done = make_task("Design", project=cls.project, status="Completed", remarks=MARKER).name
		cls.open = make_task("Build", project=cls.project).name
		make_task("Dropped", project=cls.project, status="Cancelled")
		for title in ("Second", "First"):
			make_update(
				f"{title} update",
				task=cls.done,
				client_visible=1,
				update_date=add_days(today(), -1 if title == "First" else 0),
				technical_notes=f"<p>{MARKER}</p>{image(MARKER)}",
				steps=[{"description": "Draw", "remarks": MARKER}],
			)
		make_file(make_update(MARKER, task=cls.open, work_summary=MARKER).name, f"{MARKER}.txt")

	def test_service_returns_the_named_fields(self):
		"""Exactly these. Updates are grouped by task, oldest first."""
		report = get_project_report(self.project)
		self.assertEqual(set(report), {"client", "project", "progress", "tasks"})
		self.assertEqual(
			set(report["project"]), {"name", "project_name", "status", "start_date", "expected_end_date"}
		)
		self.assertEqual(report["progress"], {"total_tasks": 2, "completed_tasks": 1, "progress": 50})
		self.assertEqual([task["task_title"] for task in report["tasks"]], ["Design", "Build", "Dropped"])
		for task in report["tasks"]:
			self.assertEqual(set(task), {"name", "task_title", "status", "completed_date", "updates"})
		updates = [[update["update_title"] for update in task["updates"]] for task in report["tasks"]]
		self.assertEqual(updates, [["First update", "Second update"], [], []])

	def test_print_has_nothing_internal_and_no_money(self):
		html = frappe.get_print("WF Project", self.project, "WF Project Progress")
		for hidden in (MARKER, "98765", "98,765", "43210", "43,210", "55,555", "Outstanding", "Cost"):
			with self.subTest(hidden=hidden):
				self.assertNotIn(hidden, html)
		for shown in ("Shop &amp; more", "50.0%", "1 of 2 tasks completed", "Build", "Second update", "Draw"):
			with self.subTest(shown=shown):
				self.assertIn(shown, html)

	def test_project_without_tasks(self):
		html = frappe.get_print("WF Project", make_project().name, "WF Project Progress")
		self.assertIn("This project has no tasks yet", html)

	def test_report_is_what_desk_prints_by_default(self):
		"""Frappe's own format shows the cost, so a client must not be sent it by mistake."""
		self.assertEqual(frappe.get_meta("WF Project").default_print_format, "WF Project Progress")


def image(file_name: str) -> str:
	"""An image as the text editor sends it. Frappe saves it as a file attached to the record."""
	return f'<p><img src="data:image/png;filename={file_name}.png;base64,{PIXEL}"></p>'
