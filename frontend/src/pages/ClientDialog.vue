<script setup lang="ts">
/** Creates a client, or edits the one called `name`. */
import { Button, FormControl } from "frappe-ui";
import type { ClientStatus } from "../api/types";
import FormDialog from "../components/FormDialog.vue";
import { useRecordForm } from "../composables/useRecordForm";
import { __ } from "../translate";

const props = defineProps<{ name: string | null }>();
const open = defineModel<boolean>("open", { required: true });
const emit = defineEmits<{ saved: []; deleted: [] }>();

const STATUSES: ClientStatus[] = ["Active", "Inactive"];

const form = useRecordForm({
	doctype: "WF Client",
	open,
	name: () => props.name,
	empty: {
		client_name: "",
		company_name: "",
		status: "Active" as ClientStatus,
		email: "",
		phone: "",
		address: "",
		notes: "",
	},
	messages: {
		added: __("Client added"),
		saved: __("Client saved"),
		deleted: __("Client deleted"),
	},
	onSaved: () => emit("saved"),
	onDeleted: () => emit("deleted"),
});
const { values, record: client, isDirty, saving, error, loading, loadError } = form;

function askToDelete() {
	form.askToDelete(
		client.value!.client_name,
		__("This cannot be undone. A client with projects cannot be deleted.")
	);
}
</script>

<template>
	<FormDialog
		v-model:open="open"
		:title="name ? __('Edit client') : __('New client')"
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
				v-model="values.client_name"
				:label="__('Client name')"
				required
				autofocus
			/>
			<FormControl v-model="values.company_name" :label="__('Company')" />
			<FormControl v-model="values.email" type="email" :label="__('Email')" />
			<FormControl v-model="values.phone" type="tel" :label="__('Phone')" />
			<FormControl
				v-model="values.status"
				type="select"
				:label="__('Status')"
				:options="STATUSES.map((status) => ({ label: __(status), value: status }))"
			/>
			<FormControl
				v-model="values.address"
				class="sm:col-span-2"
				type="textarea"
				:label="__('Address')"
			/>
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
