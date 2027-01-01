import { expect, it } from "vitest";
import { readMessage } from "./messages";

it("shows the text of a message, without its HTML", () => {
	const json = JSON.stringify({ message: "Used in <b>WF-PAY-00001</b>.<img src=x onerror=alert(1)>" });
	expect(readMessage(json)).toBe("Used in WF-PAY-00001.");
	expect(readMessage("Plain")).toBe("Plain");
});
