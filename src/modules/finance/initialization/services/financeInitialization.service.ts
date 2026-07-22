import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import type {
  FinanceInitializationResultDto,
  FinanceInitializationStatusDto,
  RunFinanceInitializationDto,
} from "../dto/initialization.dto";
import type { FinanceInitializationRunEntity } from "../entities/initializationRun.entity";
import { FinanceInitializationRepository } from "../repository/financeInitialization.repository";
import type { FinanceSeederContext } from "../seeders/financeSeeder.types";
import { FinanceInitializationCoordinator } from "./FinanceInitializationCoordinator";

export class FinanceInitializationService extends BaseFinanceService {
  private readonly repository: FinanceInitializationRepository;
  private readonly coordinator: FinanceInitializationCoordinator;

  constructor(db: D1Database) {
    super();
    this.repository = new FinanceInitializationRepository(db);
    this.coordinator = new FinanceInitializationCoordinator(db);
  }

  async runInitialization(
    tenantCode: string,
    organizationId: string,
    userId: string | null,
    dto: RunFinanceInitializationDto,
  ): Promise<FinanceInitializationResultDto> {
    const startedAt = this.now();
    const startedTime = Date.now();

    const context = await this.repository.resolveFinanceContext(
      tenantCode,
      organizationId,
    );

    const run = await this.repository.createRun({
      id: this.createId("fevt"),
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      runType: dto.runType,
      userId,
      now: startedAt,
    });

    try {
      const seederContext: FinanceSeederContext = {
        financeTenantId: context.financeTenantId,
        organizationId: context.organizationId,
        tenantCode: this.normalizeTenantCode(tenantCode),
        userId,
        now: startedAt,
        force: dto.force ?? false,
        templateCode: dto.templateCode ?? "DEFAULT",
      };

      const result = await this.coordinator.run(seederContext);

      const completedAt = this.now();

      await this.repository.completeRun({
        runId: run.id,
        userId,
        now: completedAt,
      });

      return {
        success: true,
        chartOfAccounts: result.chartOfAccounts,
        voucherTypes: result.voucherTypes,
        numberSeries: result.numberSeries,
        startedAt,
        completedAt,
        durationMs: Date.now() - startedTime,
      };
    } catch (error) {
      const failedAt = this.now();
      const message =
        error instanceof Error ? error.message : "Initialization failed.";

      await this.repository.failRun({
        runId: run.id,
        errorMessage: message,
        userId,
        now: failedAt,
      });

      throw error;
    }
  }

  async getStatus(
    tenantCode: string,
    organizationId: string,
  ): Promise<FinanceInitializationStatusDto> {
    const context = await this.repository.resolveFinanceContext(
      tenantCode,
      organizationId,
    );

    const [
      accountGroups,
      accounts,
      voucherTypes,
      numberSeries,
      latestRun,
    ] = await Promise.all([
      this.repository.countAccountGroups(
        context.financeTenantId,
        context.organizationId,
      ),
      this.repository.countAccounts(
        context.financeTenantId,
        context.organizationId,
      ),
      this.repository.countVoucherTypes(
        context.financeTenantId,
        context.organizationId,
      ),
      this.repository.countNumberSeries(
        context.financeTenantId,
        context.organizationId,
      ),
      this.repository.findLatestRun(
        context.financeTenantId,
        context.organizationId,
      ),
    ]);

    const chartOfAccountsInitialized = accountGroups > 0 && accounts > 0;
    const voucherTypesInitialized = voucherTypes > 0;
    const numberSeriesInitialized = numberSeries > 0;

    return {
      financeTenantId: context.financeTenantId,
      organizationId: context.organizationId,
      initialized:
        chartOfAccountsInitialized &&
        voucherTypesInitialized &&
        numberSeriesInitialized,
      chartOfAccountsInitialized,
      voucherTypesInitialized,
      numberSeriesInitialized,
      lastRunId: latestRun?.id ?? null,
      lastRunStatus: latestRun?.status ?? null,
      lastRunStartedAt: latestRun?.startedAt ?? null,
      lastRunCompletedAt: latestRun?.completedAt ?? null,
    };
  }

  async listRuns(
    tenantCode: string,
    organizationId: string,
    limit = 20,
  ): Promise<FinanceInitializationRunEntity[]> {
    const context = await this.repository.resolveFinanceContext(
      tenantCode,
      organizationId,
    );

    const safeLimit = Math.max(1, Math.min(limit, 100));

    return this.repository.listRuns(
      context.financeTenantId,
      context.organizationId,
      safeLimit,
    );
  }

  async getRun(runId: string): Promise<FinanceInitializationRunEntity> {
    const run = await this.repository.findRunById(runId);

    return this.ensureFound(run, "Initialization run not found.");
  }
}