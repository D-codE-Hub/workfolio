<script setup lang="ts">
import { Sidebar, SidebarCollapseToggle, SidebarHeader, SidebarItem } from "frappe-ui";
import { useRoute } from "vue-router";
import { getScreens, isScreenActive, USER_MENU } from "../navigation";
import { session } from "../session";
import { __ } from "../translate";

const LOGO = "/assets/workfolio/images/workfolio-logo.svg";

const route = useRoute();
</script>

<template>
	<Sidebar class="print:hidden" :aria-label="__('Main')">
		<SidebarHeader
			title="Workfolio"
			:subtitle="session.boot?.user.full_name"
			:menu-items="USER_MENU"
			:logo="LOGO"
		/>
		<div class="flex-1 space-y-1 overflow-y-auto px-2 pt-3">
			<SidebarItem
				v-for="screen in getScreens()"
				:key="screen.route"
				:label="screen.label"
				:icon="screen.icon"
				:route="screen.route"
				:active="isScreenActive(screen, route.path)"
			/>
		</div>
		<SidebarCollapseToggle class="mx-2 mb-2" />
	</Sidebar>
</template>
