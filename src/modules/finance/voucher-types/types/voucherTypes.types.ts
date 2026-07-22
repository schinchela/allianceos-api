export const VoucherTypeStatus = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  ARCHIVED: "ARCHIVED",
} as const;

export const VoucherDefaultStatus = {
  DRAFT: "DRAFT",
  READY: "READY",
  POSTED: "POSTED",
} as const;

export const VoucherTransactionCategory = {
  JOURNAL: "JOURNAL",
  PAYMENT: "PAYMENT",
  RECEIPT: "RECEIPT",
  CONTRA: "CONTRA",
  SALES: "SALES",
  PURCHASE: "PURCHASE",
  DEBIT_NOTE: "DEBIT_NOTE",
  CREDIT_NOTE: "CREDIT_NOTE",
  OPENING_BALANCE: "OPENING_BALANCE",
  ADJUSTMENT: "ADJUSTMENT",
  BANKING: "BANKING",
  PAYROLL: "PAYROLL",
  INVENTORY: "INVENTORY",
  FIXED_ASSET: "FIXED_ASSET",
} as const;

export const VoucherBusinessProcess = {
  GENERAL: "GENERAL",
  CASH: "CASH",
  BANKING: "BANKING",
  SALES: "SALES",
  PURCHASE: "PURCHASE",
  RECEIVABLES: "RECEIVABLES",
  PAYABLES: "PAYABLES",
  INVENTORY: "INVENTORY",
  MANUFACTURING: "MANUFACTURING",
  PAYROLL: "PAYROLL",
  FIXED_ASSETS: "FIXED_ASSETS",
  GST: "GST",
  TDS: "TDS",
  TCS: "TCS",
  PROJECTS: "PROJECTS",
  MEMBERSHIP: "MEMBERSHIP",
  CRM: "CRM",
  HRM: "HRM",
  POS: "POS",
  CUSTOM: "CUSTOM",
} as const;

export const VoucherOrigin = {
  MANUAL: "MANUAL",
  SYSTEM: "SYSTEM",
  AUTO: "AUTO",
  IMPORTED: "IMPORTED",
} as const;

export const VoucherBehavior = {
  GENERAL: "GENERAL",
  CASH: "CASH",
  BANK: "BANK",
  INVENTORY: "INVENTORY",
  GST: "GST",
  TDS: "TDS",
  PAYROLL: "PAYROLL",
  FIXED_ASSET: "FIXED_ASSET",
  PROJECT: "PROJECT",
  MEMBERSHIP: "MEMBERSHIP",
} as const;

export const PostingDirection = {
  BOTH: "BOTH",
  DEBIT_ONLY: "DEBIT_ONLY",
  CREDIT_ONLY: "CREDIT_ONLY",
} as const;

export const PostingMode = {
  MANUAL: "MANUAL",
  AUTO: "AUTO",
  HYBRID: "HYBRID",
} as const;

export const WorkflowType = {
  NONE: "NONE",
  APPROVAL: "APPROVAL",
  BANK: "BANK",
  PAYROLL: "PAYROLL",
  GST: "GST",
  CUSTOM: "CUSTOM",
} as const;

export const VoucherScope = {
  ORGANIZATION: "ORGANIZATION",
  BRANCH: "BRANCH",
  PROJECT: "PROJECT",
  DEPARTMENT: "DEPARTMENT",
  GLOBAL: "GLOBAL",
} as const;

export type VoucherTypeStatusCode =
  (typeof VoucherTypeStatus)[keyof typeof VoucherTypeStatus];

export type VoucherDefaultStatusCode =
  (typeof VoucherDefaultStatus)[keyof typeof VoucherDefaultStatus];

export type VoucherTransactionCategoryCode =
  (typeof VoucherTransactionCategory)[keyof typeof VoucherTransactionCategory];

export type VoucherBusinessProcessCode =
  (typeof VoucherBusinessProcess)[keyof typeof VoucherBusinessProcess];

export type VoucherOriginCode =
  (typeof VoucherOrigin)[keyof typeof VoucherOrigin];

export type VoucherBehaviorCode =
  (typeof VoucherBehavior)[keyof typeof VoucherBehavior];

export type PostingDirectionCode =
  (typeof PostingDirection)[keyof typeof PostingDirection];

export type PostingModeCode =
  (typeof PostingMode)[keyof typeof PostingMode];

export type WorkflowTypeCode =
  (typeof WorkflowType)[keyof typeof WorkflowType];

export type VoucherScopeCode =
  (typeof VoucherScope)[keyof typeof VoucherScope];

export type VoucherTypeRecord = {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  voucherCode: string;
  voucherName: string;
  shortName: string | null;

  transactionCategory: string;
  businessProcess: string;
  voucherOrigin: string;
  voucherBehavior: string;
  postingDirection: string;
  postingMode: string;
  workflowType: string;
  sourceModule: string;
  voucherScope: string;

  description: string | null;
  notes: string | null;

  isSystem: boolean;
  isActive: boolean;

  allowManualNumbering: boolean;
  autoNumberingEnabled: boolean;
  defaultNumberSeriesId: string | null;

  allowBackDate: boolean;
  backDateLimitDays: number | null;

  allowFutureDate: boolean;
  futureDateLimitDays: number | null;

  approvalRequired: boolean;
  approvalWorkflowCode: string | null;

  reverseAllowed: boolean;
  cancellationAllowed: boolean;
  editAfterPostingAllowed: boolean;
  deleteBeforePostingAllowed: boolean;

  narrationRequired: boolean;
  referenceRequired: boolean;

  chequeDetailsRequired: boolean;
  bankAccountRequired: boolean;

  gstApplicable: boolean;
  tdsApplicable: boolean;
  tcsApplicable: boolean;

  costCentreRequired: boolean;
  projectRequired: boolean;
  departmentRequired: boolean;
  profitCentreRequired: boolean;

  defaultStatus: string;

  postingRuleCode: string | null;
  postingRuleId: string | null;

  printTemplateCode: string | null;
  printTemplateId: string | null;

  sequenceNumber: number;
  color: string | null;
  icon: string | null;

  status: VoucherTypeStatusCode;

  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
};

export type CreateVoucherTypeDto = {
  organizationId: string;

  voucherCode: string;
  voucherName: string;
  shortName?: string | null;

  transactionCategory: VoucherTransactionCategoryCode | string;
  businessProcess: VoucherBusinessProcessCode | string;
  voucherOrigin: VoucherOriginCode | string;

  voucherBehavior?: VoucherBehaviorCode | string;
  postingDirection?: PostingDirectionCode | string;
  postingMode?: PostingModeCode | string;
  workflowType?: WorkflowTypeCode | string;
  sourceModule?: string;
  voucherScope?: VoucherScopeCode | string;

  description?: string | null;
  notes?: string | null;

  isSystem?: boolean;
  isActive?: boolean;

  allowManualNumbering?: boolean;
  autoNumberingEnabled?: boolean;
  defaultNumberSeriesId?: string | null;

  allowBackDate?: boolean;
  backDateLimitDays?: number | null;

  allowFutureDate?: boolean;
  futureDateLimitDays?: number | null;

  approvalRequired?: boolean;
  approvalWorkflowCode?: string | null;

  reverseAllowed?: boolean;
  cancellationAllowed?: boolean;
  editAfterPostingAllowed?: boolean;
  deleteBeforePostingAllowed?: boolean;

  narrationRequired?: boolean;
  referenceRequired?: boolean;

  chequeDetailsRequired?: boolean;
  bankAccountRequired?: boolean;

  gstApplicable?: boolean;
  tdsApplicable?: boolean;
  tcsApplicable?: boolean;

  costCentreRequired?: boolean;
  projectRequired?: boolean;
  departmentRequired?: boolean;
  profitCentreRequired?: boolean;

  defaultStatus?: VoucherDefaultStatusCode | string;

  postingRuleCode?: string | null;
  postingRuleId?: string | null;

  printTemplateCode?: string | null;
  printTemplateId?: string | null;

  sequenceNumber?: number;
  color?: string | null;
  icon?: string | null;

  status?: VoucherTypeStatusCode;
};

export type UpdateVoucherTypeDto = Partial<
  Omit<CreateVoucherTypeDto, "organizationId">
>;