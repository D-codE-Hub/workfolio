<script setup lang="ts">
import { Sidebar, SidebarCollapseToggle, SidebarHeader, SidebarItem } from "frappe-ui";
import { useRoute } from "vue-router";
import { getScreens } from "../navigation";
import { session, signOut } from "../session";
import { __ } from "../translate";

const LOGO = "/assets/workfolio/images/workfolio-logo.svg";

const route = useRoute();

/** A record's page belongs to the screen that lists it. */
function isActive(screen: string): boolean {
	return route.path === screen || route.path.startsWith(`${screen}/`);
}

const userMenu = [
	{
		label: __("Open Desk"),
		icon: "lucide-app-window",
		onClick: () => window.location.assign("/desk/workfolio"),
	},
	{ label: __("Log out"), icon: "lucide-log-out", onClick: signOut },
];
</script>

<template>
	<Sidebar class="print:hidden" :aria-label="__('Main')">
		<SidebarHeader
			title="Workfolio"
			:subtitle="session.boot?.user.full_name"
			:logo="LOGO"
			:menu-items="userMenu"
		/>
		<div class="flex-1 space-y-0.5 overflow-y-auto px-2 pt-1">
			<SidebarItem
				v-for="screen in getScreens()"
				:key="screen.route"
				:label="screen.label"
				:icon="screen.icon"
				:route="screen.route"
				:active="isActive(screen.route)"
			/>
		</div>
		<SidebarCollapseToggle class="mx-2 mb-2" />
	</Sidebar>
</template>
