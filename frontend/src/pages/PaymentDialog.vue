<script setup lang="ts">
/** Saves a payment as a draft (PD-41): a new one, a changed draft, or the correction of a cancelled one. */
import { Button, FormControl } from "frappe-ui";
import { computed } from "vue";
import { readClientName } from "../api/payments";
import type { LinkOption, Payment, PaymentMode } from "../api/types";
import DateField from "../components/DateField.vue";
import FormDialog from "../components/FormDialog.vue";
import LinkField from "../components/LinkField.vue";
import { useLoad } from "../composables/useLoad";
import { useRecordForm } from "../composables/useRecordForm";
import { getToday, PAYMENT_MODES } from "../status";
import { __ } from "../translate";

const props = defineProps<{
	/** The draft to edit. */
	name?: string | null;
	/** The payment's project. A new payment starts with it. */
	project?: LinkOption | null;
	/** The cancelled payment that the new one corrects. */
	amends?: Payment | null;
}>();
const open = defineModel<boolean>("open", { required: true });
const emit = defineEmits<{ saved: [name: string]; deleted: [] }>();

const form = useRecordForm({
	doctype: "WF Payment",
	open,
	name: () => props.name ?? null,
	empty: {
		project: "",
		payment_date: "",
		amount: "" as number | "",
		payment_mode: "" as PaymentMode | "",
		transaction_reference: "",
		notes: "",
		amended_from: "",
	},
	defaults: () =>
		props.amends
			? { ...toValues(props.amends), amended_from: props.amends.name }
			: { project: props.project?.value, payment_date: getToday() },
	messages: {
		added: __("Draft saved"),
		saved: __("Draft saved"),
		deleted: __("Draft deleted"),
	},
	onSaved: (name) => emit("saved", name),
	onDeleted: () => emit("deleted"),
});
const { values, record: payment, isDirty, saving, error, loading, loadError } = form;

const title = computed(() => {
	if (props.name) return __("Edit draft");
	return props.amends ? __("Amend {0}", [props.amends.name]) : __("New payment");
});

const { data: clientName, error: clientError } = useLoad(
	async () => (values.project ? readClientName(values.project) : ""),
	() => values.project
);

/** What an amendment takes over. The rest belongs to the cancelled payment. */
function toValues(source: Payment) {
	const { project, payment_date, amount, payment_mode, transaction_reference, notes } = source;
	return {
		project,
		payment_date,
		amount,
		payment_mode,
		transaction_reference: transaction_reference ?? "",
		notes: notes ?? "",
	};
}

function askToDelete() {
	form.askToDelete(payment.value!.name, __("This cannot be undone."));
}
</script>

<template>
	<FormDialog
		v-model:open="open"
		:title="title"
		:save-label="__('Save draft')"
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
			<LinkField
				v-model="values.project"
				doctype="WF Project"
				:label="__('Project')"
				:placeholder="__('Choose a project')"
				:selected="project"
				required
			/>
			<FormControl
				:model-value="clientName ?? ''"
				:label="__('Client')"
				:placeholder="
					clientError ? __('Could not be loaded') : __('Comes from the project')
				"
				disabled
			/>
			<!-- A number, as the server sends it, or an amount typed again would count as a change. -->
			<FormControl
				:model-value="values.amount"
				type="number"
				step="any"
				:label="__('Amount')"
				required
				autofocus
				@update:model-value="values.amount = $event === '' ? $event : Number($event)"
			/>
			<DateField v-model="values.payment_date" :label="__('Payment date')" required />
			<FormControl
				v-model="values.payment_mode"
				type="select"
				:label="__('Payment mode')"
				:placeholder="__('Choose a mode')"
				:options="PAYMENT_MODES.map((mode) => ({ label: __(mode), value: mode }))"
				required
			/>
			<FormControl
				v-model="values.transaction_reference"
				:label="__('Transaction reference')"
			/>
			<FormControl
				v-model="values.notes"
				class="sm:col-span-2"
				type="textarea"
				:label="__('Internal notes')"
				:description="__('Never shown to the client.')"
			/>
			<p class="text-p-sm text-ink-gray-5 sm:col-span-2">
				{{ __("A draft does not count as received until it is submitted.") }}
			</p>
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
