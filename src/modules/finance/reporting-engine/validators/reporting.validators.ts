export function validateReportFilters(query: {
  organizationId?: string;
  financialYearId?: string;
  fromDate?: string;
  toDate?: string;
  accountId?: string;
  partyId?: string;
}) {
  if (!query.organizationId || query.organizationId.trim().length === 0) {
    throw new Error("organizationId is required.");
  }

  return {
    organizationId: query.organizationId.trim(),
    financialYearId: query.financialYearId || null,
    fromDate: query.fromDate || null,
    toDate: query.toDate || null,
    accountId: query.accountId || null,
    partyId: query.partyId || null,
  };
}