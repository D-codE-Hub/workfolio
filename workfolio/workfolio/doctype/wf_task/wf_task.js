frappe.ui.form.on("WF Task", {
	refresh(frm) {
		if (frm.is_new()) return;

		show_history(frm);
		if (frappe.model.can_create("WF Task Update")) {
			frm.add_custom_button(__("Add Update"), () => add_update(frm));
		}
		if (!frm.perm[0].write) return;
		if (frm.doc.status === "Completed") {
			frm.add_custom_button(__("Reopen"), () => ask_to_reopen(frm));
		} else if (frm.doc.status !== "Cancelled") {
			frm.add_custom_button(__("Mark Complete"), async () => {
				await frm.set_value("status", "Completed");
				await frm.save();
			});
		}
	},
});

function add_update(frm) {
	frappe.new_doc("WF Task Update", { task: frm.doc.name, project: frm.doc.project });
}

function ask_to_reopen(frm) {
	if (frm.is_dirty()) {
		frappe.msgprint(__("Save or discard your changes before reopening the task."));
		return;
	}
	frappe.prompt(
		{
			fieldname: "reason",
			fieldtype: "Small Text",
			label: __("Reason"),
			description: __("Kept in the task's history as an internal update."),
			reqd: 1,
		},
		async ({ reason }) => {
			await frappe.call({
				method: "workfolio.api.task.reopen",
				args: { task: frm.doc.name, reason },
				freeze: true,
			});
			// The server emptied this date. If the reload does it, the date picker reports an unsaved change.
			await frm.set_value("completed_date", null);
			await frm.reload_doc();
		},
		__("Reopen Task"),
		__("Reopen")
	);
}

function show_history(frm) {
	const history = frm.doc.__onload?.history || [];
	const body = history.length
		? `<table class="table table-sm mb-0"><tbody>${history.map(history_row).join("")}</tbody></table>`
		: `<p class="text-muted mb-0">${__("No updates yet.")}</p>`;
	// Saving a new task refreshes the form twice at once, so the first section is still there.
	frm.dashboard.parent.find(".wf-history").remove();
	frm.dashboard.add_section(body, __("Work History"), "custom wf-history");
	frm.dashboard.show();
}

function history_row(update) {
	const url = frappe.utils.get_form_link("WF Task Update", update.name);
	const badge = update.client_visible
		? `<span class="indicator-pill green">${__("Client-visible")}</span>`
		: `<span class="indicator-pill gray">${__("Internal")}</span>`;
	return `<tr>
		<td class="text-nowrap">${frappe.datetime.str_to_user(update.update_date)}</td>
		<td class="w-100"><a href="${url}">${frappe.utils.escape_html(update.update_title)}</a></td>
		<td class="text-nowrap">${badge}</td>
	</tr>`;
}
