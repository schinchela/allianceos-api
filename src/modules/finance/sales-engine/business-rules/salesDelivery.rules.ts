import type {
  CreateSalesDeliveryInput,
  SalesDeliveryStatus,
  SalesDeliveryTransition,
  SalesOrder,
} from "../entities";

export class SalesDeliveryRules {
  static validateCreate(input: CreateSalesDeliveryInput, salesOrder: SalesOrder): string[] {
    const errors: string[] = [];

    if (salesOrder.status !== "CONFIRMED" && salesOrder.status !== "PARTIALLY_FULFILLED") {
      errors.push(`Cannot create delivery for sales order in ${salesOrder.status} status.`);
    }

    for (const deliveryLine of input.lines) {
      const orderLine = salesOrder.lines?.find(
        (line) => line.id === deliveryLine.salesOrderLineId
      );

      if (!orderLine) {
        errors.push(`Sales order line ${deliveryLine.salesOrderLineId} not found.`);
        continue;
      }

      if (deliveryLine.quantity > orderLine.remainingQty) {
        errors.push(
          `Delivery quantity ${deliveryLine.quantity} exceeds remaining quantity ${orderLine.remainingQty} for line ${orderLine.lineNumber}.`
        );
      }
    }

    return errors;
  }

  static validateTransition(
    currentStatus: SalesDeliveryStatus,
    action: SalesDeliveryTransition
  ): string | null {
    switch (currentStatus) {
      case "DRAFT":
        if (action === "CONFIRM" || action === "CANCEL") return null;
        break;

      case "CONFIRMED":
        if (action === "COMPLETE" || action === "CANCEL") return null;
        break;
    }

    return `Cannot ${action} a delivery in ${currentStatus} status.`;
  }

  static transitionStatus(action: SalesDeliveryTransition): SalesDeliveryStatus {
    switch (action) {
      case "CONFIRM":
        return "CONFIRMED";
      case "COMPLETE":
        return "COMPLETED";
      case "CANCEL":
        return "CANCELLED";
    }
  }

  static calculateTotalQuantity(input: CreateSalesDeliveryInput): number {
    return input.lines.reduce((sum, line) => sum + line.quantity, 0);
  }
}