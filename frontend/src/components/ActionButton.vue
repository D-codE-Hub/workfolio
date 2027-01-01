<script setup lang="ts">
/** An action in the header of a page. A phone has room for its icon only, and reads the label aloud. */
import { Button } from "frappe-ui";
import { isPhone } from "../composables/usePhone";

defineProps<{ label: string; icon: string }>();
</script>

<template>
	<Button v-if="isPhone" :icon="icon" :label="label" />
	<Button v-else :icon-left="icon" :label="label" />
</template>
