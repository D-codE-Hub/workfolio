<script setup lang="ts">
/** Puts a completed task back in progress. The reason is kept as an internal update (PD-7). */
import { FormControl, toast } from "frappe-ui";
import { watch } from "vue";
import { reopenTask } from "../api/workfolio";
import FormDialog from "../components/FormDialog.vue";
import { useForm } from "../composables/useForm";
import { __ } from "../translate";

const props = defineProps<{ task: string }>();
const open = defineModel<boolean>("open", { required: true });
const emit = defineEmits<{ reopened: [] }>();

const { values, isDirty, saving, error, reset, submit } = useForm({ reason: "" });
watch(open, (isOpen) => isOpen && reset());

async function reopen() {
	if (!(await submit(() => reopenTask(props.task, values.reason)))) return;
	open.value = false;
	toast.success(__("Task reopened"));
	emit("reopened");
}
</script>

<template>
	<FormDialog
		v-model:open="open"
		:title="__('Reopen task')"
		size="md"
		:save-label="__('Reopen')"
		:is-dirty="isDirty"
		:saving="saving"
		:error="error"
		@save="reopen"
	>
		<FormControl
			v-model="values.reason"
			type="textarea"
			:label="__('Reason')"
			:description="__('Kept in the task’s history as an internal update.')"
			required
			autofocus
		/>
	</FormDialog>
</template>
