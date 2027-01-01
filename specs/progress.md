# Progress

What is actually built. Phase files describe the plan and are never edited to show status.

## Section 1 — Desk

| Phase | Sections built | Status | Tests | Date | Notes |
|---|---|---|---|---|---|
| 0 Foundation | ☑0A ☑0B | Done | 13 | 2027-01-01 | On `entrova.com`. TM-S1: migrated twice by hand in each section, comparing a checksum of every table. No schema changed, and no other app lost or gained a record. **(B)** 0.4: a WF User and a WF Manager see the workspace and app entry, a user without a WF role sees neither |
| 1 Clients and projects | ☑1A ☑1B | Done | 32 | 2027-01-01 | **(B)** All five demo steps pass in Desk: 1, 2, 3 and 5 as WF User, 4 as WF Manager. In step 4 the refusal comes after *Delete All* is pressed, see 1.3 under Departures |
| 2 Tasks and progress | ☑2A ☑2B | Done | 49 | 2027-01-01 | **(B)** All four demo steps pass in Desk as WF User, and an overdue date is red in the task list |
| 3 Work documentation | ☑3A ☑3B | Done | 69 | 2027-01-01 | **(B)** All four demo steps pass in Desk as WF User and as WF Manager. TM-U11: the PDF opens in Desk with a private image from the work summary visible, made by Chrome. wkhtmltopdf was not tried, because the one on this machine does not run. The owner approved the report's layout and wording on 2027-01-01 |
| 4 Payments | ☑4A ☑4B | Done | 86 | 2027-01-01 | **(B)** All four demo steps pass in Desk as WF User. In step 4 the completed project itself had money outstanding. The repeated reference warning names the other payment. Demo Website keeps the demo's three payments, because submitted and cancelled ones cannot be deleted |
| 5 Reports, dashboard and gate | ☑5A ☑5B ☑5C ☑5D | Done | 133 | 2027-01-01 | **(B)** 5A: all five reports open in Desk as Administrator, show the demo records, and link to them. The roles are covered by tests. 5B: the cards, both lists, the sidebar and the project print were checked the same way. 5D: TM-S5, as Administrator: ERPNext's Project list, *Project Summary* report and *Projects* workspace open unchanged beside a WF Project. TM-S1: two more migrates, with no change in Workfolio's or ERPNext's records. TM-R8: the slowest report took 0.12 s. TM-E2: the owner checked Desk and approved. The workspace was rearranged as they asked, see 5.3 under Departures |

**Desk gate:** passed. The owner approved it on 2027-01-01, on condition that the workspace was rearranged, which is done.

## Section 2 — Frontend

Starts when the Desk gate has passed.

| Phase | Sections built | Status | Tests | Date | Notes |
|---|---|---|---|---|---|
| 6 Frontend foundation | ☑6A ☑6B | Done | 138 + 22 | 2027-01-01 | 138 on the server, 22 in the frontend. **(B)** In Chromium as WF User and WF Manager: the client list with search, filter, create and edit, a refused save, an expired session, and deleting as the manager only. TM-F9: at 1440 and 768 pixels, and a row opened with the keyboard. Paging, no connection and no access were shown with stubbed answers |
| 7 Dashboard, clients, projects | ☑7A ☑7B | Done | 138 + 38 | 2027-01-01 | 138 on the server, 38 in the frontend. **(B)** 7A in Chromium: the dashboard's figures equal the API's, and a client is created, opened, edited and found again after Back as WF User, and deleted as WF Manager. TM-F8: the second save is refused and the text stays. TM-F9: at 1440 and 768 pixels, and a client opened with the keyboard. The list of tasks due soon was filled with stubbed answers, because the demo has none. 7B in Chromium: a project is created, found, opened with the keyboard and edited as WF User, its status is changed in Desk and seen here after a reload, and it is deleted as WF Manager. The figures of Demo Website equal the API's. TM-F3: a missing client and a wrong end date. TM-F8 and TM-F9 as in 7A. The demo passes as WF User and as WF Manager. Two more migrates changed no record of Workfolio, and none of ERPNext's customers, projects or tasks |
| 8 Tasks and documentation | ☑8A ☑8B | Done | 140 + 58 | 2027-01-01 | 140 on the server, 58 in the frontend. **(B)** 8A in Chrome, as Administrator: a task is created, found, completed, reopened with a reason and put on hold with the keyboard. TM-F8: the second save is refused, and *Reload task* shows the newer one. TM-F9: at 1440 and 768 pixels. 8B in Chrome, as Administrator: an update with two steps, one moved with the keyboard, and a screenshot is added, the client PDF is made and its data holds no internal remark, and the task is completed and reopened. TM-F7: the file is attached, listed and deleted. TM-F8: the second save is refused and the text stays. TM-F9: at 1440 and 768 pixels. The demo passes in Chromium as WF User and as WF Manager, and Desk shows the same records. In it the session expired with an unsaved update and a file, and after signing in the update was saved once, with its file (TM-F2). Only the manager sees *Delete*, and the server refuses the user (TM-F4). Two more migrates changed no record of Workfolio, and none of ERPNext's customers, projects or tasks |
| 9 Payments and reports | ☑9A ☑9B | Done | 142 + 77 | 2027-01-01 | 142 on the server, 77 in the frontend. **(B)** In Chromium. 9A: the Phase 4 demo, with the same figures at each step. The WF User did steps 1 to 3, and the WF Manager submitted, cancelled and amended a payment, deleted drafts and did step 4. TM-F3: a negative amount is refused in the form. TM-F4: the server refuses a delete by the user. TM-F8: a draft changed elsewhere is not submitted, and the newer one is shown. TM-Y10: the repeated reference is shown. 9B as WF User: every cell of the five reports equals Desk's, and each exports to Excel and CSV. Pages were printed to PDF. TM-F9: at 1440 and 768 pixels, and a payment opened and a report filtered with the keyboard. Two more migrates changed no record of Workfolio, and none of ERPNext's customers, projects or tasks. The project *Phase 9 demo* stays, because its submitted and cancelled payments cannot be deleted |
| 10 Release | ☑10A ☑10B | Done | 145 + 78 | 2027-01-01 | 145 on the server, 78 in the frontend. **(B)** 10A in Chromium. TM-E3: steps 1 to 15 as WF User and again as WF Manager, each step made in one interface and checked in the other, with the same figures in both after every step. TM-F9: 19 screens as each role, at 1440 and 768 pixels, with no error, no sideways scrolling and no repeated call, and a project opened with the keyboard. TM-F1, TM-F2, TM-F3, TM-F4, TM-F7 and TM-F8 again. Over HTTP, a guest is refused all seven custom functions, and a WF User every delete. TM-R8: the slowest report took 0.13 s, and the slowest list of the frontend 0.04 s. The client *Meridian Bakery* stays with its projects *Online shop* and *Loyalty app*, for the screenshots of 10.4. 10B: two more migrates changed no record of Workfolio, and none of ERPNext's customers, projects or tasks. In Chromium as WF User, the apps screen shows Workfolio, which opens the frontend, with *Open in Desk* below it, beside ERPNext. In CI, the clean install and the upgrade from 1.0.0 passed (TM-S1, TM-S7): every record and figure was kept after each of two migrates, and the 145 server tests passed on both sites. At the finish, in Chromium as WF User and as WF Manager: the icon and *Open in Desk*, and 15 screens at 1440 and 768 pixels without an error or sideways scrolling. Only the manager sees *Delete*. TM-E3 was not walked again after 10A, because only the icon, the version and the documents changed in the app. The owner accepted the end-to-end scenario on 2027-01-01. Tagged `v2.0.0` |
| 11 Professional theme and charts | ☑11A ☑11B | Done | 152 + 82 | 2027-01-01 | 152 on the server, 82 in the frontend. **(B)** In Chrome as Administrator: ten screens at 1440 and 768 pixels without an error or sideways scrolling, and the charts agree with the figures above them. As WF User: in the demo, a payment of 5,000 moved *Received*, the last month and the project under *Most outstanding* by its amount, and cancelling it moved them back. *On Hold* opened the list with that filter, but no project has the status, so the list was empty. *In Progress* listed its two projects. TM-F9: 18 screens at 1440 and 768 pixels without an error or sideways scrolling of the page, and the dashboard, the four lists, the project tabs, a form and a report with the keyboard, in headless Chromium. TM-F4: no *Delete* in the four edit forms or on the update page, and the server refuses it for a client and a payment. The five printed reports have the same text and layout as a build of 2.0.0, with a faint tint from the theme. The cancelled payment WF-PAY-00013 stays on *Phase 9 demo*. As WF Manager, in headless Chromium: the same 18 screens at both widths without an error or sideways scrolling of the page, and a client, project, task, draft payment and update each deleted from its form. The demo was not repeated as WF Manager. The owner approved the demo on 2027-01-01. The owner confirmed PD-47 to PD-50 on 2027-01-01 |

Sections: ☐ not built, ☑ built. Status values: Not started, In progress, Done (CI), Done.

## Departures

Numbered by slice, for example "3.1: …".

- **0.1:** Workfolio was already installed on `entrova.com` when the phase started, so it was not installed again.
  The site was backed up before the first migrate instead. `after_install` will therefore not run there, and the
  roles from 0.3 will arrive through `after_migrate`.
- **1.3:** Frappe v16's Desk does not refuse to delete a client that has a project. It offers *Delete All*, which
  deletes the project and then the client, and has no setting to turn it off. INV-3 therefore needed code after all:
  `services/deletion.py`, tested by TM-X6. The button still appears, and the server refuses it (PD-26). Every later
  record DocType must call `refuse_delete_all` from `on_trash`.
- **1.3:** Desk prints DocType names in titles and buttons, so it said "WF Client". `translations/en.csv` gives the
  names on screen in English. A test fails if a new DocType has no line there. A site in another language still shows the prefix.
- **3.2:** Email is off for WF Task Update as well as print, because Desk's email sends a print of the record.
- **3.3:** The spec did not name the status a reopened task gets. The *Reopen* button and `workfolio.api.task.reopen`
  set In Progress, and refuse a task that is not Completed.
- **3.4:** Frappe stores an image placed in a text field as an attachment of the update, so listing attachments would
  have given the client the file names of images in the technical notes. WF Task Update now marks each such file with
  its field on save, and the report lists only unmarked files. Images in the work summary print and are not listed.
- **3.5:** `WF Task Completion` is the default print format of WF Task, so the client report is what Desk offers first.
- **3.2:** Desk refreshes a form twice at once when a new record is saved, so a section added by a form script
  appeared twice. The task history now replaces itself, and so do the project figures from 2B, which had the same fault.
- **3.3:** After *Reopen*, Desk's date picker reported an unsaved change nobody had made. The form script clears the
  Completed Date before it reloads the task.
- **4.1:** WF Payment has no title field, because §3.6 names none and no field identifies a payment. Links show
  its number. The domain model now says so.
- **5.1:** Client and project columns hold the name and open the record when clicked. Frappe's Link columns export the
  record's number instead of its name. Only `WF Project Payment Summary` has a total row. It includes cancelled projects,
  unlike the dashboard (PD-19).
- **5.1:** Frappe treats an empty date as the earliest one, so a To Date filter alone also matched records without a
  date. `services/reports.py` asks for a date as well, in every report with a date range.
- **5.2:** `WF Task Work Report` belongs to WF Task, because printing is off for WF Task Update and would be off for the
  report too. It adds the client's company, and leaves out images in the work summary, which the print format shows.
- **5.3:** A number card can only call a method with its own filters, so the cards use a second function,
  `workfolio.api.dashboard.get_card`. Both functions take their figures from `services/dashboard.py`.
- **5.3:** The workspace does not show tasks due soon or recent updates. The owner found them unnecessary there, so
  their Custom HTML Block was removed, and a patch deletes it from a site that has it. `dashboard.get_summary` still
  returns both lists, 10 rows each, for Phase 7.
- **5.3:** The workspace has three headings, Overview, Records and Reports, on one grid of three columns. A heading
  for each record type left one shortcut alone on every row. The sidebar still lists each type.
- **5.3:** PD-19 to PD-22 leave two figures open. Total projects counts cancelled ones, and completed tasks counts
  those of cancelled projects.
- **5.4:** `WF Project Progress` is the default print format of WF Project, because Frappe's own shows the cost. It
  lists cancelled tasks with their status, and leaves out the project's description, which no decision calls client-safe.
- **5.5:** Each list in `project.get_overview` holds 10 rows, like the dashboard's. Recent tasks are those changed last. The
  project's internal notes are left out, and the standard read gives them.
- **5.5:** All custom functions now share one check, in `workfolio/api/access.py`. They need read access to all five
  record types, WF Client included. `task.reopen` used to answer differently for an unknown and a forbidden task, and no
  longer does (TM-A2).
- **5.6:** The audit found one security fault. Frappe does not clean formatted text that is valid JSON or has an unclosed
  tag, so a WF User could store a script that ran when somebody opened the client print. `services/text.py` now cleans
  that text on save, and `tests/test_text.py` proves it.
- **5.6:** *Duplicate* on an update copied the client-visible tick, against PD-11. It no longer does.
- **5.6:** `security-review` reads a diff, and there was none, so its criteria were applied to the whole app instead.
- **5.8:** The version is 1.0.0, tagged `v1.0.0` after the owner's approval.
- **6.2:** frappe-ui is pinned at 1.3.0. `@vue/test-utils` stays on 2.4, because 2.6 needs a newer Node than bench has,
  and yarn then refuses to install anything.
- **6.3:** The frontend calls `frappe.client.*` and not `/api/resource`, because frappe-ui reads only `message`. The contract
  says so. `get_boot` is a new function in it.
- **6.3:** After a session expires, the user signs in on another tab and the refused request is sent again. A password box on
  the page would not work with two-factor or social login.
- **6.4:** The client form was needed to prove the dialog, so creating, editing and deleting clients (part of 7.2) already
  work. Screens of later phases say that they are not built and link to Desk.
- **7.2:** A client's page lists projects with progress, cost and outstanding. Since 7B, a project there and
  *New project* open in the frontend.
- **7.3:** Desk's editor stores every list as one flat numbered list, which the frontend's editor would show and save as
  numbers. `richText.ts` rebuilds the lists when a text is read. A description is rewritten only when somebody edits it.
- **7.4:** The page shows credit in place of outstanding when the client has overpaid, as Desk does. The project's internal
  notes are in the *Edit* dialog only, because `project.get_overview` leaves them out.
- **7.4:** Each tab has a button for a new task, update or payment (requirement §8.3 C). It opens Desk until Phases 8 and 9 (PD-34).
- **8.1:** The database sorts empty dates first, so the list orders by a value that standard `get_list` computes. The contract
  describes it. No function was added.
- **8.2:** The *Edit* dialog has no status for an existing task. A status changed there would skip the reason that PD-38 asks for.
- **8.3:** Files are uploaded when the update is saved, because they belong to a saved record. If only a file fails, the update is
  kept, and the form goes on editing it, so a second try does not add it twice. An attached file is deleted at once, after a question.
- **8.3:** Steps are moved with buttons, which also work with the keyboard. There is no dragging.
- **8.3:** An image pasted into a text is ignored. Images placed there in Desk are shown and kept. Here a screenshot is added as a file.
- **8.3:** An update opened from the dashboard or a project opens its form, and *New update* on a project asks for the task first.
- **8.3:** Two people who add a record of the same type at the same moment can get *Internal Server Error* for one of them. Nothing is
  saved for that person, and the text stays in the form, to be saved again. MariaDB refuses Frappe's own number counter
  (error 1020 on `tabSeries`, with `innodb_snapshot_isolation` on), so Desk uses the same counter. Nothing was changed for it.
- **8.4:** *Client report* on the task page opens the PDF itself, and not Desk's print screen.
- **9.1:** The payment list filters by status, mode and project. A client is found with the search, and dates are a filter of the
  *Payment History* report.
- **9.2:** A cancelled payment that already has a correction links to it and has no *Amend*, as in Desk. The server would allow a second.
- **9.2:** `desk.ts` and the page for screens that are not built were removed, because every link of PD-34 is now replaced.
- **9.3:** The filters of each report are listed again in `frontend/src/reports.ts`, because Desk has them only in form scripts. A test reads
  those scripts and fails when the two differ. Rows, columns and totals come from the server.
- **9.3:** A report showed its first 100 rows, and the rest with *Show all*, until tables got pagination (below). *Print* prints every row.
- **9.3:** A project that is exactly paid had a credit of -0.0, which the frontend would show as "-₹0.00". `services/summary.py` now gives 0.
- **10.1:** Desk shows a form from memory when it is opened again within 5 seconds, so a figure changed elsewhere in that time appears
  after a reload. After 5 seconds Desk reads the record again. It is Frappe's behaviour for every form, and nothing was changed for it.
- **10.2:** Two unneeded calls were removed. A report read the names of its chosen records again at every change of another filter, and a
  payment looked for its correction before it was cancelled. Two functions of the frontend that nothing used were removed too.
- **10.2:** `project.get_overview` and `dashboard.get_summary` return lists that the project page and the payment totals do not show. They
  stay, because the contract documents them and they take 0.01 s and 0.05 s at the TM-R8 volume.
- **10.2:** Several pages opened at the same moment in a brand-new session can get *Internal Server Error*, in Desk as well. Frappe writes
  the session's token from each of them, and MariaDB refuses all but one (error 1020, as in 8.3). A reload works. Nothing was changed for it.
- **10.2:** CI had failed since 5C, because it installed Frappe's `develop` branch and not version 16. It now installs `version-16`.
  One test also compared a list that newer releases of Frappe 16 keep as a tuple, and now accepts both.
- **10.3:** The README's upgrade steps would have failed from 1.0.0, which had no frontend and so no Node packages. They now include
  `bench setup requirements --node workfolio`. CI follows the same steps, and `.github/helper/upgrade.py` compares every record and figure.
- **10.3:** The tests of the task and project dialogs now unmount them, as the others do. In CI, a text editor's timer once ran after the test
  environment was gone, which failed the run although all 78 tests had passed.
- **10.4:** The apps screen entry also names Desk as its `desk_route`, so Frappe shows *Open in Desk* below the icon.
- **10.4:** A site that chose the *Desktop Icons* page instead of the standard apps screen may keep a saved Workfolio icon that opens Desk.
- **10.4:** The project *Wholesale ordering* of Asha Menon was added for the screenshots, because the other two are completed. It stays, because
  its payments are submitted. The dashboard's screenshot is cut below the fourth row, because older demo records follow.
- **11.1:** `yarn dev` shows a small panel that tries variations of the design: sidebar, spacing and cards. It is in
  `frontend/src/dev/` and is not part of a build.
- **11.4:** The status ring is drawn by the app, because the donut of frappe-ui prints shares it calculates in the browser (TM-F6).
- **11.4:** The README's screenshots were taken again as Administrator. The dashboard's is cut above the lower charts, because
  older demo records follow. Desk's shows *Flow*, which belongs to another app on the site.
- **After 11:** Every table has pagination like the `ListFooter` of frappe-ui: 20, 50 or 100 rows, *Load more*, and how many rows of the
  total are showing. It is built from `TabButtons` and `Button`, because `ListFooter` is still experimental. The server still sends a
  whole report at once. *Tasks due soon* on the dashboard is a summary and has none.
- **After 11:** In `yarn dev` the charts did not load, because Vite bundles packages in advance and frappe-ui is source.
  `vite.config.ts` now leaves frappe-ui out of that. A build was never affected.
- **After 11:** The frontend has a layout for phones (PD-51). The owner asked for it, because a phone is what they use most. `usePhone.ts` decides,
  and sets `data-phone` for the styles: the variant `phone:` and `phone.css`. A phone held sideways counts too. frappe-ui's `MobileShell` is
  not used beside `DesktopShell`, because changing shells opens the page again and loses unsaved text. Its tab bar and sheet are used.
