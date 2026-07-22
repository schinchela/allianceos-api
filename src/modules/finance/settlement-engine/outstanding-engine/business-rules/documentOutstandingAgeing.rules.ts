export class DocumentOutstandingAgeingRules {
  static calculateAgeBucket(params: {
    dueDate?: string | null;
    documentDate?: string | null;
    asOfDate: string;
  }): string {
    const baseDate =
      params.dueDate ||
      params.documentDate;

    if (!baseDate) {
      return "UNDATED";
    }

    const start =
      new Date(baseDate).getTime();

    const end =
      new Date(params.asOfDate).getTime();

    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      return "UNDATED";
    }

    const days =
      Math.floor(
        (end - start) /
          (1000 * 60 * 60 * 24),
      );

    if (days <= 0) {
      return "CURRENT";
    }

    if (days <= 30) {
      return "1_30";
    }

    if (days <= 60) {
      return "31_60";
    }

    if (days <= 90) {
      return "61_90";
    }

    if (days <= 180) {
      return "91_180";
    }

    return "180_PLUS";
  }
}