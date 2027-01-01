/** Formatted text, which Desk writes with another editor than this frontend does. */
import { RichTextKit } from "frappe-ui/editor";

/** Everything Desk's editor can write, so a text edited here loses nothing. */
export const EXTENSIONS = [
	RichTextKit.configure({
		slashCommands: false,
		mention: false,
		tag: false,
		emoji: false,
		video: false,
		attachment: false,
	}),
];

/** Desk writes every list as one flat `<ol>`, with the kind and depth of each item in attributes. */
export function toStandardHtml(html: string | null | undefined): string {
	if (!html?.includes("data-list")) return html ?? "";
	const { body } = new DOMParser().parseFromString(html, "text/html");
	body.querySelectorAll(".ql-ui").forEach((marker) => marker.remove());
	body.querySelectorAll("ol").forEach((list) => {
		if (list.querySelector(":scope > li[data-list]")) list.replaceWith(...nest(list));
	});
	return body.innerHTML;
}

function nest(flat: HTMLElement): HTMLElement[] {
	const roots: HTMLElement[] = [];
	const open: { depth: number; list: HTMLElement }[] = [];
	for (const item of Array.from(flat.children) as HTMLElement[]) {
		const depth = Number(item.className.match(/ql-indent-(\d)/)?.[1] ?? 0);
		const tag = item.dataset.list === "ordered" ? "ol" : "ul";
		while (open.length && isClosedBy(open[open.length - 1], depth, tag)) open.pop();
		let current = open[open.length - 1];
		if (current?.depth !== depth) {
			const list = document.createElement(tag);
			if (current) current.list.lastElementChild!.append(list);
			else roots.push(list);
			current = { depth, list };
			open.push(current);
		}
		item.removeAttribute("data-list");
		item.removeAttribute("class");
		current.list.append(item);
	}
	return roots;
}

/** A deeper list ends, and so does one of the same depth but of the other kind. */
function isClosedBy(open: { depth: number; list: HTMLElement }, depth: number, tag: string) {
	return open.depth > depth || (open.depth === depth && open.list.localName !== tag);
}
