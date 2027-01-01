frappe.ui.form.on("WF Project", {
	refresh(frm) {
		if (frm.is_new() || !frm.doc.__onload?.summary) return;

		show_figures(frm, frm.doc.__onload.summary);
		show_payments(frm, frm.doc.__onload.payments || []);
		if (frappe.model.can_create("WF Payment")) {
			frm.add_custom_button(__("Add Payment"), () => {
				frappe.new_doc("WF Payment", { project: frm.doc.name });
			});
		}
	},
});

function show_figures(frm, summary) {
	// Saving a new project refreshes the form twice at once, so the first figures are still there.
	frm.dashboard.stats_area_row.empty();
	frm.dashboard.add_indicator(__("Total Tasks: {0}", [summary.total_tasks]), "gray");
	frm.dashboard.add_indicator(__("Completed: {0}", [summary.completed_tasks]), "green");
	frm.dashboard.add_indicator(__("Open: {0}", [summary.open_tasks]), "orange");
	frm.dashboard.add_indicator(__("Progress: {0}%", [summary.progress]), "blue");

	frm.dashboard.add_indicator(__("Cost: {0}", [format_currency(frm.doc.project_cost)]), "gray");
	frm.dashboard.add_indicator(__("Received: {0}", [format_currency(summary.received)]), "green");
	if (summary.credit) {
		frm.dashboard.add_indicator(
			__("Credit (overpaid): {0}", [format_currency(summary.credit)]),
			"blue"
		);
	} else {
		frm.dashboard.add_indicator(
			__("Outstanding: {0}", [format_currency(summary.outstanding)]),
			summary.outstanding ? "orange" : "green"
		);
	}
}

function show_payments(frm, payments) {
	const body = payments.length
		? `<table class="table table-sm mb-0"><tbody>${payments.map(payment_row).join("")}</tbody></table>`
		: `<p class="text-muted mb-0">${__("No payments yet.")}</p>`;
	frm.dashboard.parent.find(".wf-payments").remove();
	frm.dashboard.add_section(body, __("Payments"), "custom wf-payments");
	frm.dashboard.show();
}

function payment_row(payment) {
	const url = frappe.utils.get_form_link("WF Payment", payment.name);
	const [status, color] = [
		[__("Draft"), "red"],
		[__("Submitted"), "blue"],
		[__("Cancelled"), "gray"],
	][payment.docstatus];
	return `<tr>
		<td class="text-nowrap">${frappe.datetime.str_to_user(payment.payment_date)}</td>
		<td class="w-100"><a href="${url}">${frappe.utils.escape_html(payment.name)}</a></td>
		<td class="text-nowrap">${__(payment.payment_mode)}</td>
		<td class="text-nowrap text-right">${format_currency(payment.amount)}</td>
		<td class="text-nowrap"><span class="indicator-pill ${color}">${status}</span></td>
	</tr>`;
}
