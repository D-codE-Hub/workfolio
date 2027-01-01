# Domain model

## 1. Name registry

These names are global to a Frappe site. Add a name here before creating it.

| Kind | Names |
|---|---|
| Module | `Workfolio` |
| DocTypes | `WF Client`, `WF Project`, `WF Task`, `WF Task Update`, `WF Task Update Step`, `WF Payment` |
| Roles | `WF Manager`, `WF User` |
| Reports | `WF Project Summary`, `WF Task Report`, `WF Task Work Report`, `WF Project Payment Summary`, `WF Payment History` |
| Print formats | `WF Task Completion`, `WF Project Progress` |
| Number cards | `WF Total Projects`, `WF Active Projects`, `WF Completed Projects`, `WF Pending Tasks`, `WF Completed Tasks`, `WF Total Value`, `WF Received`, `WF Outstanding`, `WF Credit` |
| Custom HTML block | `WF Dashboard Lists` |
| Workspace, sidebar | `Workfolio` |
| Naming series | `WF-CLI-.####`, `WF-PRJ-.####`, `WF-TSK-.#####`, `WF-UPD-.#####`, `WF-PAY-.#####` |
| Web route | `/workfolio`, reserved for Section 2 |

**What was checked (2027-01-01).** No name above exists in any app in this bench, which includes ERPNext, HRMS,
Healthcare and Helpdesk. The names avoided are ERPNext's: `Project` and `Task` (DocTypes), `Project Summary`
(report and chart) and `Projects` (workspace). Frappe CRM is not in this bench, so it is covered by the prefix
and not by a check.

Naming series need a prefix too. Frappe keeps one counter per prefix for the whole site, so another app using
the same prefix would share its numbers.

**On screen**, labels, sidebar items and buttons say Client, Project, Task, Update and Payment. Desk prints DocType
names in titles and buttons, so `translations/en.csv` maps each one to its name on screen. Add a line for each new DocType.

## 2. Relationships

```mermaid
erDiagram
    CLIENT ||--o{ PROJECT : has
    PROJECT ||--o{ TASK : contains
    TASK ||--o{ TASK_UPDATE : "documented by"
    TASK_UPDATE ||--o{ STEP : lists
    PROJECT ||--o{ PAYMENT : receives
```

## 3. DocTypes

All five records: `track_changes` on. All but WF Payment, which goes by its number: a title field, and the title shown in links. 🔒 marks an **internal** field: `print_hide` on, and never
in client output.

### 3.1 WF Client

| Field | Type | Required | Notes |
|---|---|---|---|
| `naming_series` | Select | Yes | `WF-CLI-.####` |
| `client_name` | Data | Yes | Title field |
| `company_name` | Data | | |
| `status` | Select | Yes | Active (default), Inactive |
| `email` | Data (Email) | | Format checked |
| `phone` | Data (Phone) | | |
| `address` | Small Text | | |
| `notes` 🔒 | Small Text | | |

### 3.2 WF Project

| Field | Type | Required | Notes |
|---|---|---|---|
| `naming_series` | Select | Yes | `WF-PRJ-.####` |
| `project_name` | Data | Yes | Title field |
| `client` | Link → WF Client | Yes | The picker offers active clients only |
| `status` | Select | Yes | Not Started (default), In Progress, On Hold, Completed, Cancelled |
| `start_date`, `expected_end_date` | Date | | |
| `project_cost` | Currency | Yes | Default 0, not negative |
| `description` | Text Editor | | |
| `notes` 🔒 | Small Text | | |

The form also shows a read-only summary (§5). It is loaded with the form and is not a set of fields.

### 3.3 WF Task

| Field | Type | Required | Notes |
|---|---|---|---|
| `naming_series` | Select | Yes | `WF-TSK-.#####` |
| `task_title` | Data | Yes | Title field |
| `project` | Link → WF Project | Yes | Indexed |
| `priority` | Select | Yes | Low, Medium (default), High, Urgent |
| `status` | Select | Yes | To Do (default), In Progress, On Hold, Completed, Cancelled. §4.1 |
| `start_date`, `due_date` | Date | | |
| `completed_date` | Date | | Shown when Completed |
| `description` | Text Editor | | |
| `remarks` 🔒 | Small Text | | |

### 3.4 WF Task Update

| Field | Type | Required | Notes |
|---|---|---|---|
| `naming_series` | Select | Yes | `WF-UPD-.#####` |
| `task` | Link → WF Task | Yes | Indexed. Cannot change after creation |
| `project` | Link → WF Project | Yes | Read-only, filled from the task |
| `update_date` | Date | Yes | Default today |
| `update_title` | Data | Yes | Title field |
| `client_visible` | Check | | Default 0 (PD-11). Not copied by *Duplicate* |
| `work_summary` | Text Editor | Yes | Reaches the client when the update is client-visible |
| `steps` | Table → WF Task Update Step | | |
| `technical_notes` 🔒 | Text Editor | | The label says "Internal" |

### 3.5 WF Task Update Step (child table)

| Field | Type | Required | Notes |
|---|---|---|---|
| `description` | Small Text | Yes | |
| `remarks` 🔒 | Small Text | | |

Step No. is the built-in row number (`idx`). A second number would disagree with it after a row is dragged.

### 3.6 WF Payment (submittable)

| Field | Type | Required | Notes |
|---|---|---|---|
| `naming_series` | Select | Yes | `WF-PAY-.#####` |
| `project` | Link → WF Project | Yes | Indexed |
| `client` | Link → WF Client | Yes | Read-only. The server always sets it from the project |
| `payment_date` | Date | Yes | Default today |
| `amount` | Currency | Yes | Greater than zero |
| `payment_mode` | Select | Yes | Bank Transfer, UPI, Cash, Other |
| `transaction_reference` | Data | | A repeat gives a warning, not an error (PD-28) |
| `notes` 🔒 | Small Text | | |
| `amended_from` | Link → WF Payment | | Standard |

No field may be edited after submission.

## 4. Lifecycles

### 4.1 Task

Any status can change to any other. Crossing into or out of `Completed` has effects:

| Change | The server does |
|---|---|
| Any → Completed | Sets `completed_date` to today if empty |
| Completed → any other | Clears `completed_date` and adds one internal Task Update (PD-7) |
| Saved while not Completed | `completed_date` is empty, whatever was sent |

The *Reopen* button sets In Progress and asks for the reason. A plain status change records that none was given.

This runs in the controller, so the form, list bulk edit, import and REST all behave the same.

### 4.2 Payment

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Submitted: submit (counted)
    Draft --> [*]: delete
    Submitted --> Cancelled: cancel (no longer counted)
    Cancelled --> Draft: amend (a new record linked to the old)
```

### 4.3 Project

Manual in every direction. No other record changes it.

## 5. Calculations

One module, `services/summary.py`, takes a list of projects and returns every figure. Nothing else calculates them.

| Figure | Rule |
|---|---|
| `total_tasks` | Tasks whose status is not Cancelled |
| `completed_tasks` | Tasks with status Completed |
| `open_tasks` | `total_tasks - completed_tasks` |
| `progress` | `completed ÷ total × 100`, rounded down to one decimal. 0 with no tasks |
| `received` | Sum of `amount` of submitted payments |
| `outstanding` | `max(project_cost - received, 0)` |
| `credit` | `max(received - project_cost, 0)` |

Tasks and payments are totalled in **two separate grouped queries**. Joining both to projects in one query
repeats each payment once per task and inflates the money.

### Worked examples

| # | Cost | Payments | Tasks | Received | Outstanding | Credit | Progress |
|---|---|---|---|---|---|---|---|
| E1 | 100,000 | none | none | 0 | 100,000 | 0 | 0 |
| E2 | 100,000 | 20,000 draft | 5, 2 completed | 0 | 100,000 | 0 | 40 |
| E3 | 100,000 | 20,000 + 30,000 submitted | 5, 2 completed | 50,000 | 50,000 | 0 | 40 |
| E4 | 100,000 | 20,000 submitted, 30,000 cancelled | 5, 5 completed | 20,000 | 80,000 | 0 | 100 |
| E5 | 100,000 | 120,000 submitted | 3, 1 completed | 120,000 | 0 | 20,000 | 33.3 |
| E6 | 0 | 5,000 submitted | 4, 2 completed, 1 cancelled | 5,000 | 0 | 5,000 | 66.6 |
| E7 | 1,000 | none | 2,000, 1,999 completed | 0 | 1,000 | 0 | 99.9 |

Dashboard totals for E3 and E5 together: outstanding 50,000 and credit 20,000. Never 30,000 (PD-20).

## 6. Invariants

| ID | Always true |
|---|---|
| INV-1 | A new project, or a project whose client is changed, has an active client. Existing projects of an inactive client stay editable |
| INV-2 | Project cost is not negative. Expected End Date is not before Start Date |
| INV-3 | A record that another record links to cannot be deleted, including through a cancelled payment |
| INV-4 | `completed_date` is set exactly when a task is Completed |
| INV-5 | Due Date is not before Start Date |
| INV-6 | An update's project is its task's project. A task with updates cannot move to another project |
| INV-7 | A payment's client is its project's client. A project with payments cannot change client |
| INV-8 | Only submitted payments count, and they cannot be edited |
| INV-9 | Client output contains no internal field, and nothing from an update that is not client-visible |
| INV-10 | Project status changes only when a user changes it |
| INV-11 | No derived figure is stored |
| INV-12 | Workfolio works the same with or without any other app on the site |

INV-3 is Frappe's own link check, plus one rule. Desk's *Delete All* deletes the linked records first, which gets
past that check, so `services/deletion.py` refuses it (PD-26). Every record DocType calls it from `on_trash`.

## 7. Permissions

C create, R read, W write, D delete, S submit, X cancel, A amend.

| DocType | WF Manager | WF User |
|---|---|---|
| Client, Project, Task, Task Update | C R W D | C R W |
| Payment | C R W D S X A | C R W S X A |
| All reports, print formats and dashboard figures | Yes | Yes |

- The one difference is **deleting**. Both roles see every record and every amount.
- Administrator has full access. System Manager gets nothing by itself. Give that person a WF role. Other users of the site, without a WF role, see nothing.
- Print and email are off for WF Task Update, for both roles. Clients receive the task or project print format, which filters updates.
- Access is per role, not per project. Per-project access is [deferred](./deferred-scope.md).
