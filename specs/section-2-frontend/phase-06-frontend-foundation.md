# Phase 6 — Frontend foundation

> **Size:** M · **Depends on:** Desk gate · **Decisions:** PD-29 to PD-32

Slice 6.1 confirmed the order of Phases 7–9.

## Goal

A signed-in user opens `/workfolio` and sees an app shell reading real, permitted data.

## Sections

| Section | Function | Slices | Works at the end |
|---|---|---|---|
| **6A** | Plan and toolchain | 6.1, 6.2 | The frontend builds and is served by Frappe |
| **6B** | Shell and components | 6.3, 6.4 | One real list loads through shared components |

- **Read:** requirement §8, `api-contract.md`.
- **Needs a person:** approval of the screen list and wireframes.

## Slices

### 6.1 — Screens

- Wireframes for requirement §8.3, adjusted by the list kept since 1.0.0. Agree on the daily path first: open a
  project, update a task, add an update.

The project page (PD-30), which holds most of that path:

```text
Projects / Website            [Edit] [+ Task]
---------------------------------------------
Tasks  Updates  Payments     | Acme Ltd
                             | In Progress
[ ] Login page   High  3 Jan | Progress   60%
[ ] API fix      Med   5 Jan | Cost   100,000
[x] Home page    Low         | Recvd   55,000
                             | Due     45,000
```

### 6.2 — Toolchain

- `frontend/`: Vue 3, Vite, TypeScript and frappe-ui. Apps in this bench use frappe-ui versions from 0.1 to 1.3,
  so choose one current stable version, test it on this Frappe, and pin it exactly.
- `bench build` builds it. The `/workfolio` route serves it. CI builds it too.

### 6.3 — Session and API layer

- Login redirect, current user and roles, CSRF token, logout and expired session.
- One typed wrapper for each function in `api-contract.md`, plus the standard methods. No call outside this layer.
- **Verify:** TM-F1, TM-F2, TM-F3.

### 6.4 — Shell and shared components

- Navigation limited by role. Components: list with filters and pages, form, dialog, status badge, money and
  date display, and empty, loading and error states.
- Prove them on the client list.
- **Verify:** TM-F4, TM-F5, TM-F9.

## Out of scope

A state-management library, offline use, and dark mode.
