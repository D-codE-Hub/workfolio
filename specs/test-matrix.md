# Test matrix

Tests are written from this file first. Each names its TM id in a docstring, so `grep -r "TM-Y4" workfolio`
finds the proof. **(B)** marks a browser check, recorded in `progress.md`.

## S — Standalone · Phases 0, 5, 10

| ID | Scenario |
|---|---|
| TM-S1 | Installs on the chosen site. Migrating twice changes nothing |
| TM-S2 | Every DocType, role, report, print format, number card and naming series shipped by the app carries the prefix |
| TM-S3 | No Python file imports another app, and every Link field points to a Workfolio or Frappe DocType |
| TM-S4 | No hook, custom field or property setter touches a DocType we do not own |
| TM-S5 | Beside ERPNext on the same site, a `WF Project` is created and ERPNext's `Project` DocType, reports and workspace are unchanged **(B)** |
| TM-S6 | Every name in the registry is free in every app in this bench |
| TM-S7 | Both roles exist after installing, before any migrate |

## C — Clients · Phase 1

| ID | Scenario |
|---|---|
| TM-C1 | A client is created with a name only, is Active, and gets a `WF-CLI-` number |
| TM-C2 | A badly formed email is refused |
| TM-C3 | Two clients with the same name can exist |
| TM-C4 | A client with a project cannot be deleted. One without can |

## P — Projects · Phases 1, 2, 4

| ID | Scenario |
|---|---|
| TM-P1 | A project needs a name and an existing client |
| TM-P2 | An inactive client is refused on a new project, and when changing a project's client |
| TM-P3 | A project whose client became inactive later can still be saved |
| TM-P4 | A negative cost is refused. Zero is allowed |
| TM-P5 | An end date before the start date is refused. Equal dates, or only one date, are allowed |
| TM-P6 | A project with a task cannot be deleted |
| TM-P7 | A project with a payment cannot be deleted, even if that payment is cancelled |
| TM-P8 | The client can change before the first payment and not after |
| TM-P9 | Completing every task leaves the project status unchanged. A project can be Completed while money is outstanding |

## T — Tasks and progress · Phase 2

| ID | Scenario |
|---|---|
| TM-T1 | A task needs a title and an existing project |
| TM-T2 | A due date before the start date is refused |
| TM-T3 | Completing sets today's date. A date already given is kept. A future date is refused |
| TM-T4 | Reopening clears the date and adds exactly one internal update, with the old date and the reason |
| TM-T5 | Saving a completed task again adds no update and keeps its date |
| TM-T6 | The form, bulk edit and REST give the same result for TM-T3 and TM-T4 |
| TM-T7 | A Completed Date sent with an unfinished task is dropped |
| TM-T8 | Progress matches worked examples E1 to E7 |
| TM-T9 | Cancelling a task changes both counts. Reopening it restores them |
| TM-T10 | Moving a task without updates to another project changes both projects' progress |
| TM-T11 | Summaries for 1 project and for 50 use the same number of queries |

## U — Work documentation · Phase 3

| ID | Scenario |
|---|---|
| TM-U1 | An update needs a task, date, title and summary. Its project is filled in |
| TM-U2 | An update sent with another project is refused |
| TM-U3 | Several updates on one task are all kept and shown newest first |
| TM-U4 | Steps keep their order after one is moved |
| TM-U5 | A task with updates cannot change project or be deleted |
| TM-U6 | A future update date is refused, and the task of an update cannot change |
| TM-U7 | An attached file is private. A user without a WF role cannot open it |
| TM-U8 | With a unique marker in every internal field and in a hidden update, the client task report contains none of them |
| TM-U9 | Frappe's Standard print format of a task, project or client also hides internal fields |
| TM-U10 | A new update is not client-visible until it is ticked |
| TM-U11 | The client report downloads as PDF, with an image from the work summary visible **(B)** |
| TM-U12 | A task with no client-visible updates prints a clear message, not an empty page |

## Y — Payments · Phase 4

| ID | Scenario |
|---|---|
| TM-Y1 | The client comes from the project, whatever is sent |
| TM-Y2 | Zero and negative amounts are refused |
| TM-Y3 | A future payment date is refused |
| TM-Y4 | Drafts do not count. Submitting adds to received. Cancelling removes it |
| TM-Y5 | Received, outstanding and credit match worked examples E1 to E7 |
| TM-Y6 | A submitted payment cannot be edited, including over REST |
| TM-Y7 | Amending a cancelled payment creates a linked draft, and the original stays |
| TM-Y8 | A submitted or cancelled payment cannot be deleted. A draft can |
| TM-Y9 | A project with several tasks **and** several payments totals correctly (no repeated rows) |
| TM-Y10 | A transaction reference used on another payment gives a warning and still saves. A cancelled payment or an empty reference gives none |

## R — Reports and dashboard · Phase 5

| ID | Scenario |
|---|---|
| TM-R1 | Every report returns the columns listed in requirement §9 |
| TM-R2 | Each filter works alone, and all work together |
| TM-R3 | Report figures equal the project form's figures |
| TM-R4 | Each dashboard figure matches its definition in PD-19 to PD-22 |
| TM-R5 | Outstanding and credit are totalled separately |
| TM-R6 | Reports with no matching data show an empty result, not an error |
| TM-R7 | The project progress report passes the TM-U8 marker test and shows no money |
| TM-R8 | With 500 projects, 10,000 tasks and 2,000 payments, created inside a test and rolled back, each report and the dashboard respond within 2 seconds on the development machine |
| TM-R9 | Each dashboard chart matches its definition in PD-48 to PD-50, and agrees with the figures of TM-R4 |

## X — Permissions · every phase, audited in 5

| ID | Scenario |
|---|---|
| TM-X1 | One table-driven test covers every role, DocType and action in [domain model §7](./domain-model.md#7-permissions) |
| TM-X2 | A user without a WF role sees no record, report, card or API result |
| TM-X3 | Both roles see project cost, payments, money reports and dashboard money |
| TM-X4 | Both roles submit, cancel and amend payments, including over REST |
| TM-X5 | Only WF Manager deletes, and the server refuses a WF User over REST |
| TM-X6 | Desk's *Delete All* is refused for a record with links, and nothing is deleted. Deleting one by one works |

## A — API · Phase 5

| ID | Scenario |
|---|---|
| TM-A1 | Every API function refuses a guest, and a user without permission |
| TM-A2 | An unknown or forbidden name gives an error that reveals nothing about the record |
| TM-A3 | Figures from the API equal the form's |
| TM-A4 | Each response has exactly the documented fields |

## E — End to end · Phases 5, 10

| ID | Scenario |
|---|---|
| TM-E1 | Requirement §12.3, steps 1 to 15, as one automated server test |
| TM-E2 | The same steps by hand in Desk, as Manager and User **(B)** |
| TM-E3 | The same steps in the frontend. Desk shows the same records and figures **(B)** |

## F — Frontend · Phases 6–10

| ID | Scenario |
|---|---|
| TM-F1 | A guest is sent to login and returns to the page asked for |
| TM-F2 | An expired session shows a login prompt and does not lose typed text |
| TM-F3 | A server validation message appears beside the form, unchanged |
| TM-F4 | Each role sees only actions it may perform, and the server refuses them if called directly |
| TM-F5 | Every list has loading, empty and error states, and loads in pages |
| TM-F6 | Figures on screen equal the API's. No amount or percentage is calculated in the browser |
| TM-F7 | A file can be attached, opened and removed by a permitted user |
| TM-F8 | Two people editing one record: the second save is refused with a clear message |
| TM-F9 | Every screen works at 1440 and 768 pixels wide, and with the keyboard **(B)** |
| TM-F10 | Each chart shows the server's values, names its parts in text, and has its own loading, empty and error state |
