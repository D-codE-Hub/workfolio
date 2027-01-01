/** Frappe's standard methods for the five record types (specs/api-contract.md, Standard methods). */
import { upload } from "frappe-ui";
import { get, post, retryAfterSignIn } from "./request";
import type { Attachment, DocType, LinkOption, Payment, Records } from "./types";

export type Filter = [field: string, operator: string, value: unknown];

export interface ListQuery {
	/** May hold a linked title, such as `client.client_name as client_name`. */
	fields: string[];
	filters?: Filter[];
	/** A record needs to match only one of these. */
	orFilters?: Filter[];
	/** Columns of the record itself. A linked title joins a table that has some of the same columns. */
	orderBy?: string[];
	start?: number;
	length?: number;
	/** For the rows of a table inside a record: the type of that record, whose permissions count. */
	parent?: DocType;
}

export function listRecords<Row>(
	doctype: DocType | "File" | "WF Task Update Step",
	query: ListQuery
): Promise<Row[]> {
	// A search may name more linked records than an address can hold.
	const request = query.orFilters ? post : get;
	return request<Row[]>("frappe.client.get_list", {
		doctype,
		parent: query.parent,
		fields: query.fields,
		filters: query.filters,
		or_filters: query.orFilters,
		order_by: query.orderBy?.map((column) => `\`tab${doctype}\`.${column}`).join(", "),
		limit_start: query.start,
		limit_page_length: query.length,
	});
}

export interface Page<Row> {
	rows: Row[];
	/** Of every page together. */
	total: number;
}

/** Asks for one row too many, so that only a list with more pages needs a second call to count them. */
export async function listPage<Row>(
	doctype: DocType,
	query: ListQuery & { start: number; length: number }
): Promise<Page<Row>> {
	const { start, length } = query;
	const rows = await listRecords<Row>(doctype, { ...query, length: length + 1 });
	if (rows.length <= length) return { rows, total: start + rows.length };
	return { rows: rows.slice(0, length), total: await countRecords(doctype, query) };
}

/**
 * Records with the text in one of their own fields, or in the title of a record they link to. Frappe v15 cannot
 * filter on a field of a linked record, so the linked records are looked up first.
 */
export async function searchFilters(
	text: string,
	fields: string[],
	links: Record<string, keyof typeof TITLE_FIELDS> = {}
): Promise<Filter[]> {
	const pattern = `%${text}%`;
	const linked = await Promise.all(
		Object.entries(links).map(async ([field, doctype]): Promise<Filter> => {
			const found = await listRecords<{ name: string }>(doctype, {
				fields: ["name"],
				filters: [[TITLE_FIELDS[doctype], "like", pattern]],
				length: 0,
			});
			return [field, "in", found.map(({ name }) => name)];
		})
	);
	return [
		...fields.map((field): Filter => [field, "like", pattern]),
		// Without a match there is nothing to add, and an empty list would match an empty field.
		...linked.filter(([, , names]) => (names as string[]).length),
	];
}

/** Not `get_count`, which cannot search in several fields. */
async function countRecords(
	doctype: DocType,
	{ filters, orFilters }: ListQuery
): Promise<number> {
	const [{ total }] = await listRecords<{ total: number }>(doctype, {
		fields: ["count(name) as total"],
		filters,
		orFilters,
		length: 1,
	});
	return total;
}

/** A POST, because the browser would keep the answer to a GET and miss a record made since. */
export function searchLink(
	doctype: DocType,
	text: string,
	filters: Record<string, unknown> = {}
): Promise<LinkOption[]> {
	return post<LinkOption[]>("frappe.desk.search.search_link", { doctype, txt: text, filters });
}

const TITLE_FIELDS = {
	"WF Client": "client_name",
	"WF Project": "project_name",
	"WF Task": "task_title",
} as const;

/** Of a record known by its number only, as in an address. The number itself when there is no such record. */
export async function readTitle(doctype: keyof typeof TITLE_FIELDS, name: string): Promise<string> {
	const field = TITLE_FIELDS[doctype];
	const [row] = await listRecords<Record<string, string>>(doctype, {
		fields: [field],
		filters: [["name", "=", name]],
		length: 1,
	});
	return row?.[field] ?? name;
}

export function readRecord<Type extends DocType>(
	doctype: Type,
	name: string
): Promise<Records[Type]> {
	return get("frappe.client.get", { doctype, name });
}

export function createRecord<Type extends DocType>(
	doctype: Type,
	values: Partial<Records[Type]>
): Promise<Records[Type]> {
	return post("frappe.client.insert", { doc: { ...values, doctype } });
}

/** `modified` is the value that was read. The server refuses the change if the record has a newer one. */
export function updateRecord<Type extends DocType>(
	doctype: Type,
	name: string,
	changes: Partial<Records[Type]> & { modified: string }
): Promise<Records[Type]> {
	return post("frappe.client.set_value", { doctype, name, fieldname: changes });
}

export function deleteRecord(doctype: DocType | "File", name: string): Promise<unknown> {
	return post("frappe.client.delete", { doctype, name });
}

/** Takes the whole record as it was read. */
export function submitPayment(payment: Payment): Promise<Payment> {
	return post("frappe.client.submit", { doc: { ...payment, doctype: "WF Payment" } });
}

export function cancelPayment(name: string): Promise<Payment> {
	return post("frappe.client.cancel", { doctype: "WF Payment", name });
}

/** Of several records at once. Images inside a text are files too, and are left out: they belong to the text. */
export function listAttachments(doctype: DocType, names: string[]): Promise<Attachment[]> {
	return listRecords<Attachment>("File", {
		fields: ["name", "file_name", "file_url", "file_size", "attached_to_name"],
		filters: [
			["attached_to_doctype", "=", doctype],
			["attached_to_name", "in", names],
			["attached_to_field", "is", "not set"],
		],
		orderBy: ["creation asc"],
		length: 0,
	});
}

/** Always private (FC18). */
export function attachFile(doctype: DocType, name: string, file: File) {
	return retryAfterSignIn(async () => {
		try {
			return await upload(file, { doctype, docname: name, private: true });
		} catch (error) {
			// An upload keeps the type inside the answer. Other requests have it on the error.
			const { response } = error as { response?: { exc_type?: string } };
			throw Object.assign(error as Error, { exc_type: response?.exc_type });
		}
	});
}
