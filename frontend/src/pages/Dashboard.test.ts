import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { serve, setCookieUser } from "../test/server";
import Dashboard from "./Dashboard.vue";

// No figure follows from the others, so one calculated here would differ (TM-F6).
const FIGURES = {
  total_projects: 41,
  active_projects: 12,
  completed_projects: 13,
  pending_tasks: 14,
  completed_tasks: 15,
  total_value: 100000,
  received: 55001,
  outstanding: 45002.5,
  credit: 103,
};
const TASK = {
  name: "WF-TSK-0001",
  task_title: "Login page",
  project: "WF-PRJ-0001",
  project_name: "Website",
  status: "To Do",
  priority: "High",
  due_date: "2027-01-03",
};
const SUMMARY = {
  figures: FIGURES,
  due_soon: {
    total: 12,
    tasks: [
      { ...TASK, overdue: true },
      { ...TASK, name: "WF-TSK-0002", overdue: false },
    ],
  },
  recent_updates: [],
};

/** Apart from `figures`, as on the server, so these do not add up to them either. */
const CHARTS = {
  received_by_month: [
    { month: "2026-12", amount: 1234.5 },
    { month: "2027-01", amount: 0 },
  ],
  completed_by_month: [
    { month: "2026-12", tasks: 7 },
    { month: "2027-01", tasks: 3 },
  ],
  projects_by_status: [
    { status: "Not Started", projects: 0 },
    { status: "On Hold", projects: 6 },
  ],
  most_outstanding: [
    {
      name: "WF-PRJ-0009",
      project_name: "Shop",
      client_name: "Acme",
      project_cost: 900,
      received: 200,
      outstanding: 701,
    },
  ],
};

const serveAll = (charts: object = CHARTS) =>
  serve({ body: { message: SUMMARY } }, { body: { message: charts } });

beforeEach(() => {
  setCookieUser("ann@example.com");
  setBoot(makeBoot());
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const routes = [{ path: "/:path(.*)*", component: { template: "<div />" } }];
const router = createRouter({ history: createMemoryHistory(), routes });

async function open() {
  const wrapper = mount(Dashboard, {
    global: { plugins: [router] },
    attachTo: document.body,
  });
  await flushPromises();
  return wrapper;
}

it("shows every figure as the server sent it (TM-F6, TM-X3)", async () => {
  setBoot(makeBoot("user"));
  serveAll();
  const figures = (await open()).findAll("dd").map((figure) => figure.text());
  expect(figures).toEqual([
    "₹1,00,000.00",
    "₹55,001.00",
    "₹45,002.50",
    "₹103.00",
    "41",
    "12",
    "13",
    "14",
    "15",
  ]);
});

it("marks overdue tasks, counts those left out, and opens a task", async () => {
  serveAll();
  const page = await open();
  expect(page.findAll('[aria-label="Overdue"]')).toHaveLength(1);
  expect(page.text()).toContain("And 10 more");
  expect(page.text()).toContain("No updates yet");
  await page.get('button[data-slot="list-row"]').trigger("click");
  await flushPromises();
  expect(router.currentRoute.value.path).toBe("/tasks/WF-TSK-0001");
});

it("offers to try again when it cannot be loaded (TM-F5)", async () => {
  serve();
  const page = await open();
  expect(page.text()).toContain("Could not reach the server");
  serveAll();
  await page.get("button").trigger("click");
  await flushPromises();
  expect(page.text()).toContain("Login page");
});

it("shows each chart's values as the server sent them, in text too (TM-F6, TM-F10)", async () => {
  serveAll();
  const page = await open();
  const tables = page.findAll("table").map((table) => table.text());
  expect(tables[0]).toContain("December 2026₹1,234.50");
  expect(tables[1]).toContain("January 20273");
  const ring = page.get('a[href="/projects?status=On%20Hold"]');
  expect(ring.text()).toBe("On Hold6");
  expect(ring.element.closest("section")!.textContent).toContain("41");
  const project = page.get('a[href="/projects/WF-PRJ-0009"]');
  expect(project.text()).toContain("₹701.00");
  const { value, max } = project.get("progress").element as HTMLProgressElement;
  expect([value, max]).toEqual([200, 900]);
});

it("says so when a chart has nothing to show (TM-F10)", async () => {
  serveAll({
    received_by_month: [{ month: "2027-01", amount: 0 }],
    completed_by_month: [{ month: "2027-01", tasks: 0 }],
    projects_by_status: [{ status: "On Hold", projects: 0 }],
    most_outstanding: [],
  });
  const text = (await open()).text();
  expect(text).toContain("No payment was received");
  expect(text).toContain("No task was completed");
  expect(text).toContain("Nothing outstanding");
});

it("keeps the figures when only the charts cannot be loaded (TM-F10)", async () => {
  serve({ body: { message: SUMMARY } });
  const page = await open();
  expect(page.text()).toContain("₹1,00,000.00");
  expect(page.text()).toContain("Could not reach the server");
  serve({ body: { message: CHARTS } });
  await page
    .findAll("button")
    .find((button) => button.text() === "Try again")!
    .trigger("click");
  await flushPromises();
  expect(page.text()).toContain("Shop");
});
