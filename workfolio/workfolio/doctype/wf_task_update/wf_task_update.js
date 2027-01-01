frappe.ui.form.on("WF Task Update", {
	refresh(frm) {
		// A task given by the link that opened the form does not trigger the field's own event.
		if (frm.is_new() && frm.doc.task && !frm.doc.project) frm.trigger("task");
	},

	async task(frm) {
		const task = frm.doc.task;
		const project = task
			? (await frappe.db.get_value("WF Task", task, "project")).message?.project
			: null;
		if (frm.doc.task === task) await frm.set_value("project", project);
	},
});
