<script setup lang="ts">
/** Every payment of one project, newest first. Only submitted ones count in the figures. */
import { useRouter } from "vue-router";
import { listPage } from "../api/records";
import type { Payment } from "../api/types";
import DateText from "../components/DateText.vue";
import EmptyState from "../components/EmptyState.vue";
import MoneyText from "../components/MoneyText.vue";
import RecordList, { type Column } from "../components/RecordList.vue";
import StatusBadge from "../components/StatusBadge.vue";
import { useRecordList } from "../composables/useRecordList";
import { PAYMENT_STATUSES } from "../status";
import { __ } from "../translate";

type Row = Pick<Payment, "name" | "payment_date" | "amount" | "payment_mode" | "docstatus">;

const props = defineProps<{ project: string }>();
const router = useRouter();

const COLUMNS: Column[] = [
	{ key: "name", label: __("Payment"), width: "1fr" },
	{ key: "payment_date", label: __("Date"), width: "6rem" },
	{ key: "payment_mode", label: __("Mode"), width: "7rem", wideOnly: true, phone: "detail" },
	{ key: "docstatus", label: __("Status"), width: "5.5rem" },
	{ key: "amount", label: __("Amount"), width: "7rem", align: "right", phone: "corner" },
];

const { rows, total, pageLength, loading, error, loadMore, reload } = useRecordList(
	(start, length) =>
		listPage<Row>("WF Payment", {
			fields: ["name", "payment_date", "payment_mode", "docstatus", "amount"],
			filters: [["project", "=", props.project]],
			orderBy: ["payment_date desc", "creation desc", "name desc"],
			start,
			length,
		}),
	() => props.project
);
</script>

<template>
	<RecordList
		:columns="COLUMNS"
		:rows="rows"
		:loading="loading"
		:error="error"
		v-model:page-length="pageLength"
		:total="total"
		@open="router.push(`/payments/${encodeURIComponent($event.name)}`)"
		@load-more="loadMore"
		@retry="reload"
	>
		<template #cell-name="{ row }">
			<span class="truncate text-base-medium text-ink-gray-8">{{ row.name }}</span>
		</template>
		<template #cell-payment_date="{ row }"><DateText :date="row.payment_date" /></template>
		<template #cell-docstatus="{ row }"
			><StatusBadge :status="PAYMENT_STATUSES[row.docstatus]"
		/></template>
		<template #cell-amount="{ row }"><MoneyText :amount="row.amount" /></template>
		<template #empty>
			<EmptyState icon="lucide-wallet" :title="__('No payments yet')" />
		</template>
	</RecordList>
</template>
