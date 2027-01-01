<script setup lang="ts">
import { Sidebar, SidebarCollapseToggle, SidebarHeader, SidebarItem } from "frappe-ui";
import { getScreens } from "../navigation";
import { session, signOut } from "../session";
import { __ } from "../translate";

const LOGO = "/assets/workfolio/images/workfolio-logo.svg";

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
	<Sidebar :aria-label="__('Main')">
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
			/>
		</div>
		<SidebarCollapseToggle class="mx-2 mb-2" />
	</Sidebar>
</template>
