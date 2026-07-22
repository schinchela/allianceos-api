/**
 * AllianceOS Finance
 * Service Sub Types
 *
 * Single source of truth for all statutory service classifications.
 * These values are shared by:
 *
 * - Place of Supply
 * - Rate Determination
 * - Valuation
 * - ITC
 * - Reporting
 * - e-Invoice
 * - e-Way Bill (where applicable)
 * - Direct Tax
 * - Frontend
 */

export const ServiceSubTypes = {

  TELECOM: {
    FIXED_LINE: "FIXED_LINE",
    LANDLINE: "LANDLINE",
    LEASED_CIRCUIT: "LEASED_CIRCUIT",
    INTERNET_LEASED_LINE: "INTERNET_LEASED_LINE",
    BROADBAND: "BROADBAND",
    FIBER: "FIBER",
    MPLS: "MPLS",
    SD_WAN: "SD_WAN",

    POSTPAID: "POSTPAID",

    PREPAID: "PREPAID",
    PREPAID_VOUCHER: "PREPAID_VOUCHER",
    E_RECHARGE: "E_RECHARGE",
    SIM_ACTIVATION: "SIM_ACTIVATION",

    DTH: "DTH",
    CABLE_TV: "CABLE_TV",
    IPTV: "IPTV",

    IOT_SIM: "IOT_SIM",
    M2M: "M2M",

    ROAMING: "ROAMING",
    INTERNATIONAL_CALLING: "INTERNATIONAL_CALLING",

    VALUE_ADDED_SERVICE: "VALUE_ADDED_SERVICE",
  },

  BANKING: {

    SAVINGS: "SAVINGS",
    CURRENT: "CURRENT",

    CASH_CREDIT: "CASH_CREDIT",
    OVERDRAFT: "OVERDRAFT",

    TERM_LOAN: "TERM_LOAN",
    HOME_LOAN: "HOME_LOAN",
    VEHICLE_LOAN: "VEHICLE_LOAN",
    GOLD_LOAN: "GOLD_LOAN",

    CREDIT_CARD: "CREDIT_CARD",
    DEBIT_CARD: "DEBIT_CARD",

    ATM: "ATM",

    NEFT: "NEFT",
    RTGS: "RTGS",
    IMPS: "IMPS",
    UPI: "UPI",

    INTERNET_BANKING: "INTERNET_BANKING",
    MOBILE_BANKING: "MOBILE_BANKING",

    LOCKER: "LOCKER",
    SAFE_CUSTODY: "SAFE_CUSTODY",

    FOREX: "FOREX",

    BROKERAGE: "BROKERAGE",

    MUTUAL_FUND: "MUTUAL_FUND",

    PORTFOLIO_MANAGEMENT: "PORTFOLIO_MANAGEMENT",

    TREASURY: "TREASURY",

    ESCROW: "ESCROW",

    PAYMENT_GATEWAY: "PAYMENT_GATEWAY",

    MERCHANT_BANKING: "MERCHANT_BANKING",

    COLLECTION: "COLLECTION",

    SETTLEMENT: "SETTLEMENT",
  },

  INSURANCE: {

    LIFE: "LIFE",

    HEALTH: "HEALTH",

    MOTOR: "MOTOR",

    FIRE: "FIRE",

    MARINE: "MARINE",

    CROP: "CROP",

    TRAVEL: "TRAVEL",

    LIABILITY: "LIABILITY",

    PROFESSIONAL_INDEMNITY: "PROFESSIONAL_INDEMNITY",

    GROUP: "GROUP",

    CORPORATE: "CORPORATE",

    EMPLOYEE: "EMPLOYEE",

    REINSURANCE: "REINSURANCE",

    CLAIM_PROCESSING: "CLAIM_PROCESSING",

    RENEWAL: "RENEWAL",

    ENDORSEMENT: "ENDORSEMENT",
  },

} as const;

export type TelecomServiceSubType =
  typeof ServiceSubTypes.TELECOM[keyof typeof ServiceSubTypes.TELECOM];

export type BankingServiceSubType =
  typeof ServiceSubTypes.BANKING[keyof typeof ServiceSubTypes.BANKING];

export type InsuranceServiceSubType =
  typeof ServiceSubTypes.INSURANCE[keyof typeof ServiceSubTypes.INSURANCE];