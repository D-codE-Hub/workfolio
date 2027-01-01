# Frappe conventions (FC)

Numbered so reviews and departures can cite them.

## Standalone

- **FC1 No other app.** No import from, link to or hook on any app but Frappe. `required_apps` stays empty.
  The site has other apps on it. No code or
  test may use them.
- **FC2 Names.** Every global name is in the [registry](./domain-model.md#1-name-registry) and carries the
  prefix. A test reads the app's own files and fails on any that does not.
- **FC3 No global side effects.** No custom field, property setter or `doc_events` on a DocType we do not own.
  No `override_doctype_class`, `override_whitelisted_methods` or `app_include_js`. Form scripts sit beside
  their DocType.

## Layout

- **FC4 Two folders named `workfolio`.** `workfolio/` is the app package (`hooks.py`, `services/`, `api/`,
  `setup/`, `tests/`). `workfolio/workfolio/` is the module (`doctype/`, `report/`, …). Paths:
  `workfolio.services.summary.x` and `workfolio.workfolio.doctype.wf_task.wf_task`. Every Python
  folder needs `__init__.py`. A wrong path often fails only when the code runs.
- **FC5 DocType JSON** is written by hand. `module` is exactly `Workfolio`, the class is the name without
  spaces (`WFTask`), and `field_order` lists every field, breaks included.
- **FC6 Setup.** `setup/install.py` creates the roles if they are missing. Wire it to both `after_install` and
  `after_migrate`, because installing an app does not run `after_migrate`. It never overwrites a site's changes.
- **FC7 Workspace and sidebar.** Standard files, exported from Desk in developer mode. The sidebar uses v16's
  `Sidebar` DocType. This version no longer ships `Workspace Sidebar` files to sites.

## Code

- **FC8 Controllers own rules** about their record. Services own anything that reads across records. Form
  scripts only filter pickers, prefill and call buttons. They hold no rule and no calculation.
- **FC9 One source for figures.** Only `services/summary.py` calculates the figures in
  [domain model §5](./domain-model.md#5-calculations). It takes many projects at once, so a list of 200 projects
  costs the same number of queries as one.
- **FC10 One source for client output.** Print formats and the API get client-facing data only from
  `services/client_report.py`. It names each field it returns. A template never receives the whole document.
- **FC11 Permissions in queries.** `frappe.get_list` applies permissions. `frappe.get_all`, `frappe.qb` and
  `frappe.db.sql` do not. Use `get_list` to choose the records a user may see, then total by those names.
- **FC12 One permission level.** Money is visible to both roles (PD-4). No field uses a permission level, and no
  service or report removes money columns.
- **FC13 API.** Each function checks permission first, takes typed arguments, calls one service, and returns
  only the fields needed. Changes use `methods=["POST"]`. None allows guests.
- **FC14 The caller is not trusted.** Client, project, dates and totals the server derives are ignored or
  rejected when sent.
- **FC15 No commits** in controllers, services or API. Frappe commits at the end of the request.
- **FC16 Errors** use `frappe.throw(_("…"))` and name the field and what to do.
- **FC17 Text** goes through `_()` or `__()`. User text in HTML is escaped, except Text Editor fields, which
  are cleaned on save. Frappe skips some text, so each controller with such a field calls `services/text.py`.
- **FC18 Files** are private. `make_attachments_public` stays off.
- **FC19 Indexes** only on fields that filter or group: `project`, `task`, `client`. Add more on evidence.
- **FC20 Patches.** After 1.0.0, a DocType change that moves data ships with a patch and a test.

## Tests

- **FC21** Use `IntegrationTestCase` from `frappe.tests`. DocType tests sit beside the controller, the rest in
  `workfolio/tests/`. Each test names its TM id in its docstring.
- **FC22** Records come from `tests/factories.py`. No test depends on existing site data, changes it, or
  commits. Dashboard tests compare before and after.
- **FC23** Permission tests run as a real user holding one role. Administrator skips every check.

## Style

- **FC24** Ruff settings in `pyproject.toml`: tabs, double quotes, line length 110, Python 3.14.
