# Phase 8 — Tasks and documentation

> **Size:** L · **Depends on:** 7 · **Milestone:** M4 daily work usable · **Decisions:** PD-36 to PD-39

The owner settled PD-36 to PD-39 before 8A was built.

## Goal

A user does a full day's work (update tasks, document work, attach files) without opening Desk.

## Sections

| Section | Function | Slices | Works at the end |
|---|---|---|---|
| **8A** | Tasks | 8.1, 8.2 | Tasks are managed and progress follows |
| **8B** | Documentation | 8.3, 8.4 | Work is recorded and the client report opened |

- **Read:** requirement §8.3 D–E, `api-contract.md`.

## Slices

- **8.1 Task list and form.** Filters by project, status and priority. It opens with open tasks, the earliest
  due first (PD-37).
- **8.2 Task detail.** Status changes, completion, and *Reopen* with a reason (PD-38). Until 8B, its updates are a list
  that opens in Desk (PD-34).
- **8.3 Update form.** Work summary, reorderable steps, internal notes, files and the client-visible switch. The
  form makes clear what the client will see. Text is not lost when a save fails, and leaving the page
  with unsaved text asks first (PD-39).
- **8.4 History and report.** A timeline of whole updates (PD-36) with client-visible and internal badges, and a link to the Desk print
  format. The report is not built a second time.
- **Verify:** TM-T3, TM-T4 and TM-U3 on screen, TM-F2, TM-F5, TM-F7, TM-F8, TM-F9.

## Demo

Complete a task, add an update with two steps and a screenshot, and open the client PDF. Then reopen the task.
Check all of it in Desk.
