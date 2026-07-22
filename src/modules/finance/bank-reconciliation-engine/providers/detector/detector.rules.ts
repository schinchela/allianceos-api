export interface IndiaBankDetectionRule {
  bankCode: string;
  countryCode: "IN";
  keywords: string[];
  ifscPrefixes: string[];
  narrationHints: string[];
}

export const indiaBankDetectionRules: IndiaBankDetectionRule[] = [
  {
    bankCode: "UNION_BANK_OF_INDIA",
    countryCode: "IN",
    keywords: ["union bank of india", "union bank", "ubin"],
    ifscPrefixes: ["UBIN"],
    narrationHints: ["UBI", "UNIONBANK", "UNION BANK"],
  },
  {
    bankCode: "HDFC_BANK",
    countryCode: "IN",
    keywords: ["hdfc bank", "hdfc"],
    ifscPrefixes: ["HDFC"],
    narrationHints: ["HDFC"],
  },
  {
    bankCode: "ICICI_BANK",
    countryCode: "IN",
    keywords: ["icici bank", "icici"],
    ifscPrefixes: ["ICIC"],
    narrationHints: ["ICICI"],
  },
  {
    bankCode: "STATE_BANK_OF_INDIA",
    countryCode: "IN",
    keywords: ["state bank of india", "sbi"],
    ifscPrefixes: ["SBIN"],
    narrationHints: ["SBI"],
  },
  {
    bankCode: "AXIS_BANK",
    countryCode: "IN",
    keywords: ["axis bank", "axis"],
    ifscPrefixes: ["UTIB"],
    narrationHints: ["AXIS"],
  },
  {
    bankCode: "KOTAK_MAHINDRA_BANK",
    countryCode: "IN",
    keywords: ["kotak mahindra bank", "kotak bank", "kotak"],
    ifscPrefixes: ["KKBK"],
    narrationHints: ["KOTAK"],
  },
  {
    bankCode: "IDFC_FIRST_BANK",
    countryCode: "IN",
    keywords: ["idfc first bank", "idfc first", "idfc"],
    ifscPrefixes: ["IDFB"],
    narrationHints: ["IDFC"],
  },
  {
    bankCode: "YES_BANK",
    countryCode: "IN",
    keywords: ["yes bank"],
    ifscPrefixes: ["YESB"],
    narrationHints: ["YESBANK", "YES BANK"],
  },
  {
    bankCode: "CANARA_BANK",
    countryCode: "IN",
    keywords: ["canara bank", "canara"],
    ifscPrefixes: ["CNRB"],
    narrationHints: ["CANARA"],
  },
  {
    bankCode: "BANK_OF_BARODA",
    countryCode: "IN",
    keywords: ["bank of baroda", "baroda"],
    ifscPrefixes: ["BARB"],
    narrationHints: ["BOB", "BARODA"],
  },
  {
    bankCode: "PUNJAB_NATIONAL_BANK",
    countryCode: "IN",
    keywords: ["punjab national bank", "pnb"],
    ifscPrefixes: ["PUNB"],
    narrationHints: ["PNB"],
  },
];