<script setup lang="ts">
import { Button, usePageMeta } from "frappe-ui";
import EmptyState from "../components/EmptyState.vue";
import { __ } from "../translate";

usePageMeta(() => ({ title: __("Page not found") }));
</script>

<template>
	<EmptyState
		icon="lucide-compass"
		:title="__('Page not found')"
		:message="__('There is nothing at this address.')"
	>
		<Button :label="__('Go to the first page')" route="/" />
	</EmptyState>
</template>
