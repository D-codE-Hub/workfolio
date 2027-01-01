/** Projects together with their figures, which no standard method returns. */
import { listRecords, type ListQuery } from "./records";
import type { ProjectFigures } from "./types";
import { getProjectFigures } from "./workfolio";

/** One more call for the whole page, not one for each row. */
export async function listProjects<Row extends { name: string }>(
	query: ListQuery
): Promise<(Row & { figures: ProjectFigures })[]> {
	const rows = await listRecords<Row>("WF Project", query);
	if (!rows.length) return [];
	const figures = await getProjectFigures(rows.map((row) => row.name));
	return rows.map((row) => ({ ...row, figures: figures[row.name] }));
}
