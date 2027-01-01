import { createRouter, createWebHistory, type RouteRecordRaw } from "vue-router";
import { SCREENS } from "./navigation";

/** Screens that exist. Phases 7 to 9 add theirs here, and the others say where Desk has them. */
const BUILT: Record<string, RouteRecordRaw["component"]> = {
	"/dashboard": () => import("./pages/Dashboard.vue"),
	"/clients": () => import("./pages/Clients.vue"),
};

export const routes: RouteRecordRaw[] = [
	{ path: "/", redirect: "/dashboard" },
	...SCREENS.map((screen) => ({
		path: screen.route,
		component: BUILT[screen.route] ?? (() => import("./pages/NotBuilt.vue")),
		props: BUILT[screen.route] ? undefined : { screen },
	})),
	{ path: "/clients/:name", component: () => import("./pages/Client.vue"), props: true },
	{ path: "/:path(.*)*", component: () => import("./pages/NotFound.vue") },
];

export const router = createRouter({
	// The same as `frontendRoute` in vite.config.ts.
	history: createWebHistory("/workfolio"),
	routes,
});
