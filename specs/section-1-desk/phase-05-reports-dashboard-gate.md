# Phase 5 — Reports, dashboard and Desk gate

> **Size:** L · **Depends on:** 3, 4 · **Milestone:** M3 release 1.0.0 · **Decisions:** PD-4, PD-19 to PD-24

## Goal

The whole application works in Desk, is audited, and is released as 1.0.0. The server side is then stable enough
to build a frontend on.

## Sections

| Section | Function | Slices | Works at the end |
|---|---|---|---|
| **5A** | Reports | 5.1, 5.2 | All five reports run and filter correctly |
| **5B** | Dashboard and project report | 5.3, 5.4 | The workspace answers "where do things stand?" |
| **5C** | API contract | 5.5 | The frontend's server side is built and documented |
| **5D** | Audit and release | 5.6, 5.7, 5.8 | The Desk gate passes |

- **Read:** domain model §5, §7. Requirement §7.3, §9 and §12.3.
- **Needs a person:** the Desk walkthrough, and approval of the gate.

## Slices

### 5.1 — Summary and payment reports

- `WF Project Summary`, `WF Project Payment Summary`, `WF Payment History`, as Script
  Reports with the columns and filters of §9.1, §9.4 and §9.5.
- Figures come from `services/summary.py`. Outstanding and credit are separate columns.
- **Verify:** TM-R1, TM-R2, TM-R3, TM-R5, TM-R6, TM-X3.

### 5.2 — Task reports

- `WF Task Report`: §9.2.
- `WF Task Work Report`: one row per update, with filters for client, project, task and date. It is for
  client-facing use, so it reads from `services/client_report.py` and shows client-visible updates only. Each row links to the
  task, whose print format is the document to send.
- **Verify:** TM-R1, TM-R2, TM-R6, TM-U8 on the report's output.

### 5.3 — Dashboard

- Number cards: total, active and completed projects; pending and completed tasks; total value, received,
  outstanding and credit. Definitions are in PD-19 to PD-22.
- Lists: tasks due soon, and recent updates.
- Cards call `workfolio.api.dashboard`, so their figures match every other screen. Both roles see all of them.
- Finish the workspace: Overview, Clients, Projects, Tasks, Updates, Payments, Reports.
- **Verify:** TM-R4, TM-R5, TM-X2, TM-X3.

### 5.4 — Print format `WF Project Progress`

- Project details, progress, tasks with status, and client-visible updates grouped by task. No money (PD-24).
- Extends `services/client_report.py`.
- **Verify:** TM-R7.

### 5.5 — API contract

Ordinary create, read, update, delete, submit and cancel use standard Frappe methods. Only these are custom:

| Function | Returns |
|---|---|
| `workfolio.api.dashboard.get_summary` | All dashboard figures and both lists |
| `workfolio.api.dashboard.get_card` | One dashboard figure, for a number card (built in 5.3) |
| `workfolio.api.project.get_overview` | Project, summary, recent tasks, updates and payments |
| `workfolio.api.project.get_summaries` | Summary figures for a page of projects |
| `workfolio.api.task.reopen` | The reopened task (built in 3.3) |
| `workfolio.api.report.get_task_report` | Client-safe task report data |

- Write `specs/api-contract.md`: arguments, response fields, errors, and which standard methods cover the rest.
- **Verify:** TM-A1 to TM-A4.

### 5.6 — Audit

- Run `frappe-code-review` and `security-review` over the app, and fix what they find.
- Time the reports at the TM-R8 volume inside a test that rolls back, so no sample data stays on the site.
- **Verify:** TM-X1 to TM-X5 complete, TM-R8.

### 5.7 — Coexistence

- The chosen site already has ERPNext, so check there that both apps work side by side. Do not test uninstalling.
- Check the final name registry again against every app in the bench. Frappe CRM is not in this bench, so the
  prefix is the protection there.
- **Verify:** TM-S5, TM-S6.

### 5.8 — End to end and release

- **Verify:** TM-E1, TM-E2, TM-S1.
- User guide in the README: daily steps for each role, backup, and upgrade.
- Version 1.0.0. Tag it only when asked.

## Desk gate

Section 2 does not start until every line is ticked and the owner has approved it. It is requirement §7.3 with
the standalone checks added.

- [ ] Clients and projects are created and maintained.
- [ ] Tasks are created, updated, completed and reopened.
- [ ] One task has several updates, with steps and attachments.
- [ ] The client task report prints with no internal content.
- [ ] Payments are submitted, cancelled and amended.
- [ ] Progress and payment position are correct against the worked examples.
- [ ] All five reports and the dashboard match the source records.
- [ ] Each role can do exactly what the permission table says.
- [ ] It works beside ERPNext on the chosen site, and the standalone tests pass.
- [ ] The API contract is written and tested.
- [ ] No critical defect is open.
- [ ] The owner has run the end-to-end scenario in Desk and approves.

Recommended before Section 2: use 1.0.0 for real work for a while. Keep a list of what is slow or awkward in
Desk. Phase 6 uses it to decide the screens.

## Out of scope

Charts, scheduled report emails, and the frontend.
