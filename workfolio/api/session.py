import frappe

from workfolio.api.access import check_access
from workfolio.services import boot


@frappe.whitelist(methods=["GET"])
def get_boot() -> dict:
	"""What the frontend needs before its first screen."""
	check_access()
	return boot.get_boot()
