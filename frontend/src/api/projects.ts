/** Projects together with their figures, which no standard method returns. */
import { listPage, type ListQuery, type Page } from "./records";
import type { ProjectFigures } from "./types";
import { getProjectFigures } from "./workfolio";

/** One more call for the whole page, not one for each row. */
export async function listProjects<Row extends { name: string }>(
	query: ListQuery & { start: number; length: number }
): Promise<Page<Row & { figures: ProjectFigures }>> {
	const { rows, total } = await listPage<Row>("WF Project", query);
	if (!rows.length) return { rows: [], total };
	const figures = await getProjectFigures(rows.map((row) => row.name));
	return { rows: rows.map((row) => ({ ...row, figures: figures[row.name] })), total };
}
