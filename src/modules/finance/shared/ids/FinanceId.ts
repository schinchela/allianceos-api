export type FinanceIdPrefix =
  | "ft"
  | "forg"
  | "fset"

  // Foundation
  | "ffy"

  // Masters
  | "fag"
  | "fac"
  | "fvt"
  | "fnum"

  // Opening Balance Engine
  | "fob"
  | "fobl"

  // Journals
  | "fj"

  // Vouchers
  | "fv"

  // Posting
  | "fp"
  | "fpl"
  | "fpv"
  | "fpvl"
  | "frv"
  | "frvl"
  | "fcv"
  | "fdn"
  | "fdnl"
  | "fcn"
  | "fcnl"
  | "ftn"
  | "ftne"
  | "ftnl"
  | "ftnc"
  
  // Ledger
  | "fle"

  // Reporting
  | "fr"

  //settlement
  | "sst"
  | "smt"
  | "sev"
  | "sob"
  | "sde"

  // Infrastructure
  | "faud"
  | "fevt";

const PREFIX_LABELS: Record<FinanceIdPrefix, string> = {
  ft: "finance tenant",
  forg: "finance organization",
  fset: "finance settings",

  ffy: "finance financial year",

  fag: "finance account group",
  fac: "finance account",
  fvt: "finance voucher type",
  fnum: "finance number series",

  fob: "finance opening balance batch",
  fobl: "finance opening balance line",

  fj: "finance journal",

  fv: "finance voucher",

  fp: "finance posting",

  fpl: "finance posting line",

  fpv: "finance payment",

  fpvl: "finance payment line",

  frv: "finance receipt",

  frvl: "finance receipt line",

  fcv: "finance contra voucher",

  sst: "settlement",

  smt: "settlement",

  sev: "settlement",

  sob: "obligation",

  sde: "decision",

  fle: "finance ledger entry",

  fdn: "finance debit note",

  fdnl: "finance debit note line",

  fcn: "finance credit note",

  fcnl: "finance credit note line",

  ftn: "finance tax notes",

  ftne: "finance tax notes etc",

  ftnc: "finance tax notes credit",

  ftnl: "finance tax notes lines",

  fr: "finance report",

  faud: "finance audit",

  fevt: "finance event",
};

export class FinanceId {
  static create(prefix: FinanceIdPrefix): string {
    this.assertPrefix(prefix);

    return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
  }

  static isValid(
    value: unknown,
    prefix?: FinanceIdPrefix,
  ): value is string {
    if (typeof value !== "string") {
      return false;
    }

    const trimmed = value.trim();

    if (prefix) {
      this.assertPrefix(prefix);

      return new RegExp(`^${prefix}_[a-f0-9]{32}$`).test(trimmed);
    }

    const prefixes = Object.keys(PREFIX_LABELS).join("|");

    return new RegExp(`^(?:${prefixes})_[a-f0-9]{32}$`).test(trimmed);
  }

  static assert(
    value: unknown,
    fieldName = "id",
    prefix?: FinanceIdPrefix,
  ): string {
    if (!this.isValid(value, prefix)) {
      const expected = prefix
        ? `${PREFIX_LABELS[prefix]} id with prefix "${prefix}_"`
        : "valid finance id";

      throw new Error(`${fieldName} must be a valid ${expected}.`);
    }

    return value.trim();
  }

  static normalize(value: string): string {
    return value.trim();
  }

  private static assertPrefix(prefix: FinanceIdPrefix): void {
    if (!(prefix in PREFIX_LABELS)) {
      throw new Error(`Unsupported finance id prefix: ${String(prefix)}`);
    }
  }
}