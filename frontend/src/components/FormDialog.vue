<script setup lang="ts">
/** Every form in a dialog. The server's message shows under the fields, as it was written (TM-F3). Closing with
 * unsaved changes asks first. The slot `aside` is for other actions on the record. */
import {
	Button,
	Dialog,
	dialog,
	ErrorMessage,
	LoadingIndicator,
	type DialogSize,
} from "frappe-ui";
import { useId } from "vue";
import { __ } from "../translate";
import ErrorState from "./ErrorState.vue";

const props = defineProps<{
	title: string;
	size?: DialogSize;
	isDirty: boolean;
	saving: boolean;
	error: unknown;
	/** While the record is being read. */
	loading?: boolean;
	loadError?: unknown;
	/** The user may look but not save. */
	readonly?: boolean;
	/** In place of *Save*. */
	saveLabel?: string;
}>();
const open = defineModel<boolean>("open", { required: true });
const emit = defineEmits<{ save: []; retry: [] }>();

const formId = useId();

function close() {
	if (props.saving) return;
	if (!props.isDirty) {
		open.value = false;
		return;
	}
	dialog.confirm({
		title: __("Discard changes?"),
		message: __("What you typed has not been saved."),
		confirmLabel: __("Discard"),
		cancelLabel: __("Keep editing"),
		onConfirm: () => {
			open.value = false;
		},
	});
}
</script>

<template>
	<Dialog :open="open" :title="title" :size="size ?? 'xl'" @update:open="close">
		<div v-if="loading" class="flex justify-center py-16">
			<LoadingIndicator class="size-5 text-ink-gray-5" />
		</div>
		<ErrorState v-else-if="loadError" :error="loadError" @retry="emit('retry')" />
		<form v-else :id="formId" @submit.prevent="emit('save')">
			<fieldset :disabled="readonly" class="min-w-0"><slot /></fieldset>
			<ErrorMessage class="mt-4" :message="error as Error" />
		</form>
		<template #actions>
			<div class="flex items-center gap-2">
				<slot v-if="!loading && !loadError" name="aside" />
				<Button class="ml-auto" :label="__('Cancel')" :disabled="saving" @click="close" />
				<Button
					v-if="!readonly"
					type="submit"
					variant="solid"
					:form="formId"
					:label="saveLabel ?? __('Save')"
					:loading="saving"
					:disabled="loading || Boolean(loadError)"
				/>
			</div>
		</template>
	</Dialog>
</template>
