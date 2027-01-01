### Workfolio

Project, Task, Work Documentation & Payment Management

Workfolio needs **Frappe v16** and nothing else. It can share a site with ERPNext or other apps, but uses
nothing from them.

### Requirements

- Frappe Framework v16 (`version-16`)
- Python 3.14 or later

### Installation

You can install this app using the [bench](https://github.com/frappe/bench) CLI. Back up the site first if it
already holds data:

```bash
cd $PATH_TO_YOUR_BENCH
bench get-app $URL_OF_THIS_REPO --branch develop
bench --site $SITE backup --with-files
bench --site $SITE install-app workfolio
```

Amounts use the site's currency, and dates use its time zone. Both are set in System Settings.

Then give each person a role, in their User record. Only people with one of these roles see Workfolio:

- **WF User** does everything except delete.
- **WF Manager** does the same, and can delete records that nothing links to.

### Daily use

Open **Workfolio** in Desk. The overview shows the figures, and shortcuts to the records and reports.

**Both roles**

1. **Client:** add it under *Clients*. Set it to Inactive when the work ends, and its history stays.
2. **Project:** add it under *Projects* with its client and cost. You change the status yourself. Nothing else does.
3. **Tasks:** add them from the project. *Mark Complete* fills in the date. *Reopen* asks for a reason and records it.
4. **Work done:** on the task, choose *Add Update*. Describe the work, and add steps and files.
   - Tick *Client Visible* only when the client may read the update.
   - *Technical Notes*, *Remarks* and *Notes* are never in the client reports.
5. **Report for the client:** open the task or the project and choose *Print*, then *PDF*. Send the PDF. Attached files are
   only named in it, so send those separately.
6. **Payment:** choose *Add Payment* on the project, save, then *Submit*. Only submitted payments count. To correct
   one, *Cancel* it and then *Amend* it.
7. **Reports:** the five reports are in the sidebar. To give a client a list of work, use *Task Work Report*. It holds
   client-visible updates only.

**WF Manager only**

- Deletes mistakes, starting with the linked records: updates, then tasks, then the project, then the client.
- Submitted and cancelled payments cannot be deleted, and neither can their project.

### The new frontend

`/workfolio` on your site opens the new frontend, for the same people. It is being built: the dashboard,
clients, projects, tasks and work documentation work there, and everything else opens in Desk. Nothing is stored separately, so both always show the same records.

### Backup

```bash
bench --site $SITE backup --with-files
```

The files are written to `sites/$SITE/private/backups`. Copy them to another machine. Frappe also makes backups on a
schedule while the scheduler runs, but only on the same disk.

### Upgrade

Back up first. Then:

```bash
cd $PATH_TO_YOUR_BENCH/apps/workfolio && git pull
cd $PATH_TO_YOUR_BENCH
bench --site $SITE migrate
bench build --app workfolio
bench restart        # on a production server
```

A migrate updates Workfolio's own screens, reports and print formats, and keeps your records and roles.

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

- CI: Installs this app and runs unit tests on every push to `develop` branch.
- Linters: Runs [Frappe Semgrep Rules](https://github.com/frappe/semgrep-rules) and [pip-audit](https://pypi.org/project/pip-audit/) on every pull request.


### License

mit
