import { expect, it } from "vitest";
import { toStandardHtml } from "./richText";

it("rebuilds the flat lists that Desk writes", () => {
	const marker = '<span class="ql-ui" contenteditable="false"></span>';
	const html =
		`<ol><li data-list="bullet">${marker}One</li>` +
		`<li data-list="ordered" class="ql-indent-1">${marker}First</li>` +
		`<li data-list="bullet">${marker}Two</li>` +
		`<li data-list="ordered">${marker}Other</li></ol>`;
	expect(toStandardHtml(html)).toBe(
		"<ul><li>One<ol><li>First</li></ol></li><li>Two</li></ul><ol><li>Other</li></ol>"
	);
});

it("keeps items together when a list starts deeper than it should", () => {
	const item = (text: string) => `<li data-list="bullet" class="ql-indent-2">${text}</li>`;
	expect(toStandardHtml(`<ol>${item("One")}${item("Two")}</ol>`)).toBe(
		"<ul><li>One</li><li>Two</li></ul>"
	);
});

it("leaves any other text exactly as it is", () => {
	expect(toStandardHtml("<p>a<br></p>")).toBe("<p>a<br></p>");
	expect(toStandardHtml(null)).toBe("");
});
