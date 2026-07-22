import type { SalesOrderStatus, SalesOrderTransition } from "../entities";

export class SalesOrderRules {
  static validateTransition(
    currentStatus: SalesOrderStatus,
    action: SalesOrderTransition
  ): string | null {
    switch (currentStatus) {
      case "DRAFT":
        if (action === "CONFIRM" || action === "CANCEL") return null;
        break;

      case "CONFIRMED":
        if (
          action === "MARK_PARTIALLY_FULFILLED" ||
          action === "MARK_FULFILLED" ||
          action === "CANCEL"
        ) {
          return null;
        }
        break;

      case "PARTIALLY_FULFILLED":
        if (action === "MARK_FULFILLED" || action === "CANCEL") return null;
        break;
    }

    return `Cannot ${action} a sales order in ${currentStatus} status.`;
  }

  static transitionStatus(action: SalesOrderTransition): SalesOrderStatus {
    switch (action) {
      case "CONFIRM":
        return "CONFIRMED";

      case "MARK_PARTIALLY_FULFILLED":
        return "PARTIALLY_FULFILLED";

      case "MARK_FULFILLED":
        return "FULFILLED";

      case "CANCEL":
        return "CANCELLED";
    }
  }
}