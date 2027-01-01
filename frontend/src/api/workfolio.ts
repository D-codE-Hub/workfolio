/** Workfolio's own functions (specs/api-contract.md, Custom functions). */
import { get, post } from "./request";
import type {
	DashboardSummary,
	ProjectFigures,
	ProjectOverview,
	TaskReport,
	TaskStatus,
} from "./types";

export function getDashboard(): Promise<DashboardSummary> {
	return get("workfolio.api.dashboard.get_summary");
}

export function getProjectOverview(project: string): Promise<ProjectOverview> {
	return get("workfolio.api.project.get_overview", { project });
}

/** One call for a whole page of a list. */
export function getProjectFigures(projects: string[]): Promise<Record<string, ProjectFigures>> {
	return get("workfolio.api.project.get_summaries", { projects });
}

/** Read the task again afterwards: its `modified` and completed date have changed. */
export function reopenTask(
	task: string,
	reason: string
): Promise<{ name: string; status: TaskStatus }> {
	return post("workfolio.api.task.reopen", { task, reason });
}

export function getTaskReport(task: string): Promise<TaskReport> {
	return get("workfolio.api.report.get_task_report", { task });
}
