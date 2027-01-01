frappe.ui.form.on("WF Task", {
	refresh(frm) {
		const finished = ["Completed", "Cancelled"].includes(frm.doc.status);
		if (frm.is_new() || finished || !frm.perm[0].write) return;

		frm.add_custom_button(__("Mark Complete"), async () => {
			await frm.set_value("status", "Completed");
			await frm.save();
		});
	},
});
