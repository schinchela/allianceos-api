import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";
import type {
  AccountResolutionSource,
  LedgerBalanceEffect,
  LedgerBalanceSide,
  TransactionImpactPreview,
  TransactionImpactPreviewInput,
} from "../entities/transactionFoundation.types";
import { TransactionFoundationRepository } from "../repositories/transactionFoundation.repository";
import { ReferenceResolutionService } from "./referenceResolution.service";

function roundAmount(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function balanceSide(
  signedBalance: number,
): LedgerBalanceSide {
  if (signedBalance > 0) {
    return "DEBIT";
  }

  if (signedBalance < 0) {
    return "CREDIT";
  }

  return "ZERO";
}

function balanceEffect(
  currentSignedBalance: number,
  projectedSignedBalance: number,
): LedgerBalanceEffect {
  const currentMagnitude = Math.abs(currentSignedBalance);
  const projectedMagnitude = Math.abs(projectedSignedBalance);

  if (projectedMagnitude > currentMagnitude) {
    return "INCREASE";
  }

  if (projectedMagnitude < currentMagnitude) {
    return "DECREASE";
  }

  return "NO_CHANGE";
}

export class TransactionImpactPreviewService extends BaseFinanceService {
  private readonly repo: TransactionFoundationRepository;
  private readonly references: ReferenceResolutionService;

  public constructor(db: FinanceD1Database) {
    super();
    this.repo = new TransactionFoundationRepository(db);
    this.references = new ReferenceResolutionService(db);
  }

  public async preview(
    tenantCode: string,
    organizationId: string,
    input: TransactionImpactPreviewInput,
  ): Promise<TransactionImpactPreview> {
    const context = await this.repo.context(tenantCode, organizationId);
    const runningProjectedBalances = new Map<string, number>();

    const ledgerImpact = [];

    for (const line of input.ledgerLines) {
      const account = await this.references.resolveAccount(
        tenantCode,
        organizationId,
        line.accountId,
      );

      const party = line.partyId
        ? await this.references.resolveParty(
            tenantCode,
            organizationId,
            line.partyId,
          )
        : null;

      const debitAmount = roundAmount(line.debitAmount);
      const creditAmount = roundAmount(line.creditAmount);
      const netMovement = roundAmount(
        debitAmount - creditAmount,
      );

      const persistedCurrentBalance =
        await this.repo.accountSignedBalance(
          context.tenant.financeTenantId,
          organizationId,
          line.accountId,
        );

      const currentSignedBalance = roundAmount(
        runningProjectedBalances.get(line.accountId) ??
          persistedCurrentBalance,
      );

      const projectedSignedBalance = roundAmount(
        currentSignedBalance + netMovement,
      );

      runningProjectedBalances.set(
        line.accountId,
        projectedSignedBalance,
      );

      ledgerImpact.push({
        account,
        party,

        debitAmount,
        creditAmount,
        netMovement,

        currentSignedBalance,
        currentBalance: roundAmount(
          Math.abs(currentSignedBalance),
        ),
        currentBalanceSide: balanceSide(
          currentSignedBalance,
        ),

        projectedSignedBalance,
        projectedBalance: roundAmount(
          Math.abs(projectedSignedBalance),
        ),
        projectedBalanceSide: balanceSide(
          projectedSignedBalance,
        ),

        balanceChange: roundAmount(
          projectedSignedBalance -
            currentSignedBalance,
        ),
        balanceEffect: balanceEffect(
          currentSignedBalance,
          projectedSignedBalance,
        ),

        narration: line.narration ?? null,
        source: (
          line.source ??
          "MANUAL_SELECTION"
        ) as AccountResolutionSource,
        sourceLabel:
          line.sourceLabel ??
          (line.source ===
          "PARTY_ACCOUNTING_PROFILE"
            ? "Resolved from Party Accounting Profile"
            : line.source ===
                "ORGANIZATION_DEFAULT"
              ? "Resolved from Organization Finance Defaults"
              : line.source ===
                  "SETTLEMENT_ACCOUNT"
                ? "Resolved from Settlement Account"
                : "Selected from Chart of Accounts"),
      });
    }

    const totalDebit = roundAmount(
      ledgerImpact.reduce((sum, line) => sum + line.debitAmount, 0),
    );
    const totalCredit = roundAmount(
      ledgerImpact.reduce((sum, line) => sum + line.creditAmount, 0),
    );
    const difference = roundAmount(totalDebit - totalCredit);
    const defaults = await this.repo.organizationDefaults(
      context.tenant.financeTenantId,
      organizationId,
    );
    const tolerance = Number(defaults?.posting_tolerance ?? 0.01);

    const partyImpact = await Promise.all(
      (input.partyMovements ?? []).map(async (movement) => {
        const party = await this.references.resolveParty(
          tenantCode,
          organizationId,
          movement.partyId,
        );
        const currentOutstanding = roundAmount(
          await this.repo.partyOutstanding(
            tenantCode,
            context.tenant.financeTenantId,
            organizationId,
            movement.partyId,
          ),
        );
        const profile = await this.repo.partyAccountingProfile(
          context.tenant.financeTenantId,
          organizationId,
          movement.partyId,
        );
        const creditLimit =
          profile && profile.status === "ACTIVE"
            ? roundAmount(Number(profile.credit_limit))
            : null;
        const projectedOutstanding = roundAmount(
          currentOutstanding + movement.movementAmount,
        );
        return {
          party,
          currentOutstanding,
          movementAmount: roundAmount(movement.movementAmount),
          projectedOutstanding,
          creditLimit,
          projectedAvailableCredit:
            creditLimit === null
              ? null
              : roundAmount(creditLimit - projectedOutstanding),
        };
      }),
    );

    const warnings: TransactionImpactPreview["warnings"] = [];
    if (Math.abs(difference) > tolerance) {
      warnings.push({
        code: "UNBALANCED_LEDGER_IMPACT",
        message: `Proposed ledger impact is not balanced. Difference: ${Math.abs(difference).toFixed(2)} ${input.currencyCode}.`,
        severity: "BLOCKING",
      });
    }
    for (const impact of partyImpact) {
      if (
        impact.projectedAvailableCredit !== null &&
        impact.projectedAvailableCredit < 0
      ) {
        warnings.push({
          code: "PARTY_CREDIT_LIMIT_EXCEEDED",
          message: `${impact.party.label} exceeds the configured credit limit by ${Math.abs(impact.projectedAvailableCredit).toFixed(2)} ${input.currencyCode}.`,
          severity: "WARNING",
        });
      }
    }

    const allocations = (input.settlementAllocations ?? []).map((allocation) => ({
      documentNumber: allocation.documentNumber,
      originalAmount: roundAmount(allocation.originalAmount),
      currentOutstanding: roundAmount(allocation.currentOutstanding),
      allocatedAmount: roundAmount(allocation.allocatedAmount),
      projectedOutstanding: roundAmount(
        Math.max(0, allocation.currentOutstanding - allocation.allocatedAmount),
      ),
    }));

    return {
      document: {
        documentType: input.documentType,
        currencyCode: input.currencyCode,
        state: "DRAFT_CALCULATION",
        label: "Draft calculation — not yet posted",
      },
      totals: {
        grossAmount: roundAmount(input.grossAmount ?? 0),
        discountAmount: roundAmount(input.discountAmount ?? 0),
        adjustmentAmount: roundAmount(input.adjustmentAmount ?? 0),
        taxableAmount: roundAmount(input.taxableAmount ?? 0),
        taxAmount: roundAmount(input.taxAmount ?? 0),
        withholdingAmount: roundAmount(input.withholdingAmount ?? 0),
        roundOffAmount: roundAmount(input.roundOffAmount ?? 0),
        netAmount: roundAmount(input.netAmount ?? 0),
        allocatedAmount: roundAmount(input.allocatedAmount ?? 0),
        unallocatedAmount: roundAmount(input.unallocatedAmount ?? 0),
        outstandingAmount: roundAmount(input.outstandingAmount ?? 0),
      },
      ledgerImpact,
      partyImpact,
      settlementImpact:
        allocations.length > 0 ||
        Number(input.unallocatedAmount ?? 0) !== 0 ||
        Number(input.toleranceAmount ?? 0) !== 0 ||
        Number(input.writeOffAmount ?? 0) !== 0
          ? {
              allocations,
              unallocatedAmount: roundAmount(input.unallocatedAmount ?? 0),
              toleranceAmount: roundAmount(input.toleranceAmount ?? 0),
              writeOffAmount: roundAmount(input.writeOffAmount ?? 0),
            }
          : null,
      postingSummary: {
        postingEngine: "FINANCE_POSTING_ENGINE",
        entryCount: ledgerImpact.length,
        accountsAffected: new Set(
          ledgerImpact.map(
            (line) => line.account.value,
          ),
        ).size,
        partiesAffected: new Set(
          ledgerImpact
            .filter((line) => line.party !== null)
            .map((line) => line.party?.value),
        ).size,
        totalDebit,
        totalCredit,
        difference,
        balanced:
          Math.abs(difference) <= tolerance,
      },
      totalDebit,
      totalCredit,
      difference,
      balanced: Math.abs(difference) <= tolerance,
      warnings,
    };
  }
}
