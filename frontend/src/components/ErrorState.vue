<script setup lang="ts">
/** In place of content that could not be loaded. */
import { Button, ErrorMessage } from "frappe-ui";
import { __ } from "../translate";
import EmptyState from "./EmptyState.vue";

defineProps<{ error: unknown }>();
const emit = defineEmits<{ retry: [] }>();
</script>

<template>
	<EmptyState icon="lucide-circle-alert" :title="__('This could not be loaded')">
		<div class="flex flex-col items-center gap-4">
			<ErrorMessage :message="error as Error" />
			<Button
				:label="__('Try again')"
				icon-left="lucide-refresh-cw"
				@click="emit('retry')"
			/>
		</div>
	</EmptyState>
</template>
