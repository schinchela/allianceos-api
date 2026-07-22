import type {
  FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";

import {
  buildVoucherImpactInput,
} from "./voucherImpactInputBuilder";

import {
  ReferenceResolutionService,
} from "./referenceResolution.service";

import {
  TransactionImpactPreviewService,
} from "./transactionImpactPreview.service";

export type UnsavedTransactionPreviewType =
  | "JOURNAL"
  | "CONTRA"
  | "RECEIPT"
  | "PAYMENT"
  | "DEBIT_NOTE"
  | "CREDIT_NOTE"
  | "SALES_INVOICE"
  | "SALES_RECEIPT"
  | "PURCHASE_INVOICE"
  | "PURCHASE_PAYMENT";

type UnknownRecord = Record<string, unknown>;

function requiredString(
  input: UnknownRecord,
  key: string,
): string {
  const value = input[key];

  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    throw new Error(
      `${key} is required.`,
    );
  }

  return value.trim();
}

function optionalString(
  input: UnknownRecord,
  key: string,
): string | null {
  const value = input[key];

  return typeof value === "string" &&
    value.trim()
    ? value.trim()
    : null;
}

function positiveAmount(
  value: unknown,
  label: string,
): number {
  const amount = Number(value);

  if (
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    throw new Error(
      `${label} must be greater than zero.`,
    );
  }

  return amount;
}

function rows(
  input: UnknownRecord,
): UnknownRecord[] {
  const value = input.lines;

  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(
      "At least one transaction line is required.",
    );
  }

  return value as UnknownRecord[];
}

function roundAmount(
  value: number,
): number {
  return Math.round(
    (value + Number.EPSILON) * 100,
  ) / 100;
}

export class UnsavedTransactionPreviewService {
  private readonly references:
    ReferenceResolutionService;

  private readonly previews:
    TransactionImpactPreviewService;

  public constructor(
    db: FinanceD1Database,
  ) {
    this.references =
      new ReferenceResolutionService(db);

    this.previews =
      new TransactionImpactPreviewService(db);
  }

  public async preview(params: {
    transactionType:
      UnsavedTransactionPreviewType;
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    input: UnknownRecord;
  }) {
    const organizationId =
      requiredString(
        {
          organizationId:
            params.input.organizationId ??
            params.organizationId,
        },
        "organizationId",
      );

    const currencyCode =
      optionalString(
        params.input,
        "currencyCode",
      ) ?? "INR";

    switch (params.transactionType) {
      case "JOURNAL":
        return this.previewJournal({
          ...params,
          organizationId,
          currencyCode,
        });

      case "CONTRA":
        return this.previewContra({
          ...params,
          organizationId,
          currencyCode,
        });

      case "RECEIPT":
        return this.previewReceipt({
          ...params,
          organizationId,
          currencyCode,
        });

      case "PAYMENT":
        return this.previewPayment({
          ...params,
          organizationId,
          currencyCode,
        });

      case "DEBIT_NOTE":
        return this.previewDebitNote({
          ...params,
          organizationId,
          currencyCode,
        });

      case "CREDIT_NOTE":
        return this.previewCreditNote({
          ...params,
          organizationId,
          currencyCode,
        });

      case "SALES_INVOICE":
        return this.previewSalesInvoice({
          ...params,
          organizationId,
          currencyCode,
        });

      case "SALES_RECEIPT":
        return this.previewSalesReceipt({
          ...params,
          organizationId,
          currencyCode,
        });

      case "PURCHASE_INVOICE":
        return this.previewPurchaseInvoice({
          ...params,
          organizationId,
          currencyCode,
        });

      case "PURCHASE_PAYMENT":
        return this.previewPurchasePayment({
          ...params,
          organizationId,
          currencyCode,
        });
    }
  }

  private async previewJournal(
    params: {
      tenantId: string;
      organizationId: string;
      currencyCode: string;
      input: UnknownRecord;
    },
  ) {
    const lines = rows(params.input).map(
      (line, index) => {
        const lineType =
          requiredString(
            line,
            "lineType",
          ).toUpperCase();

        if (
          lineType !== "DEBIT" &&
          lineType !== "CREDIT"
        ) {
          throw new Error(
            `Line ${index + 1}: lineType must be DEBIT or CREDIT.`,
          );
        }

        const amount =
          positiveAmount(
            line.amount,
            `Line ${index + 1} amount`,
          );

        return {
          accountId:
            requiredString(
              line,
              "accountId",
            ),
          partyId:
            optionalString(
              line,
              "partyId",
            ),
          debitAmount:
            lineType === "DEBIT"
              ? amount
              : 0,
          creditAmount:
            lineType === "CREDIT"
              ? amount
              : 0,
          narration:
            optionalString(
              line,
              "narration",
            ),
          sourceLabel:
            "Selected journal line account",
        };
      },
    );

    const totalDebit = roundAmount(
      lines.reduce(
        (sum, line) =>
          sum + line.debitAmount,
        0,
      ),
    );

    const partyMovements = lines
      .filter((line) => line.partyId)
      .map((line) => ({
        partyId: String(line.partyId),
        movementAmount:
          line.debitAmount -
          line.creditAmount,
      }));

    return this.previews.preview(
      params.tenantId,
      params.organizationId,
      buildVoucherImpactInput({
        documentType: "JOURNAL",
        currencyCode:
          params.currencyCode,
        grossAmount: totalDebit,
        netAmount: totalDebit,
        lines,
        partyMovements,
      }),
    );
  }

  private async previewContra(
    params: {
      tenantId: string;
      organizationId: string;
      currencyCode: string;
      input: UnknownRecord;
    },
  ) {
    const amount = positiveAmount(
      params.input.amount,
      "amount",
    );

    return this.previews.preview(
      params.tenantId,
      params.organizationId,
      buildVoucherImpactInput({
        documentType: "CONTRA",
        currencyCode:
          params.currencyCode,
        grossAmount: amount,
        netAmount: amount,
        lines: [
          {
            accountId:
              requiredString(
                params.input,
                "toAccountId",
              ),
            partyId: null,
            debitAmount: amount,
            creditAmount: 0,
            narration:
              optionalString(
                params.input,
                "narration",
              ),
            sourceLabel:
              "Selected destination cash or bank account",
          },
          {
            accountId:
              requiredString(
                params.input,
                "fromAccountId",
              ),
            partyId: null,
            debitAmount: 0,
            creditAmount: amount,
            narration:
              optionalString(
                params.input,
                "narration",
              ),
            sourceLabel:
              "Selected source cash or bank account",
          },
        ],
        partyMovements: [],
      }),
    );
  }

  private async previewReceipt(
    params: {
      tenantId: string;
      organizationId: string;
      currencyCode: string;
      input: UnknownRecord;
    },
  ) {
    const inputLines = rows(params.input);

    const totalAmount = roundAmount(
      inputLines.reduce(
        (sum, line, index) =>
          sum +
          positiveAmount(
            line.amount,
            `Line ${index + 1} amount`,
          ),
        0,
      ),
    );

    const payerPartyId =
      optionalString(
        params.input,
        "payerPartyId",
      );

    const lines = [
      {
        accountId:
          requiredString(
            params.input,
            "receiptAccountId",
          ),
        partyId: payerPartyId,
        debitAmount: totalAmount,
        creditAmount: 0,
        narration:
          optionalString(
            params.input,
            "narration",
          ),
        sourceLabel:
          "Selected receipt settlement account",
      },
      ...inputLines.map(
        (line, index) => ({
          accountId:
            requiredString(
              line,
              "incomeAccountId",
            ),
          partyId:
            optionalString(
              line,
              "partyId",
            ) ??
            payerPartyId,
          debitAmount: 0,
          creditAmount:
            positiveAmount(
              line.amount,
              `Line ${index + 1} amount`,
            ),
          narration:
            optionalString(
              line,
              "narration",
            ),
          sourceLabel:
            "Selected receipt line account",
        }),
      ),
    ];

    const partyId =
      payerPartyId ??
      lines.find(
        (line) => line.partyId,
      )?.partyId ??
      null;

    return this.previews.preview(
      params.tenantId,
      params.organizationId,
      buildVoucherImpactInput({
        documentType: "RECEIPT",
        currencyCode:
          params.currencyCode,
        grossAmount: totalAmount,
        netAmount: totalAmount,
        lines,
        partyMovements: partyId
          ? [
              {
                partyId,
                movementAmount:
                  -totalAmount,
              },
            ]
          : [],
      }),
    );
  }

  private async previewPayment(
    params: {
      tenantId: string;
      organizationId: string;
      currencyCode: string;
      input: UnknownRecord;
    },
  ) {
    const inputLines = rows(params.input);

    const totalAmount = roundAmount(
      inputLines.reduce(
        (sum, line, index) =>
          sum +
          positiveAmount(
            line.amount,
            `Line ${index + 1} amount`,
          ),
        0,
      ),
    );

    const payeePartyId =
      optionalString(
        params.input,
        "payeePartyId",
      );

    const lines = [
      ...inputLines.map(
        (line, index) => ({
          accountId:
            requiredString(
              line,
              "expenseAccountId",
            ),
          partyId:
            optionalString(
              line,
              "partyId",
            ) ??
            payeePartyId,
          debitAmount:
            positiveAmount(
              line.amount,
              `Line ${index + 1} amount`,
            ),
          creditAmount: 0,
          narration:
            optionalString(
              line,
              "narration",
            ),
          sourceLabel:
            "Selected payment line account",
        }),
      ),
      {
        accountId:
          requiredString(
            params.input,
            "paymentAccountId",
          ),
        partyId: payeePartyId,
        debitAmount: 0,
        creditAmount: totalAmount,
        narration:
          optionalString(
            params.input,
            "narration",
          ),
        sourceLabel:
          "Selected payment settlement account",
      },
    ];

    const partyId =
      payeePartyId ??
      lines.find(
        (line) => line.partyId,
      )?.partyId ??
      null;

    return this.previews.preview(
      params.tenantId,
      params.organizationId,
      buildVoucherImpactInput({
        documentType: "PAYMENT",
        currencyCode:
          params.currencyCode,
        grossAmount: totalAmount,
        netAmount: totalAmount,
        lines,
        partyMovements: partyId
          ? [
              {
                partyId,
                movementAmount:
                  totalAmount,
              },
            ]
          : [],
      }),
    );
  }

  private async previewDebitNote(
    params: {
      tenantId: string;
      organizationId: string;
      currencyCode: string;
      input: UnknownRecord;
    },
  ) {
    const inputLines = rows(params.input);

    const lineValues = inputLines.map(
      (line, index) => {
        const amount = positiveAmount(
          line.amount,
          `Line ${index + 1} amount`,
        );

        const taxAmount = Number(
          line.taxAmount ?? 0,
        );

        const grossAmount = Number(
          line.grossAmount ??
            amount + taxAmount,
        );

        return {
          line,
          amount,
          taxAmount,
          grossAmount,
        };
      },
    );

    const totalAmount = roundAmount(
      lineValues.reduce(
        (sum, item) =>
          sum + item.grossAmount,
        0,
      ),
    );

    const totalTaxAmount = roundAmount(
      lineValues.reduce(
        (sum, item) =>
          sum + item.taxAmount,
        0,
      ),
    );

    const partyId =
      optionalString(
        params.input,
        "partyId",
      );

    return this.previews.preview(
      params.tenantId,
      params.organizationId,
      buildVoucherImpactInput({
        documentType:
          "DEBIT_NOTE",
        currencyCode:
          params.currencyCode,
        grossAmount: totalAmount,
        taxableAmount:
          totalAmount -
          totalTaxAmount,
        taxAmount:
          totalTaxAmount,
        netAmount: totalAmount,
        lines: [
          {
            accountId:
              requiredString(
                params.input,
                "debitAccountId",
              ),
            partyId,
            debitAmount:
              totalAmount,
            creditAmount: 0,
            narration:
              optionalString(
                params.input,
                "narration",
              ),
            sourceLabel:
              "Selected debit-note control account",
          },
          ...lineValues.map(
            ({ line, grossAmount }) => ({
              accountId:
                requiredString(
                  line,
                  "creditAccountId",
                ),
              partyId:
                optionalString(
                  line,
                  "partyId",
                ) ?? partyId,
              debitAmount: 0,
              creditAmount:
                grossAmount,
              narration:
                optionalString(
                  line,
                  "narration",
                ),
              sourceLabel:
                "Selected debit-note line account",
            }),
          ),
        ],
        partyMovements: partyId
          ? [
              {
                partyId,
                movementAmount:
                  totalAmount,
              },
            ]
          : [],
      }),
    );
  }

  private async previewCreditNote(
    params: {
      tenantId: string;
      organizationId: string;
      currencyCode: string;
      input: UnknownRecord;
    },
  ) {
    const inputLines = rows(params.input);

    const lineValues = inputLines.map(
      (line, index) => {
        const amount = positiveAmount(
          line.amount,
          `Line ${index + 1} amount`,
        );

        const taxAmount = Number(
          line.taxAmount ?? 0,
        );

        const grossAmount = Number(
          line.grossAmount ??
            amount + taxAmount,
        );

        return {
          line,
          amount,
          taxAmount,
          grossAmount,
        };
      },
    );

    const totalAmount = roundAmount(
      lineValues.reduce(
        (sum, item) =>
          sum + item.grossAmount,
        0,
      ),
    );

    const totalTaxAmount = roundAmount(
      lineValues.reduce(
        (sum, item) =>
          sum + item.taxAmount,
        0,
      ),
    );

    const partyId =
      optionalString(
        params.input,
        "partyId",
      );

    return this.previews.preview(
      params.tenantId,
      params.organizationId,
      buildVoucherImpactInput({
        documentType:
          "CREDIT_NOTE",
        currencyCode:
          params.currencyCode,
        grossAmount: totalAmount,
        taxableAmount:
          totalAmount -
          totalTaxAmount,
        taxAmount:
          totalTaxAmount,
        netAmount: totalAmount,
        lines: [
          ...lineValues.map(
            ({ line, grossAmount }) => ({
              accountId:
                requiredString(
                  line,
                  "debitAccountId",
                ),
              partyId:
                optionalString(
                  line,
                  "partyId",
                ) ?? partyId,
              debitAmount:
                grossAmount,
              creditAmount: 0,
              narration:
                optionalString(
                  line,
                  "narration",
                ),
              sourceLabel:
                "Selected credit-note line account",
            }),
          ),
          {
            accountId:
              requiredString(
                params.input,
                "creditAccountId",
              ),
            partyId,
            debitAmount: 0,
            creditAmount:
              totalAmount,
            narration:
              optionalString(
                params.input,
                "narration",
              ),
            sourceLabel:
              "Selected credit-note control account",
          },
        ],
        partyMovements: partyId
          ? [
              {
                partyId,
                movementAmount:
                  -totalAmount,
              },
            ]
          : [],
      }),
    );
  }

  private async previewSalesInvoice(
    params: {
      tenantId: string;
      organizationId: string;
      currencyCode: string;
      input: UnknownRecord;
    },
  ) {
    const customerId =
      requiredString(
        params.input,
        "customerId",
      );

    const receivable =
      await this.references.resolveConfiguredAccount(
        params.tenantId,
        params.organizationId,
        {
          purpose:
            "RECEIVABLE_CONTROL",
          partyId: customerId,
          explicitAccountId: null,
          settlementAccountId: null,
        },
      );

    const ledgerLines = [];
    let taxableAmount = 0;
    let taxAmount = 0;

    for (
      const [index, line] of
      rows(params.input).entries()
    ) {
      const quantity = positiveAmount(
        line.quantity,
        `Line ${index + 1} quantity`,
      );

      const rate = Number(line.rate);

      if (
        !Number.isFinite(rate) ||
        rate < 0
      ) {
        throw new Error(
          `Line ${index + 1} rate cannot be negative.`,
        );
      }

      const net = roundAmount(
        quantity * rate,
      );

      const taxRate = Number(
        line.taxRate ?? 0,
      );

      const tax = roundAmount(
        net * taxRate / 100,
      );

      taxableAmount += net;
      taxAmount += tax;

      ledgerLines.push({
        accountId:
          requiredString(
            line,
            "revenueAccountId",
          ),
        partyId: null,
        debitAmount: 0,
        creditAmount: net,
        narration:
          optionalString(
            line,
            "description",
          ),
        sourceLabel:
          "Selected sales revenue account",
      });

      if (tax > 0) {
        ledgerLines.push({
          accountId:
            requiredString(
              line,
              "taxAccountId",
            ),
          partyId: null,
          debitAmount: 0,
          creditAmount: tax,
          narration:
            "Output tax",
          sourceLabel:
            "Selected output tax account",
        });
      }
    }

    taxableAmount =
      roundAmount(taxableAmount);

    taxAmount =
      roundAmount(taxAmount);

    const totalAmount = roundAmount(
      taxableAmount + taxAmount,
    );

    ledgerLines.unshift({
      accountId:
        receivable.account.value,
      partyId: customerId,
      debitAmount: totalAmount,
      creditAmount: 0,
      narration:
        optionalString(
          params.input,
          "narration",
        ) ??
        "Customer receivable",
      sourceLabel:
        receivable.sourceLabel,
    });

    return this.previews.preview(
      params.tenantId,
      params.organizationId,
      buildVoucherImpactInput({
        documentType:
          "SALES_INVOICE",
        currencyCode:
          params.currencyCode,
        grossAmount: totalAmount,
        taxableAmount,
        taxAmount,
        netAmount: totalAmount,
        lines: ledgerLines,
        partyMovements: [
          {
            partyId: customerId,
            movementAmount:
              totalAmount,
          },
        ],
      }),
    );
  }

  private async previewPurchaseInvoice(
    params: {
      tenantId: string;
      organizationId: string;
      currencyCode: string;
      input: UnknownRecord;
    },
  ) {
    const vendorId =
      requiredString(
        params.input,
        "vendorId",
      );

    const payable =
      await this.references.resolveConfiguredAccount(
        params.tenantId,
        params.organizationId,
        {
          purpose:
            "PAYABLE_CONTROL",
          partyId: vendorId,
          explicitAccountId: null,
          settlementAccountId: null,
        },
      );

    const ledgerLines = [];
    let taxableAmount = 0;
    let taxAmount = 0;

    for (
      const [index, line] of
      rows(params.input).entries()
    ) {
      const quantity = positiveAmount(
        line.quantity,
        `Line ${index + 1} quantity`,
      );

      const rate = Number(line.rate);

      if (
        !Number.isFinite(rate) ||
        rate < 0
      ) {
        throw new Error(
          `Line ${index + 1} rate cannot be negative.`,
        );
      }

      const net = roundAmount(
        quantity * rate,
      );

      const taxRate = Number(
        line.taxRate ?? 0,
      );

      const tax = roundAmount(
        net * taxRate / 100,
      );

      taxableAmount += net;
      taxAmount += tax;

      ledgerLines.push({
        accountId:
          requiredString(
            line,
            "debitAccountId",
          ),
        partyId: null,
        debitAmount: net,
        creditAmount: 0,
        narration:
          optionalString(
            line,
            "description",
          ),
        sourceLabel:
          "Selected purchase debit account",
      });

      if (tax > 0) {
        ledgerLines.push({
          accountId:
            requiredString(
              line,
              "inputTaxAccountId",
            ),
          partyId: null,
          debitAmount: tax,
          creditAmount: 0,
          narration:
            "Input tax",
          sourceLabel:
            "Selected input tax account",
        });
      }
    }

    taxableAmount =
      roundAmount(taxableAmount);

    taxAmount =
      roundAmount(taxAmount);

    const totalAmount = roundAmount(
      taxableAmount + taxAmount,
    );

    ledgerLines.push({
      accountId:
        payable.account.value,
      partyId: vendorId,
      debitAmount: 0,
      creditAmount:
        totalAmount,
      narration:
        "Vendor payable",
      sourceLabel:
        payable.sourceLabel,
    });

    return this.previews.preview(
      params.tenantId,
      params.organizationId,
      buildVoucherImpactInput({
        documentType:
          "PURCHASE_INVOICE",
        currencyCode:
          params.currencyCode,
        grossAmount: totalAmount,
        taxableAmount,
        taxAmount,
        netAmount: totalAmount,
        lines: ledgerLines,
        partyMovements: [
          {
            partyId: vendorId,
            movementAmount:
              totalAmount,
          },
        ],
      }),
    );
  }

  private async previewSalesReceipt(
    params: {
      tenantId: string;
      organizationId: string;
      currencyCode: string;
      input: UnknownRecord;
    },
  ) {
    const customerId =
      requiredString(
        params.input,
        "customerId",
      );

    const settlement =
      await this.references.resolveConfiguredAccount(
        params.tenantId,
        params.organizationId,
        {
          purpose:
            "RECEIPT_SETTLEMENT",
          partyId: null,
          explicitAccountId: null,
          settlementAccountId:
            requiredString(
              params.input,
              "bankAccountId",
            ),
        },
      );

    const receivable =
      await this.references.resolveConfiguredAccount(
        params.tenantId,
        params.organizationId,
        {
          purpose:
            "RECEIVABLE_CONTROL",
          partyId: customerId,
          explicitAccountId: null,
          settlementAccountId: null,
        },
      );

    const totalAmount = roundAmount(
      rows(params.input).reduce(
        (sum, line, index) =>
          sum +
          positiveAmount(
            line.receiptAmount,
            `Line ${index + 1} receiptAmount`,
          ),
        0,
      ),
    );

    return this.previews.preview(
      params.tenantId,
      params.organizationId,
      buildVoucherImpactInput({
        documentType:
          "SALES_RECEIPT",
        currencyCode:
          params.currencyCode,
        grossAmount: totalAmount,
        netAmount: totalAmount,
        lines: [
          {
            accountId:
              settlement.account.value,
            partyId: customerId,
            debitAmount:
              totalAmount,
            creditAmount: 0,
            narration:
              optionalString(
                params.input,
                "narration",
              ),
            sourceLabel:
              settlement.sourceLabel,
          },
          {
            accountId:
              receivable.account.value,
            partyId: customerId,
            debitAmount: 0,
            creditAmount:
              totalAmount,
            narration:
              "Customer receivable settlement",
            sourceLabel:
              receivable.sourceLabel,
          },
        ],
        partyMovements: [
          {
            partyId: customerId,
            movementAmount:
              -totalAmount,
          },
        ],
      }),
    );
  }

  private async previewPurchasePayment(
    params: {
      tenantId: string;
      organizationId: string;
      currencyCode: string;
      input: UnknownRecord;
    },
  ) {
    const vendorId =
      requiredString(
        params.input,
        "vendorId",
      );

    const settlement =
      await this.references.resolveConfiguredAccount(
        params.tenantId,
        params.organizationId,
        {
          purpose:
            "PAYMENT_SETTLEMENT",
          partyId: null,
          explicitAccountId: null,
          settlementAccountId:
            requiredString(
              params.input,
              "bankAccountId",
            ),
        },
      );

    const payable =
      await this.references.resolveConfiguredAccount(
        params.tenantId,
        params.organizationId,
        {
          purpose:
            "PAYABLE_CONTROL",
          partyId: vendorId,
          explicitAccountId: null,
          settlementAccountId: null,
        },
      );

    const totalAmount = roundAmount(
      rows(params.input).reduce(
        (sum, line, index) =>
          sum +
          positiveAmount(
            line.paymentAmount,
            `Line ${index + 1} paymentAmount`,
          ),
        0,
      ),
    );

    return this.previews.preview(
      params.tenantId,
      params.organizationId,
      buildVoucherImpactInput({
        documentType:
          "PURCHASE_PAYMENT",
        currencyCode:
          params.currencyCode,
        grossAmount: totalAmount,
        netAmount: totalAmount,
        lines: [
          {
            accountId:
              payable.account.value,
            partyId: vendorId,
            debitAmount:
              totalAmount,
            creditAmount: 0,
            narration:
              "Vendor payable settlement",
            sourceLabel:
              payable.sourceLabel,
          },
          {
            accountId:
              settlement.account.value,
            partyId: vendorId,
            debitAmount: 0,
            creditAmount:
              totalAmount,
            narration:
              optionalString(
                params.input,
                "narration",
              ),
              sourceLabel:
              settlement.sourceLabel,
          },
        ],
        partyMovements: [
          {
            partyId: vendorId,
            movementAmount:
              -totalAmount,
          },
        ],
      }),
    );
  }
}
