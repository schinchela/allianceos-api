import type {
  BankMatchCandidate,
  BankMatcher,
  BankMatchingConfidenceLevel,
  BankVoucherFingerprint,
} from "../../entities";

export class CoreBankMatcher implements BankMatcher {
  readonly code = "CORE_BANK_MATCHER";
  readonly label = "Core Bank Matcher";

  async match(params: {
    statementLineId: string;
    statementDate: string;
    statementAmount: number;
    statementDirection: "INFLOW" | "OUTFLOW";
    statementReferenceNumber: string | null;
    statementChequeNumber: string | null;
    statementDescription: string;
    fingerprints: BankVoucherFingerprint[];
  }): Promise<BankMatchCandidate[]> {
    const candidates: BankMatchCandidate[] = [];

    for (const fingerprint of params.fingerprints) {
      if (fingerprint.direction !== params.statementDirection) {
        continue;
      }

      const score = this.scoreFingerprint(params, fingerprint);

      if (score.confidence <= 0) {
        continue;
      }

      candidates.push({
        statementLineId: params.statementLineId,
        postingRequestId: fingerprint.postingRequestId,
        ledgerEntryId: fingerprint.ledgerEntryId,
        sourceEngine: fingerprint.sourceEngine,
        sourceType: fingerprint.sourceType,
        sourceId: fingerprint.sourceId,
        confidence: score.confidence,
        confidenceLevel: this.confidenceLevel(score.confidence),
        reasons: score.reasons,
        matchedFields: score.matchedFields,
      });
    }

    return candidates.sort((a, b) => b.confidence - a.confidence);
  }

  private scoreFingerprint(
    params: {
      statementDate: string;
      statementAmount: number;
      statementReferenceNumber: string | null;
      statementChequeNumber: string | null;
      statementDescription: string;
    },
    fingerprint: BankVoucherFingerprint,
  ): {
    confidence: number;
    reasons: string[];
    matchedFields: string[];
  } {
    let confidence = 0;
    const reasons: string[] = [];
    const matchedFields: string[] = [];

    if (
      Math.abs(Number(params.statementAmount) - Number(fingerprint.amount)) <=
      0.01
    ) {
      confidence += 45;
      reasons.push("Amount matched exactly.");
      matchedFields.push("amount");
    }

    if (params.statementDate === fingerprint.transactionDate) {
      confidence += 20;
      reasons.push("Transaction date matched exactly.");
      matchedFields.push("date");
    } else if (
      this.daysBetween(params.statementDate, fingerprint.transactionDate) <= 3
    ) {
      confidence += 10;
      reasons.push("Transaction date matched within 3 days.");
      matchedFields.push("date_window");
    }

    const statementRef = this.normalize(
      params.statementReferenceNumber ?? params.statementChequeNumber ?? "",
    );
    const voucherRef = this.normalize(fingerprint.referenceNumber ?? "");

    if (statementRef && voucherRef && statementRef === voucherRef) {
      confidence += 30;
      reasons.push("Reference number matched exactly.");
      matchedFields.push("reference");
    }

    const tokenScore = this.tokenScore(
      params.statementDescription,
      fingerprint.tokens,
    );

    if (tokenScore.score > 0) {
      confidence += tokenScore.score;
      reasons.push(tokenScore.reason);
      matchedFields.push("narration_tokens");
    }

    return {
      confidence: Math.min(confidence, 100),
      reasons,
      matchedFields,
    };
  }

  private tokenScore(
    statementDescription: string,
    fingerprintTokens: string[],
  ): { score: number; reason: string } {
    if (fingerprintTokens.length === 0) {
      return { score: 0, reason: "" };
    }

    const descriptionTokens = new Set(
      this.normalize(statementDescription)
        .split(" ")
        .filter((token) => token.length >= 3),
    );

    const matched = fingerprintTokens.filter((token) =>
      descriptionTokens.has(token),
    );

    if (matched.length === 0) {
      return { score: 0, reason: "" };
    }

    const ratio = matched.length / Math.max(fingerprintTokens.length, 1);
    const score = Math.min(15, Math.round(ratio * 15));

    return {
      score,
      reason: `Narration token match: ${matched.join(", ")}.`,
    };
  }

  private confidenceLevel(confidence: number): BankMatchingConfidenceLevel {
    if (confidence >= 85) {
      return "HIGH";
    }

    if (confidence >= 60) {
      return "MEDIUM";
    }

    if (confidence > 0) {
      return "LOW";
    }

    return "NONE";
  }

  private daysBetween(left: string, right: string): number {
    const leftDate = new Date(`${left}T00:00:00.000Z`);
    const rightDate = new Date(`${right}T00:00:00.000Z`);

    return Math.abs(
      Math.round(
        (leftDate.getTime() - rightDate.getTime()) / (1000 * 60 * 60 * 24),
      ),
    );
  }

  private normalize(value: string): string {
    return value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
}