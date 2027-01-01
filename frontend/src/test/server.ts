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

/** Answers each upload in turn, and keeps the form that was sent. Uploads do not use `fetch`. */
export function serveUploads(...answers: { status?: number; body: object }[]): FormData[] {
	const sent: FormData[] = [];
	class Upload extends EventTarget {
		static DONE = 4;
		upload = new EventTarget();
		readyState = 0;
		status = 0;
		responseText = "";
		onreadystatechange = () => {};
		open() {}
		setRequestHeader() {}
		async send(form: FormData) {
			sent.push(form);
			await Promise.resolve();
			const answer = answers.shift()!;
			this.status = answer.status ?? 200;
			this.responseText = JSON.stringify(answer.body);
			this.readyState = Upload.DONE;
			this.onreadystatechange();
		}
	}
	vi.stubGlobal("XMLHttpRequest", Upload);
	return sent;
}
