/** Payments together with the names their record does not hold, and the money position beside them. */
import { listPage, listRecords, readRecord, type Filter, type Page } from "./records";
import type { Payment, ProjectFigures } from "./types";
import { getDashboard, getProjectFigures } from "./workfolio";

export type PaymentListRow = Pick<
	Payment,
	"name" | "project" | "payment_date" | "amount" | "payment_mode" | "docstatus"
> & { project_name: string; client_name: string };

export interface PaymentDetails {
	/** As it was read, because submitting sends the whole record back. */
	payment: Payment;
	project_name: string;
	client_name: string;
	/** The payment that corrects this one, if there is one. */
	amendment: string | null;
}

export type Position = Pick<ProjectFigures, "received" | "outstanding" | "credit">;

const SEARCHED = ["name", "project.project_name", "client.client_name", "transaction_reference"];

/** Newest first. */
export function listPayments(
	filters: Filter[],
	text: string,
	start: number,
	length: number
): Promise<Page<PaymentListRow>> {
	return listPage<PaymentListRow>("WF Payment", {
		fields: [
			"name",
			"project",
			"project.project_name as project_name",
			"client.client_name as client_name",
			"payment_date",
			"amount",
			"payment_mode",
			"docstatus",
		],
		filters,
		orFilters: text
			? SEARCHED.map((field): Filter => [field, "like", `%${text}%`])
			: undefined,
		orderBy: "payment_date desc, creation desc, name desc",
		start,
		length,
	});
}

export async function readPayment(name: string): Promise<PaymentDetails> {
	const [payment, [names]] = await Promise.all([
		readRecord("WF Payment", name),
		listRecords<{ project_name: string; client_name: string }>("WF Payment", {
			fields: [
				"project.project_name as project_name",
				"client.client_name as client_name",
			],
			filters: [["name", "=", name]],
			length: 1,
		}),
	]);
	// Only a cancelled payment can have one.
	const amendment = payment.docstatus === 2 ? await readAmendment(name) : null;
	return { payment, ...names, amendment };
}

async function readAmendment(name: string): Promise<string | null> {
	const [row] = await listRecords<{ name: string }>("WF Payment", {
		fields: ["name"],
		filters: [["amended_from", "=", name]],
		length: 1,
	});
	return row?.name ?? null;
}

/** The client a payment for this project will get. The server sets it (INV-7). */
export async function readClientName(project: string): Promise<string> {
	const [row] = await listRecords<{ client_name: string }>("WF Project", {
		fields: ["client.client_name as client_name"],
		filters: [["name", "=", project]],
		length: 1,
	});
	return row?.client_name ?? "";
}

/** Of one project, or of all of them as on the dashboard (PD-42). */
export async function readPosition(project: string): Promise<Position> {
	if (!project) return (await getDashboard()).figures;
	return (await getProjectFigures([project]))[project];
}
