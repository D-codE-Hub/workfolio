<script setup lang="ts">
/** One payment, and what can be done with it in its status (PD-40). */
import { Button, LoadingIndicator, usePageMeta } from "frappe-ui";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { readPayment } from "../api/payments";
import ActionButton from "../components/ActionButton.vue";
import DateText from "../components/DateText.vue";
import ErrorState from "../components/ErrorState.vue";
import MoneyText from "../components/MoneyText.vue";
import PageTop from "../components/PageTop.vue";
import StatusBadge from "../components/StatusBadge.vue";
import { useLoad } from "../composables/useLoad";
import { usePaymentActions } from "../composables/usePaymentActions";
import { EMPTY } from "../format";
import { can } from "../session";
import { PAYMENT_STATUSES } from "../status";
import { __ } from "../translate";
import PaymentDialog from "./PaymentDialog.vue";

/** By `docstatus`. */
const EXPLANATIONS = [
	__("Not counted as received until it is submitted."),
	__("Counted as received. To correct it, cancel it and then amend it."),
	__("Not counted as received. It stays in the history."),
];

const props = defineProps<{ name: string }>();
const router = useRouter();

const {
	data: details,
	error,
	reload,
} = useLoad(
	() => readPayment(props.name),
	() => props.name
);
const { askToSubmit, askToCancel } = usePaymentActions(reload);

const payment = computed(() => details.value?.payment);
const project = computed(
	() =>
		details.value && {
			value: details.value.payment.project,
			label: details.value.project_name,
		}
);
const isDraft = computed(() => payment.value?.docstatus === 0);
const isSubmitted = computed(() => payment.value?.docstatus === 1);
/** One correction for each payment, as in Desk. */
const canAmend = computed(
	() => payment.value?.docstatus === 2 && !details.value!.amendment && can("amend", "WF Payment")
);

const isEditing = ref(false);
const isAmending = ref(false);

const getPath = (name: string) => `/payments/${encodeURIComponent(name)}`;

usePageMeta(() => ({ title: props.name }));
</script>

<template>
	<PageTop :title="name" :parents="[{ label: __('Payments'), route: '/payments' }]">
		<!-- What moves money keeps its words on a phone. -->
		<template v-if="details">
			<ActionButton
				v-if="isDraft && can('write', 'WF Payment')"
				:label="__('Edit')"
				icon="lucide-pencil"
				@click="isEditing = true"
			/>
			<Button
				v-if="isDraft && can('submit', 'WF Payment')"
				variant="solid"
				:label="__('Submit')"
				icon-left="lucide-check"
				@click="askToSubmit(details)"
			/>
			<Button
				v-if="isSubmitted && can('cancel', 'WF Payment')"
				theme="red"
				:label="__('Cancel payment')"
				icon-left="lucide-ban"
				@click="askToCancel(details)"
			/>
			<Button
				v-if="canAmend"
				variant="solid"
				:label="__('Amend')"
				icon-left="lucide-pencil"
				@click="isAmending = true"
			/>
		</template>
	</PageTop>

	<ErrorState v-if="error" :error="error" @retry="reload" />
	<div v-else-if="!details || !payment" class="flex justify-center py-16">
		<LoadingIndicator class="size-5 text-ink-gray-5" />
	</div>
	<div
		v-else
		class="card m-5 max-w-3xl space-y-8 p-6 phone:m-4 phone:p-4 text-base text-ink-gray-8"
	>
		<div class="space-y-2">
			<div class="flex items-center gap-3">
				<MoneyText class="text-2xl-semibold text-ink-gray-9" :amount="payment.amount" />
				<StatusBadge :status="PAYMENT_STATUSES[payment.docstatus]" />
			</div>
			<p class="text-p-base text-ink-gray-6">{{ EXPLANATIONS[payment.docstatus] }}</p>
		</div>

		<dl
			class="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-3 [&_a]:underline [&_a]:underline-offset-2 [&_dd]:break-words [&_dt]:mb-1 [&_dt]:text-ink-gray-5"
		>
			<div>
				<dt>{{ __("Project") }}</dt>
				<dd>
					<RouterLink :to="`/projects/${encodeURIComponent(payment.project)}`">{{
						details.project_name
					}}</RouterLink>
				</dd>
			</div>
			<div>
				<dt>{{ __("Client") }}</dt>
				<dd>
					<RouterLink :to="`/clients/${encodeURIComponent(payment.client)}`">{{
						details.client_name
					}}</RouterLink>
				</dd>
			</div>
			<div>
				<dt>{{ __("Payment date") }}</dt>
				<dd><DateText :date="payment.payment_date" /></dd>
			</div>
			<div>
				<dt>{{ __("Payment mode") }}</dt>
				<dd>{{ __(payment.payment_mode) }}</dd>
			</div>
			<div>
				<dt>{{ __("Transaction reference") }}</dt>
				<dd>{{ payment.transaction_reference || EMPTY }}</dd>
			</div>
			<div v-if="payment.amended_from">
				<dt>{{ __("Corrects") }}</dt>
				<dd>
					<RouterLink :to="getPath(payment.amended_from)">{{
						payment.amended_from
					}}</RouterLink>
				</dd>
			</div>
			<div v-if="details.amendment">
				<dt>{{ __("Corrected by") }}</dt>
				<dd>
					<RouterLink :to="getPath(details.amendment)">{{
						details.amendment
					}}</RouterLink>
				</dd>
			</div>
			<div v-if="payment.notes" class="col-span-full">
				<dt>{{ __("Internal notes") }}</dt>
				<dd class="whitespace-pre-line text-p-base">{{ payment.notes }}</dd>
			</div>
		</dl>
	</div>

	<PaymentDialog
		v-model:open="isEditing"
		:name="name"
		:project="project"
		@saved="reload"
		@deleted="router.replace('/payments')"
	/>
	<PaymentDialog
		v-model:open="isAmending"
		:amends="payment"
		:project="project"
		@saved="router.push(getPath($event))"
	/>
</template>
