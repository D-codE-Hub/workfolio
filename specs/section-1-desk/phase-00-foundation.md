# Phase 0 — Foundation

> **Size:** S · **Depends on:** – · **Decisions:** PD-1, PD-25

## Goal

Workfolio is installed on the chosen existing site, and appears in Desk with its own workspace and roles.

## Starting point

The app is already scaffolded: module `Workfolio`, Python 3.14 settings, pre-commit, and a CI file that installs
only Frappe and Workfolio. It holds no DocTypes. `hooks.py` contains metadata only.

No new site is created. Sites on this bench on 2027-01-01, one of which is chosen in PD-25:

| Site | Apps besides Frappe |
|---|---|
| `entrova.com` (bench default) | ERPNext, Entrova, EquipFlow |
| `equipflow.localhost` | ERPNext, EquipFlow |
| `wahub.com` | Several, including Healthcare, Helpdesk and ServiceDesk |

All have other apps, so a passing install does not prove Workfolio is standalone. The tests in 0.5 do that by
reading the code.

## Sections

| Section | Function | Slices | Works at the end |
|---|---|---|---|
| **0A** | Install | 0.1, 0.2 | The app runs on the chosen site |
| **0B** | Roles, shell and guards | 0.3, 0.4, 0.5 | Workfolio is visible in Desk, and a conflicting name fails a test |

- **Read:** domain model §1, §7.
- **Needs a person:** the site name (PD-25); a git remote, if CI should run (the repository has none).

## Slices

### 0.1 — Install

- Back up the site, then install Workfolio on it. Allow tests if they are not allowed already.
- Check the site's currency and time zone. Do not change them, because other apps use them. Report if they are
  wrong for Workfolio.
- **Verify:** TM-S1, TM-S6. `bench --site <site> list-apps` shows Workfolio.

### 0.2 — README

- Supported Frappe version, install, test commands, and that no other app is needed.

### 0.3 — Roles

- `WF Manager` and `WF User` from `setup/install.py` (FC6), each with Desk access.
- **Verify:** TM-S7.

### 0.4 — Workspace shell

- `Workfolio` workspace and sidebar, limited to the two roles, plus an app entry on the apps screen.
- Headings only. Each later phase adds its links as it adds DocTypes, so no link is ever broken.
- **Verify:** in a browser, a WF User sees it and a user without a WF role does not.

### 0.5 — Standalone tests

- `tests/test_standalone.py` reads the app's files and hooks and checks names, imports, links and hooks.
- Prove that it works: add a wrongly named file, see it fail, and remove it.
- **Verify:** TM-S2, TM-S3, TM-S4.

## Demo

Log in as a WF User on the chosen site and open the Workfolio workspace.

## Out of scope

DocTypes. Settings page: nothing in the MVP needs one.
