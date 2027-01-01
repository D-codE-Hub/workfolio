<script setup lang="ts">
/** A date, typed or picked, written as the site's System Settings say. */
import { DatePicker } from "frappe-ui";
import { session } from "../session";

defineProps<{ label: string; required?: boolean; description?: string }>();
const model = defineModel<string>({ required: true });
</script>

<template>
	<DatePicker
		v-model="model"
		:label="label"
		:required="required"
		:description="description"
		:format="session.boot?.date_format.toUpperCase()"
		clearable
	/>
</template>
