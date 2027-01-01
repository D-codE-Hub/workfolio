# Phase 7 — Dashboard, clients and projects

> **Size:** L · **Depends on:** 6

Outline until Phase 6 ends.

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
- **7.2 Clients.** List, create, edit, and detail with the client's projects.
- **7.3 Project list.** Client, status, dates, cost and progress. Figures for a page come from one
  `project.get_summaries` call, not one call per row. Create and edit.
- **7.4 Project overview.** Details, progress, tasks, payment position, payment history and recent updates, from
  `project.get_overview`. Links into Phase 8 and 9 screens appear as those are built.
- **Verify:** TM-F3 to TM-F6, TM-F8, TM-F9, TM-X3 on screen.

## Demo

Create a client and project here, and open both in Desk. Change the status in Desk, reload, and see it here.
