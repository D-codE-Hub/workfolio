import type { Action, Boot, DocType } from "../api/types";

const DOCTYPES: DocType[] = ["WF Client", "WF Project", "WF Task", "WF Task Update", "WF Payment"];

/** The boot of a WF Manager, or of a WF User, who may not delete. */
export function makeBoot(role: "manager" | "user" = "manager", values: Partial<Boot> = {}): Boot {
	const allowed: Record<Action, boolean> = {
		read: true,
		create: true,
		write: true,
		delete: role === "manager",
		submit: true,
		cancel: true,
		amend: true,
	};
	return {
		user: { name: "ann@example.com", full_name: "Ann", image: null },
		permissions: Object.fromEntries(
			DOCTYPES.map((doctype) => [doctype, { ...allowed }])
		) as Boot["permissions"],
		currency: "INR",
		number_format: "#,##,###.##",
		date_format: "dd-mm-yyyy",
		csrf_token: "token",
		...values,
	};
}
