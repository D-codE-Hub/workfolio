import { expect, it } from "vitest";
import { getScreens } from "./navigation";
import { setBoot } from "./session";
import { makeBoot } from "./test/boot";

it("shows the six screens, and only those whose records the user may read (TM-F4)", () => {
	const boot = makeBoot("user");
	setBoot(boot);
	expect(getScreens().map((screen) => screen.label)).toEqual([
		"Dashboard",
		"Projects",
		"Tasks",
		"Clients",
		"Payments",
		"Reports",
	]);
	boot.permissions["WF Payment"].read = false;
	setBoot(boot);
	expect(getScreens().map((screen) => screen.label)).not.toContain("Payments");
});
