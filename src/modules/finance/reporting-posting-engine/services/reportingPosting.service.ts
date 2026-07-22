import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";

import {
  ReportingPostingRepository,
} from "../repositories";

import type {
  CreateReportingRowsInput,
  ReportingPostingResult,
} from "../entities";

export class ReportingPostingService {
  private readonly repository: ReportingPostingRepository;

  constructor(db: FinanceD1Database) {
    this.repository = new ReportingPostingRepository(db);
  }

  async post(
    input: CreateReportingRowsInput,
  ): Promise<ReportingPostingResult> {

    const rowsCreated =
      await this.repository.createRows(input);

    return {
      success: true,
      rowsCreated,
    };
  }
}