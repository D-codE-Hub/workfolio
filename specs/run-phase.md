# Running a phase

| Prompt | What it does |
|---|---|
| **"Run phase N"** | Builds the first section not ticked in `progress.md`, then stops |
| **"Continue phase N"** | The same. When every section is ticked, it tests and finishes the phase |
| **"Run phase N in one go"** | Builds every section left, then tests and finishes, without stopping |

Start each prompt in a new chat (`/clear`). A **section** (3A, 3B…) is a group of slices that gives one
working function. "Section 1 / Section 2" elsewhere means Desk / Frontend.

## 1. Read once

- The phase file, `progress.md` and `frappe-conventions.md`.
- `README.md`, *Locked decisions* only.
- The `domain-model.md` parts on the phase's **Read** line.
- The phase's rows in `test-matrix.md`.

Open the requirement document only when a slice cites it.

## 2. Build the section

1. Check that the decisions on the phase's **Decisions** line are Confirmed. If one is still Proposed, use its
   default and say so in the report. PD-25 is the exception: never guess the site.
2. Write code and tests together, from the **Verify** lines.
3. Run `ruff check`, `bench migrate` if a DocType or hook changed, and the section's tests. Fix what fails.
4. Tick the section in `progress.md`. If the build differs from the spec, update the spec and record a
   departure now.
5. Stop, and report in a few lines: what works, test results, and the next prompt.

## 3. Finish the phase

1. Run the whole app's tests twice, and `bench migrate` twice.
2. Walk through the demo in a browser, as each role it names.
3. Update the phase row in `progress.md`: status, test count, date. The status is **Done (CI)**. Only the
   owner's confirmation makes it **Done**.

## Rules

- No code without a slice that asks for it. A new idea goes to `deferred-scope.md`, or gets a spec from
  [`templates/`](./templates/phase-template.md) first.
- Never change a worked example, an invariant or a test to get to green. If one is wrong, stop and ask.
- Use only the site named in PD-25. It is shared with other apps: back it up before the first install, and never
  reinstall, restore or drop it, or change another app's data or settings.
- Commit only when asked.
- Steps under **Needs a person** go in the final report and are never marked done by the agent.
