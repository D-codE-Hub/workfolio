<script setup lang="ts">
/** Holds the place of a screen from Phases 8 and 9. Delete it with the last of them. */
import { Button, PageHeader, PageHeaderTitle, usePageMeta } from "frappe-ui";
import EmptyState from "../components/EmptyState.vue";
import type { Screen } from "../navigation";
import { __ } from "../translate";

const props = defineProps<{ screen: Screen }>();
usePageMeta(() => ({ title: props.screen.label }));

function openDesk() {
	window.location.assign(props.screen.desk);
}
</script>

<template>
	<PageHeader><PageHeaderTitle :title="screen.label" /></PageHeader>
	<EmptyState
		:icon="screen.icon"
		:title="__('Not built yet')"
		:message="__('This screen is still being built. Until then, use it in Desk.')"
	>
		<Button :label="__('Open in Desk')" icon-right="lucide-arrow-right" @click="openDesk" />
	</EmptyState>
</template>
