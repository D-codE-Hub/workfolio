<script setup lang="ts">
import { DesktopShell, FrappeUIProvider } from "frappe-ui";
import { defineAsyncComponent } from "vue";
import { isSignInNeeded } from "./api/signIn";
import AppSidebar from "./components/AppSidebar.vue";
import AppTabBar from "./components/AppTabBar.vue";
import SignInDialog from "./components/SignInDialog.vue";
import { isPhone } from "./composables/usePhone";
import NoAccess from "./pages/NoAccess.vue";
import { session } from "./session";

const TweakPanel = import.meta.env.DEV
	? defineAsyncComponent(() => import("./dev/TweakPanel.vue"))
	: null;
</script>

<template>
	<FrappeUIProvider>
		<div
			class="flex h-[100dvh] flex-col bg-surface-base text-ink-gray-8 print:block print:h-auto"
		>
			<!-- One shell for every screen, and not frappe-ui's MobileShell too: changing shells would open the page
			     again and lose what was typed in it. -->
			<template v-if="session.boot">
				<DesktopShell class="min-h-0 flex-1">
					<template v-if="!isPhone" #sidebar><AppSidebar /></template>
					<RouterView />
				</DesktopShell>
				<AppTabBar v-if="isPhone" />
			</template>
			<NoAccess v-else />
			<!-- Mounted only when needed: a dialog opens over those mounted before it, such as an open form. -->
			<SignInDialog v-if="isSignInNeeded" />
			<component :is="TweakPanel" v-if="TweakPanel && session.boot && !isPhone" />
		</div>
	</FrappeUIProvider>
</template>
