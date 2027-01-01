<script setup lang="ts">
/** A report's rows as the server sent them, wider than the page if need be. */
import { computed, nextTick, ref, watch } from "vue";
import type { DocType, ReportColumn, ReportResult, ReportRow } from "../api/types";
import { EMPTY, formatDate, formatMoney, toPlainText } from "../format";
import { isPhone } from "../composables/usePhone";
import { PAGE_LENGTH } from "../pagination";
import { __ } from "../translate";
import StatusBadge from "./StatusBadge.vue";
import TableFooter from "./TableFooter.vue";

const PATHS: Record<DocType, string> = {
	"WF Client": "/clients",
	"WF Project": "/projects",
	"WF Task": "/tasks",
	"WF Task Update": "/tasks/updates",
	"WF Payment": "/payments",
};
const NUMBERS = ["Currency", "Int", "Percent"];
const STATUSES = ["status", "task_status"];

/** The first column stays in view while the others scroll sideways. */
const FIXED_COLUMN =
	"[&_tr>:first-child]:sticky [&_tr>:first-child]:left-0 [&_tr>:first-child]:max-w-36 [&_td:first-child]:bg-surface-base [&_th:first-child]:bg-surface-gray-1 print:[&_tr>:first-child]:static";

const props = defineProps<{ report: ReportResult }>();

/** The server sends every row, but thousands at once would make the page slow. */
const pageLength = ref(PAGE_LENGTH);
const shown = ref(PAGE_LENGTH);
watch([() => props.report, pageLength], () => (shown.value = pageLength.value));

const rows = computed(() =>
	props.report.result.filter((row): row is ReportRow => !Array.isArray(row))
);
const shownRows = computed(() => rows.value.slice(0, shown.value));
const total = computed(() => props.report.result.find(Array.isArray));

/** Paper has to show every row. */
async function print() {
	shown.value = rows.value.length;
	await nextTick();
	window.print();
}
defineExpose({ print });

const isNumber = (column: ReportColumn) => NUMBERS.includes(column.fieldtype);

/** Dates and record numbers stay on one line. Other text wraps, and keeps its own lines. */
function getCellClass(column: ReportColumn): string {
	if (isNumber(column)) return "whitespace-nowrap text-right tabular-nums";
	const isShort = column.fieldtype === "Date" || column.record_field === column.fieldname;
	if (isShort) return "whitespace-nowrap tabular-nums";
	return "min-w-36 max-w-80 whitespace-pre-line break-words print:min-w-0";
}

function getText(value: unknown, { fieldtype }: ReportColumn): string {
	if (value === null || value === undefined || value === "") return EMPTY;
	if (fieldtype === "Currency") return formatMoney(Number(value));
	if (fieldtype === "Percent") return `${value}%`;
	if (fieldtype === "Date") return formatDate(String(value));
	if (fieldtype === "Text Editor") return toPlainText(String(value)) || EMPTY;
	return String(value);
}

/** Frappe leaves a total of zero empty. */
function getTotal(value: unknown, column: ReportColumn): string {
	if (isNumber(column)) return getText(value || 0, column);
	return value ? String(value) : "";
}

function getPath(row: ReportRow, { record_doctype, record_field }: ReportColumn): string | null {
	const name = record_field && row[record_field];
	return record_doctype && name
		? `${PATHS[record_doctype]}/${encodeURIComponent(String(name))}`
		: null;
}
</script>

<template>
	<div>
		<!-- Focusable, so the keyboard can scroll it sideways (TM-F9). -->
		<div
			class="card overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-outline-gray-4 print:overflow-visible"
			tabindex="0"
			role="region"
			:aria-label="__('Report')"
		>
			<table
				class="w-full border-collapse text-left text-base text-ink-gray-8 print:text-xs [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-2 print:[&_td]:px-1 print:[&_th]:px-1"
				:class="isPhone && FIXED_COLUMN"
			>
				<thead class="bg-surface-gray-1 text-ink-gray-6">
					<tr>
						<th
							v-for="column in report.columns"
							:key="column.fieldname"
							scope="col"
							class="whitespace-nowrap font-normal print:whitespace-normal"
							:class="isNumber(column) && 'text-right'"
						>
							{{ column.label }}
						</th>
					</tr>
				</thead>
				<tbody>
					<tr
						v-for="(row, index) in shownRows"
						:key="index"
						class="break-inside-avoid border-t border-outline-gray-1 align-top"
					>
						<td
							v-for="column in report.columns"
							:key="column.fieldname"
							:class="getCellClass(column)"
						>
							<RouterLink
								v-if="getPath(row, column)"
								class="underline underline-offset-2 print:no-underline"
								:to="getPath(row, column)!"
								>{{ getText(row[column.fieldname], column) }}</RouterLink
							>
							<StatusBadge
								v-else-if="STATUSES.includes(column.fieldname)"
								:status="String(row[column.fieldname])"
							/>
							<template v-else>{{
								getText(row[column.fieldname], column)
							}}</template>
						</td>
					</tr>
					<!-- In the body, because a browser repeats a footer on every printed page. -->
					<tr v-if="total" class="border-t border-outline-gray-3 font-semibold">
						<td
							v-for="(column, index) in report.columns"
							:key="column.fieldname"
							:class="getCellClass(column)"
						>
							{{ getTotal(total[index], column) }}
						</td>
					</tr>
				</tbody>
			</table>
		</div>
		<TableFooter
			v-model:page-length="pageLength"
			class="px-3 py-3 print:hidden"
			:shown="shownRows.length"
			:total="rows.length"
			@load-more="shown += pageLength"
		/>
	</div>
</template>
