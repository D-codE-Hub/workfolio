"""The workspace block with both dashboard lists. Frappe does not ship Custom HTML Blocks as files, so this
copies ours into the site. Its text is code and belongs to the app, so a migrate updates it."""

from pathlib import Path

import frappe

from workfolio.services.permissions import ROLES

NAME = "WF Dashboard Lists"
FOLDER = Path(__file__).parent / "dashboard_lists"
FILES = {"html": "block.html", "script": "block.js", "style": "block.css"}


def sync_dashboard_block() -> None:
	if frappe.db.exists("Custom HTML Block", NAME):
		block = frappe.get_doc("Custom HTML Block", NAME)
	else:
		block = frappe.new_doc("Custom HTML Block", name=NAME, private=0, roles=[{"role": r} for r in ROLES])
	content = {field: (FOLDER / file).read_text() for field, file in FILES.items()}
	# Saved only when something changed, so migrating twice changes nothing (TM-S1).
	if any(block.get(field) != text for field, text in content.items()):
		block.update(content)
		block.save(ignore_permissions=True)
