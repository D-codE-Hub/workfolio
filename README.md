### Workfolio

Project, Task, Work Documentation & Payment Management

Workfolio needs **Frappe v16** and nothing else. It can share a site with ERPNext or other apps, but uses
nothing from them.

Work in the frontend at `/workfolio`, or in Desk at `/desk/workfolio`. Both show the same records.

![The dashboard, with the money figures, payments received by month, and the work figures](docs/screenshots/dashboard.png)

| Project | Task | Desk |
|---|---|---|
| ![A project with its tasks, progress and money](docs/screenshots/project.png) | ![A task with its client-visible and internal updates](docs/screenshots/task.png) | ![The Workfolio overview in Desk](docs/screenshots/desk.png) |

### Requirements

- Frappe Framework v16 (`version-16`)
- Python 3.14 or later
- Node.js 20.19 or later, and yarn, to build the frontend

### Installation

You can install this app using the [bench](https://github.com/frappe/bench) CLI. Back up the site first if it
already holds data:

```bash
cd $PATH_TO_YOUR_BENCH
bench get-app https://github.com/D-codE-Hub/workfolio.git --branch v2.0.0
bench --site $SITE backup --with-files
bench --site $SITE install-app workfolio
bench build --app workfolio
```

Amounts use the site's currency, and dates use its time zone. Both are set in System Settings.

Then give each person a role, in their User record. Only people with one of these roles see Workfolio:

- **WF User** does everything except delete.
- **WF Manager** does the same, and can delete records that nothing links to.

### Daily use

The **Workfolio** icon on the apps screen opens the frontend, and *Open in Desk* below it opens Desk. In the frontend, the
menu at the top left has *Open Desk*. Use either one. Nothing is stored separately.

**Both roles**

1. **Client:** add it under *Clients*. Set it to Inactive when the work ends, and its history stays.
2. **Project:** add it under *Projects* with its client and cost. You change the status yourself. Nothing else does.
3. **Tasks:** add them from the project. *Mark complete* fills in the date. *Reopen* asks for a reason and records it.
4. **Work done:** on the task, choose *New update* (*Add Update* in Desk). Describe the work, and add steps and files.
   - Make it client-visible only when the client may read the update.
   - *Technical Notes*, *Remarks* and *Notes* are never in the client reports.
5. **Report for the client:** on the task, choose *Client report* and send the PDF. In Desk, a task and a project both have
   *Print*, then *PDF*. Attached files are only named in it, so send those separately.
6. **Payment:** add it from the project, save, then *Submit*. Only submitted payments count. To correct one, cancel it
   and then *Amend* it.
7. **Reports:** the five reports are under *Reports*. To give a client a list of work, use *Task Work Report*. It holds
   client-visible updates only.

**WF Manager only**

- Deletes mistakes, starting with the linked records: updates, then tasks, then the project, then the client.
- Submitted and cancelled payments cannot be deleted, and neither can their project.

### Backup

```bash
bench --site $SITE backup --with-files
```

The files are written to `sites/$SITE/private/backups`. Copy them to another machine. Frappe also makes backups on a
schedule while the scheduler runs, but only on the same disk.

### Upgrade

Back up first. Then, with the version you want from the [releases](https://github.com/D-codE-Hub/workfolio/releases):

```bash
cd $PATH_TO_YOUR_BENCH/apps/workfolio
git fetch upstream tag v2.0.0 && git checkout v2.0.0
cd $PATH_TO_YOUR_BENCH
bench setup requirements --node workfolio
bench --site $SITE migrate
bench build --app workfolio
bench restart        # on a production server
```

A migrate updates Workfolio's own screens, reports and print formats, and keeps your records and roles.

Coming from 1.0.0, the Workfolio icon now opens the frontend. Desk works as before.

### Frontend development

The frontend is in `frontend/`: Vue 3, TypeScript and [frappe-ui](https://ui.frappe.io), built with Vite.

```bash
cd apps/workfolio
yarn install                       # once
yarn dev                           # http://$SITE:8080/workfolio, or the port it prints. Needs `bench start`
bench build --app workfolio        # writes the page that the site serves
cd frontend && yarn type-check && yarn test
```

### Tests

```bash
bench --site $SITE set-config allow_tests true   # once
bench --site $SITE run-tests --app workfolio
bench --site $SITE run-tests --module workfolio.tests.test_install
```

Keep `--app` or `--module`. Without them, bench runs the tests of every app on the site.

### Contributing

This app uses `pre-commit` for code formatting and linting. Please [install pre-commit](https://pre-commit.com/#installation) and enable it for this repository:

```bash
cd apps/workfolio
pre-commit install
```

Pre-commit is configured to use the following tools for checking and formatting your code:

- ruff
- eslint
- prettier
- pyupgrade

### CI

This app can use GitHub Actions for CI. The following workflows are configured:

- CI: On every push to `develop`, installs this app on a new site, upgrades another from 1.0.0 with data, and runs the
  tests on both.
- Linters: Runs [Frappe Semgrep Rules](https://github.com/frappe/semgrep-rules) and [pip-audit](https://pypi.org/project/pip-audit/) on every pull request.


### License

mit
