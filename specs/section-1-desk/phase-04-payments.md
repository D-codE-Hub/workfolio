# Phase 4 — Payments

> **Size:** M · **Depends on:** 2 · **Milestone:** M2 payment workflow usable · **Decisions:** PD-3, PD-15 to PD-18, PD-28

## Goal

Either role knows exactly what each client has paid and still owes, with a history that cannot be
quietly changed.

## Sections

| Section | Function | Slices | Works at the end |
|---|---|---|---|
| **4A** | Payment record | 4.1, 4.2 | Payments are drafted, submitted, cancelled and corrected |
| **4B** | Payment position | 4.3, 4.4 | The project shows received, outstanding or credit |

- **Read:** domain model §3.6, §4.2, §5, §6 (INV-3, INV-7, INV-8), §7.

## Slices

### 4.1 — WF Payment

- All fields in §3.6, submittable, with no field editable after submission.
- Controller: client always from the project, amount above zero, no future date, no deletion once cancelled.
- A transaction reference already on another payment that is not cancelled gives a warning naming that payment.
  It never blocks the save (PD-28).
- The project controller refuses a change of client once any payment exists.
- **Verify:** TM-Y1, TM-Y2, TM-Y3, TM-Y6, TM-Y7, TM-Y8, TM-Y10, TM-P7, TM-P8.

### 4.2 — Form, list and roles

- List: date, project, client, amount, mode and status. Filters: project, client, mode, date.
- Both roles draft, submit, cancel and amend. Only the Manager can delete a draft.
- Add Payments to the workspace and sidebar.
- **Verify:** TM-X1, TM-X4, TM-X5.

### 4.3 — Payment position

- Add `received`, `outstanding` and `credit` to `services/summary.py`, in a second query of its own.
- **Verify:** TM-Y4, TM-Y5, TM-Y9, TM-T11 again, TM-X3.

### 4.4 — Project form

- Shows cost, received, and either *Outstanding* or *Credit (overpaid)*. Never a negative outstanding.
- Lists the project's payments with their status. *Add Payment* fills in the project.
- **Verify:** TM-P9 (second half).

## Demo

On a project worth 100,000:

1. As User, draft a payment of 20,000. Received is still 0.
2. Still as User, submit it, then submit another of 30,000. Received 50,000, outstanding 50,000.
3. Cancel the second. Received 20,000, outstanding 80,000. Amend it to 90,000 and submit: credit 10,000.
4. Mark the project Completed while money is outstanding on another project. It is allowed.

## Out of scope

Invoices, tax, refunds, receipts for clients, and splitting one payment over several projects.
