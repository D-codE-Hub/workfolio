/** Tasks together with their project's name, which the record itself does not hold. */
import { listRecords, readRecord, type Filter } from "./records";
import type { Task } from "./types";

export type TaskListRow = Pick<
	Task,
	"name" | "task_title" | "project" | "status" | "priority" | "due_date"
> & { project_name: string };

const SEARCHED = ["task_title", "project.project_name"];

/** The earliest due date first, and tasks without one last. */
export function listTasks(
	filters: Filter[],
	text: string,
	start: number,
	length: number
): Promise<TaskListRow[]> {
	return listRecords<TaskListRow>("WF Task", {
		fields: [
			"name",
			"task_title",
			"project",
			"project.project_name as project_name",
			"status",
			"priority",
			"due_date",
			// The database puts an empty date before every other.
			{ IFNULL: ["due_date", "'9999-12-31'"], as: "due_order" },
		],
		filters,
		orFilters: text
			? SEARCHED.map((field): Filter => [field, "like", `%${text}%`])
			: undefined,
		orderBy: "due_order asc, creation desc, name desc",
		start,
		length,
	});
}

export async function readTask(name: string): Promise<Task & { project_name: string }> {
	const task = await readRecord("WF Task", name);
	return { ...task, project_name: await readProjectName(task.project) };
}

/** The number itself when there is no such project, as in an old address. */
export async function readProjectName(project: string): Promise<string> {
	const [row] = await listRecords<{ project_name: string }>("WF Project", {
		fields: ["project_name"],
		filters: [["name", "=", project]],
		length: 1,
	});
	return row?.project_name ?? project;
}
