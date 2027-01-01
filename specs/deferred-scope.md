# Deferred scope

Not in the MVP. Each item waits until its entry condition is true, then gets its own spec.

| Item | Start when | Note for the MVP |
|---|---|---|
| Per-project access and task assignment | A second person must not see every project | Queries already go through `get_list` (FC11), so this adds rules, not rewrites |
| Timesheets | Work is billed by the hour | |
| Client portal | Clients ask for live progress | `services/client_report.py` is already client-safe |
| Email or WhatsApp updates | Reports are being sent by hand every week | |
| Milestones and payment schedules | A project has agreed stage payments | |
| Separate invoicing integration | Invoices are needed from the same data | Would be a second app, so Workfolio stays standalone |
| Multi-currency | A project is agreed in a second currency | |
| Calendar view and reminders | Due dates are being missed | |
| Project templates | The same task list is typed a third time | |
| AI summaries | Update history is too long to read | |
| Files attached to the client PDF | Sending files separately becomes a burden | See PD-13 |
| Progress column in the Desk project list | The Project Summary report is not enough | Needs a stored value, which changes locked decision 5 |

Ruled out by the requirements (§3.2): accounting ledger, tax, invoices, CRM pipeline, HR, Gantt, sprints,
resource planning, approval workflows, mobile app.
