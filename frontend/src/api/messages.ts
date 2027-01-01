/** What the server says besides its answer, such as the warning about a repeated reference (PD-28). */
import { toast } from "frappe-ui";

export function showServerMessages(messages: string[]): void {
	for (const text of messages.map(readMessage)) {
		if (text) toast.warning(text);
	}
}

/** Each is a JSON object with `message`, which may hold simple HTML. A toast shows text only. */
export function readMessage(json: string): string {
	let message = json;
	try {
		message = JSON.parse(json).message ?? "";
	} catch {
		// Already plain text.
	}
	return new DOMParser().parseFromString(message, "text/html").body.textContent?.trim() ?? "";
}
