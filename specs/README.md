# Workfolio — Implementation Spec

## Objective

Workfolio is a **standalone Frappe v16 app** for tracking clients, projects, tasks, work documentation and
payments. The requirement document (the "why") is
[`../workfolio_mvp_implementation_plan.md`](../workfolio_mvp_implementation_plan.md). This folder turns it into
an ordered, testable build. Where the two differ, this folder wins; every difference is listed under
[Departures](#departures-from-the-requirement-document).

| File | Holds |
|---|---|
| [`product-decisions.md`](./product-decisions.md) | Rules the requirements leave open (PD-1…), each with a proposed default |
| [`domain-model.md`](./domain-model.md) | Name registry, DocTypes, statuses, calculations, invariants (INV-1…), permissions |
| [`frappe-conventions.md`](./frappe-conventions.md) | Engineering rules (FC1…), including the standalone rules |
| [`api-contract.md`](./api-contract.md) | What the frontend may call: arguments, response fields and errors |
| [`test-matrix.md`](./test-matrix.md) | Every required behaviour as a numbered scenario (TM-…) |
| [`section-1-desk/`](./section-1-desk/) | Phases 0–5: the complete application, working in Frappe Desk |
| [`section-2-frontend/`](./section-2-frontend/) | Phases 6–11: the new frontend, on top of the finished application |
| [`run-phase.md`](./run-phase.md) | How a phase is built and tested, one section at a time |
| [`progress.md`](./progress.md) | What is actually built, and departures found while building |
| [`deferred-scope.md`](./deferred-scope.md) | What waits until after the MVP |

> **North-star test:** one client, one project worth 100,000 and five tasks. Two tasks are completed, work is
> documented, a client report is printed, and payments are submitted and cancelled. Progress and outstanding
> are correct at every step, and nothing internal appears in the client report.
>
> **Section 1** passes it using only Desk.
> **Section 2** passes it again in the new frontend, with the same numbers.

## Two sections

| | Section 1 — Desk | Section 2 — Frontend |
|---|---|---|
| Phases | 0 to 5 | 6 to 11 |
| Aim | A complete, correct, working application | Faster and simpler daily screens |
| Holds | DocTypes, rules, calculations, permissions, reports, print formats, API | Vue screens only |
| Ends with | **1.0.0**, usable in Desk | **2.0.0** |

- No `frontend/` folder, Vue code or `/workfolio` route before the [Desk gate](./section-1-desk/phase-05-reports-dashboard-gate.md#desk-gate) passes.
- Section 1 is complete on its own. If Section 2 is never built, the application still works.
- If Section 2 needs a new rule, it is specified and built on the server first, and works in Desk too.

## Locked decisions

Changing one of these means changing this file first.

1. **Standalone.** Workfolio needs Frappe and nothing else. No import, link, hook or custom field touches
   ERPNext, HRMS, CRM, Healthcare or any other app, or changes a Frappe core DocType. It runs on an existing site
   beside other apps, and uses nothing from them.
2. **Every global name carries the `WF` prefix**: DocTypes, roles, reports, print formats and number cards.
   Naming series use `WF-`. Only the app, its module, its workspace and its route are called Workfolio. See [the registry](./domain-model.md#1-name-registry).
3. **One Frappe module**, `Workfolio`, which already exists.
4. **Six DocTypes.** Five records and one child table. A seventh needs a change to this file.
5. **Derived values are never stored.** Task counts, progress, received, outstanding and credit come from one
   server service, which every form, card, report, print format and API uses.
6. **Payments use Frappe's submit and cancel.** `docstatus` is the payment status. There is no second status field.
7. **Project status is manual.** Task progress and payments never change it.
8. **Client output is built from an allow-list** of fields. Internal fields are never fetched for it.
9. **Rules run in controllers**, so Desk, import, REST and the frontend cannot behave differently.
10. **Desk first, frontend second.** Desk stays supported after the frontend arrives.
11. **One currency per site**, taken from System Settings. None is hardcoded.
12. **A small internal tool.** Two or three trusted people use it. There are two roles, both see all money, and
    both submit and cancel payments. Clients never log in.

## Departures from the requirement document

| # | Requirement | This spec | Why |
|---|---|---|---|
| D1 | DocTypes `Client`, `Project`, `Project Task`, `Task Update`, `Task Update Step`, `Project Payment` | `WF Client`, `WF Project`, `WF Task`, `WF Task Update`, `WF Task Update Step`, `WF Payment` | DocType names are global to a site. ERPNext already ships `Project`, so the two could not share a site. Screens still say "Client", "Project" and so on |
| D2 | Reports named `Project Summary`, `Task Report`… | Prefixed with `WF` | ERPNext already ships a `Project Summary` report |
| D3 | Task status has four values, but §6.1 excludes "cancelled tasks" | `Cancelled` added as a fifth | The calculation needs a status that did not exist |
| D4 | Payment has a `Status` select | `docstatus` only | Two stores of one fact drift apart. Desk already shows and filters Draft, Submitted and Cancelled |
| D5 | Project is entered on a Task Update | Filled from the task. A different project is rejected | Removes an entry error and keeps the rule |
| D6 | "Attachment" fields on Task Update and Payment | The standard attachment sidebar, private files | §13 asks for the standard mechanism. It also allows more than one file |
| D7 | Report shows "approved client-visible notes", but no such field exists | Work Summary of client-visible updates. Technical Notes are always internal | Avoids a field nobody defined |
| D8 | `api/` inside the module folder | `workfolio/api/` in the app package | The requirement's own example paths (`workfolio.api.dashboard…`) need it there |
| D9 | `setup.py` | `pyproject.toml` only | v16 apps do not use `setup.py` |
| D10 | Endpoints for payment submit, payment cancel and task updates | Standard Frappe methods | They already run the lifecycle and permission checks. §8.4 asks for a small API |
| D11 | Workspace created in both Stage 0 and Stage 5 | Shell in Phase 0, filled as DocTypes arrive, finished in Phase 5 | One artefact, grown in order |
| D12 | Three roles, with a Read Only role | Two roles: `WF Manager` and `WF User` | Owner's decision, 2027-01-01. Everyone who has access is trusted with everything except deleting |
| D13 | Verified on a clean Frappe-only site | Built on an existing site. Independence is proven by tests that read the code | Owner's decision, 2027-01-01. CI can add the clean install once the repository has a remote |

## Phase map

Phase numbers match the requirement document's Stages 0–10. Size is relative effort (S < M < L), not a duration.

### Section 1 — Desk

| # | Phase | Delivers | Size | Milestone |
|---|---|---|---|---|
| 0 | [Foundation](./section-1-desk/phase-00-foundation.md) | Install, two roles, workspace shell, standalone tests | S | |
| 1 | [Clients and projects](./section-1-desk/phase-01-clients-projects.md) | Client and project records and rules | M | |
| 2 | [Tasks and progress](./section-1-desk/phase-02-tasks-progress.md) | Task lifecycle, reopening, project progress | M | |
| 3 | [Work documentation](./section-1-desk/phase-03-work-documentation.md) | Updates, steps, attachments, client task report | L | **M1** delivery workflow usable |
| 4 | [Payments](./section-1-desk/phase-04-payments.md) | Payment lifecycle, received, outstanding, credit | M | **M2** payment workflow usable |
| 5 | [Reports, dashboard and Desk gate](./section-1-desk/phase-05-reports-dashboard-gate.md) | Five reports, dashboard, project report, API contract, audit | L | **M3** 1.0.0 |

### Section 2 — Frontend

Phases 7 to 10 are outlines. Phase 11 was added after the release. Phase 6 confirmed their order and the list of screens (PD-29).

| # | Phase | Delivers | Size | Milestone |
|---|---|---|---|---|
| 6 | [Frontend foundation](./section-2-frontend/phase-06-frontend-foundation.md) | App shell, session, shared components | M | |
| 7 | [Dashboard, clients, projects](./section-2-frontend/phase-07-dashboard-clients-projects.md) | First useful screens | L | |
| 8 | [Tasks and documentation](./section-2-frontend/phase-08-tasks-documentation.md) | Daily work screens | L | **M4** daily work usable |
| 9 | [Payments and reports](./section-2-frontend/phase-09-payments-reports.md) | Remaining screens | M | |
| 10 | [Release](./section-2-frontend/phase-10-release.md) | Desk and frontend agreement, audit, release | M | **M5** 2.0.0 |
| 11 | [Professional theme and charts](./section-2-frontend/phase-11-professional-ui.md) | One branded style, and a dashboard with charts | M | |

```mermaid
flowchart LR
    P0[0 Foundation] --> P1[1 Clients + projects] --> P2[2 Tasks] --> P3[3 Documentation]
    P3 --> P4[4 Payments] --> P5[5 Reports] --> G{{Desk gate}}
    G --> P6[6 Foundation] --> P7[7 Projects] --> P8[8 Tasks] --> P9[9 Payments] --> P10[10 Release] --> P11[11 Theme + charts]
```

## Architecture

```mermaid
flowchart TB
    DESK["Section 1: Desk forms, lists, workspace"] -- save, submit, cancel --> CTRL[DocType controllers]
    FE["Section 2: frontend at /workfolio"] -. standard Frappe REST .-> CTRL
    FE -.-> API["workfolio/api (thin, guarded)"]
    API --> CTRL
    API --> SVC
    DESK --> SVC
    REP[Reports, cards, print formats] --> SVC
    SVC["workfolio/services (calculations, client-safe data)"] --> DB[(Workfolio DocTypes)]
    CTRL --> DB
```

```text
workfolio/                         <- repo root
  workfolio/                       <- app package: hooks.py, modules.txt
    workfolio/                     <- module "Workfolio"
      doctype/  report/  print_format/  number_card/  workspace/  sidebar/
    services/summary.py            <- progress, payment position, dashboard totals
    services/client_report.py      <- the only source of client-facing data
    api/                           <- created when first needed
    setup/install.py               <- roles
    tests/                         <- factories, standalone tests, end-to-end test
  frontend/                        <- Section 2 only
  specs/
```

## Definition of done (every phase)

- `bench --site <site> run-tests --app workfolio` passes twice in a row.
- `bench --site <site> migrate` runs twice cleanly.
- `ruff check` and `ruff format --check` are clean.
- Every TM id named in the phase has a test that cites it, or a recorded browser check where the matrix says so.
- The standalone tests (TM-S…) pass, including for everything added in this phase.
- The demo has been walked through in a browser as each role involved. `<site>` is the one in PD-25.
- The owner has confirmed the demo. Until then the phase is **Done (CI)**, not **Done**.

## Requirement coverage

| Requirement | Phase | Requirement | Phase |
|---|---|---|---|
| §5.1 Client | 1 | §8 Frontend | 6–9 |
| §5.2 Project | 1, 2, 4 | §9.1 Project Summary | 5 |
| §5.3 Task | 2 | §9.2 Task Report | 5 |
| §5.4–5.5 Update, steps | 3 | §9.3 Task Work / Completion | 3, 5 |
| §5.6 Payment | 4 | §9.4–9.5 Payment reports | 5 |
| §6.1 Progress | 2 | §10 Roles | 0, audited in 5 |
| §6.2 Payment position | 4 | §12 Testing | All |
| §7.1 Workspace | 0–5 | §12.3 End-to-end | 5, 10 |
| §7.3 Desk gate | 5 | §14 Future | Deferred |
