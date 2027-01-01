# Phase 9 — Payments and reports

> **Size:** M · **Depends on:** 7 · **Decisions:** PD-40 to PD-43

The owner settled PD-40 to PD-43 before 9A was built.

## Goal

Either role records and corrects payments, and runs all five reports, in the frontend.

## Sections

| Section | Function | Slices | Works at the end |
|---|---|---|---|
| **9A** | Payments | 9.1, 9.2 | The whole payment lifecycle |
| **9B** | Reports | 9.3 | All five reports |

- **Read:** requirement §8.3 F–G, `api-contract.md`.

## Slices

- **9.1 Payment list and form.** The client appears when a project is chosen. The server sets it.
  Totals stand above the list (PD-42), and a payment opens on its own page (PD-40).
- **9.2 Submit, cancel and amend.** Standard Frappe methods, with a confirmation that names the amount and project (PD-41).
- **9.3 Reports.** One report page that runs Frappe's standard report method, with filters, export and print (PD-43).
  Not five separate pages, and no second copy of any report's logic.
- **Verify:** TM-Y4 and TM-Y7 on screen, TM-X3 to TM-X5, TM-F3 to TM-F6, TM-F9.

## Demo

Repeat the Phase 4 demo here, and compare each report with Desk.
