import { vi } from "vitest";

export interface Sent {
	url: string;
	method: string;
	token: string | undefined;
	body: any;
}

/** Answers each request in turn, and keeps what was sent. */
export function serve(...answers: { status?: number; body: object }[]): Sent[] {
	const sent: Sent[] = [];
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: string, init: RequestInit) => {
			const headers = init.headers as Record<string, string>;
			sent.push({
				url,
				method: init.method!,
				token: headers["X-Frappe-CSRF-Token"],
				body: init.body && JSON.parse(init.body as string),
			});
			const answer = answers.shift();
			if (!answer) throw new TypeError("Failed to fetch");
			return new Response(JSON.stringify(answer.body), { status: answer.status ?? 200 });
		})
	);
	return sent;
}

export function setCookieUser(user: string | null): void {
	document.cookie = user
		? `user_id=${encodeURIComponent(user)}`
		: "user_id=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
}
