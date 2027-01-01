<script setup lang="ts">
/** Payments of every project, newest first, under the money position they add up to (PD-42). */
import { ErrorMessage, usePageMeta } from "frappe-ui";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { listPayments, readPosition, type Position } from "../api/payments";
import { readTitle, type Filter } from "../api/records";
import ActionButton from "../components/ActionButton.vue";
import DateText from "../components/DateText.vue";
import EmptyState from "../components/EmptyState.vue";
import FigureGroup from "../components/FigureGroup.vue";
import LinkField from "../components/LinkField.vue";
import ListFilters from "../components/ListFilters.vue";
import MoneyText from "../components/MoneyText.vue";
import PageTop from "../components/PageTop.vue";
import RecordList, { type Column } from "../components/RecordList.vue";
import StatusBadge from "../components/StatusBadge.vue";
import { useListQuery } from "../composables/useListQuery";
import { useLoad } from "../composables/useLoad";
import { useRecordList } from "../composables/useRecordList";
import { formatMoney } from "../format";
import { can } from "../session";
import { PAYMENT_MODES, PAYMENT_STATUSES } from "../status";
import { __ } from "../translate";
import PaymentDialog from "./PaymentDialog.vue";

const FILTERS = [
	{ key: "status", label: __("Status"), options: [...PAYMENT_STATUSES] },
	{ key: "payment_mode", label: __("Mode"), options: PAYMENT_MODES },
];
const COLUMNS: Column[] = [
	{ key: "name", label: __("Payment"), width: "8rem", wideOnly: true, phone: "hidden" },
	{ key: "project_name", label: __("Project"), width: "1.5fr", phone: "title" },
	{ key: "client_name", label: __("Client"), width: "1fr", wideOnly: true },
	{ key: "payment_date", label: __("Date"), width: "6rem" },
	{ key: "payment_mode", label: __("Mode"), width: "7rem", wideOnly: true },
	{ key: "docstatus", label: __("Status"), width: "5.5rem" },
	{ key: "amount", label: __("Amount"), width: "7.5rem", align: "right", phone: "corner" },
];
const FIGURES: [keyof Position, string, string][] = [
	["received", __("Received"), "lucide-banknote"],
	["outstanding", __("Outstanding"), "lucide-hourglass"],
	["credit", __("Credit"), "lucide-undo-2"],
];

usePageMeta(() => ({ title: __("Payments") }));

const router = useRouter();
const { search, filters, isFiltered } = useListQuery(["status", "payment_mode", "project"]);

const list = useRecordList(loadPage, () => [search.value, filters.value]);
const { rows, total, pageLength, loading, error } = list;

/** The address holds only the project's number. */
const { data: projectName } = useLoad(
	async () => (filters.value.project ? readTitle("WF Project", filters.value.project) : null),
	() => filters.value.project
);
const project = computed(() =>
	projectName.value ? { value: filters.value.project, label: projectName.value } : null
);

const { data: position, error: positionError } = useLoad(
	() => readPosition(filters.value.project),
	() => filters.value.project
);
const figures = computed(() =>
	FIGURES.map(([key, label, icon]) => ({
		label,
		icon,
		value: position.value ? formatMoney(position.value[key]) : "",
	}))
);

const isDialogOpen = ref(false);

function loadPage(start: number, length: number) {
	return listPayments(getFilters(), search.value.trim(), start, length);
}

function getFilters(): Filter[] {
	const { status, payment_mode, project } = filters.value;
	const chosen: Filter[] = [];
	if (status) {
		const docstatus = PAYMENT_STATUSES.findIndex((one) => one === status);
		chosen.push(["docstatus", "=", docstatus]);
	}
	if (payment_mode) chosen.push(["payment_mode", "=", payment_mode]);
	if (project) chosen.push(["project", "=", project]);
	return chosen;
}

function openPayment(name: string) {
	router.push(`/payments/${encodeURIComponent(name)}`);
}
</script>

<template>
	<PageTop :title="__('Payments')">
		<ActionButton
			v-if="can('create', 'WF Payment')"
			variant="solid"
			icon="lucide-plus"
			:label="__('New payment')"
			@click="isDialogOpen = true"
		/>
	</PageTop>

	<div class="space-y-5 p-5 phone:p-4">
		<ErrorMessage v-if="positionError" :message="positionError as Error" />
		<FigureGroup
			v-else
			:title="filters.project ? projectName ?? filters.project : __('All projects')"
			:figures="figures"
		/>
		<div class="space-y-3">
			<ListFilters
				v-model:search="search"
				v-model:values="filters"
				:placeholder="__('Search payments, projects or clients')"
				:fields="FILTERS"
			>
				<div class="w-48 phone:w-auto">
					<LinkField
						:model-value="filters.project"
						doctype="WF Project"
						:label="__('Project')"
						:placeholder="__('Project: all')"
						:empty-label="__('Project: all')"
						:selected="project"
						@update:model-value="filters = { ...filters, project: $event }"
					/>
				</div>
			</ListFilters>
			<RecordList
				:columns="COLUMNS"
				:rows="rows"
				:loading="loading"
				:error="error"
				v-model:page-length="pageLength"
				:total="total"
				@open="openPayment($event.name)"
				@load-more="list.loadMore"
				@retry="list.reload"
			>
				<template #cell-project_name="{ row }">
					<span class="truncate text-base-medium text-ink-gray-8">{{
						row.project_name
					}}</span>
				</template>
				<template #cell-payment_date="{ row }"
					><DateText :date="row.payment_date"
				/></template>
				<template #cell-docstatus="{ row }"
					><StatusBadge :status="PAYMENT_STATUSES[row.docstatus]"
				/></template>
				<template #cell-amount="{ row }"><MoneyText :amount="row.amount" /></template>
				<template #empty>
					<EmptyState
						v-if="isFiltered"
						icon="lucide-search"
						:title="__('No payment matches')"
						:message="__('Try another search, or clear the filters.')"
					/>
					<EmptyState
						v-else
						icon="lucide-wallet"
						:title="__('No payments yet')"
						:message="__('Record money here once a client has paid it.')"
					/>
				</template>
			</RecordList>
		</div>
	</div>

	<PaymentDialog v-model:open="isDialogOpen" :project="project" @saved="openPayment" />
</template>
