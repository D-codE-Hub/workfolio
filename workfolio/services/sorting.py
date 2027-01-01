def sort_by(doctype: str, *columns: str) -> str:
	"""An `order_by` that names the table of each column. Frappe v15 does not, and a column such as `creation`
	is in every table that a linked field joins."""
	return ", ".join(f"`tab{doctype}`.{column}" for column in columns)
