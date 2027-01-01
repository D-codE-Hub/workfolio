import { dialog, toast } from "frappe-ui";
import type { PaymentDetails } from "../api/payments";
import { cancelPayment, submitPayment } from "../api/records";
import { formatMoney } from "../format";
import { __ } from "../translate";

/** Submits and cancels a payment, each after a question that names the amount and project. `reload` reads the
 * payment again, also after a refusal: most often somebody else changed it first (TM-F8). */
export function usePaymentActions(reload: () => void) {
	function askToSubmit({ payment, project_name }: PaymentDetails) {
		dialog.confirm({
			title: __("Submit {0}?", [payment.name]),
			message: __(
				"{0} for {1} will count as received. A submitted payment cannot be edited.",
				[formatMoney(payment.amount), project_name]
			),
			confirmLabel: __("Submit"),
			onConfirm: () => run(() => submitPayment(payment), __("Payment submitted")),
		});
	}

	function askToCancel({ payment, project_name }: PaymentDetails) {
		dialog.danger({
			title: __("Cancel {0}?", [payment.name]),
			message: __(
				"{0} for {1} will no longer count as received. The payment stays in the history, and can be amended.",
				[formatMoney(payment.amount), project_name]
			),
			confirmLabel: __("Cancel payment"),
			cancelLabel: __("Keep payment"),
			onConfirm: () => run(() => cancelPayment(payment.name), __("Payment cancelled")),
		});
	}

	/** The dialog shows what is thrown, and stays open. */
	async function run(action: () => Promise<unknown>, message: string) {
		try {
			await action();
			toast.success(message);
		} finally {
			reload();
		}
	}

	return { askToSubmit, askToCancel };
}
