import { createRouter, createWebHistory, type RouteRecordRaw } from "vue-router";
import { SCREENS } from "./navigation";

const PAGES: Record<string, RouteRecordRaw["component"]> = {
	"/dashboard": () => import("./pages/Dashboard.vue"),
	"/projects": () => import("./pages/Projects.vue"),
	"/tasks": () => import("./pages/Tasks.vue"),
	"/clients": () => import("./pages/Clients.vue"),
	"/payments": () => import("./pages/Payments.vue"),
	"/reports": () => import("./pages/Reports.vue"),
};

export const routes: RouteRecordRaw[] = [
	{ path: "/", redirect: "/dashboard" },
	...SCREENS.map(({ route }) => ({ path: route, component: PAGES[route]! })),
	{ path: "/projects/:name", component: () => import("./pages/Project.vue"), props: true },
	// `new` in place of the name adds one, for the `task` or `project` in the query.
	{ path: "/tasks/updates/:name", component: () => import("./pages/Update.vue"), props: true },
	{ path: "/tasks/:name", component: () => import("./pages/Task.vue"), props: true },
	{ path: "/payments/:name", component: () => import("./pages/Payment.vue"), props: true },
	{ path: "/reports/:slug", component: () => import("./pages/Reports.vue"), props: true },
	{ path: "/clients/:name", component: () => import("./pages/Client.vue"), props: true },
	{ path: "/:path(.*)*", component: () => import("./pages/NotFound.vue") },
];

export const router = createRouter({
	// The same as `frontendRoute` in vite.config.ts.
	history: createWebHistory("/workfolio"),
	routes,
});
