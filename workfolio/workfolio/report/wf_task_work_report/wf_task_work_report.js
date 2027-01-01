frappe.query_reports["WF Task Work Report"] = {
	filters: [
		{
			fieldname: "client",
			label: __("Client"),
			fieldtype: "Link",
			options: "WF Client",
		},
		{
			fieldname: "project",
			label: __("Project"),
			fieldtype: "Link",
			options: "WF Project",
			get_query() {
				const client = frappe.query_report.get_filter_value("client");
				return { filters: client ? { client } : {} };
			},
		},
		{
			fieldname: "task",
			label: __("Task"),
			fieldtype: "Link",
			options: "WF Task",
			get_query() {
				const project = frappe.query_report.get_filter_value("project");
				return { filters: project ? { project } : {} };
			},
		},
		{
			fieldname: "from_date",
			label: __("From Date"),
			fieldtype: "Date",
		},
		{
			fieldname: "to_date",
			label: __("To Date"),
			fieldtype: "Date",
		},
	],
	formatter(value, row, column, data, default_formatter) {
		if (data && column.fieldname === "work_summary") value = plain_text(value);
		// The total row has no data.
		if (!data || !column.is_text) return default_formatter(value, row, column, data);
		const text = frappe.utils.escape_html(value || "");
		if (!column.record_doctype) return text;
		const url = frappe.utils.get_form_link(column.record_doctype, data[column.record_field]);
		return `<a href="${url}">${text}</a>`;
	},
};

// The summary is formatted text with images, and a cell is one line high. Exports get the formatted text.
function plain_text(html) {
	const page = new DOMParser().parseFromString(html || "", "text/html");
	page.querySelectorAll("p, li, div, br, h1, h2, h3, td").forEach((block) => block.after(" "));
	return page.body.textContent.replace(/\s+/g, " ").trim();
}
