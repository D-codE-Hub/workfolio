# Phase 3 — Work documentation

> **Size:** L · **Depends on:** 2 · **Milestone:** M1 delivery workflow usable · **Decisions:** PD-7, PD-11 to PD-14

## Goal

A WF User documents work as it happens, and gives the client a report that is safe to send.

## Sections

| Section | Function | Slices | Works at the end |
|---|---|---|---|
| **3A** | Updates and history | 3.1, 3.2, 3.3 | Each task has a dated work history |
| **3B** | Client report | 3.4, 3.5 | A task report is printed without internal content |

- **Read:** domain model §3.4, §3.5, §4.1, §6 (INV-6, INV-9), §7.
- **Needs a person:** approval of the report's layout and wording.

## Slices

### 3.1 — WF Task Update and steps

- All fields in §3.4 and §3.5.
- Controller: fill or reject the project, fixed task, no future date.
- The task controller refuses a change of project once updates exist.
- **Verify:** TM-U1, TM-U2, TM-U4, TM-U5, TM-U6, TM-U10.

### 3.2 — Attachments and history

- Attachments through the standard sidebar, private (FC18).
- The task form shows its updates newest first: date, title, a client-visible or internal badge, and a link. An
  *Add Update* button fills in the task.
- Add Updates to the workspace and sidebar, and permission rows to TM-X1.
- **Verify:** TM-U3, TM-U7, TM-X1.

### 3.3 — Reopening

- Leaving Completed adds one internal update (PD-7).
- A *Reopen* button asks for a reason and calls `workfolio.api.task.reopen`, which saves the task through the
  same controller.
- **Verify:** TM-T4, TM-T6.

### 3.4 — Client-safe data

- `services/client_report.py` returns the client, project, task and its client-visible updates, oldest first,
  using named fields only (FC10, PD-12).
- Write the marker test **before** the print format.
- **Verify:** TM-U8 at service level, TM-U12.

### 3.5 — Print format `WF Task Completion`

- Uses only the service from 3.4. A4, readable in black and white, with the site's letterhead if it has one.
- Check early that private images in the work summary appear in the PDF. If they do not, record the finding and
  solve it here, without making files public.
- **Verify:** TM-U8 on the rendered page, TM-U9, TM-U11.

## Demo

1. Add two updates to one task: one client-visible with three steps and a screenshot, and one internal.
2. Both appear in the task's history.
3. Print the report and save the PDF. Only the first update is in it, without its technical notes.
4. Reopen the task with a reason. The reason is in the history and not in the report.

## Out of scope

Emailing the report. Merging attached files into the PDF (PD-13).
