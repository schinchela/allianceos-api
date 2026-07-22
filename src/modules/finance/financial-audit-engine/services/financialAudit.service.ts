import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";
import type {
  CloseFinancialAuditEngagementInput,
  CreateFinancialAuditEngagementInput,
  FinancialAuditCloseConfig,
  FinancialAuditCloseReadiness,
  FinancialAuditContext,
  FinancialAuditEngagement,
  FinancialAuditEngagementListFilters,
  FinancialAuditEngagementVoucher,
  FinancialAuditEvent,
  FinancialAuditException,
  FinancialAuditSamplingConfig,
  FinancialAuditValidationResult,
  MarkFinancialAuditVoucherAuditedInput,
  RaiseFinancialAuditExceptionInput,
  RespondToFinancialAuditExceptionInput,
  SelectFinancialAuditSamplesInput,
} from "../entities";
import {
  FinancialAuditPopulationRepository,
  FinancialAuditRepository,
  type CreateFinancialAuditEngagementVoucherRecord,
} from "../repository";

function id(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

export class FinancialAuditService {
  private readonly repository: FinancialAuditRepository;
  private readonly populationRepository: FinancialAuditPopulationRepository;

  constructor(db: FinanceD1Database) {
    this.repository = new FinancialAuditRepository(db);
    this.populationRepository = new FinancialAuditPopulationRepository(db);
  }

  async createEngagement(params: {
    context: FinancialAuditContext;
    input: CreateFinancialAuditEngagementInput;
  }): Promise<FinancialAuditEngagement> {
    this.assertCanCreateEngagement(params.context);

    const validation = this.validateCreateEngagement(params.input);

    if (!validation.valid) {
      throw new Error(validation.errors.join(" "));
    }

    const populationCount = await this.populationRepository.countPopulation({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.input.organizationId,
      engagement: {
        financialYearId: params.input.financialYearId,
        populationSource: params.input.populationSource,
        sourceEngine: params.input.sourceEngine ?? null,
        sourceType: params.input.sourceType ?? null,
        fromDate: params.input.fromDate ?? null,
        toDate: params.input.toDate ?? null,
      },
    });

    const requiredSampleCount = this.calculateRequiredSampleCount(
      populationCount,
      params.input.samplingConfig,
    );

    return this.repository.createEngagement({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      userId: params.context.userId,
      input: {
        ...params.input,
        title: params.input.title.trim(),
        description: params.input.description?.trim() || null,
        sourceEngine: params.input.sourceEngine?.trim() || null,
        sourceType: params.input.sourceType?.trim() || null,
        fromDate: params.input.fromDate ?? null,
        toDate: params.input.toDate ?? null,
      },
      totalPopulationCount: populationCount,
      requiredSampleCount,
      now: new Date().toISOString(),
    });
  }

  async listEngagements(params: {
    context: FinancialAuditContext;
    filters: FinancialAuditEngagementListFilters;
  }): Promise<FinancialAuditEngagement[]> {
    this.assertCanViewFinancialAudits(params.context);

    if (!params.filters.organizationId) {
      throw new Error("organizationId is required.");
    }

    return this.repository.listEngagements({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      filters: params.filters,
    });
  }

  async openEngagement(params: {
    context: FinancialAuditContext;
    organizationId: string;
    engagementId: string;
  }): Promise<FinancialAuditEngagement> {
    this.assertCanOpenEngagement(params.context);

    const engagement = await this.loadEngagement({
      context: params.context,
      organizationId: params.organizationId,
      engagementId: params.engagementId,
    });

    if (engagement.status !== "DRAFT" && engagement.status !== "REOPENED") {
      throw new Error("Only draft or reopened audit engagements can be opened.");
    }

    return this.repository.openEngagement({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.organizationId,
      engagement,
      userId: params.context.userId,
      now: new Date().toISOString(),
    });
  }

  async selectSamples(params: {
    context: FinancialAuditContext;
    input: SelectFinancialAuditSamplesInput;
  }): Promise<{
    engagement: FinancialAuditEngagement;
    vouchers: FinancialAuditEngagementVoucher[];
  }> {
    this.assertCanSelectSamples(params.context);

    if (!params.input.organizationId) {
      throw new Error("organizationId is required.");
    }

    if (!params.input.engagementId) {
      throw new Error("engagementId is required.");
    }

    const engagement = await this.loadEngagement({
      context: params.context,
      organizationId: params.input.organizationId,
      engagementId: params.input.engagementId,
    });

    if (
      engagement.status !== "OPEN" &&
      engagement.status !== "IN_PROGRESS" &&
      engagement.status !== "REOPENED"
    ) {
      throw new Error("Samples can be selected only for an open audit engagement.");
    }

    const samplingConfig = this.parseSamplingConfig(
      engagement.samplingConfigJson,
    );

    const population = await this.populationRepository.listPopulation({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.input.organizationId,
      engagement,
      limit: Math.max(engagement.requiredSampleCount * 3, 500),
    });

    const samplePopulation = this.selectPopulationRows({
      population,
      requiredSampleCount: engagement.requiredSampleCount,
      samplingConfig,
      manualVoucherIds: params.input.manualVoucherIds ?? [],
    });

    const now = new Date().toISOString();

    const records: CreateFinancialAuditEngagementVoucherRecord[] =
      samplePopulation.map((row) => ({
        id: id("faevch"),
        tenantId: params.context.tenantId,
        financeTenantId: params.context.financeTenantId,
        organizationId: params.input.organizationId,
        engagementId: engagement.id,
        sourceEngine: row.sourceEngine,
        sourceType: row.sourceType,
        sourceId: row.sourceId,
        voucherNumber: row.voucherNumber,
        voucherDate: row.voucherDate,
        partyId: null,
        accountId: null,
        amount: row.amount,
        currencyCode: null,
        postingRequestId: row.postingRequestId,
        ledgerEntryCount: row.ledgerEntryCount,
        voucherVersionId: row.postingRequestId,
        voucherVersionNumber: row.postingVersion,
        riskLevel: row.riskLevel,
        riskReason: row.riskReason,
        selectedBy: params.context.userId,
        selectedAt: now,
        now,
      }));

    await this.repository.addEngagementVouchers(records);

    await this.repository.refreshEngagementStats({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.input.organizationId,
      engagementId: engagement.id,
      now,
    });

    const updatedEngagement = await this.loadEngagement({
      context: params.context,
      organizationId: params.input.organizationId,
      engagementId: engagement.id,
    });

    const vouchers = await this.repository.listEngagementVouchers({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.input.organizationId,
      engagementId: engagement.id,
    });

    return {
      engagement: updatedEngagement,
      vouchers,
    };
  }

  async listEngagementVouchers(params: {
    context: FinancialAuditContext;
    organizationId: string;
    engagementId: string;
    reviewStatus?: FinancialAuditEngagementVoucher["reviewStatus"] | null;
  }): Promise<FinancialAuditEngagementVoucher[]> {
    this.assertCanViewFinancialAudits(params.context);

    return this.repository.listEngagementVouchers({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.organizationId,
      engagementId: params.engagementId,
      reviewStatus: params.reviewStatus ?? null,
    });
  }

  async markVoucherInReview(params: {
    context: FinancialAuditContext;
    organizationId: string;
    engagementVoucherId: string;
  }): Promise<FinancialAuditEngagementVoucher> {
    this.assertCanMarkVoucherAudited(params.context);

    const voucher = await this.loadEngagementVoucher({
      context: params.context,
      organizationId: params.organizationId,
      engagementVoucherId: params.engagementVoucherId,
    });

    if (voucher.reviewStatus === "AUDITED") {
      throw new Error("Audited vouchers cannot be marked in review.");
    }

    return this.repository.markVoucherInReview({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.organizationId,
      voucher,
      userId: params.context.userId,
      now: new Date().toISOString(),
    });
  }

  async markVoucherAudited(params: {
    context: FinancialAuditContext;
    input: MarkFinancialAuditVoucherAuditedInput;
  }) {
    this.assertCanMarkVoucherAudited(params.context);

    if (!params.input.organizationId) {
      throw new Error("organizationId is required.");
    }

    if (!params.input.engagementVoucherId) {
      throw new Error("engagementVoucherId is required.");
    }

    const voucher = await this.loadEngagementVoucher({
      context: params.context,
      organizationId: params.input.organizationId,
      engagementVoucherId: params.input.engagementVoucherId,
    });

    if (voucher.requiresReReview) {
      throw new Error(
        "Voucher requires re-review because its version changed after selection.",
      );
    }

    if (
      voucher.reviewStatus === "EXCEPTION_RAISED" ||
      voucher.reviewStatus === "CORRECTION_REQUESTED"
    ) {
      throw new Error(
        "Voucher has an open audit issue. Resolve or accept the exception before marking audited.",
      );
    }

    return this.repository.markVoucherAudited({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.input.organizationId,
      voucher,
      reviewNotes: params.input.reviewNotes?.trim() || null,
      tickMarksJson: params.input.tickMarks
        ? JSON.stringify(params.input.tickMarks)
        : null,
      userId: params.context.userId,
      now: new Date().toISOString(),
    });
  }

  async raiseException(params: {
    context: FinancialAuditContext;
    input: RaiseFinancialAuditExceptionInput;
  }): Promise<FinancialAuditException> {
    this.assertCanRaiseException(params.context);

    const validation = this.validateRaiseException(params.input);

    if (!validation.valid) {
      throw new Error(validation.errors.join(" "));
    }

    const voucher = await this.loadEngagementVoucher({
      context: params.context,
      organizationId: params.input.organizationId,
      engagementVoucherId: params.input.engagementVoucherId,
    });

    return this.repository.raiseException({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      userId: params.context.userId,
      voucher,
      input: {
        ...params.input,
        title: params.input.title.trim(),
        description: params.input.description.trim(),
        requestedCorrection:
          params.input.requestedCorrection?.trim() || null,
      },
      now: new Date().toISOString(),
    });
  }

  async respondToException(params: {
    context: FinancialAuditContext;
    input: RespondToFinancialAuditExceptionInput;
  }): Promise<FinancialAuditException> {
    this.assertCanRespondToException(params.context);

    if (!params.input.organizationId) {
      throw new Error("organizationId is required.");
    }

    if (!params.input.exceptionId) {
      throw new Error("exceptionId is required.");
    }

    if (!params.input.managementResponse?.trim()) {
      throw new Error("managementResponse is required.");
    }

    const exception = await this.repository.findExceptionById({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.input.organizationId,
      exceptionId: params.input.exceptionId,
    });

    if (!exception) {
      throw new Error("Audit exception was not found.");
    }

    if (exception.status === "CLOSED" || exception.status === "ACCEPTED") {
      throw new Error("Closed or accepted exceptions cannot be responded to.");
    }

    return this.repository.respondToException({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.input.organizationId,
      exception,
      managementResponse: params.input.managementResponse.trim(),
      userId: params.context.userId,
      now: new Date().toISOString(),
    });
  }

  async getCloseReadiness(params: {
    context: FinancialAuditContext;
    organizationId: string;
    engagementId: string;
  }): Promise<FinancialAuditCloseReadiness> {
    this.assertCanViewFinancialAudits(params.context);

    const engagement = await this.loadEngagement({
      context: params.context,
      organizationId: params.organizationId,
      engagementId: params.engagementId,
    });

    return this.buildCloseReadiness(engagement);
  }

  async closeEngagement(params: {
    context: FinancialAuditContext;
    input: CloseFinancialAuditEngagementInput;
  }): Promise<FinancialAuditEngagement> {
    this.assertCanCloseEngagement(params.context);

    if (!params.input.organizationId) {
      throw new Error("organizationId is required.");
    }

    if (!params.input.engagementId) {
      throw new Error("engagementId is required.");
    }

    if (!params.input.finalOpinion) {
      throw new Error("finalOpinion is required.");
    }

    if (!params.input.finalConclusion?.trim()) {
      throw new Error("finalConclusion is required.");
    }

    const engagement = await this.loadEngagement({
      context: params.context,
      organizationId: params.input.organizationId,
      engagementId: params.input.engagementId,
    });

    if (engagement.status === "CLOSED") {
      throw new Error("Audit engagement is already closed.");
    }

    const readiness = this.buildCloseReadiness(engagement);

    if (!readiness.readyToClose) {
      throw new Error(
        `Audit engagement is not ready to close. ${readiness.reasons.join(" ")}`,
      );
    }

    return this.repository.closeEngagement({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.input.organizationId,
      engagement,
      finalOpinion: params.input.finalOpinion,
      finalConclusion: params.input.finalConclusion.trim(),
      userId: params.context.userId,
      now: new Date().toISOString(),
    });
  }

  async listEvents(params: {
    context: FinancialAuditContext;
    organizationId: string;
    engagementId: string;
  }): Promise<FinancialAuditEvent[]> {
    this.assertCanViewFinancialAudits(params.context);

    return this.repository.listEvents({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.organizationId,
      engagementId: params.engagementId,
    });
  }

  private calculateRequiredSampleCount(
    populationCount: number,
    samplingConfig: FinancialAuditSamplingConfig,
  ): number {
    if (populationCount <= 0) {
      return 0;
    }

    let required = populationCount;

    if (samplingConfig.method === "PERCENTAGE") {
      const percentage = Math.max(
        0,
        Math.min(Number(samplingConfig.samplePercentage || 0), 100),
      );

      required = Math.ceil((populationCount * percentage) / 100);
    }

    if (samplingConfig.method === "FIXED_COUNT") {
      required = Math.max(0, Number(samplingConfig.fixedSampleCount || 0));
    }

    if (samplingConfig.method === "MONETARY_THRESHOLD") {
      required = Math.max(0, Number(samplingConfig.fixedSampleCount || 0));
    }

    if (samplingConfig.method === "RISK_BASED") {
      required = Math.ceil(populationCount * 0.3);
    }

    if (samplingConfig.method === "MANUAL") {
      required = Math.max(
        0,
        Number(
          samplingConfig.fixedSampleCount ||
            samplingConfig.minimumSampleCount ||
            0,
        ),
      );
    }

    if (samplingConfig.minimumSampleCount !== null) {
      required = Math.max(required, Number(samplingConfig.minimumSampleCount));
    }

    return Math.min(required, populationCount);
  }

  private selectPopulationRows(params: {
    population: Array<{
      sourceId: string;
      amount: number;
      riskLevel: string;
      riskReason: string | null;
    }> &
      any[];
    requiredSampleCount: number;
    samplingConfig: FinancialAuditSamplingConfig;
    manualVoucherIds: string[];
  }) {
    const selected = new Map<string, any>();

    for (const row of params.population) {
      if (params.manualVoucherIds.includes(row.sourceId)) {
        selected.set(row.sourceId, row);
      }
    }

    if (params.samplingConfig.includeHighRiskVouchers) {
      for (const row of params.population) {
        if (row.riskLevel === "HIGH" || row.riskLevel === "CRITICAL") {
          selected.set(row.sourceId, row);
        }
      }
    }

    if (params.samplingConfig.method === "MONETARY_THRESHOLD") {
      const threshold = Number(params.samplingConfig.monetaryThreshold || 0);

      for (const row of params.population) {
        if (Math.abs(Number(row.amount || 0)) >= threshold) {
          selected.set(row.sourceId, row);
        }
      }
    }

    for (const row of params.population) {
      if (selected.size >= params.requiredSampleCount) {
        break;
      }

      selected.set(row.sourceId, row);
    }

    return Array.from(selected.values()).slice(0, params.requiredSampleCount);
  }

  private buildCloseReadiness(
    engagement: FinancialAuditEngagement,
  ): FinancialAuditCloseReadiness {
    const reasons: string[] = [];
    const closeConfig = this.parseCloseConfig(engagement.closeConfigJson);

    if (
      closeConfig.requireSampleCompletion &&
      engagement.auditedSampleCount < engagement.requiredSampleCount
    ) {
      reasons.push(
        `Required sample not completed. Required ${engagement.requiredSampleCount}, audited ${engagement.auditedSampleCount}.`,
      );
    }

    if (
      closeConfig.requireAllMaterialExceptionsClosed &&
      engagement.openExceptionCount > 0
    ) {
      reasons.push(
        `${engagement.openExceptionCount} audit exception(s) are still open.`,
      );
    }

    if (
      closeConfig.maximumOpenHighSeverityExceptions !== null &&
      engagement.openExceptionCount >
        closeConfig.maximumOpenHighSeverityExceptions
    ) {
      reasons.push("Open exception count exceeds configured tolerance.");
    }

    return {
      readyToClose: reasons.length === 0,
      reasons,
      totalPopulationCount: engagement.totalPopulationCount,
      requiredSampleCount: engagement.requiredSampleCount,
      selectedSampleCount: engagement.selectedSampleCount,
      auditedSampleCount: engagement.auditedSampleCount,
      exceptionCount: engagement.exceptionCount,
      openExceptionCount: engagement.openExceptionCount,
    };
  }

  private async loadEngagement(params: {
    context: FinancialAuditContext;
    organizationId: string;
    engagementId: string;
  }): Promise<FinancialAuditEngagement> {
    const engagement = await this.repository.findEngagementById({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.organizationId,
      engagementId: params.engagementId,
    });

    if (!engagement) {
      throw new Error("Financial audit engagement was not found.");
    }

    return engagement;
  }

  private async loadEngagementVoucher(params: {
    context: FinancialAuditContext;
    organizationId: string;
    engagementVoucherId: string;
  }): Promise<FinancialAuditEngagementVoucher> {
    const voucher = await this.repository.findEngagementVoucherById({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.organizationId,
      engagementVoucherId: params.engagementVoucherId,
    });

    if (!voucher) {
      throw new Error("Financial audit voucher was not found.");
    }

    return voucher;
  }

  private parseSamplingConfig(json: string): FinancialAuditSamplingConfig {
    return JSON.parse(json) as FinancialAuditSamplingConfig;
  }

  private parseCloseConfig(json: string): FinancialAuditCloseConfig {
    return JSON.parse(json) as FinancialAuditCloseConfig;
  }

  private validateCreateEngagement(
    input: CreateFinancialAuditEngagementInput,
  ): FinancialAuditValidationResult {
    const errors: string[] = [];

    if (!input.organizationId) {
      errors.push("organizationId is required.");
    }

    if (!input.financialYearId) {
      errors.push("financialYearId is required.");
    }

    if (!input.auditType) {
      errors.push("auditType is required.");
    }

    if (!input.title?.trim()) {
      errors.push("title is required.");
    }

    if (!input.populationSource) {
      errors.push("populationSource is required.");
    }

    if (!input.samplingConfig) {
      errors.push("samplingConfig is required.");
    }

    if (!input.closeConfig) {
      errors.push("closeConfig is required.");
    }

    if (input.fromDate && input.toDate && input.fromDate > input.toDate) {
      errors.push("fromDate cannot be after toDate.");
    }

    if (
      input.samplingConfig?.method === "PERCENTAGE" &&
      (input.samplingConfig.samplePercentage === null ||
        input.samplingConfig.samplePercentage === undefined)
    ) {
      errors.push("samplePercentage is required for percentage sampling.");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  private validateRaiseException(
    input: RaiseFinancialAuditExceptionInput,
  ): FinancialAuditValidationResult {
    const errors: string[] = [];

    if (!input.organizationId) {
      errors.push("organizationId is required.");
    }

    if (!input.engagementVoucherId) {
      errors.push("engagementVoucherId is required.");
    }

    if (!input.severity) {
      errors.push("severity is required.");
    }

    if (!input.title?.trim()) {
      errors.push("title is required.");
    }

    if (!input.description?.trim()) {
      errors.push("description is required.");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  private assertCanViewFinancialAudits(context: FinancialAuditContext): void {
    if (!context.userRole) {
      return;
    }

    if (
      ![
        "AUDITOR",
        "AUDIT_MANAGER",
        "AUDIT_PARTNER",
        "ERP_PREPARER",
        "ERP_APPROVER",
        "ADMIN",
      ].includes(context.userRole)
    ) {
      throw new Error("User does not have access to Financial Audit.");
    }
  }

  private assertCanCreateEngagement(context: FinancialAuditContext): void {
    if (!context.userRole) {
      return;
    }

    if (!["AUDIT_MANAGER", "AUDIT_PARTNER", "ADMIN"].includes(context.userRole)) {
      throw new Error("User cannot create financial audit engagements.");
    }
  }

  private assertCanOpenEngagement(context: FinancialAuditContext): void {
    if (!context.userRole) {
      return;
    }

    if (!["AUDIT_MANAGER", "AUDIT_PARTNER", "ADMIN"].includes(context.userRole)) {
      throw new Error("User cannot open financial audit engagements.");
    }
  }

  private assertCanSelectSamples(context: FinancialAuditContext): void {
    if (!context.userRole) {
      return;
    }

    if (!["AUDIT_MANAGER", "AUDIT_PARTNER", "ADMIN"].includes(context.userRole)) {
      throw new Error("User cannot select audit samples.");
    }
  }

  private assertCanMarkVoucherAudited(context: FinancialAuditContext): void {
    if (!context.userRole) {
      return;
    }

    if (!["AUDITOR", "AUDIT_MANAGER", "AUDIT_PARTNER", "ADMIN"].includes(context.userRole)) {
      throw new Error("User cannot mark vouchers audited.");
    }
  }

  private assertCanRaiseException(context: FinancialAuditContext): void {
    if (!context.userRole) {
      return;
    }

    if (!["AUDITOR", "AUDIT_MANAGER", "AUDIT_PARTNER", "ADMIN"].includes(context.userRole)) {
      throw new Error("User cannot raise audit exceptions.");
    }
  }

  private assertCanRespondToException(context: FinancialAuditContext): void {
    if (!context.userRole) {
      return;
    }

    if (!["ERP_PREPARER", "ERP_APPROVER", "ADMIN"].includes(context.userRole)) {
      throw new Error("Auditors cannot respond as management or edit vouchers.");
    }
  }

  private assertCanCloseEngagement(context: FinancialAuditContext): void {
    if (!context.userRole) {
      return;
    }

    if (!["AUDIT_PARTNER", "ADMIN"].includes(context.userRole)) {
      throw new Error("Only audit partner or admin can close audit engagements.");
    }
  }
}