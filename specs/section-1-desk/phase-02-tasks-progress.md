# Phase 2 — Tasks and progress

> **Size:** M · **Depends on:** 1 · **Decisions:** PD-6 to PD-10, PD-27

## Goal

A WF User runs a project's tasks from start to finish, and the project shows its true progress.

## Sections

| Section | Function | Slices | Works at the end |
|---|---|---|---|
| **2A** | Tasks | 2.1, 2.2 | Tasks are created, filtered and completed |
| **2B** | Progress | 2.3, 2.4 | The project form shows task counts and progress |

- **Read:** domain model §3.3, §4.1, §5, §6 (INV-4, INV-5, INV-10, INV-11), §7.

## Slices

### 2.1 — WF Task

- All fields in §3.3.
- Controller: dates, and the effects of entering or leaving Completed (§4.1). Recording the reopening in an
  update arrives in 3.3, because that DocType does not exist yet.
- **Verify:** TM-T1, TM-T2, TM-T3, TM-T5, TM-T7. The date half of TM-T4 and TM-T6.

### 2.2 — Task form and list

- List: title, project, priority, status, due date. Filters: project, status, priority. Overdue tasks stand out (PD-27).
- *Mark Complete* button. It sets the status and saves. The controller does the rest.
- The project form links to its tasks and creates one with the project filled in.
- Add Tasks to the workspace and sidebar, and permission rows to TM-X1.
- **Verify:** TM-P6, TM-X1.

### 2.3 — Summary service

- `services/summary.py` takes many projects and returns task counts and progress (FC9).
- It is the only place these are calculated. Phase 4 adds money to it.
- **Verify:** TM-T8 (progress column), TM-T9, TM-T10, TM-T11.

### 2.4 — Progress on the project form

- The form loads the summary and shows total, completed, open and progress, read-only.
- **Verify:** TM-P9 (first half).

## Demo

1. Add five tasks to the project and complete two. Progress is 40%.
2. Cancel one open task. Progress is 50%, and total tasks is 4.
3. Reopen a completed task. Its completion date is empty.
4. Complete everything. Progress is 100%, and the project status has not moved.

## Out of scope

Task assignment, dependencies, percentage per task, Gantt and Kanban setup.
