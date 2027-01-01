"""The dashboard. The site has records of its own, so figures are compared before and after (FC22)."""

import json
from pathlib import Path
from unittest.mock import patch

import frappe
from frappe.desk.desktop import get_desktop_page
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, today

from workfolio.api.dashboard import get_card, get_summary
from workfolio.services.dashboard import LIST_LENGTH
from workfolio.services.permissions import ROLES
from workfolio.setup.dashboard_block import NAME, sync_dashboard_block
from workfolio.tests.factories import (
	make_client,
	make_payment,
	make_project,
	make_task,
	make_tasks,
	make_update,
	make_user,
)

# Before every date the site's own records have, so the tests' tasks come first.
LONG_AGO = "1990-01-01"


class TestFigures(IntegrationTestCase):
	def test_projects_and_tasks(self):
		"""TM-R4, PD-21 and PD-22: On Hold is active, and tasks of a cancelled project are not pending."""
		before = figures()
		client = make_client().name
		tasks = {"To Do": 1, "In Progress": 1, "On Hold": 1, "Completed": 2, "Cancelled": 1}
		for status in ("Not Started", "In Progress", "On Hold", "Completed", "Cancelled"):
			make_tasks(make_project(client=client, status=status).name, tasks)

		self.assertEqual(
			added_since(before, "projects", "tasks"),
			{
				"total_projects": 5,
				"active_projects": 2,
				"completed_projects": 1,
				"pending_tasks": 12,
				"completed_tasks": 10,
			},
		)

	def test_money(self):
		"""TM-R4, TM-R5, PD-19 and PD-20: E3 and E5, and a cancelled project that only adds to received."""
		before = figures()
		client = make_client().name
		for status, paid in (("In Progress", 50000), ("Completed", 120000), ("Cancelled", 7000)):
			project = make_project(client=client, project_cost=100000, status=status).name
			make_payment(paid, project=project).submit()

		self.assertEqual(
			added_since(before, "value", "received", "outstanding", "credit"),
			{"total_value": 200000, "received": 177000, "outstanding": 50000, "credit": 20000},
		)


class TestLists(IntegrationTestCase):
	def test_tasks_due_soon(self):
		"""TM-R4, PD-22: overdue or due within 7 days, pending, and in a project that is not cancelled."""
		before = get_summary()["due_soon"]["total"]
		project = make_project().name
		cancelled = make_project(status="Cancelled").name
		overdue = make_task(project=project, due_date=LONG_AGO).name
		make_task(project=project, due_date=add_days(today(), 7))
		make_task(project=project, due_date=add_days(today(), 8))
		make_task(project=project)
		make_task(project=project, due_date=LONG_AGO, status="Completed")
		make_task(project=project, due_date=LONG_AGO, status="Cancelled")
		make_task(project=cancelled, due_date=LONG_AGO)

		due_soon = get_summary()["due_soon"]

		self.assertEqual(due_soon["total"] - before, 2)
		self.assertEqual((due_soon["tasks"][0]["name"], due_soon["tasks"][0]["overdue"]), (overdue, True))

	def test_a_task_due_today_is_not_overdue(self):
		"""TM-R4. A length of 0 means no limit, so the task is in the list whatever the site holds."""
		task = make_task(due_date=today()).name
		with patch("workfolio.services.dashboard.LIST_LENGTH", 0):
			found = {row["name"]: row["overdue"] for row in get_summary()["due_soon"]["tasks"]}
		self.assertIs(found[task], False)

	def test_recent_updates(self):
		"""TM-R4: newest first, and no more than the list holds."""
		task = make_task().name
		names = [make_update(task=task).name for _ in range(LIST_LENGTH + 1)]
		recent = [row.name for row in get_summary()["recent_updates"]]
		self.assertEqual(recent, names[:0:-1])


class TestWorkspace(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		cls.users = {role: make_user(role) for role in (*ROLES, "Desk User")}
		cls.page = frappe.get_doc("Workspace", "Workfolio")

	def test_cards_cover_every_figure(self):
		"""Slice 5.3: one card each, all on the workspace, and each gives the figure of the summary."""
		cards = [frappe.get_doc("Number Card", row.number_card_name) for row in self.page.number_cards]
		found = {
			json.loads(card.filters_json)["figure"]: get_card(card.filters_json)["value"] for card in cards
		}
		self.assertEqual(found, figures())

	def test_both_roles_see_everything(self):
		"""TM-X3: the cards with money, the lists and the reports."""
		for role in ROLES:
			with self.subTest(role=role), self.set_user(self.users[role]):
				frappe.local.request_cache.clear()
				page = get_desktop_page(json.dumps({"name": "Workfolio", "title": "Workfolio", "public": 1}))
				self.assertEqual(len(page["number_cards"]["items"]), len(self.page.number_cards))
				self.assertEqual(len(page["custom_blocks"]["items"]), 1)
				self.assertEqual(len(page["shortcuts"]["items"]), len(self.page.shortcuts))
				self.assertEqual(get_card({"figure": "received"})["fieldtype"], "Currency")
				get_summary()

	def test_others_see_nothing(self):
		"""TM-X2: a user without a WF role."""
		with self.set_user(self.users["Desk User"]):
			for call in (get_summary, lambda: get_card({"figure": "received"})):
				with self.assertRaises(frappe.PermissionError):
					call()
			for row in self.page.number_cards:
				self.assertFalse(frappe.has_permission("Number Card", doc=row.number_card_name))

	def test_unknown_figure_is_refused(self):
		with self.assertRaises(frappe.ValidationError):
			get_card({"figure": "secret"})

	def test_block_is_updated_only_when_it_changed(self):
		"""TM-S1 and TM-S2: migrating again changes nothing."""
		self.assertTrue(NAME.startswith("WF "))
		sync_dashboard_block()
		modified = frappe.db.get_value("Custom HTML Block", NAME, "modified")
		sync_dashboard_block()
		self.assertEqual(frappe.db.get_value("Custom HTML Block", NAME, "modified"), modified)

		frappe.db.set_value("Custom HTML Block", NAME, "script", "old")
		sync_dashboard_block()
		script = Path(frappe.get_app_path("workfolio", "setup", "dashboard_lists", "block.js")).read_text()
		self.assertEqual(frappe.db.get_value("Custom HTML Block", NAME, "script"), script)


def figures() -> dict:
	return get_summary()["figures"]


def added_since(before: dict, *words: str) -> dict:
	"""How much the figures whose name ends in one of `words` have grown."""
	now = figures()
	return {name: now[name] - before[name] for name in now if name.split("_")[-1] in words}
