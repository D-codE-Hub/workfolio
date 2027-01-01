"""Workfolio must work with Frappe alone. These tests read the app's own files, so the other apps
on the site cannot hide a mistake."""

import ast
import json
import re
import sys
from collections.abc import Iterator
from functools import cached_property
from pathlib import Path

import frappe
from frappe.tests.utils import FrappeTestCase

from workfolio import hooks
from workfolio.services.permissions import ROLES

PREFIX = "WF "
SERIES_PREFIX = "WF-"
# The only record called Workfolio itself (domain model §1).
APP_NAMED = {("Workspace", "Workfolio")}
OWN_APPS = ("frappe", "workfolio")
# Libraries that Frappe itself installs.
FRAPPE_LIBRARIES = ("bs4",)


class TestStandalone(FrappeTestCase):
	def setUp(self):
		self.files = AppFiles(Path(frappe.get_app_path("workfolio")))

	def test_the_app_ships_records(self):
		"""Guards the tests below: with no file found they would all pass and prove nothing."""
		shipped = {(doc["doctype"], doc["name"]) for doc in self.files.records}
		self.assertLessEqual(APP_NAMED, shipped)

	def test_names_carry_the_prefix(self):
		"""TM-S2: every shipped record, role and naming series carries the prefix."""
		self.assertEqual(self.files.badly_named_records(), [])
		self.assertEqual(self.files.badly_named_series(), [])
		self.assertEqual([role for role in ROLES if not role.startswith(PREFIX)], [])

	def test_screens_show_names_without_the_prefix(self):
		"""Domain model §1: on screen, a WF Client is called Client. The names come from translations/en.csv."""
		shown = [doc["name"] for doc in self.files.records if doc["doctype"] in ("DocType", "Report")]
		for name in shown:
			with self.subTest(name=name):
				self.assertFalse(frappe._(name, lang="en").startswith(PREFIX))

	def test_imports_only_frappe(self):
		"""TM-S3: no Python file imports another app."""
		self.assertEqual(self.files.foreign_imports(), [])

	def test_links_point_to_workfolio_or_frappe(self):
		"""TM-S3: every link points to a DocType of Workfolio or Frappe."""
		foreign = [link for link in self.files.linked_doctypes() if app_of_doctype(link[1]) not in OWN_APPS]
		self.assertEqual(foreign, [])

	def test_hooks_leave_other_doctypes_alone(self):
		"""TM-S4: no hook overrides or listens to something we do not own."""
		self.assertEqual(getattr(hooks, "required_apps", []), [])
		self.assertEqual(global_hooks(), [])
		self.assertEqual(foreign_doctype_hooks(), [])

	def test_no_customizations_are_shipped(self):
		"""TM-S4: no custom field or property setter, as a file or from code."""
		self.assertEqual(self.files.customizations(), [])


class AppFiles:
	"""The shipped records and Python files of one app, and what breaks the standalone rules."""

	LINK_FIELDS = ("Link", "Table", "Table MultiSelect")
	CUSTOMIZING = re.compile(
		r"Custom Field|Property Setter|create_custom_field|make_property_setter|custom_fields"
	)

	def __init__(self, root: Path):
		self.root = root

	@cached_property
	def records(self) -> list[dict]:
		return [doc for file in self.json_files() for doc in as_records(file)]

	def badly_named_records(self) -> list[tuple[str, str]]:
		names = [(doc["doctype"], doc["name"]) for doc in self.records]
		return [name for name in names if name not in APP_NAMED and not name[1].startswith(PREFIX)]

	def badly_named_series(self) -> list[tuple[str, str]]:
		return [
			(doc["name"], series)
			for doc in self.records
			for series in naming_series(doc)
			if not series.startswith(SERIES_PREFIX)
		]

	def foreign_imports(self) -> list[tuple[str, str]]:
		allowed = {*sys.stdlib_module_names, *OWN_APPS, *FRAPPE_LIBRARIES}
		return [
			(self.relative(file), module)
			for file in self.python_files()
			for module in imported_modules(file)
			if module.split(".")[0] not in allowed
		]

	def linked_doctypes(self) -> Iterator[tuple[str, str]]:
		for doc in self.records:
			for field in doc.get("fields", []):
				if field.get("fieldtype") in self.LINK_FIELDS:
					yield doc["name"], field["options"]
			for row in doc.get("items", []) + doc.get("links", []) + doc.get("shortcuts", []):
				if "DocType" in (row.get("link_type"), row.get("type")) and row.get("link_to"):
					yield doc["name"], row["link_to"]
			# Reports, print formats and number cards name their DocType in one of these.
			for key in ("ref_doctype", "doc_type", "document_type"):
				if doc.get(key):
					yield doc["name"], doc[key]

	def customizations(self) -> list[str]:
		files = [*self.json_files(), *self.python_files()]
		return [self.relative(file) for file in files if self.CUSTOMIZING.search(file.read_text())]

	def json_files(self) -> list[Path]:
		return [file for file in self.root.rglob("*.json") if "node_modules" not in file.parts]

	def python_files(self) -> list[Path]:
		"""Without this file, which has to spell out what it looks for."""
		files = self.root.rglob("*.py")
		return [f for f in files if "node_modules" not in f.parts and f.name != Path(__file__).name]

	def relative(self, file: Path) -> str:
		return str(file.relative_to(self.root))


def global_hooks() -> list[str]:
	"""Hooks that change the whole site, so Workfolio must not set them (FC3)."""
	forbidden = (
		"override_doctype_class",
		"extend_doctype_class",
		"override_whitelisted_methods",
		"override_doctype_dashboards",
		"app_include_js",
		"app_include_css",
		"web_include_js",
		"web_include_css",
		"fixtures",
	)
	return [name for name in forbidden if getattr(hooks, name, None)]


def foreign_doctype_hooks() -> list[tuple[str, str]]:
	"""Hooks keyed by DocType that name one without our prefix. "*" means every DocType."""
	keyed = (
		"doc_events",
		"doctype_js",
		"doctype_list_js",
		"doctype_tree_js",
		"doctype_calendar_js",
		"permission_query_conditions",
		"has_permission",
	)
	return [
		(hook, doctype)
		for hook in keyed
		for doctype in getattr(hooks, hook, {})
		if not doctype.startswith(PREFIX)
	]


def as_records(file: Path) -> list[dict]:
	"""A file holds one record, or a list of them when it is a fixture."""
	content = json.loads(file.read_text())
	rows = content if isinstance(content, list) else [content]
	return [row for row in rows if "doctype" in row]


def naming_series(doc: dict) -> Iterator[str]:
	for field in doc.get("fields", []):
		if field.get("fieldname") == "naming_series":
			yield from field["options"].split("\n")
	# "format:ABC-{####}" and "ABC-.####" are series too. "naming_series:" and "field:x" are not.
	autoname = doc.get("autoname") or ""
	if "#" in autoname:
		yield autoname.removeprefix("format:")


def imported_modules(file: Path) -> Iterator[str]:
	for node in ast.walk(ast.parse(file.read_text())):
		if isinstance(node, ast.Import):
			yield from (alias.name for alias in node.names)
		elif isinstance(node, ast.ImportFrom) and not node.level:
			yield node.module


def app_of_doctype(doctype: str) -> str | None:
	module = frappe.db.get_value("DocType", doctype, "module")
	return frappe.db.get_value("Module Def", module, "app_name") if module else None
