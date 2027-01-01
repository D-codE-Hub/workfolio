"""Formatted text is printed as HTML, so it must be clean when it is stored (FC17)."""

import json

from bs4 import BeautifulSoup
from frappe.model.document import Document
from frappe.utils import sanitize_html


def clean_formatted_text(doc: Document) -> None:
	"""Frappe cleans Text Editor fields on save, but skips text that is valid JSON or has no complete tag.
	`"<img src=x onerror=...>"`, quotes included, would reach the client's print with its script. Only the
	skipped text is cleaned here, because Frappe has not yet turned pasted images into files at this point."""
	for field in doc.meta.get("fields", {"fieldtype": "Text Editor"}):
		text = doc.get(field.fieldname)
		if text and (is_json(text) or not has_html_tags(text)):
			doc.set(field.fieldname, sanitize_html(text, always_sanitize=True))


def has_html_tags(text: str) -> bool:
	"""The same test that Frappe v15 uses to skip a text."""
	return bool(BeautifulSoup(text, "html.parser").find())


def is_json(text: str) -> bool:
	try:
		json.loads(text)
	except ValueError:
		return False
	return True
