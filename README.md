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
