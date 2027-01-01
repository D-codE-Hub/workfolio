# Workfolio --- Project, Task, Work Documentation & Payment Management

## Standalone Frappe Application --- MVP Specification and Phased Implementation Plan

**Recommended product name:** Workfolio\
**Frappe app / Python package:** `workfolio`\
**Frappe module:** `Workfolio`\
**Platform:** Frappe Framework\
**Frontend:** Frappe Desk for backend validation first; Frappe UI custom
frontend after the backend workflow is complete\
**ERPNext dependency:** None\
**Delivery approach:** Backend-first, Desk-validated, then Frappe UI\
**Document status:** Proposed MVP implementation specification

------------------------------------------------------------------------

## 1. Product name and positioning

### Recommended name: Workfolio

**Why this name:** Workfolio combines "work" and "portfolio". It
represents a practical place to manage projects, track tasks, document
completed work and monitor client payments. It is broad enough to remain
relevant if the application grows, without sounding like a full ERP or
an overly complex project-management suite.

**Suggested short description:**

> Workfolio is a simple project delivery and payment tracker for
> managing clients, projects, tasks, work documentation and received
> payments.

**Suggested app identifiers** - App name: `workfolio` - Module name:
`Workfolio` - Workspace label: `Workfolio`

Before publishing or commercial use, check domain, package and trademark
availability. The name is a recommendation, not a claim of availability.

------------------------------------------------------------------------

## 2. Purpose and product goals

Build a lightweight application to manage day-to-day consulting and
project delivery activities in one place.

The application must allow the user to:

1.  Maintain basic client information.
2.  Create projects and record agreed project cost and timelines.
3.  Create and manage tasks under each project.
4.  Track task status and completion.
5.  Record what was done for each task, including implementation steps,
    technical notes and attachments.
6.  Maintain a history of work updates.
7.  Record payments received from clients against projects.
8.  View project delivery progress and payment position.
9.  Generate clear progress and completion reports that can be shared
    with clients.

The application is not intended to become a full ERP, CRM, accounting
package or enterprise project-management suite.

### 2.1 MVP success criteria

The MVP is successful when the user can:

-   Create a client and project.
-   Add tasks to a project.
-   Update task status as work progresses.
-   Add one or more dated work updates to a task.
-   Record implementation steps and supporting attachments.
-   Mark tasks complete without losing their work history.
-   Record partial and full client payments.
-   View project progress and outstanding payment.
-   Generate a readable client-facing task or project report.
-   Complete these activities through the final Frappe UI frontend, with
    Frappe Desk remaining available for administration and backend
    operations.

------------------------------------------------------------------------

## 3. Scope

### 3.1 Included in the MVP

-   Client management
-   Project management
-   Project task management
-   Task work updates and implementation documentation
-   Project payment tracking
-   Project overview
-   Dashboard and basic reports
-   Client-facing print/report output
-   Roles and permissions
-   Attachments
-   Custom frontend built with Frappe UI
-   Backend APIs and server-side validation required by the frontend

### 3.2 Excluded from the MVP

Do not implement these unless a later, validated requirement justifies
them:

-   Full accounting ledger, chart of accounts or bank reconciliation
-   Sales invoices, purchase invoices or tax calculations
-   CRM leads, opportunities or sales pipeline
-   HR, payroll or attendance
-   Timesheets and billable-hour calculations
-   Gantt charts, critical path or task dependencies
-   Sprint, backlog or agile project management
-   Resource allocation and capacity planning
-   Complex approval workflows
-   External client portal or client login
-   Automated email/WhatsApp notifications
-   Recurring billing or subscriptions
-   AI-generated summaries
-   Mobile application
-   Multi-currency accounting

**Scope rule:** Build only what supports the defined project, task,
documentation and payment workflows. Do not add features because they
might be useful someday.

------------------------------------------------------------------------

## 4. Technical architecture

### 4.1 Standalone Frappe application

Create a dedicated Frappe app named `workfolio`. It must install and
operate on a clean Frappe site without ERPNext.

Use Frappe Framework for:

-   Authentication and user management
-   DocTypes and database persistence
-   Role and permission handling
-   Attachments and file storage
-   Document lifecycle and server-side validation
-   Reports and print formats
-   API endpoints for the custom frontend
-   Desk forms, lists and administration

Do not import ERPNext modules, DocTypes or utilities. Do not require
ERPNext to be installed.

If Workfolio is installed on a site that also has ERPNext, it must
continue to use its own DocTypes and business logic. Avoid modifying
ERPNext workspaces, DocTypes or standard behaviour.

### 4.2 Two-layer application approach

The application will have two user-interface layers, delivered in
sequence.

**Layer 1 --- Frappe Desk (backend-first development and validation)**

Use standard Frappe Desk DocTypes, forms, lists, reports, workspaces and
print formats to build and verify the complete business workflow. This
is the first functional version and the reference implementation for
business rules.

**Layer 2 --- Frappe UI frontend**

After all core workflows work correctly in Desk, build a separate
user-friendly frontend using Frappe UI. The frontend will consume
authenticated Frappe APIs and use the same backend DocTypes, permissions
and business rules.

The Frappe UI frontend must not duplicate business logic. It should
present data and invoke backend operations.

### 4.3 High-level architecture

``` text
                 Workfolio Frappe App
                          |
            +-------------+-------------+
            |                           |
       Frappe Desk                 Frappe UI
   (Phase 1 delivery)         (Later frontend)
            |                           |
            +-------------+-------------+
                          |
              Frappe API / RPC Layer
                          |
             Python Controllers / Services
                          |
                Frappe DocTypes
                          |
                   MariaDB Database
                          |
              Frappe File Attachments
```

### 4.4 Suggested app structure

``` text
workfolio/
├── workfolio/
│   ├── config/
│   ├── workfolio/
│   │   ├── doctype/
│   │   │   ├── client/
│   │   │   ├── project/
│   │   │   ├── project_task/
│   │   │   ├── task_update/
│   │   │   ├── task_update_step/
│   │   │   └── project_payment/
│   │   ├── report/
│   │   ├── workspace/
│   │   └── api/
│   ├── public/
│   └── hooks.py
├── frontend/                 # Frappe UI source, if kept in the same repository
├── pyproject.toml
├── setup.py
└── README.md
```

The exact frontend folder and build arrangement should follow the chosen
Frappe UI/Vite setup and supported Frappe version. Keep frontend source
and backend app code clearly separated.

### 4.5 Architectural principles

1.  **Backend first:** complete and validate the full business workflow
    in Frappe Desk before frontend development.
2.  **One business logic layer:** calculations and validations live on
    the server.
3.  **Frontend is a consumer:** Frappe UI calls Frappe APIs; it does not
    directly implement authoritative business rules.
4.  **Single source of truth:** project progress and payment totals
    derive from saved records.
5.  **Use standard Frappe capabilities:** do not recreate
    authentication, permissions, files or document persistence.
6.  **Small data model:** do not add unnecessary DocTypes or
    abstractions.
7.  **API consistency:** define a small, stable set of API methods for
    frontend use.
8.  **Permission-aware access:** API methods must enforce Frappe
    permissions and validate requested records.
9.  **Client-safe output:** internal notes must not leak into
    client-facing reports.
10. **Maintainability:** keep backend and frontend independently
    understandable and testable.

------------------------------------------------------------------------

## 5. Data model

The MVP uses six DocTypes: five primary records and one child table.

### 5.1 Client

**Purpose:** Store basic customer or organisation details.

  Field          Type           Required Notes
  -------------- ------------ ---------- ------------------------
  Client Name    Data                Yes Display name
  Company Name   Data                 No If different
  Email          Data                 No Validate when supplied
  Phone          Data                 No Contact number
  Address        Small Text           No Basic address
  Notes          Small Text           No Internal notes
  Status         Select              Yes Active / Inactive

**Rules** - A client can have multiple projects. - Do not allow deletion
when linked projects exist. - Inactive clients remain visible in
historical records but should not be selected for new projects by
default.

### 5.2 Project

**Purpose:** Represent an agreed piece of work for a client.

  ------------------------------------------------------------------------
  Field            Type                          Required Notes
  ---------------- ---------------- --------------------- ----------------
  Project ID       Naming Series                      Yes Unique
                                                          identifier

  Project Name     Data                               Yes Short
                                                          descriptive name

  Client           Link → Client                      Yes Client for the
                                                          project

  Description      Text Editor                         No Scope and
                                                          background

  Start Date       Date                                No Planned or
                                                          actual start

  Expected End     Date                                No Target
  Date                                                    completion

  Project Status   Select                             Yes Not Started / In
                                                          Progress / On
                                                          Hold / Completed
                                                          / Cancelled

  Project Cost     Currency                           Yes Agreed project
                                                          value; default 0

  Notes            Small Text                          No Internal notes
  ------------------------------------------------------------------------

**Derived values** (read-only): - Total Tasks - Completed Tasks - Open
Tasks - Progress Percentage - Total Payments Received - Outstanding /
Credit Amount

Do not store editable copies of derived values. Calculate them from
related records or maintain them only through controlled server-side
logic if performance later requires it.

**Rules** - Project must reference an active client when created. -
Project Cost must not be negative. - Expected End Date should not be
earlier than Start Date. - A project can have multiple tasks and
payments. - A project cannot be deleted while it has linked tasks or
payments. - Project status is manually controlled. Do not mark a project
Completed automatically just because all tasks are complete.

### 5.3 Project Task

**Purpose:** Track an individual unit of work under a project.

  Field            Type               Required Notes
  ---------------- ---------------- ---------- -------------------------------------------
  Task ID          Naming Series           Yes Unique identifier
  Task Title       Data                    Yes Short task name
  Project          Link → Project          Yes Parent project
  Description      Text Editor              No Expected work / acceptance notes
  Priority         Select                  Yes Low / Medium / High / Urgent
  Status           Select                  Yes To Do / In Progress / On Hold / Completed
  Start Date       Date                     No Planned/actual start
  Due Date         Date                     No Target date
  Completed Date   Date                     No Set on completion
  Remarks          Small Text               No Short task note

**Rules** - A task belongs to exactly one project. - Task status and
date validations run on the server. - When status changes to Completed,
set Completed Date if empty. - When a completed task is reopened, clear
the current Completed Date and record the reopening through a Task
Update. Keep this behaviour consistent. - Due Date should not be earlier
than Start Date when both are supplied. - Task progress is status-based;
do not add percentage completion to tasks in the MVP.

### 5.4 Task Update

**Purpose:** Maintain a dated history of work performed on a task. A
task may have multiple updates.

  Field                  Type                         Required Notes
  ---------------------- -------------------------- ---------- ---------------------------------
  Update ID              Naming Series                     Yes Unique identifier
  Project                Link → Project                    Yes Kept for filtering/reporting
  Task                   Link → Project Task               Yes Task being documented
  Update Date            Date                              Yes Date of work/update
  Update Title           Data                              Yes Short description
  Work Summary           Text Editor                       Yes What was done
  Implementation Steps   Table → Task Update Step           No Ordered steps
  Technical Notes        Text Editor                        No Technical details
  Client-visible         Check                             Yes Controls client-facing output
  Attachments            Attach                             No Use standard Frappe attachments

**Rules** - The selected Task must belong to the selected Project. -
Each update is a separate historical record. - Client-facing output
excludes updates where Client-visible is unchecked. - Keep internal
notes separate from client-facing work summary. - Attach relevant
screenshots, logs or supporting files.

### 5.5 Task Update Step (Child Table)

**Purpose:** Store ordered implementation steps within a Task Update.

  Field         Type           Required Notes
  ------------- ------------ ---------- -------------------------------
  Step No.      Int                  No Display order
  Description   Small Text          Yes Action or implementation step
  Remarks       Small Text           No Optional result

This is a child table, not a standalone master DocType.

### 5.6 Project Payment

**Purpose:** Record money received from a client against a project. This
is a payment tracker, not an accounting ledger.

  Field                   Type               Required Notes
  ----------------------- ---------------- ---------- ------------------------------------
  Payment ID              Naming Series           Yes Unique identifier
  Project                 Link → Project          Yes Project receiving payment
  Client                  Link → Client           Yes Fetched from Project; read-only
  Payment Date            Date                    Yes Date received
  Payment Amount          Currency                Yes Must be greater than zero
  Payment Mode            Select                  Yes Bank Transfer / UPI / Cash / Other
  Transaction Reference   Data                     No Bank/UPI reference
  Notes                   Small Text               No Additional information
  Attachment              Attach                   No Optional proof/receipt
  Status                  Select                  Yes Draft / Submitted / Cancelled

**Rules** - Payment must belong to a project. - Client is fetched from
the selected project and cannot be independently changed. - Only
Submitted payments count towards received totals. - Draft and Cancelled
payments do not count. - Submitted payment records should not be edited
directly. Cancel and create a corrected record to preserve history. - Do
not allow negative or zero payment amounts. - Do not block overpayment
in the MVP; show a credit/overpaid balance clearly.

------------------------------------------------------------------------

## 6. Core calculations and business rules

### 6.1 Project task progress

``` text
Total Tasks = count of non-cancelled tasks for the project
Completed Tasks = count of tasks with Status = Completed
Progress % = (Completed Tasks / Total Tasks) × 100
```

If there are no tasks, show 0%. Exclude cancelled tasks from both
counts.

### 6.2 Project payment position

``` text
Total Received = sum of Submitted Project Payments
Outstanding = Project Cost - Total Received
```

If the result is negative, show an overpayment/credit amount instead of
presenting it as normal outstanding.

### 6.3 Keep three states separate

-   **Project Status:** overall delivery state, controlled by the user.
-   **Task Progress:** calculated from task statuses.
-   **Payment Position:** calculated from submitted payment records.

A project can be completed while payment remains outstanding.

### 6.4 Currency

Use the site's configured currency for the MVP. Do not hardcode INR in
calculations or display logic. Do not implement tax, exchange-rate or
accounting treatment.

------------------------------------------------------------------------

## 7. Frappe Desk experience --- first delivery layer

Frappe Desk is the first implementation interface. All core operations
must be usable here before the Frappe UI frontend begins.

### 7.1 Workspace

Create a `Workfolio` workspace with:

-   Overview
-   Clients
-   Projects
-   Tasks
-   Task Updates
-   Payments
-   Reports

### 7.2 Desk implementation requirements

-   Standard DocType forms and list views.
-   Useful list columns, filters and search fields.
-   Clear form sections and field dependencies.
-   Project form with task and payment summaries.
-   Related task and payment lists.
-   Task form with Task Update history.
-   Server-side validations and calculations.
-   Basic dashboard indicators.
-   Script/Query Reports as appropriate.
-   Print formats for task documentation and project summary.
-   Role-based permissions.

### 7.3 Desk acceptance gate

Do not start Frappe UI development until all of the following work in
Desk:

1.  Client creation and maintenance.
2.  Project creation and maintenance.
3.  Task creation, status changes and completion.
4.  Multiple Task Updates for one task.
5.  Implementation steps and attachments.
6.  Client-facing task report.
7.  Payment creation, submission and cancellation.
8.  Project progress calculation.
9.  Project payment calculation.
10. All five MVP reports.
11. Role and permission checks.

The Desk workflow is the functional baseline against which the custom
frontend will be tested.

------------------------------------------------------------------------

## 8. Frappe UI frontend --- second delivery layer

### 8.1 Objective

After the complete backend workflow is implemented and verified in
Frappe Desk, build a clean frontend using Frappe UI. The frontend should
make everyday project operations faster and easier without changing the
underlying data model or business rules.

### 8.2 Frontend principles

-   Use Frappe UI components and conventions.
-   Use Frappe authentication/session handling.
-   Call Frappe backend APIs for data access and mutations.
-   Respect Frappe permissions.
-   Keep calculations and validation on the backend.
-   Avoid direct database access from the frontend.
-   Do not duplicate DocType business logic in Vue components.
-   Reuse common components for tables, forms, dialogs, status
    indicators and filters.
-   Keep the interface responsive and usable on desktop and tablet.
-   Keep the first frontend focused on the defined MVP screens.

### 8.3 Proposed frontend screens

#### A. Dashboard

Show: - Total projects - Active projects - Completed projects - Pending
tasks - Completed tasks - Total project value - Total payments
received - Outstanding payments - Recent project activity - Tasks due
soon

Avoid adding complex charts unless they materially improve the overview.

#### B. Clients

-   Client list with search and status filter.
-   Create and edit client.
-   Client detail view.
-   List of the client's projects.
-   Basic contact information.

#### C. Projects

-   Project list with client, status, dates, cost and progress.
-   Search and filters.
-   Create and edit project.
-   Project detail / overview page.

The Project detail page should show: - Project information - Task
progress - Task list - Payment summary - Payment history - Recent task
updates - Actions to add tasks, updates and payments

#### D. Tasks

-   Task list with project, priority, status and due date.
-   Filters by project, status and priority.
-   Create and edit task.
-   Task detail view.
-   Change task status.
-   View task update history.
-   Add a new Task Update.

#### E. Task documentation

-   Work summary editor.
-   Implementation steps editor.
-   Technical notes.
-   Attachments.
-   Client-visible flag.
-   Timeline/history of updates.
-   Link to printable client-facing report.

#### F. Payments

-   Payment list with project, client, date, amount, mode and status.
-   Create payment against a project.
-   Display client from selected project.
-   View payment details.
-   Submit or cancel payment according to permissions and lifecycle
    rules.
-   Show received and outstanding totals.

#### G. Reports

Provide frontend access to: - Project Summary - Task Report - Task Work
/ Completion Report - Project Payment Summary - Payment History

Reports should support the agreed filters and provide print/export
actions where supported.

### 8.4 Frontend API design

Create a small, deliberate API surface. Use standard Frappe resource
APIs where they are sufficient and custom whitelisted methods for
aggregated or business-specific operations.

**Use standard resource APIs for:** - Listing and reading permitted
Client, Project, Project Task, Task Update and Project Payment
records. - Creating and updating ordinary documents where standard
permissions and lifecycle behaviour are sufficient.

**Use custom server methods for:** - Dashboard summary. - Project
overview aggregates. - Project progress and payment summary, if not
efficiently provided by standard resources. - Task status transitions
where extra business validation is needed. - Payment submit/cancel
actions. - Client-safe task report data. - Any operation that must
validate relationships across multiple DocTypes.

Example API grouping (illustrative names; final names should follow
Frappe conventions):

``` text
workfolio.api.dashboard.get_summary
workfolio.api.project.get_overview
workfolio.api.task.update_status
workfolio.api.task.get_updates
workfolio.api.payment.submit_payment
workfolio.api.payment.cancel_payment
workfolio.api.report.get_task_completion_data
```

Do not create a custom endpoint for every simple CRUD operation. Avoid
unnecessary API layers.

### 8.5 API security and data integrity

Every custom API must: - Require an authenticated session unless
explicitly designed otherwise. - Validate the user's permission to
access the requested document. - Validate linked records (for example,
Task belongs to Project). - Validate input values server-side. - Avoid
trusting client-supplied totals, status flags or client links. - Return
only the fields required by the frontend. - Avoid exposing internal-only
notes in client-facing report responses. - Use appropriate transaction
and document lifecycle methods.

### 8.6 Frontend acceptance criteria

-   All MVP operations can be performed through Frappe UI.
-   Frontend data matches Frappe Desk data.
-   A change made in Desk is reflected in the frontend after
    refresh/reload.
-   A change made in the frontend is visible in Desk.
-   Backend validation errors are displayed clearly.
-   Users cannot access records they are not permitted to access.
-   Payment submission/cancellation follows backend lifecycle rules.
-   Project progress and payment totals match backend calculations.
-   Client-facing reports do not expose internal-only content.
-   No business-critical calculation exists only in JavaScript.

------------------------------------------------------------------------

## 9. Reports and client-facing output

Implement the reports in the backend first. Expose the same reports or
equivalent safe data through the frontend after the backend report logic
is validated.

### 9.1 Project Summary Report

Columns: - Project ID - Project Name - Client - Project Status - Start
Date - Expected End Date - Project Cost - Total Tasks - Completed
Tasks - Progress % - Total Received - Outstanding / Credit

Filters: Client, Project Status and date range.

### 9.2 Task Report

Columns: - Project - Task ID - Task Title - Priority - Status - Start
Date - Due Date - Completed Date

Filters: Client, Project, Status, Priority and due-date range.

### 9.3 Task Work / Completion Report

Include: - Client and project details - Task title and status - Update
date and title - Work summary - Ordered implementation steps - Approved
client-visible notes - Relevant attachments, where supported

Use an explicit safe field selection. Do not print the entire DocType or
expose internal-only information.

### 9.4 Project Payment Summary

Columns: - Client - Project - Project Cost - Total Received -
Outstanding / Credit

Filters: Client, Project and Project Status.

### 9.5 Payment History

Columns: - Payment ID - Payment Date - Client - Project - Amount -
Payment Mode - Transaction Reference - Status

Filters: Client, Project, Payment Date range, Payment Mode and Status.

------------------------------------------------------------------------

## 10. Roles and permissions

Keep permissions small in the MVP.

  -----------------------------------------------------------------------
  Role                                Access
  ----------------------------------- -----------------------------------
  Workfolio Manager                   Full access to clients, projects,
                                      tasks, updates, payments and
                                      reports

  Workfolio User                      Create/update operational records
                                      as permitted; no app configuration
                                      access

  Workfolio Read Only                 View projects, tasks, updates and
                                      reports; no create/edit/cancel
                                      rights
  -----------------------------------------------------------------------

For a solo-user installation, Administrator can be used initially. Still
define the roles and permissions so the app can support additional users
later.

The Frappe UI must rely on backend permission checks. Hiding a button in
the frontend is not a security control.

------------------------------------------------------------------------

## 11. Phase-wise implementation plan

The project is deliberately divided into two major delivery stages:

-   **Stage A --- Backend and complete workflow using Frappe Desk**
-   **Stage B --- Custom frontend using Frappe UI**

Do not start Stage B until the Stage A completion gate is passed.

### Stage 0 --- Requirements freeze and application foundation

**Objective:** Establish the project structure, confirm the MVP and
create a clean standalone app.

Tasks: 1. Confirm Frappe major version and development environment. 2.
Create the `workfolio` Frappe app using standard scaffolding. 3.
Configure app metadata and the `Workfolio` module. 4. Verify
installation on a clean Frappe-only site. 5. Confirm DocType names,
fields, relationships and statuses. 6. Define naming series. 7. Define
roles and initial permission matrix. 8. Create the app workspace shell.
9. Establish code conventions and test structure. 10. Add README with
setup and installation instructions.

**Acceptance criteria** - App installs without ERPNext. - No ERPNext
imports or dependencies exist. - App appears in Desk with its own
module/workspace. - Data model and status definitions are agreed. -
Clean installation and migration work.

**Deliverable:** Standalone app foundation.

### Stage 1 --- Backend: Client and Project management in Desk

**Objective:** Complete client and project management using standard
Frappe Desk.

Tasks: 1. Create Client DocType. 2. Add client fields and validations.
3. Create Project DocType. 4. Add project fields, naming series and
client link. 5. Add project cost and date validations. 6. Create useful
list views and filters. 7. Configure form sections and field behaviour.
8. Prevent deletion where dependent records exist. 9. Configure initial
permissions. 10. Write tests for client/project validations.

**Acceptance criteria** - Users can create, edit, search and view
clients. - Users can create projects linked to active clients. - Project
cost and date validation works. - List views and filters are useful. -
Permissions behave as defined.

**Deliverable:** Client and Project modules usable in Desk.

### Stage 2 --- Backend: Task management in Desk

**Objective:** Complete the project task workflow.

Tasks: 1. Create Project Task DocType. 2. Link tasks to projects. 3. Add
priority and status options. 4. Add start, due and completion dates. 5.
Implement server-side validation. 6. Implement completion date
behaviour. 7. Implement reopening behaviour. 8. Create task list views
and filters. 9. Show related tasks in Project form. 10. Implement
project task counts and progress calculation. 11. Add automated tests
for status changes and progress.

**Acceptance criteria** - A project can have multiple tasks. - Each task
belongs to one project. - Task status and dates are validated
server-side. - Completion date is set correctly. - Project progress is
calculated correctly. - Zero-task projects show 0%. - Cancelled tasks
are excluded from progress.

**Deliverable:** Complete project task workflow in Desk.

### Stage 3 --- Backend: Task documentation in Desk

**Objective:** Record work performed and retain a history for client
communication.

Tasks: 1. Create Task Update DocType. 2. Create Task Update Step child
table. 3. Link Task Update to Project and Project Task. 4. Validate
task/project relationship. 5. Add update date, title and work summary.
6. Add implementation steps. 7. Add technical notes and attachments. 8.
Add Client-visible flag. 9. Show update history in Task form. 10. Create
client-facing task report print format. 11. Verify internal-only
information is excluded. 12. Test multiple updates against one task.

**Acceptance criteria** - A task can have multiple dated updates. - Each
update can contain implementation steps. - Earlier updates are
retained. - Attachments work through standard Frappe handling. - Invalid
task/project combinations are rejected. - Client-facing output excludes
internal-only content. - The report can be printed or saved as PDF.

**Deliverable:** Complete task documentation workflow in Desk.

### Stage 4 --- Backend: Payment tracking in Desk

**Objective:** Complete project payment tracking and calculations.

Tasks: 1. Create Project Payment DocType. 2. Add project link and fetch
client from project. 3. Add payment date, amount, mode and reference. 4.
Add notes and optional attachment. 5. Implement Draft / Submitted /
Cancelled lifecycle. 6. Validate positive payment amount. 7. Count only
Submitted payments. 8. Prevent direct editing of submitted payments. 9.
Implement cancellation and corrected-payment process. 10. Calculate
total received and outstanding/credit. 11. Show payment history in
Project form. 12. Add payment tests.

**Acceptance criteria** - A project can have multiple payments. - Client
is fetched from Project. - Draft and Cancelled payments do not count. -
Submitted payments update totals. - Outstanding and overpayment are
displayed correctly. - Cancellation recalculates the balance. - Payment
history is retained.

**Deliverable:** Complete payment workflow in Desk.

### Stage 5 --- Backend: Reports, dashboard and full Desk validation

**Objective:** Finish and validate the entire backend before frontend
development.

Tasks: 1. Create Workfolio Desk workspace. 2. Add dashboard indicators.
3. Implement Project Summary Report. 4. Implement Task Report. 5.
Implement Task Work / Completion Report. 6. Implement Project Payment
Summary. 7. Implement Payment History. 8. Add report filters and
sorting. 9. Create/finish project overview in Desk. 10. Verify report
permissions and client-safe output. 11. Run full workflow tests. 12.
Test all calculations against source records. 13. Fix backend issues and
document the API/data behaviour that the frontend will consume.

**Acceptance criteria** - All five reports work in Desk. - Dashboard
values match source records. - Task progress and payment totals are
correct. - Client-facing reports exclude internal-only content. - Full
client → project → task → update → payment workflow works in Desk. -
Roles and permissions are verified. - No critical backend issue remains.

**Stage 5 completion gate --- mandatory before Frappe UI** The following
must be demonstrated in Desk: - Create and maintain clients and
projects. - Create, update, complete and reopen tasks. - Add multiple
work updates and implementation steps. - Upload and view attachments. -
Print a client-facing task report. - Record, submit and cancel
payments. - View correct project progress and payment position. - Run
all five reports. - Verify role permissions.

**Deliverable:** Complete, tested backend MVP using standard Frappe
Desk.

### Stage 6 --- Frappe UI: Frontend foundation and integration

**Objective:** Establish the custom frontend and connect it to the
stable backend.

Tasks: 1. Confirm the Frappe UI version and compatibility with the
selected Frappe version. 2. Set up the frontend build toolchain and
development workflow. 3. Establish frontend folder structure and route
configuration. 4. Configure authenticated communication with Frappe. 5.
Implement session-aware application shell. 6. Add navigation and shared
layout. 7. Create reusable components for status, forms, tables,
filters, dialogs and empty states. 8. Define API client/service modules.
9. Implement loading, success and error handling. 10. Verify permission
errors and session expiry behaviour.

**Acceptance criteria** - Frontend builds and runs in the target Frappe
deployment. - Authenticated users can access the app. - API calls use
the current Frappe session. - Backend errors are handled and displayed
clearly. - No direct database access or duplicated business logic
exists. - Frontend can read permitted backend records.

**Deliverable:** Working Frappe UI application shell connected to
Frappe.

### Stage 7 --- Frappe UI: Client and Project screens

**Objective:** Implement client and project operations in the custom
frontend.

Tasks: 1. Build Client list page with search and status filter. 2. Build
Client create/edit form. 3. Build Client detail view with related
projects. 4. Build Project list page with filters. 5. Build Project
create/edit form. 6. Build Project overview page. 7. Display project
details, status and timeline. 8. Display task progress summary. 9.
Display payment summary. 10. Add navigation from Project to related
tasks, updates and payments. 11. Validate create/edit operations against
Desk.

**Acceptance criteria** - Client and Project CRUD operations work in the
frontend. - Search and filters work. - Project overview displays correct
backend values. - Changes are visible in Desk. - Permission restrictions
are respected.

**Deliverable:** Client and Project frontend screens.

### Stage 8 --- Frappe UI: Task and documentation screens

**Objective:** Implement daily task operations and work documentation.

Tasks: 1. Build Task list page. 2. Add project, status and priority
filters. 3. Build Task create/edit form. 4. Build Task detail view. 5.
Implement permitted task status actions. 6. Display task update history.
7. Build Task Update form. 8. Add implementation step editor. 9. Add
technical notes and attachment handling. 10. Add Client-visible control.
11. Add link/action to client-facing task report. 12. Test task progress
updates against Desk.

**Acceptance criteria** - Users can create and update tasks in the
frontend. - Task status transitions follow backend rules. - Multiple
Task Updates can be added and viewed. - Attachments can be uploaded and
accessed by authorised users. - Project progress updates correctly. -
Client-facing output remains safe.

**Deliverable:** Task and documentation frontend screens.

### Stage 9 --- Frappe UI: Payment and reports screens

**Objective:** Implement payment tracking and report access in the
frontend.

Tasks: 1. Build Payment list page. 2. Build Payment create form. 3.
Fetch client based on selected project. 4. Display payment details and
status. 5. Implement submit and cancel actions through backend methods.
6. Display project received and outstanding totals. 7. Build report
pages for the five MVP reports. 8. Add report filters. 9. Add
print/export actions where supported. 10. Test all totals and report
results against Desk.

**Acceptance criteria** - Payment records can be created and managed
according to permissions. - Client is correctly fetched from Project. -
Draft, Submitted and Cancelled behaviour is correct. - Project payment
summary matches Desk. - All five reports can be accessed and filtered. -
Internal-only content is not exposed.

**Deliverable:** Payment and report frontend screens.

### Stage 10 --- Frontend integration testing and MVP release

**Objective:** Verify the complete application across Desk and Frappe UI
and prepare release.

Tasks: 1. Test the full workflow using Frappe UI. 2. Repeat key
operations in Desk and verify consistent data. 3. Test updates made in
Desk are reflected in the frontend. 4. Test updates made in frontend are
reflected in Desk. 5. Test all role permissions through UI and API. 6.
Test validation errors and unsuccessful API responses. 7. Test
attachments and print formats. 8. Test empty states and large lists with
pagination/search. 9. Test responsive layout on desktop and tablet. 10.
Review frontend performance and unnecessary API calls. 11. Test clean
install, migration and asset build. 12. Document deployment and upgrade
steps. 13. Tag and release the MVP.

**Acceptance criteria** - Complete project workflow works in Frappe
UI. - Desk and frontend show consistent records and calculations. -
Backend remains the authority for validation and business rules. -
Permissions are enforced server-side. - No critical data-integrity or
security issues remain. - App installs and runs without ERPNext. -
Installation, build and usage steps are documented.

**Deliverable:** Workfolio MVP with Frappe backend and Frappe UI
frontend.

------------------------------------------------------------------------

## 12. Testing strategy

### 12.1 Backend automated tests

**Client and Project** - Project requires a valid client. - Inactive
client cannot be selected for a new project. - Project cost cannot be
negative. - Invalid date sequence is rejected. - Linked records cannot
be deleted.

**Tasks** - Task requires a valid project. - Completion date is set on
completion. - Reopening follows the defined behaviour. - Progress
handles zero tasks. - Cancelled tasks are excluded. - Progress changes
correctly when task status changes.

**Task Updates** - Update requires valid project and task. - Task must
belong to selected project. - Multiple updates are retained. -
Client-visible setting is respected.

**Payments** - Payment requires a valid project. - Client is fetched
from project. - Zero and negative amounts are rejected. - Draft and
Cancelled payments are excluded. - Submitted payments are included. -
Cancellation recalculates totals. - Overpayment is represented
correctly.

### 12.2 Frontend integration tests

-   Authenticated session can load permitted records.
-   Unauthenticated requests are rejected by backend.
-   Users cannot access restricted records by changing IDs or API
    parameters.
-   Backend validation errors are shown to users.
-   Frontend does not submit calculated payment totals as authoritative
    values.
-   Project progress and payment summary match backend calculations.
-   Task Update attachments work.
-   Client-facing report data excludes internal-only fields.

### 12.3 End-to-end acceptance scenario

Use one sample client and project:

1.  Create a client.
2.  Create a project with cost 100,000.
3.  Add five tasks.
4.  Complete two tasks.
5.  Verify project progress is 40%.
6.  Add two Task Updates to one task.
7.  Confirm both updates appear in history.
8.  Generate a client-facing task report.
9.  Create a Draft payment of 20,000 and verify it is not counted.
10. Submit the payment and verify received is 20,000 and outstanding is
    80,000.
11. Submit another payment of 30,000.
12. Verify received is 50,000 and outstanding is 50,000.
13. Cancel the second payment and verify received is 20,000 and
    outstanding is 80,000.
14. Complete the remaining tasks and verify progress is 100%.
15. Confirm project status remains independently controlled.
16. Perform the same key operations through Frappe UI and verify the
    Desk records match.

------------------------------------------------------------------------

## 13. Implementation conventions

### Backend

-   Use standard Frappe naming, module and DocType conventions.
-   Put authoritative validations and calculations in Python controllers
    or reusable server-side methods.
-   Use client scripts only for convenience and immediate form feedback.
-   Use standard document lifecycle methods for submit and cancel.
-   Respect permissions in all custom APIs.
-   Avoid repeated database queries in dashboard/report rendering.
-   Add indexes only when justified by actual filters and data volume.
-   Use Frappe's standard attachment mechanism.
-   Keep tests in the app and run them during development and release.

### Frontend

-   Use Frappe UI components and supported Frappe integration patterns.
-   Keep API calls in reusable service modules rather than scattering
    them across views.
-   Keep forms and components focused on presentation and interaction.
-   Reuse common components for status badges, tables, filters, dialogs
    and form controls.
-   Handle loading, empty, success and error states.
-   Do not trust frontend calculations or hidden buttons for security.
-   Avoid adding a large state-management layer unless real complexity
    requires it.

### Repository and release

-   Keep backend and frontend source clearly organised.
-   Document the exact supported Frappe and Frappe UI versions.
-   Ensure frontend assets build as part of the documented deployment
    process.
-   Verify clean installation and migration.
-   Do not add ERPNext as a required dependency.

------------------------------------------------------------------------

## 14. Future enhancements --- outside MVP

Only consider these after the MVP is in daily use:

1.  Additional user assignment and collaboration.
2.  Timesheets and time tracking.
3.  Client portal with restricted project visibility.
4.  Email or WhatsApp progress updates.
5.  Milestones and milestone-based payment schedules.
6.  Optional ERPNext integration for invoicing, if genuinely needed.
7.  Multi-currency support.
8.  Calendar view and due-date reminders.
9.  Project templates.
10. AI-assisted summaries of task documentation.

These features must not delay the MVP.

------------------------------------------------------------------------

## 15. Final delivery definition

The application is complete when both delivery layers are finished.

  -----------------------------------------------------------------------
  Area                    Backend / Desk stage    Frappe UI stage
  ----------------------- ----------------------- -----------------------
  Client                  DocType, validation,    Client list, detail and
                          list/form, permissions  forms

  Project                 DocType, calculations,  Project list, detail
                          Desk overview           and overview

  Task                    DocType, lifecycle,     Task list, detail and
                          progress calculation    status actions

  Documentation           Task Update, child      Update timeline and
                          steps, attachments,     documentation form
                          print format            

  Payment                 Payment DocType,        Payment list, form and
                          lifecycle and           actions
                          calculations            

  Dashboard               Desk workspace and      Custom dashboard
                          indicators              

  Reports                 Five reports and safe   Report pages, filters
                          print output            and print/export access

  Security                Roles, permissions and  Permission-aware UI
                          server validation       backed by server checks

  Platform                Standalone Frappe app   Frappe UI frontend
                                                  integrated with the app
  -----------------------------------------------------------------------

### Final architectural recommendation

Build Workfolio as a **small project delivery and payment tracker**, not
as a replacement for ERPNext or a general-purpose project management
platform.

The two core workflows are:

**Delivery workflow**

`Project → Tasks → Task Updates / Implementation Documentation → Client Progress Report`

**Payment workflow**

`Project Cost → Payment Records → Total Received → Outstanding / Credit`

Keep the workflows independent but visible together on the Project
overview.

### Critical implementation sequence

1.  Build the Frappe backend and DocTypes.
2.  Complete all operations using standard Frappe Desk.
3.  Implement and test reports, calculations, permissions and document
    lifecycle.
4.  Pass the Desk completion gate.
5.  Build the Frappe UI frontend on top of the stable backend.
6.  Test both interfaces against the same records and business rules.
7.  Release the standalone application.

**Do not begin Frappe UI frontend development before the complete Desk
workflow is stable.** This reduces rework, makes backend issues easier
to isolate and ensures the frontend is built on verified business rules.
