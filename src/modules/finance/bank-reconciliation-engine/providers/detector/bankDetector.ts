import type {
  BankDetectionCandidate,
  BankDetectionInput,
  BankDetectionResult,
} from "./bankDetector.types";
import { indiaBankDetectionRules } from "./detector.rules";

export class BankStatementBankDetector {
  detect(input: BankDetectionInput): BankDetectionResult {
    const haystack = this.normalize([
      input.fileName,
      input.contentText ?? "",
      JSON.stringify(input.metadata ?? {}),
    ].join(" "));

    const candidates: BankDetectionCandidate[] = [];

    for (const rule of indiaBankDetectionRules) {
      if (input.countryCode && input.countryCode !== rule.countryCode) {
        continue;
      }

      const reasons: string[] = [];
      let score = 0;

      for (const keyword of rule.keywords) {
        if (haystack.includes(this.normalize(keyword))) {
          score += 45;
          reasons.push(`Matched bank keyword: ${keyword}`);
        }
      }

      for (const ifscPrefix of rule.ifscPrefixes) {
        if (haystack.includes(this.normalize(ifscPrefix))) {
          score += 40;
          reasons.push(`Matched IFSC prefix: ${ifscPrefix}`);
        }
      }

      for (const hint of rule.narrationHints) {
        if (haystack.includes(this.normalize(hint))) {
          score += 15;
          reasons.push(`Matched narration hint: ${hint}`);
        }
      }

      if (score > 0) {
        candidates.push({
          countryCode: rule.countryCode,
          bankCode: rule.bankCode,
          confidence: Math.min(score, 100),
          reasons,
        });
      }
    }

    candidates.sort((a, b) => b.confidence - a.confidence);

    const best = candidates[0] ?? null;

    return {
      detected: Boolean(best),
      countryCode: best?.countryCode ?? input.countryCode ?? null,
      bankCode: best?.bankCode ?? null,
      confidence: best?.confidence ?? 0,
      reasons: best?.reasons ?? [],
      candidates,
    };
  }

  private normalize(value: string): string {
    return value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
}