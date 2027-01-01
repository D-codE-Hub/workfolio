frappe.ui.form.on("WF Project", {
	refresh(frm) {
		const summary = frm.doc.__onload?.summary;
		if (frm.is_new() || !summary) return;

		// Saving a new project refreshes the form twice at once, so the first figures are still there.
		frm.dashboard.stats_area_row.empty();
		frm.dashboard.add_indicator(__("Total Tasks: {0}", [summary.total_tasks]), "gray");
		frm.dashboard.add_indicator(__("Completed: {0}", [summary.completed_tasks]), "green");
		frm.dashboard.add_indicator(__("Open: {0}", [summary.open_tasks]), "orange");
		frm.dashboard.add_indicator(__("Progress: {0}%", [summary.progress]), "blue");
	},
});
