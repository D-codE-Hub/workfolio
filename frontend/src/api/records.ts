/** Frappe's standard methods for the five record types (specs/api-contract.md, Standard methods). */
import { upload } from "frappe-ui";
import { get, post } from "./request";
import type { Attachment, DocType, LinkOption, Payment, Records } from "./types";

export type Filter = [field: string, operator: string, value: unknown];

/** A value the server computes, such as `{ IFNULL: ["due_date", "'9999-12-31'"], as: "due_order" }`. */
export type ComputedField = Record<string, string | string[]>;

export interface ListQuery {
	/** May hold a linked title, such as `client.client_name as client_name`. */
	fields: (string | ComputedField)[];
	filters?: Filter[];
	/** A record needs to match only one of these. */
	orFilters?: Filter[];
	orderBy?: string;
	start?: number;
	length?: number;
}

export function listRecords<Row>(doctype: DocType | "File", query: ListQuery): Promise<Row[]> {
	return get<Row[]>("frappe.client.get_list", {
		doctype,
		fields: query.fields,
		filters: query.filters,
		or_filters: query.orFilters,
		order_by: query.orderBy,
		limit_start: query.start,
		limit_page_length: query.length,
	});
}

export function countRecords(doctype: DocType, filters: Filter[] = []): Promise<number> {
	return get<number>("frappe.client.get_count", { doctype, filters });
}

/** A POST, because the browser would keep the answer to a GET and miss a record made since. */
export function searchLink(
	doctype: DocType,
	text: string,
	filters: Record<string, unknown> = {}
): Promise<LinkOption[]> {
	return post<LinkOption[]>("frappe.desk.search.search_link", { doctype, txt: text, filters });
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

export function listAttachments(doctype: DocType, name: string): Promise<Attachment[]> {
	return listRecords<Attachment>("File", {
		fields: ["name", "file_name", "file_url", "file_size"],
		filters: [
			["attached_to_doctype", "=", doctype],
			["attached_to_name", "=", name],
		],
		length: 0,
	});
}

/** Always private (FC18). */
export function attachFile(doctype: DocType, name: string, file: File) {
	return upload(file, { doctype, docname: name, private: true });
}
