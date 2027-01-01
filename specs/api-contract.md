# API contract

What the frontend (Section 2) may call. Each function below is a thin layer over `workfolio/services/`, so its
figures are the ones Desk shows. `workfolio/tests/test_api.py` lists the same functions and fields, and fails when
one is added or removed. Change the test and this file together.

Ordinary create, read, update, delete, submit and cancel use [standard Frappe methods](#standard-methods).

## Calling

- `/api/method/<function>`, with the session cookie. The result is in `message`.
- A request that is not a GET also sends the `X-Frappe-CSRF-Token` header.
- Dates are `YYYY-MM-DD`. Amounts are plain numbers in the site's currency. An empty field is `null`.
- Names are record numbers such as `WF-PRJ-0001`, in exactly that form.
- `work_summary` and `description` are HTML without scripts, cleaned on save. All other text is plain and must be escaped.

## Access

Every custom function needs read access to all five record types. Both WF roles have it. `task.reopen` also needs
write access to the task. None of them allows guests.

## Errors

| HTTP status | `exc_type` | When |
|---|---|---|
| 401 | `SessionExpired` | The session has ended. Standard methods may answer 403 instead, and the `user_id` cookie is then gone |
| 400 | `CSRFTokenError` | The token is of an earlier session. Read `get_boot` again |
| 403 | `PermissionError` | A guest, a user without a WF role, or an action the role may not do |
| 404 | `DoesNotExistError` | A custom function got a name that does not exist, or that the user may not read. The error is the same for both |
| 417 | `ValidationError` and the types based on it, such as `MandatoryError`, `LinkExistsError` and `InvalidDates` | A rule was broken. The message names the field and what to do |
| 417 | `TimestampMismatchError` | Somebody else saved the record first |
| 417 | `FrappeTypeError` | An argument has the wrong type |

The text for the user is in `_server_messages`, a JSON list of JSON objects with `message` and `title`. A message may
contain simple HTML. A **successful** response can carry one too, such as the warning about a repeated
transaction reference (PD-28). Show both.

## Custom functions

### `workfolio.api.session.get_boot`

GET only, no arguments. The frontend's first call, and its first one after the user signs in again.

| Field | Content |
|---|---|
| `user` | `name`, `full_name`, `image` |
| `permissions` | For each of the five record types: `read`, `create`, `write`, `delete`, `submit`, `cancel`, `amend`, each true or false. They decide which buttons show. The server checks every action again |
| `currency`, `number_format`, `date_format` | From the site's settings, so amounts and dates look as in Desk |
| `csrf_token` | For the header every POST needs |

### `workfolio.api.dashboard.get_summary`

No arguments. Definitions are in PD-19 to PD-22.

| Field | Content |
|---|---|
| `figures` | `total_projects`, `active_projects`, `completed_projects`, `pending_tasks`, `completed_tasks`, `total_value`, `received`, `outstanding`, `credit` |
| `due_soon.total` | How many tasks are overdue or due within 7 days |
| `due_soon.tasks` | The first 10, earliest due date first: `name`, `task_title`, `project`, `project_name`, `status`, `priority`, `due_date`, `overdue` (true or false) |
| `recent_updates` | The newest 10: [update rows](#update-row) |

### `workfolio.api.dashboard.get_charts`

No arguments. Definitions are in PD-48 to PD-50.

| Field | Content |
|---|---|
| `received_by_month` | 12 rows, oldest first: `month` (`YYYY-MM`), `amount` |
| `completed_by_month` | 12 rows, oldest first: `month`, `tasks` |
| `projects_by_status` | One row for each project status, in the order of Desk's select: `status`, `projects` |
| `most_outstanding` | Up to 5, the largest first: `name`, `project_name`, `client_name`, `project_cost`, `received`, `outstanding` |

### `workfolio.api.dashboard.get_card`

For Desk's number cards. The frontend uses `get_summary`.

| Argument | Type | Notes |
|---|---|---|
| `filters` | Object, or its JSON text | `{"figure": "<a name from figures>"}` |

Returns `value` and `fieldtype` (`Currency` or `Int`). An unknown figure is a `ValidationError`.

### `workfolio.api.project.get_overview`

| Argument | Type |
|---|---|
| `project` | Project number |

| Field | Content |
|---|---|
| `project` | `name`, `project_name`, `client`, `client_name`, `status`, `start_date`, `expected_end_date`, `project_cost`, `description` |
| `summary` | [Project figures](#project-figures) |
| `recent_tasks` | The 10 changed last, in any status: `name`, `task_title`, `status`, `priority`, `due_date` |
| `recent_updates` | The newest 10: [update rows](#update-row) |
| `recent_payments` | The newest 10, in any status: `name`, `payment_date`, `amount`, `payment_mode`, `docstatus` |

The full lists, and the project's internal notes, come from the standard methods.

### `workfolio.api.project.get_summaries`

| Argument | Type | Notes |
|---|---|---|
| `projects` | List of project numbers, or its JSON text | Send one page of a list in one call |

Returns an object with one entry for each project number, holding its [project figures](#project-figures). An empty
list gives an empty object. One unknown or forbidden name refuses the whole call. Anything but a list of text is a
`ValidationError`.

### `workfolio.api.task.reopen`

POST only.

| Argument | Type | Notes |
|---|---|---|
| `task` | Task number | Must be Completed |
| `reason` | Text | Required. Kept in an internal update (PD-7) |

Returns `name` and `status`, which is now `In Progress`. A task that is not Completed, or an empty reason, is a
`ValidationError`. Read the task again afterwards, because `modified` and `completed_date` changed.

### `workfolio.api.report.get_task_report`

| Argument | Type |
|---|---|
| `task` | Task number |

| Field | Content |
|---|---|
| `client` | `client_name`, `company_name` |
| `project` | `project_name` |
| `task` | `name`, `task_title`, `status`, `completed_date` |
| `updates` | Client-visible ones only, oldest first: `update_date`, `update_title`, `work_summary`, `steps` (list of text), `attachments` (list of file names) |

This is the only data that may be shown to a client (INV-9). Every other response is for the team.

## Shared shapes

### Project figures

`total_tasks`, `completed_tasks`, `open_tasks`, `progress` (0 to 100, one decimal), `received`, `outstanding`, `credit`.
Rules are in [domain model §5](./domain-model.md#5-calculations). The browser never calculates them.

### Update row

`name`, `update_date`, `update_title`, `client_visible` (0 or 1), `task`, `task_title`, `project`, `project_name`.
Internal updates are included.

## Standard methods

`<DocType>` is `WF Client`, `WF Project`, `WF Task`, `WF Task Update` or `WF Payment`. Fields, rules and permissions are
in the [domain model](./domain-model.md).

| To | Call |
|---|---|
| List | `frappe.client.get_list` with `doctype`, `fields`, `filters`, `or_filters`, `order_by`, `limit_start` and `limit_page_length` (20 if not sent). A linked title is a field too: `"client.client_name as client_name"` |
| Count | `frappe.client.get_count` with `doctype` and `filters` |
| Count a searched list | `frappe.client.get_list` with the list's `filters` and `or_filters`, and `fields` `[{"COUNT": "*", "as": "total"}]`, because `get_count` has no `or_filters` |
| Search for a link | `frappe.desk.search.search_link` with `doctype`, `txt` and `filters`. Offer active clients only: `{"status": "Active"}` |
| Read | `frappe.client.get` with `doctype` and `name` |
| Create | `frappe.client.insert` with `doc`, the values and the `doctype` |
| Update | `frappe.client.set_value` with `doctype`, `name` and `fieldname`, an object of the changed fields **and the `modified` value that was read** |
| Delete | `frappe.client.delete` with `doctype` and `name`. WF Manager only |
| Submit a payment | `frappe.client.submit` with `doc`, the whole record as it was read |
| Cancel a payment | `frappe.client.cancel` with `doctype` and `name` |
| Amend a payment | Create a WF Payment with the corrected values and `amended_from`, the cancelled payment's number. Offer it once: first look for a payment whose `amended_from` is this one |
| List attachments | `frappe.client.get_list` of `File`, filtered by `attached_to_doctype`, `attached_to_name` and `attached_to_field` *is not set*. Without the last one, images inside a text are listed too |
| Remove a file | `frappe.client.delete` with `doctype` `File`. Needs write access to the record, so a WF User may do it |
| List steps of several updates | `frappe.client.get_list` of `WF Task Update Step` with `parent` `WF Task Update`, filtered by `parent` and `parenttype`, ordered by `idx` |
| Change steps | Send the whole list as `steps` in the update. A step sent with its `name` is kept, one without is new, and one left out is deleted. The order sent is the order stored |
| Attach a file | `POST /api/method/upload_file` with `file`, `doctype`, `docname` and **`is_private=1`** |
| Run a report | `frappe.desk.query_report.run` with `report_name` and `filters`. Returns `columns`, `result` and `add_total_row`. If that is true, the last row is a list of cells and not an object, and a total of zero in it is an empty text |
| Export a report | `GET frappe.desk.query_report.export_query` with `report_name`, `filters` and `file_format_type`, `Excel` or `CSV` |
| Client PDF | `GET /api/method/frappe.utils.print_format.download_pdf` with `doctype`, `name` and `format`: `WF Task Completion` or `WF Project Progress` |

- **`/api/resource` works too**, with the same rules. The frontend does not use it, because it answers in `data` and
  frappe-ui reads `message`.
- **Two people editing.** Without `modified` in the update, the last save wins without a warning. With it, the second
  one gets `TimestampMismatchError`.
- **Empty dates sort first.** To put them last, `fields` may hold `{"IFNULL": ["due_date", "'9999-12-31'"], "as": "due_order"}`,
  and `order_by` may then name `due_order`.
- **Files do not change `modified`** of their record, so adding or removing one never makes a later save fail.
- **Attachments are public unless `is_private=1` is sent.** Always send it (FC18).
- **The server decides** a payment's client, an update's project and a task's completed date (FC14). A different project
  on an update is refused. The others are replaced.
- **Status of a payment** is `docstatus`: 0 Draft, 1 Submitted, 2 Cancelled.
- **Unlike the custom functions**, standard methods give 404 for an unknown record and 403 for a forbidden one. That tells
  a user without access whether a number is in use, and nothing else. It is Frappe's behaviour for every app.
