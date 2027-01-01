# Product decisions (PD)

Rules the requirement document leaves open or states two ways. Each has a proposed default, so work can start.
Confirmed rows were decided by the owner on the date shown. The rest are Proposed. Change the status here when
one is confirmed or altered.

"Cost to change" is the cost after the phase is built.

## Before Phase 0

| ID | Question | Proposed default | Cost to change | Status |
|---|---|---|---|---|
| PD-25 | Which existing site is Workfolio installed on? | `entrova.com`. No new site is created | Medium: data must be moved | Confirmed 2027-01-01 |

## Before Phase 1

| ID | Question | Proposed default | Cost to change | Status |
|---|---|---|---|---|
| PD-1 | What prefix avoids name conflicts? | `WF` on every global name, `WF-` on naming series | **High**: renames tables and roles | Confirmed 2027-01-01 |
| PD-2 | How are clients identified? | By number (`WF-CLI-0001`), with the client name shown everywhere. Two clients may share a name | Medium | Confirmed 2027-01-01 |
| PD-3 | May a project's client change? | Yes, until it has a payment of any status. After that, no | Low | Confirmed 2027-01-01 |
| PD-4 | Who may see money? | Everyone with a Workfolio role. Cost, payments and money columns are never restricted | Low | Confirmed 2027-01-01 |
| PD-5 | Which roles are there, and how do they differ? | `WF Manager` and `WF User`. They do the same work. Only the Manager deletes, and only records nothing links to | Low | Confirmed 2027-01-01 |
| PD-26 | May Desk's *Delete All* remove a record together with everything linked to it? | No. The server refuses it, and the linked records are deleted one by one | Low | Confirmed 2027-01-01 |

## Before Phase 2

| ID | Question | Proposed default | Cost to change | Status |
|---|---|---|---|---|
| PD-6 | What does a cancelled task mean? | Work that will not be done. It is left out of both progress counts and can be reopened | Low | Confirmed 2027-01-01 |
| PD-7 | How is reopening recorded? | The server adds an internal Task Update with the old completion date and a reason. The *Reopen* button asks for the reason. A plain status change gets a standard one | Low | Confirmed 2027-01-01 |
| PD-8 | How is progress rounded? | Down, to one decimal. 100% appears only when every counted task is complete | Low | Confirmed 2027-01-01 |
| PD-9 | May tasks be added to a completed or cancelled project? | Yes. The status is manual and does not lock the project | Low | Confirmed 2027-01-01 |
| PD-10 | May the Completed Date be edited? | Yes, while the task is Completed, and not to a future date. It may be before the Start Date | Low | Confirmed 2027-01-01 |
| PD-27 | Which tasks stand out as overdue in the task list? | Any past its Due Date that is not Completed or Cancelled, whatever its project's status | Low | Confirmed 2027-01-01 |

## Before Phase 3

| ID | Question | Proposed default | Cost to change | Status |
|---|---|---|---|---|
| PD-11 | Is a new update client-visible by default? | No. Someone must tick it, so a forgotten box hides work and never leaks it | Low | Confirmed 2027-01-01 |
| PD-12 | What from an update reaches the client? | Date, title, work summary, step descriptions and attachment file names. Never technical notes, step remarks, task remarks, or client and project notes | Low | Confirmed 2027-01-01 |
| PD-13 | Are attachments included in the report? | File names only. Images placed inside the work summary do print. Files stay private, so they are sent separately | Medium | Confirmed 2027-01-01 |
| PD-14 | May an update be edited later? | Yes, with changes tracked. Its date cannot be in the future, and its task cannot change | Low | Confirmed 2027-01-01 |

## Before Phase 4

| ID | Question | Proposed default | Cost to change | Status |
|---|---|---|---|---|
| PD-15 | Who submits, cancels and amends payments? | Both roles | Low | Confirmed 2027-01-01 |
| PD-16 | May a payment date be in the future? | No. A payment is money already received | Low | Confirmed 2027-01-01 |
| PD-17 | May payments be recorded on a completed or cancelled project? | Yes | Low | Confirmed 2027-01-01 |
| PD-18 | May cancelled payments be deleted? | No. Only a draft can be deleted | Low | Confirmed 2027-01-01 |
| PD-28 | What if another payment has the same transaction reference? | Warn and allow it, because one transfer may cover two projects. Cancelled payments and empty references are ignored | Low | Confirmed 2027-01-01 |

## Before Phase 5

| ID | Question | Proposed default | Cost to change | Status |
|---|---|---|---|---|
| PD-19 | Do cancelled projects count in dashboard money? | They are left out of total value, outstanding and credit. Money received always counts | Low | Confirmed 2027-01-01 |
| PD-20 | Do overpaid projects reduce total outstanding? | No. Outstanding and credit are added up separately, so one client's credit never hides another's debt | Low | Confirmed 2027-01-01 |
| PD-21 | What is an "active" project? | Status In Progress or On Hold | Low | Confirmed 2027-01-01 |
| PD-22 | What is a "pending" task, and "due soon"? | Pending: To Do, In Progress or On Hold, in a project that is not cancelled. Due soon: a pending task that is overdue or due within 7 days | Low | Confirmed 2027-01-01 |
| PD-23 | What does the Project Summary date range filter? | Start Date. Projects without one are left out while the filter is set | Low | Confirmed 2027-01-01 |
| PD-24 | Does the client-facing project report show money? | No. Cost and payments are shared separately | Low | Confirmed 2027-01-01 |

## Before Phase 6

| ID | Question | Proposed default | Cost to change | Status |
|---|---|---|---|---|
| PD-29 | Which screens does the frontend have? | Six in the sidebar: Dashboard, Projects, Tasks, Clients, Payments, Reports. Updates are inside their task | Medium | Confirmed 2027-01-01 |
| PD-30 | How is the project page laid out? | Tabs for tasks, updates and payments, and a side panel that always shows the details, progress and money | Medium | Confirmed 2027-01-01 |
| PD-31 | How are records created and edited? | In a dialog over the list. The update form gets a page of its own | Medium | Confirmed 2027-01-01 |
| PD-32 | What does the Workfolio icon on the apps screen open? | Desk, until 2.0.0. The frontend is opened at `/workfolio` | Low | Confirmed 2027-01-01 |

## Before Phase 7

| ID | Question | Proposed default | Cost to change | Status |
|---|---|---|---|---|
| PD-33 | What does a client in the list open? | A page with the client's projects and a side panel of contact details. *Edit* opens the dialog of PD-31 | Low | Confirmed 2027-01-01 |
| PD-34 | What do rows and buttons do whose frontend screen is not built yet? | Open Desk in a new tab, until Phases 7B to 9 replace each link | Low | Confirmed 2027-01-01 |
| PD-35 | What do the tabs of the project page list? | Every record of the project, in pages, and not only the latest 10 | Low | Confirmed 2027-01-01 |

## Before Phase 8

| ID | Question | Proposed default | Cost to change | Status |
|---|---|---|---|---|
| PD-36 | How does the task page show its updates? | As a timeline with the whole content of each update, newest first, and the task's details in a side panel. *Edit* opens the update's form page | Medium | Confirmed 2027-01-01 |
| PD-37 | Which tasks does the task list open with? | Those To Do, In Progress or On Hold, the earliest due date first and overdue ones in red. Other statuses are a filter | Low | Confirmed 2027-01-01 |
| PD-38 | How is a task's status changed? | On its page, from a menu or with *Mark complete*. A completed task has only *Reopen*, which always asks for a reason | Low | Confirmed 2027-01-01 |
| PD-39 | What happens to unsaved text when the update form is closed? | The browser asks first. No draft is stored. A failed save and an expired session keep the text | Low | Confirmed 2027-01-01 |

## Before Phase 9

| ID | Question | Proposed default | Cost to change | Status |
|---|---|---|---|---|
| PD-40 | What does a payment in the list open? | A page of its own, with its details, actions, and links between a cancelled payment and its correction. New payments and drafts are edited in a dialog | Low | Confirmed 2027-01-01 |
| PD-41 | How is a new payment saved? | As a draft, which then opens. *Submit* is a second step, and its question names the amount and project | Low | Confirmed 2027-01-01 |
| PD-42 | Which totals stand above the payment list? | Received, outstanding and credit of all projects, as on the dashboard, or of the project the list is filtered by. Other filters do not change them | Low | Confirmed 2027-01-01 |
| PD-43 | How is a report printed in the frontend? | With the browser's print window, which also saves a PDF. Excel and CSV are exported by Frappe | Low | Confirmed 2027-01-01 |

## Before Phase 10

| ID | Question | Proposed default | Cost to change | Status |
|---|---|---|---|---|
| PD-44 | What does the Workfolio icon on the apps screen open from 2.0.0? | The frontend, at `/workfolio`. Desk stays supported at `/desk/workfolio`. This ends PD-32 | Low | Confirmed 2027-01-01 |
| PD-45 | Where are a clean install and the upgrade from 1.0.0 tested? | In CI, on a site that is thrown away. No new site is created on this machine, as PD-25 says | Low | Confirmed 2027-01-01 |
| PD-46 | What do the release screenshots show? | Invented sample records on the site of PD-25. They stay, because submitted payments cannot be deleted | Low | Confirmed 2027-01-01 |

## Before Phase 11

| ID | Question | Proposed default | Cost to change | Status |
|---|---|---|---|---|
| PD-47 | What does the frontend look like? | Indigo as the one accent, a light sidebar, and the page as one white sheet. A first version in the logo's teal with a dark sidebar was refused by the owner on 2027-01-01. Status colours stay as they were | Low | Confirmed 2027-01-01 |
| PD-48 | What do the month charts count? | The last 12 calendar months, this one included, and empty months as zero. Submitted payments by payment date, and completed tasks by completed date. Cancelled projects count, as in the figures *Received* and *Completed tasks* | Low | Confirmed 2027-01-01 |
| PD-49 | Which projects are under *Most outstanding*? | The 5 that owe most, without cancelled ones (PD-19) and those that owe nothing | Low | Confirmed 2027-01-01 |
| PD-50 | Which projects does the status chart count? | All of them, cancelled ones included, so the statuses add up to *Projects* | Low | Confirmed 2027-01-01 |

## After Phase 11

| ID | Question | Proposed default | Cost to change | Status |
|---|---|---|---|---|
| PD-51 | How does the frontend look on a phone? | Dashboard, Projects, Tasks and Payments are tabs at the bottom, and Clients, Reports, Desk and *Log out* are behind *More*. Lists are cards, filters open with a button, a project's details are a tab, and forms fill the screen. A tablet and a computer do not change | Low | Confirmed 2027-01-01 |
