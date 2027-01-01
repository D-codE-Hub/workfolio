// Runs inside the Custom HTML Block "WF Dashboard Lists", where Desk provides `root_element`.
const escape = frappe.utils.escape_html;
const find = (selector) => root_element.querySelector(selector);

find(".wf-due-title").textContent = __("Tasks Due Soon");
find(".wf-updates-title").textContent = __("Recent Updates");

// Desk does not see clicks on links inside the block, and would load the whole page again.
root_element.addEventListener("click", (event) => {
	const link = event.target.closest("a");
	if (!link || event.ctrlKey || event.metaKey) return;
	event.preventDefault();
	frappe.set_route(link.getAttribute("href"));
});

frappe.xcall("workfolio.api.dashboard.get_summary").then(({ due_soon, recent_updates }) => {
	const more = due_soon.total - due_soon.tasks.length;
	find(".wf-due").innerHTML =
		(due_soon.tasks.map(task_row).join("") ||
			empty(__("No tasks are overdue or due within 7 days."))) +
		(more > 0 ? empty(__("And {0} more.", [more])) : "");
	find(".wf-updates").innerHTML =
		recent_updates.map(update_row).join("") || empty(__("No updates yet."));
});

function task_row(task) {
	const date = frappe.datetime.str_to_user(task.due_date);
	const due = task.overdue
		? `<div class="wf-overdue">${__("Overdue: {0}", [date])}</div>`
		: `<div>${date}</div>`;
	return row(
		"WF Task",
		task.name,
		task.task_title,
		task.project_name,
		due + muted(__(task.status))
	);
}

function update_row(update) {
	const date = `<div>${frappe.datetime.str_to_user(update.update_date)}</div>`;
	const audience = update.client_visible ? __("Client-visible") : __("Internal");
	const place = `${update.task_title} · ${update.project_name}`;
	return row("WF Task Update", update.name, update.update_title, place, date + muted(audience));
}

function row(doctype, name, title, place, side) {
	return `<div class="wf-row">
		<div class="wf-text">
			<a href="${frappe.utils.get_form_link(doctype, name)}">${escape(title)}</a>
			${muted(escape(place))}
		</div>
		<div class="wf-side text-right">${side}</div>
	</div>`;
}

function muted(html) {
	return `<div class="wf-muted">${html}</div>`;
}

function empty(message) {
	return `<div class="wf-row wf-muted">${message}</div>`;
}
