<script setup lang="ts">
/** Creates a client, or edits the one called `name`. */
import { Button, dialog, FormControl, toast } from "frappe-ui";
import { computed, ref, shallowRef, watch } from "vue";
import { createRecord, deleteRecord, readRecord, updateRecord } from "../api/records";
import type { Client, ClientStatus } from "../api/types";
import FormDialog from "../components/FormDialog.vue";
import { useForm } from "../composables/useForm";
import { can } from "../session";
import { __ } from "../translate";

const props = defineProps<{ name: string | null }>();
const open = defineModel<boolean>("open", { required: true });
const emit = defineEmits<{ saved: []; deleted: [] }>();

const STATUSES: ClientStatus[] = ["Active", "Inactive"];

const form = useForm({
	client_name: "",
	company_name: "",
	status: "Active" as ClientStatus,
	email: "",
	phone: "",
	address: "",
	notes: "",
});
const { values, isDirty, saving, error } = form;

const client = shallowRef<Client | null>(null);
const loading = ref(false);
const loadError = shallowRef<unknown>(null);
const isReadonly = computed(() => !can(props.name ? "write" : "create", "WF Client"));

watch(open, (isOpen) => isOpen && load());

async function load() {
	const { name } = props;
	form.reset();
	client.value = null;
	loadError.value = null;
	if (!name) return;
	loading.value = true;
	try {
		const record = await readRecord("WF Client", name);
		// Another client was opened while this one was on its way.
		if (name !== props.name) return;
		client.value = record;
		form.reset(record as typeof values);
	} catch (reason) {
		if (name === props.name) loadError.value = reason;
	} finally {
		if (name === props.name) loading.value = false;
	}
}

async function save() {
	const isSaved = await form.submit(() =>
		client.value
			? updateRecord("WF Client", client.value.name, {
					...form.changes.value,
					modified: client.value.modified,
			  })
			: createRecord("WF Client", { ...values })
	);
	if (!isSaved) return;
	close(client.value ? __("Client saved") : __("Client added"));
	emit("saved");
}

function askToDelete() {
	const { name, client_name } = client.value!;
	dialog.danger({
		title: __("Delete {0}?", [client_name]),
		message: __("This cannot be undone. A client with projects cannot be deleted."),
		onConfirm: async () => {
			await deleteRecord("WF Client", name);
			close(__("Client deleted"));
			emit("deleted");
		},
	});
}

function close(message: string) {
	open.value = false;
	toast.success(message);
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
		:readonly="isReadonly"
		@save="save"
		@retry="load"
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
				v-if="client && can('delete', 'WF Client')"
				variant="ghost"
				theme="red"
				icon-left="lucide-trash-2"
				:label="__('Delete')"
				@click="askToDelete"
			/>
		</template>
	</FormDialog>
</template>
