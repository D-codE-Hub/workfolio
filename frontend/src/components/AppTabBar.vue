<script setup lang="ts">
/** The navigation on a phone: the daily screens as tabs, and the rest behind *More*. */
import { BottomSheet, Icon, MobileNav, MobileNavItem } from "frappe-ui";
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import { getScreens, isScreenActive, USER_MENU } from "../navigation";
import { session } from "../session";
import { __ } from "../translate";

const ROW =
	"flex min-h-12 w-full items-center gap-3 rounded-5 px-3 text-left text-lg text-ink-gray-8 active:bg-surface-gray-2";

const route = useRoute();
const isMoreOpen = ref(false);

const tabs = computed(() => getScreens().filter((screen) => !screen.behindMore));
const others = computed(() => getScreens().filter((screen) => screen.behindMore));
const isOtherActive = computed(() =>
	others.value.some((screen) => isScreenActive(screen, route.path))
);
</script>

<template>
	<MobileNav class="print:hidden" :aria-label="__('Main')">
		<MobileNavItem
			v-for="screen in tabs"
			:key="screen.route"
			:label="screen.label"
			:icon="screen.icon"
			:route="screen.route"
			:active="isScreenActive(screen, route.path)"
		/>
		<MobileNavItem
			:label="__('More')"
			icon="lucide-menu"
			:active="isOtherActive"
			aria-haspopup="dialog"
			:aria-expanded="isMoreOpen"
			@click="isMoreOpen = true"
		/>
	</MobileNav>

	<BottomSheet v-model:open="isMoreOpen" :title="__('More')">
		<div class="space-y-2 px-3 pb-6">
			<nav v-if="others.length" :aria-label="__('More screens')">
				<RouterLink
					v-for="screen in others"
					:key="screen.route"
					:to="screen.route"
					:class="[
						ROW,
						isScreenActive(screen, route.path) && 'font-medium !text-[--brand]',
					]"
					@click="isMoreOpen = false"
				>
					<Icon :icon="screen.icon" class="size-5 shrink-0" />
					{{ screen.label }}
				</RouterLink>
			</nav>
			<div class="border-t border-outline-gray-1 pt-3">
				<p class="truncate px-3 pb-1 text-base text-ink-gray-5">
					{{ session.boot?.user.full_name }}
				</p>
				<button
					v-for="{ label, icon, onClick } in USER_MENU"
					:key="label"
					type="button"
					:class="ROW"
					@click="onClick"
				>
					<Icon :icon="icon" class="size-5 shrink-0" />
					{{ label }}
				</button>
			</div>
		</div>
	</BottomSheet>
</template>
