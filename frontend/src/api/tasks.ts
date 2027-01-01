/** Tasks together with their project's name, which the record itself does not hold. */
import { listPage, readRecord, readTitle, type Filter, type Page } from "./records";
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
): Promise<Page<TaskListRow>> {
	return listPage<TaskListRow>("WF Task", {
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
	return { ...task, project_name: await readTitle("WF Project", task.project) };
}
