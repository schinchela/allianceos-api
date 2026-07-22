import type {
  CreateGoodsReceiptInput,
  GoodsReceiptStatus,
  GoodsReceiptTransition,
  PurchaseOrder,
} from "../entities";

export class GoodsReceiptRules {
  static validateCreate(
    input: CreateGoodsReceiptInput,
    purchaseOrder: PurchaseOrder
  ): string[] {
    const errors: string[] = [];

    if (
      purchaseOrder.status !== "APPROVED" &&
      purchaseOrder.status !== "PARTIALLY_RECEIVED"
    ) {
      errors.push(
        `Cannot create GRN for purchase order in ${purchaseOrder.status} status.`
      );
    }

    for (const receiptLine of input.lines) {
      const orderLine = purchaseOrder.lines?.find(
        (line) => line.id === receiptLine.purchaseOrderLineId
      );

      if (!orderLine) {
        errors.push(`Purchase order line ${receiptLine.purchaseOrderLineId} not found.`);
        continue;
      }

      if (receiptLine.quantityReceived > orderLine.remainingQty) {
        errors.push(
          `Receipt quantity ${receiptLine.quantityReceived} exceeds remaining quantity ${orderLine.remainingQty} for line ${orderLine.lineNumber}.`
        );
      }
    }

    return errors;
  }

  static validateTransition(
    currentStatus: GoodsReceiptStatus,
    action: GoodsReceiptTransition
  ): string | null {
    switch (currentStatus) {
      case "DRAFT":
        if (action === "POST" || action === "CANCEL") return null;
        break;
    }

    return `Cannot ${action} a GRN in ${currentStatus} status.`;
  }

  static transitionStatus(action: GoodsReceiptTransition): GoodsReceiptStatus {
    switch (action) {
      case "POST":
        return "POSTED";
      case "CANCEL":
        return "CANCELLED";
    }
  }
}