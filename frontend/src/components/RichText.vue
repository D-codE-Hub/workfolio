<script setup lang="ts">
/** Shows formatted text. The editor draws it, so only what its extensions know reaches the page. */
import { Editor, EditorContent } from "frappe-ui/editor";
import { computed } from "vue";
import { EXTENSIONS, toStandardHtml } from "../richText";

const props = defineProps<{ html: string }>();
const content = computed(() => toStandardHtml(props.html));
</script>

<template>
	<Editor :model-value="content" :extensions="EXTENSIONS" :editable="false">
		<EditorContent class="break-words" />
	</Editor>
</template>
