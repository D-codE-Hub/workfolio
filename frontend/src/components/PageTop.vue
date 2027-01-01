<script setup lang="ts">
/** The header of a page: where it is, and its actions in the slot. On a phone, a way back replaces the path. */
import { Breadcrumbs, PageHeader, PageHeaderBackButton, PageHeaderTitle } from "frappe-ui";
import { computed } from "vue";
import { useRoute } from "vue-router";
import { isPhone } from "../composables/usePhone";
import { __ } from "../translate";

interface Crumb {
	label: string;
	route: string;
}

const props = defineProps<{
	title: string;
	/** The pages above this one, the nearest last. */
	parents?: Crumb[];
}>();
const route = useRoute();

const parent = computed(() => props.parents?.at(-1));
const crumbs = computed(() => [
	...(props.parents ?? []),
	{ label: props.title, route: route.fullPath },
]);
</script>

<template>
	<PageHeader class="print:hidden phone:min-h-[3.25rem]">
		<Breadcrumbs v-if="parent && !isPhone" :items="crumbs" />
		<div v-else class="flex min-w-0 flex-1 items-center gap-1">
			<PageHeaderBackButton
				v-if="parent"
				class="-ml-2"
				:label="__('Back')"
				:fallback-route="parent.route"
			/>
			<PageHeaderTitle :title="title" />
		</div>
		<div v-if="$slots.default" class="flex shrink-0 gap-2 pl-2"><slot /></div>
	</PageHeader>
</template>
