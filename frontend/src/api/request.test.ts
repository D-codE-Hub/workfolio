import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { serve, setCookieUser } from "../test/server";
import { get, post } from "./request";
import { checkSignIn, isSignInNeeded } from "./signIn";

const ANN = "ann@example.com";
const signedOut = { status: 401, body: { exc_type: "SessionExpired" } };

beforeEach(() => {
	setCookieUser(ANN);
	setBoot(makeBoot());
	vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
	isSignInNeeded.value = false;
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe("requests", () => {
	it("send lists in a GET as JSON, and leave out what is not set", async () => {
		const sent = serve({ body: { message: 1 } });
		await get("some.method", { names: ["a b"], text: "x", none: undefined });
		expect(sent[0].url).toBe("/api/method/some.method?names=%5B%22a+b%22%5D&text=x");
	});

	it("keep the server's message as it was written (TM-F3)", async () => {
		const message = JSON.stringify({ message: "Due Date cannot be before Start Date." });
		serve({
			status: 417,
			body: { exc_type: "InvalidDates", _server_messages: JSON.stringify([message]) },
		});
		await expect(post("some.method")).rejects.toMatchObject({
			messages: ["Due Date cannot be before Start Date."],
		});
		expect(isSignInNeeded.value).toBe(false);
	});

	it("say so when there is no answer at all", async () => {
		serve();
		await expect(get("some.method")).rejects.toThrow("Could not reach the server");
	});
});

describe("an expired session (TM-F2)", () => {
	it("waits for the user to sign in, then sends the same request with the new token", async () => {
		const sent = serve(
			signedOut,
			{ body: { message: makeBoot("manager", { csrf_token: "new" }) } },
			{ body: { message: "saved" } }
		);
		setCookieUser(null);
		const answer = post("some.method", { text: "typed" });
		await vi.waitFor(() => expect(isSignInNeeded.value).toBe(true));

		expect(await checkSignIn()).toBe(false);
		expect(sent).toHaveLength(1);

		setCookieUser(ANN);
		expect(await checkSignIn()).toBe(true);
		expect(await answer).toBe("saved");
		expect(isSignInNeeded.value).toBe(false);
		expect(sent[2]).toMatchObject({ body: { text: "typed" }, token: "new" });
	});

	it("is recognised when a standard method calls it forbidden", async () => {
		serve({ status: 403, body: { exc_type: "PermissionError", session_expired: 1 } });
		setCookieUser(null);
		void post("frappe.client.set_value");
		await vi.waitFor(() => expect(isSignInNeeded.value).toBe(true));
	});

	it("is not confused with an action the user may not do", async () => {
		serve({ status: 403, body: { exc_type: "PermissionError" } });
		await expect(post("frappe.client.delete")).rejects.toMatchObject({ status: 403 });
		expect(isSignInNeeded.value).toBe(false);
	});

	it("gets a new token without asking when the user signed in on another tab", async () => {
		const sent = serve(
			{ status: 400, body: { exc_type: "CSRFTokenError" } },
			{ body: { message: makeBoot("manager", { csrf_token: "new" }) } },
			{ body: { message: "saved" } }
		);
		expect(await post("some.method")).toBe("saved");
		expect(sent[2].token).toBe("new");
	});
});
