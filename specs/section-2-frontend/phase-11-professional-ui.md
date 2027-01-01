# Phase 11 — Professional theme and dashboard charts

> **Size:** M · **Depends on:** 10 · **Decisions:** PD-47 to PD-50

## Goal

A user opens Workfolio, sees in one look how money and work are going, and finds every screen in one consistent,
branded style.

## Sections

| Section | Function | Slices | Works at the end |
|---|---|---|---|
| **11A** | Theme | 11.1, 11.2 | Every screen in the new style, with nothing moved or renamed |
| **11B** | Dashboard charts | 11.3, 11.4 | The dashboard with figures, four charts and both lists |

- **Read:** domain model §5, `api-contract.md`, PD-19 to PD-22.
- **Needs a person:** approval of the look, and of PD-47 to PD-50.

## Slices

### 11.1 — Theme

- The theme re-values frappe-ui's own colour tokens in one file, `frontend/src/theme.css`. No component of frappe-ui
  is copied or overridden, so an update of frappe-ui keeps working.
- Indigo marks the main action, the current screen, switches, progress and the charts. Red, amber, green and blue keep
  their meaning as statuses. Neutral grays get a slight cool tint.
- A light shell with the sidebar on it, and the page as one white, rounded sheet that floats on the shell.
- **Verify:** the theme's own text colours have a contrast of at least 4.5:1, TM-F9.

### 11.2 — Screens

- Lists, side panels, the timeline, forms, one payment and the reports sit on cards. Layout, wording, fields and actions
  stay as PD-29 to PD-43 settled them. Progress gets a bar, a priority its level, and a client an initial.
- Printed reports do not change (PD-43).
- **Verify:** TM-F9, and every existing test unchanged.

### 11.3 — Chart data

- `dashboard.get_charts`, from `services/charts.py`. It is a function of its own, so the payment totals that read
  `get_summary` (PD-42) do not wait for it, and a fault in it leaves the figures on screen.
- Received and completed by month, projects by status, and the projects that owe most. Definitions are in PD-48 and PD-49.
- **Verify:** TM-R9, TM-R8, TM-A1, TM-A4, TM-X2, TM-X3.

### 11.4 — Dashboard

```text
Good morning, Ann                                [+ New project]
[Total value | Received | Outstanding | Credit                 ]
[  Payments received, 12 months, as an area under the figures  ]
[Projects | Active | Completed | Pending tasks | Completed tasks]
[Projects by status] [Tasks completed, 12 months] [Most outstanding]
[Tasks due soon              ] [Recent updates, as a feed      ]
```

- Charts come from `frappe-ui/charts`, which is already installed. They load after the page, because they are large.
- A chart never uses colour alone: statuses have a name and a count, and each month chart has its values in a table for
  screen readers.
- A status opens the project list filtered by it. A project that owes opens its page.
- **Verify:** TM-F5, TM-F6, TM-F9, TM-F10.

## Demo

Submit a payment dated this month. The last point of *Payments received*, the *Received* figure and the project under *Most
outstanding* all change by its amount. Cancel it, and they change back. Choose *On Hold* in the chart, and the list shows
those projects.

## Out of scope

Dark mode, a choice of colours, filters or a date range on the dashboard, and any change in Desk or the print formats.
