"""TM-S1: an upgrade from 1.0.0 keeps every record and figure.

Run from the bench folder: `upgrade.py create SITE` while 1.0.0 is installed, then `upgrade.py check SITE` after
the upgrade. For a site that is thrown away only, because `create` commits its records.
"""

import json
import os
import sys
from pathlib import Path

import frappe

TABLES = ("WF Client", "WF Project", "WF Task", "WF Task Update", "WF Task Update Step", "WF Payment")


def create_records() -> None:
	"""Every record type and payment status, by the factories that 1.0.0 has too."""
	from workfolio.tests import factories

	project = factories.make_project(project_cost=100000, status="In Progress").name
	done = factories.make_task("Done", project=project, status="Completed").name
	factories.make_task("Open", project=project)
	update = factories.make_update(
		task=done, client_visible=1, steps=[{"description": "One"}, {"description": "Two"}]
	)
	factories.make_file(update.name)

	factories.make_payment(1000, project=project)
	factories.make_payment(20000, project=project).submit()
	cancelled = factories.make_payment(30000, project=project)
	cancelled.submit()
	cancelled.cancel()
	factories.amendment_of(cancelled.name).insert().submit()


def take_snapshot() -> dict:
	from workfolio.api.project import get_overview

	projects = frappe.get_all("WF Project", pluck="name")
	snapshot = {doctype: rows_of(doctype) for doctype in TABLES}
	snapshot["File"] = rows_of("File", {"attached_to_doctype": "WF Task Update"})
	snapshot["Role"] = rows_of("Role", {"name": ["like", "WF %"]})
	snapshot["Figures"] = {name: get_overview(name)["summary"] for name in projects}
	return json.loads(frappe.as_json(snapshot))


def rows_of(doctype: str, filters: dict | None = None) -> dict:
	return {row.name: row for row in frappe.get_all(doctype, filters=filters, fields=["*"])}


def find_changes(before: dict, after: dict) -> list[str]:
	"""A field that is new in this version is not a change. A lost or different one is."""
	changes = []
	for table, rows in before.items():
		if rows.keys() != after[table].keys():
			changes.append(f"{table}: {sorted(rows)} became {sorted(after[table])}")
			continue
		for name, row in rows.items():
			changes += [
				f"{table} {name} {field}: {value!r} became {after[table][name].get(field)!r}"
				for field, value in row.items()
				if field not in after[table][name] or after[table][name][field] != value
			]
	return changes


def main(action: str, site: str) -> None:
	os.chdir("sites")  # Frappe looks for the site and its logs here.
	file = Path(f"{site}-before-upgrade.json")
	frappe.init(site)
	frappe.connect()
	try:
		if action == "create":
			create_records()
			frappe.db.commit()
			file.write_text(json.dumps(take_snapshot()))
			return
		before = json.loads(file.read_text())
		if empty := [table for table, rows in before.items() if not rows]:
			sys.exit(f"Nothing to compare in {empty}")
		if changes := find_changes(before, take_snapshot()):
			sys.exit("\n".join(changes))
		print("The upgrade kept every record and figure.")
	finally:
		frappe.destroy()


if __name__ == "__main__":
	main(*sys.argv[1:])
