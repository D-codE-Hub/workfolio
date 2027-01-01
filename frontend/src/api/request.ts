/** The one way to the server. Nothing outside `api/` sends a request. */
import { frappeRequest, type FrappeResourceError } from "frappe-ui";
import { __ } from "../translate";
import { renewSession } from "./signIn";

type Params = Record<string, unknown>;
type Request = Parameters<typeof frappeRequest>[0];

/** Calls a whitelisted method by its dotted name, or a path. Objects and lists in a GET are sent as JSON. */
export function get<Result>(url: string, params: Params = {}): Promise<Result> {
	return send<Result>({ url, method: "GET", params: toQuery(params) });
}

export function post<Result>(url: string, params: Params = {}): Promise<Result> {
	return send<Result>({ url, method: "POST", params });
}

export function send<Result>(options: Request): Promise<Result> {
	return retryAfterSignIn(() => sendOnce<Result>(options));
}

/** An expired session is refused before anything is saved, so sending the same request again is safe. */
export async function retryAfterSignIn<Result>(request: () => Promise<Result>): Promise<Result> {
	try {
		return await request();
	} catch (error) {
		if (!(await renewSession(error as FrappeResourceError))) throw error;
		return request();
	}
}

export async function sendOnce<Result>(options: Request): Promise<Result> {
	try {
		return (await frappeRequest({ ...options })) as Result;
	} catch (error) {
		// Without a status there was no answer at all, and the browser's own words help nobody.
		if ((error as FrappeResourceError).status) throw error;
		throw new Error(__("Could not reach the server. Check your connection and try again."));
	}
}

export function toQuery(params: Params): Record<string, string> {
	const sent = Object.entries(params).filter(([, value]) => value !== undefined);
	return Object.fromEntries(
		sent.map(([key, value]) => [
			key,
			typeof value === "string" ? value : JSON.stringify(value),
		])
	);
}
