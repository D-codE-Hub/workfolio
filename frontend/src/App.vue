<script setup lang="ts">
import { DesktopShell, FrappeUIProvider } from "frappe-ui";
import { defineAsyncComponent } from "vue";
import { isSignInNeeded } from "./api/signIn";
import AppSidebar from "./components/AppSidebar.vue";
import SignInDialog from "./components/SignInDialog.vue";
import NoAccess from "./pages/NoAccess.vue";
import { session } from "./session";

const TweakPanel = import.meta.env.DEV
	? defineAsyncComponent(() => import("./dev/TweakPanel.vue"))
	: null;
</script>

<template>
	<FrappeUIProvider>
		<div class="h-screen print:h-auto bg-surface-base text-ink-gray-8">
			<DesktopShell v-if="session.boot">
				<template #sidebar><AppSidebar /></template>
				<RouterView />
			</DesktopShell>
			<NoAccess v-else />
			<!-- Mounted only when needed: a dialog opens over those mounted before it, such as an open form. -->
			<SignInDialog v-if="isSignInNeeded" />
			<component :is="TweakPanel" v-if="TweakPanel && session.boot" />
		</div>
	</FrappeUIProvider>
</template>
