import frappe
from frappe.tests import IntegrationTestCase

from workfolio.tests.factories import make_project, make_task, make_update

# Frappe's own cleaning on save lets the first two through.
SCRIPTS = (
	'"<img src=x onerror=alert(1)>"',
	"Done <img src=x onerror=alert(1) ",
	"<p>Done</p><img src=x onerror=alert(1)>",
)


class TestFormattedText(IntegrationTestCase):
	"""FC17: no script is stored in a Text Editor field, because prints and the frontend show them as HTML."""

	def test_scripts_are_removed(self):
		task = make_task().name
		for script in SCRIPTS:
			for doc, fields in (
				(make_project(description=script), ["description"]),
				(make_task(description=script), ["description"]),
				(
					make_update(task=task, client_visible=1, work_summary=script, technical_notes=script),
					["work_summary", "technical_notes"],
				),
			):
				for field in fields:
					with self.subTest(script=script, doctype=doc.doctype, field=field):
						self.assertNotIn("onerror", frappe.db.get_value(doc.doctype, doc.name, field) or "")
		self.assertNotIn("onerror", frappe.get_print("WF Task", task, "WF Task Completion"))

	def test_plain_text_keeps_its_meaning(self):
		"""Text sent without tags is shown as it was typed. Saving again does not change it."""
		update = make_update(work_summary="Load < 2s & stable")
		self.assertEqual(update.work_summary, "Load &lt; 2s &amp; stable")
		update.save()
		self.assertEqual(update.work_summary, "Load &lt; 2s &amp; stable")
