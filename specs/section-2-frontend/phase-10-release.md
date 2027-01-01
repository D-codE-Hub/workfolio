# Phase 10 — Release

> **Size:** M · **Depends on:** 8, 9 · **Decisions:** PD-44 to PD-46 · **Milestone:** M5 release 2.0.0

The owner settled PD-44 to PD-46 before 10A was built.

## Goal

Desk and the frontend agree, and 2.0.0 can be installed by following the README.

## Sections

| Section | Function | Slices | Works at the end |
|---|---|---|---|
| **10A** | Agreement and audit | 10.1, 10.2 | Both interfaces are proven the same |
| **10B** | Release | 10.3, 10.4 | 2.0.0 |

- **Needs a person:** acceptance of the end-to-end scenario, and the release itself.

## Slices

- **10.1 Agreement.** The end-to-end scenario in the frontend, with changes made in each interface and checked in
  the other. **Verify:** TM-E3, and TM-E1 again.
- **10.2 Audit.** Every role through the screens and by calling the API directly. Repeated or unneeded calls are
  removed. Lists are checked at the TM-R8 volume. **Verify:** TM-X1 to TM-X5, TM-A1 to TM-A4, TM-F1 to TM-F9.
- **10.3 Install and upgrade.** Asset build and upgrade from 1.0.0 with data on the chosen site, and the
  coexistence check again. The clean install and the upgrade run in CI (PD-45). **Verify:** TM-S1 to TM-S7.
- **10.4 Release.** Documentation, screenshots (PD-46), the apps screen icon (PD-44) and version 2.0.0. Tag it only when asked.
