/** Updates with their steps and files, which the server keeps in other tables. */
import { listAttachments, listPage, listRecords, readRecord, type Page } from "./records";
import { readTask } from "./tasks";
import type { Attachment, Step, TaskUpdate } from "./types";

export type TimelineUpdate = Pick<
	TaskUpdate,
	| "name"
	| "update_title"
	| "update_date"
	| "client_visible"
	| "work_summary"
	| "technical_notes"
	| "steps"
> & { attachments: Attachment[] };

type StepRow = Required<Step> & { parent: string };

/** One page of a task's updates, newest first. The steps and files of the whole page come in one call each. */
export async function listTimeline(
	task: string,
	start: number,
	length: number
): Promise<Page<TimelineUpdate>> {
	const { rows: updates, total } = await listPage<Omit<TimelineUpdate, "steps" | "attachments">>(
		"WF Task Update",
		{
			fields: [
				"name",
				"update_title",
				"update_date",
				"client_visible",
				"work_summary",
				"technical_notes",
			],
			filters: [["task", "=", task]],
			orderBy: ["update_date desc", "creation desc", "name desc"],
			start,
			length,
		}
	);
	if (!updates.length) return { rows: [], total };
	const names = updates.map((update) => update.name);
	const [steps, attachments] = await Promise.all([
		listSteps(names),
		listAttachments("WF Task Update", names),
	]);
	const rows = updates.map((update) => ({
		...update,
		steps: steps.filter((step) => step.parent === update.name),
		attachments: attachments.filter((file) => file.attached_to_name === update.name),
	}));
	return { rows, total };
}

/** What the form needs to edit an update. */
export async function readUpdate(name: string) {
	const [update, attachments] = await Promise.all([
		readRecord("WF Task Update", name),
		listAttachments("WF Task Update", [name]),
	]);
	return { update, attachments, task: await readTask(update.task) };
}

function listSteps(updates: string[]): Promise<StepRow[]> {
	return listRecords<StepRow>("WF Task Update Step", {
		parent: "WF Task Update",
		fields: ["name", "parent", "description", "remarks"],
		filters: [
			["parent", "in", updates],
			["parenttype", "=", "WF Task Update"],
		],
		orderBy: ["idx asc"],
		length: 0,
	});
}
