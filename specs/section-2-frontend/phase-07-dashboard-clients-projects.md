# Phase 7 — Dashboard, clients and projects

> **Size:** L · **Depends on:** 6 · **Decisions:** PD-33 to PD-35

The owner settled PD-33 to PD-35 before 7A was built.

## Goal

A user sees where everything stands, and manages clients and projects without opening Desk.

## Sections

| Section | Function | Slices | Works at the end |
|---|---|---|---|
| **7A** | Dashboard and clients | 7.1, 7.2 | The home screen and client records |
| **7B** | Projects | 7.3, 7.4 | The project list and overview page |

- **Read:** requirement §8.3 A–C, `api-contract.md`.

## Slices

- **7.1 Dashboard.** Figures, tasks due soon and recent updates, from `dashboard.get_summary`.
- **7.2 Clients.** List, create, edit, and detail with the client's projects, on a page of its own (PD-33).
  Back from a client finds the list's search and filter as they were.
- **7.3 Project list.** Client, status, dates, cost and progress. Figures for a page come from one
  `project.get_summaries` call, not one call per row. Create and edit.
- **7.4 Project overview.** Details, progress, tasks, payment position, payment history and recent updates, laid out as in
  PD-30. Details and figures come from `project.get_overview`. Each tab lists every record in pages, from the standard
  list method (PD-35).
- **Screens not built yet** open in Desk, in a new tab (PD-34). Each later section replaces its links.
- **Verify:** TM-F3 to TM-F6, TM-F8, TM-F9, TM-X3 on screen.

## Demo

Create a client and project here, and open both in Desk. Change the status in Desk, reload, and see it here.
