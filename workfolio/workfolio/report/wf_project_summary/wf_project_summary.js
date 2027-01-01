frappe.query_reports["WF Project Summary"] = {
	filters: [
		{
			fieldname: "client",
			label: __("Client"),
			fieldtype: "Link",
			options: "WF Client",
		},
		{
			fieldname: "status",
			label: __("Project Status"),
			fieldtype: "Select",
			options: ["", "Not Started", "In Progress", "On Hold", "Completed", "Cancelled"],
		},
		{
			fieldname: "from_date",
			label: __("Started From"),
			fieldtype: "Date",
		},
		{
			fieldname: "to_date",
			label: __("Started To"),
			fieldtype: "Date",
		},
	],
	formatter(value, row, column, data, default_formatter) {
		// The total row has no data.
		if (!data || !column.is_text) return default_formatter(value, row, column, data);
		const text = frappe.utils.escape_html(value || "");
		if (!column.record_doctype) return text;
		const url = frappe.utils.get_form_link(column.record_doctype, data[column.record_field]);
		return `<a href="${url}">${text}</a>`;
	},
};
