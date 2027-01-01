import os
import re
from collections.abc import Iterator
from pathlib import Path

import frappe
from frappe.tests.utils import FrappeTestCase
from frappe.utils import get_bench_path


class TestInstall(FrappeTestCase):
	def test_app_and_module_are_installed(self):
		"""TM-S1: installs on the chosen site. Migrating twice is checked by hand, see progress.md."""
		self.assertIn("workfolio", frappe.get_installed_apps())
		self.assertEqual(frappe.db.get_value("Module Def", "Workfolio", "app_name"), "workfolio")

	def test_names_are_free_in_every_app_in_the_bench(self):
		"""TM-S6: no other app uses our prefix or the name Workfolio."""
		clashes = [clash for app in other_apps() for clash in NameScan(app).clashes()]
		self.assertEqual(clashes, [])

	def test_name_scan_finds_a_clash(self):
		"""TM-S6: the scan itself works. Our own app uses the name, so it must be reported."""
		own_app = Path(frappe.get_app_source_path("workfolio"))
		self.assertTrue(any("modules.txt" in clash for clash in NameScan(own_app).clashes()))


class NameScan:
	"""Looks for Workfolio's global names in the files of one app. It reads text and imports nothing."""

	# The prefix covers every registry name, including ones added later.
	TAKEN = re.compile(r"""["'](?:WF[ -]|[Ww]orkfolio["'])""")
	MODULE = re.compile(r"^Workfolio\s*$", re.MULTILINE)
	SUFFIXES = (".json", ".py")
	SKIPPED_FOLDERS = ("node_modules", ".git", "dist", "locale")

	def __init__(self, app: Path):
		self.app = app

	def clashes(self) -> Iterator[str]:
		for folder, subfolders, files in os.walk(self.app):
			folder = Path(folder)
			subfolders[:] = [name for name in subfolders if name not in self.SKIPPED_FOLDERS]
			if folder.name == "www":
				yield from (str(folder / name) for name in subfolders + files if name.startswith("workfolio"))
			yield from (str(folder / name) for name in files if self.has_clash(folder / name))

	def has_clash(self, file: Path) -> bool:
		if file.name == "modules.txt":
			return bool(self.MODULE.search(file.read_text()))
		if file.suffix not in self.SUFFIXES or not file.is_file():
			return False
		return bool(self.TAKEN.search(file.read_text(errors="ignore")))


def other_apps() -> list[Path]:
	apps = Path(get_bench_path(), "apps")
	return [app for app in apps.iterdir() if app.is_dir() and app.name != "workfolio"]
