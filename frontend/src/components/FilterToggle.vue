<script setup lang="ts">
/** Shows and hides the filters on a phone, where they would push the list off the screen. */
import { Button } from "frappe-ui";
import { __ } from "../translate";

/** `count` is how many filters are set, which a closed panel would hide. */
defineProps<{ count: number }>();
const open = defineModel<boolean>("open", { required: true });
</script>

<template>
	<Button
		icon-left="lucide-sliders-horizontal"
		:label="count ? __('Filters ({0})', [count]) : __('Filters')"
		:aria-expanded="open"
		@click="open = !open"
	/>
</template>
