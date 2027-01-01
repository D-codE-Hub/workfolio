import { createRouter, createWebHistory, type RouteRecordRaw } from "vue-router";
import { SCREENS } from "./navigation";

/** Screens that exist. Phase 9 adds its own here, and the others say where Desk has them. */
const BUILT: Record<string, RouteRecordRaw["component"]> = {
	"/dashboard": () => import("./pages/Dashboard.vue"),
	"/projects": () => import("./pages/Projects.vue"),
	"/tasks": () => import("./pages/Tasks.vue"),
	"/clients": () => import("./pages/Clients.vue"),
};

export const routes: RouteRecordRaw[] = [
	{ path: "/", redirect: "/dashboard" },
	...SCREENS.map((screen) => ({
		path: screen.route,
		component: BUILT[screen.route] ?? (() => import("./pages/NotBuilt.vue")),
		props: BUILT[screen.route] ? undefined : { screen },
	})),
	{ path: "/projects/:name", component: () => import("./pages/Project.vue"), props: true },
	// `new` in place of the name adds one, for the `task` or `project` in the query.
	{ path: "/tasks/updates/:name", component: () => import("./pages/Update.vue"), props: true },
	{ path: "/tasks/:name", component: () => import("./pages/Task.vue"), props: true },
	{ path: "/clients/:name", component: () => import("./pages/Client.vue"), props: true },
	{ path: "/:path(.*)*", component: () => import("./pages/NotFound.vue") },
];

export const router = createRouter({
	// The same as `frontendRoute` in vite.config.ts.
	history: createWebHistory("/workfolio"),
	routes,
});
