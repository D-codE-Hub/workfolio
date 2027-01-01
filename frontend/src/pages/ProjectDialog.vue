<script setup lang="ts">
/** Creates a project, or edits the one called `name`. */
import { Button, FormControl } from "frappe-ui";
import { defineAsyncComponent } from "vue";
import type { LinkOption } from "../api/types";
import DateField from "../components/DateField.vue";
import FormDialog from "../components/FormDialog.vue";
import LinkField from "../components/LinkField.vue";
import { useRecordForm } from "../composables/useRecordForm";
import { PROJECT_STATUSES } from "../status";
import { __ } from "../translate";

/** The editor is larger than the rest of the frontend, so it is loaded when a form opens. */
const RichTextField = defineAsyncComponent(() => import("../components/RichTextField.vue"));

const props = defineProps<{
	name: string | null;
	/** The project's client. A new project starts with it. */
	client?: LinkOption | null;
}>();
const open = defineModel<boolean>("open", { required: true });
const emit = defineEmits<{ saved: [name: string]; deleted: [] }>();

const form = useRecordForm({
	doctype: "WF Project",
	open,
	name: () => props.name,
	empty: {
		project_name: "",
		client: "",
		status: PROJECT_STATUSES[0],
		start_date: "",
		expected_end_date: "",
		project_cost: 0,
		description: "",
		notes: "",
	},
	defaults: () => ({ client: props.client?.value }),
	messages: {
		added: __("Project added"),
		saved: __("Project saved"),
		deleted: __("Project deleted"),
	},
	onSaved: (name) => emit("saved", name),
	onDeleted: () => emit("deleted"),
});
const { values, record: project, isDirty, saving, error, loading, loadError } = form;

function askToDelete() {
	form.askToDelete(
		project.value!.project_name,
		__("This cannot be undone. A project with tasks or payments cannot be deleted.")
	);
}
</script>

<template>
	<FormDialog
		v-model:open="open"
		:title="name ? __('Edit project') : __('New project')"
		size="2xl"
		:is-dirty="isDirty"
		:saving="saving"
		:error="error"
		:loading="loading"
		:load-error="loadError"
		:readonly="form.isReadonly.value"
		@save="form.save"
		@retry="form.load"
	>
		<div class="grid gap-4 sm:grid-cols-2">
			<FormControl
				v-model="values.project_name"
				class="sm:col-span-2"
				:label="__('Project name')"
				required
				autofocus
			/>
			<LinkField
				v-model="values.client"
				doctype="WF Client"
				:label="__('Client')"
				:placeholder="__('Choose a client')"
				:filters="{ status: 'Active' }"
				:selected="client"
				required
			/>
			<FormControl
				v-model="values.status"
				type="select"
				:label="__('Status')"
				:options="PROJECT_STATUSES.map((status) => ({ label: __(status), value: status }))"
			/>
			<DateField v-model="values.start_date" :label="__('Start date')" />
			<DateField v-model="values.expected_end_date" :label="__('Expected end date')" />
			<!-- A number, as the server sends it, or an amount typed again would count as a change. -->
			<FormControl
				:model-value="values.project_cost"
				type="number"
				step="any"
				:label="__('Cost')"
				required
				@update:model-value="values.project_cost = $event === '' ? $event : Number($event)"
			/>
			<div class="min-h-40 sm:col-span-2">
				<RichTextField
					v-model="values.description"
					:label="__('Description')"
					:readonly="form.isReadonly.value"
				/>
			</div>
			<FormControl
				v-model="values.notes"
				class="sm:col-span-2"
				type="textarea"
				:label="__('Internal notes')"
				:description="__('Never shown to the client.')"
			/>
		</div>
		<template #aside>
			<Button
				v-if="form.canDelete.value"
				variant="ghost"
				theme="red"
				icon-left="lucide-trash-2"
				:label="__('Delete')"
				@click="askToDelete"
			/>
		</template>
	</FormDialog>
</template>
