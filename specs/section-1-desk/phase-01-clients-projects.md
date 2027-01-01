# Phase 1 — Clients and projects

> **Size:** M · **Depends on:** 0 · **Decisions:** PD-1 to PD-5

## Goal

A WF User keeps clients and projects in Desk, and bad data is refused wherever it comes from.

## Sections

| Section | Function | Slices | Works at the end |
|---|---|---|---|
| **1A** | Clients | 1.1 | Clients are created, found and deactivated |
| **1B** | Projects | 1.2, 1.3, 1.4 | Projects are agreed, dated and priced |

- **Read:** domain model §1, §3.1, §3.2, §6 (INV-1 to INV-3), §7.

## Slices

### 1.1 — WF Client

- All fields in §3.1, with permissions from §7.
- List: name, company, phone, status with colour. Search by name, company, email and phone.
- `tests/factories.py` starts here.
- **Verify:** TM-C1 to TM-C3.

### 1.2 — WF Project

- All fields in §3.2.
- Controller: active client, cost and dates (INV-1, INV-2).
- **Verify:** TM-P1 to TM-P5, TM-C4.

### 1.3 — Project form and list

- Form sections: Overview, Schedule and cost, Description, Internal notes. The client picker offers active
  clients only.
- List: name, client, status with colour, end date. Filters: client and status.
- The client form links to its projects, and creates one with the client filled in.
- **Verify:** browser walk of the demo.

### 1.4 — Permissions and workspace

- Start the table-driven permission test. Every later phase adds rows.
- Add Clients and Projects to the workspace and sidebar.
- **Verify:** TM-X1, TM-X3 and TM-X5 for these DocTypes.

## Demo

1. As User, create a client, then a project worth 100,000 from the client form.
2. Try an end date before the start date. It is refused, and the message names the field.
3. Deactivate the client. It is gone from the picker, and the existing project still saves.
4. Try to delete the client as Manager. It is refused, naming the project.
5. As User, open the project and see its cost. There is no delete option.

## Out of scope

Progress (Phase 2). Payment figures, and the rule that locks a project's client (Phase 4).
