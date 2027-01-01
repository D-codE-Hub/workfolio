frappe.query_reports["WF Payment History"] = {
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
			fieldname: "from_date",
			label: __("From Date"),
			fieldtype: "Date",
		},
		{
			fieldname: "to_date",
			label: __("To Date"),
			fieldtype: "Date",
		},
		{
			fieldname: "payment_mode",
			label: __("Payment Mode"),
			fieldtype: "Select",
			options: ["", "Bank Transfer", "UPI", "Cash", "Other"],
		},
		{
			fieldname: "status",
			label: __("Status"),
			fieldtype: "Select",
			options: ["", "Draft", "Submitted", "Cancelled"],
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
