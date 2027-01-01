frappe.listview_settings["WF Task"] = {
	formatters: {
		due_date(value, df, doc) {
			if (!value) return "";
			const finished = ["Completed", "Cancelled"].includes(doc.status);
			const date = frappe.datetime.str_to_user(value);
			if (finished || value >= frappe.datetime.get_today()) return date;
			return `<span class="text-danger bold" title="${__("Overdue")}">${date}</span>`;
		},
	},
};
