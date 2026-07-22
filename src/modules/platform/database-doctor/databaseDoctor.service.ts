import { ALL_CANONICAL_TABLES, CanonicalTable } from "./canonicalSchema";

type DoctorMode = "INSPECT" | "REPAIR";

export class DatabaseDoctorService {
  constructor(private db: D1Database) {}

  async run(options: {
    associationId?: string | null;
    databaseName?: string | null;
    scope?: "PLATFORM" | "ASSOCIATION" | "MODULE";
    mode?: DoctorMode;
    startedByUserId?: string | null;
  }) {
    const runId = crypto.randomUUID();
    const mode = options.mode || "INSPECT";

    await this.createRun(runId, options, mode);

    let totalFindings = 0;
    let totalRepairs = 0;
    let totalErrors = 0;

    try {
      for (const table of ALL_CANONICAL_TABLES) {
        const tableExists = await this.tableExists(table.name);

        if (!tableExists) {
          totalFindings++;

          const findingId = await this.recordFinding({
            runId,
            associationId: options.associationId || null,
            severity: "ERROR",
            findingType: "MISSING_TABLE",
            objectType: "TABLE",
            objectName: table.name,
            expectedDefinition: table.createSql,
            actualDefinition: null,
            repairAvailable: true,
            message: `Missing table: ${table.name}`,
          });

          if (mode === "REPAIR") {
            const repaired = await this.applyRepair({
              runId,
              findingId,
              associationId: options.associationId || null,
              repairType: "CREATE_TABLE",
              objectName: table.name,
              sqlStatement: table.createSql,
            });

            if (repaired) totalRepairs++;
            else totalErrors++;
          }

          continue;
        }

        const columnResult = await this.inspectColumns(
          runId,
          table,
          options.associationId || null,
          mode
        );

        totalFindings += columnResult.findings;
        totalRepairs += columnResult.repairs;
        totalErrors += columnResult.errors;

        const indexResult = await this.inspectIndexes(
          runId,
          table,
          options.associationId || null,
          mode
        );

        totalFindings += indexResult.findings;
        totalRepairs += indexResult.repairs;
        totalErrors += indexResult.errors;
      }

      await this.completeRun(runId, {
        status: totalErrors > 0 ? "PARTIAL" : "COMPLETED",
        totalFindings,
        totalRepairs,
        totalErrors,
        summary:
          mode === "REPAIR"
            ? `Repair completed. Findings: ${totalFindings}, repairs: ${totalRepairs}, errors: ${totalErrors}.`
            : `Inspection completed. Findings: ${totalFindings}.`,
      });

      return this.getRun(runId);
    } catch (error: any) {
      await this.completeRun(runId, {
        status: "FAILED",
        totalFindings,
        totalRepairs,
        totalErrors: totalErrors + 1,
        summary: "Database doctor failed.",
        errorMessage: error?.message || String(error),
      });

      return this.getRun(runId);
    }
  }

  async listRuns() {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM database_doctor_runs
        ORDER BY started_at DESC
        LIMIT 50
        `
      )
      .all();

    return result.results || [];
  }

  async getRun(runId: string) {
    const [run, findings, repairs] = await Promise.all([
      this.db
        .prepare(
          `
          SELECT *
          FROM database_doctor_runs
          WHERE id = ?
          `
        )
        .bind(runId)
        .first(),

      this.db
        .prepare(
          `
          SELECT *
          FROM database_doctor_findings
          WHERE run_id = ?
          ORDER BY created_at ASC
          `
        )
        .bind(runId)
        .all(),

      this.db
        .prepare(
          `
          SELECT *
          FROM database_doctor_repairs
          WHERE run_id = ?
          ORDER BY created_at ASC
          `
        )
        .bind(runId)
        .all(),
    ]);

    return {
      run,
      findings: findings.results || [],
      repairs: repairs.results || [],
    };
  }

  private async createRun(
    runId: string,
    options: any,
    mode: DoctorMode
  ) {
    await this.db
      .prepare(
        `
        INSERT INTO database_doctor_runs (
          id,
          association_id,
          database_scope,
          database_name,
          run_type,
          status,
          started_at,
          started_by_user_id,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, 'STARTED', CURRENT_TIMESTAMP, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `
      )
      .bind(
        runId,
        options.associationId || null,
        options.scope || "ASSOCIATION",
        options.databaseName || null,
        mode,
        options.startedByUserId || null
      )
      .run();
  }

  private async completeRun(
    runId: string,
    payload: {
      status: string;
      totalFindings: number;
      totalRepairs: number;
      totalErrors: number;
      summary: string;
      errorMessage?: string | null;
    }
  ) {
    await this.db
      .prepare(
        `
        UPDATE database_doctor_runs
        SET
          status = ?,
          completed_at = CURRENT_TIMESTAMP,
          total_findings = ?,
          total_repairs = ?,
          total_errors = ?,
          summary = ?,
          error_message = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `
      )
      .bind(
        payload.status,
        payload.totalFindings,
        payload.totalRepairs,
        payload.totalErrors,
        payload.summary,
        payload.errorMessage || null,
        runId
      )
      .run();
  }

  private async tableExists(tableName: string) {
    const row = await this.db
      .prepare(
        `
        SELECT name
        FROM sqlite_master
        WHERE type = 'table'
        AND name = ?
        `
      )
      .bind(tableName)
      .first<any>();

    return !!row;
  }

  private async inspectColumns(
    runId: string,
    table: CanonicalTable,
    associationId: string | null,
    mode: DoctorMode
  ) {
    let findings = 0;
    let repairs = 0;
    let errors = 0;

    const existingColumns = await this.getColumns(table.name);

    for (const column of table.columns) {
      if (existingColumns.has(column.name)) continue;

      findings++;

      const sqlStatement = `ALTER TABLE ${table.name} ADD COLUMN ${column.name} ${column.definition}`;

      const findingId = await this.recordFinding({
        runId,
        associationId,
        severity: "WARNING",
        findingType: "MISSING_COLUMN",
        objectType: "COLUMN",
        objectName: column.name,
        parentObjectName: table.name,
        expectedDefinition: column.definition,
        actualDefinition: null,
        repairAvailable: true,
        message: `Missing column ${column.name} on ${table.name}`,
      });

      if (mode === "REPAIR") {
        const repaired = await this.applyRepair({
          runId,
          findingId,
          associationId,
          repairType: "ADD_COLUMN",
          objectName: `${table.name}.${column.name}`,
          sqlStatement,
        });

        if (repaired) repairs++;
        else errors++;
      }
    }

    return { findings, repairs, errors };
  }

  private async inspectIndexes(
    runId: string,
    table: CanonicalTable,
    associationId: string | null,
    mode: DoctorMode
  ) {
    let findings = 0;
    let repairs = 0;
    let errors = 0;

    for (const index of table.indexes || []) {
      const exists = await this.indexExists(index.name);

      if (exists) continue;

      findings++;

      const findingId = await this.recordFinding({
        runId,
        associationId,
        severity: "INFO",
        findingType: "MISSING_INDEX",
        objectType: "INDEX",
        objectName: index.name,
        parentObjectName: index.tableName,
        expectedDefinition: index.sql,
        actualDefinition: null,
        repairAvailable: true,
        message: `Missing index ${index.name}`,
      });

      if (mode === "REPAIR") {
        const repaired = await this.applyRepair({
          runId,
          findingId,
          associationId,
          repairType: "CREATE_INDEX",
          objectName: index.name,
          sqlStatement: index.sql,
        });

        if (repaired) repairs++;
        else errors++;
      }
    }

    return { findings, repairs, errors };
  }

  private async getColumns(tableName: string) {
    const result = await this.db
      .prepare(`PRAGMA table_info(${tableName})`)
      .all<any>();

    const columns = new Set<string>();

    for (const row of result.results || []) {
      columns.add(row.name);
    }

    return columns;
  }

  private async indexExists(indexName: string) {
    const row = await this.db
      .prepare(
        `
        SELECT name
        FROM sqlite_master
        WHERE type = 'index'
        AND name = ?
        `
      )
      .bind(indexName)
      .first<any>();

    return !!row;
  }

  private async recordFinding(input: {
    runId: string;
    associationId: string | null;
    severity: string;
    findingType: string;
    objectType: string;
    objectName: string;
    parentObjectName?: string | null;
    expectedDefinition?: string | null;
    actualDefinition?: string | null;
    repairAvailable: boolean;
    message: string;
  }) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO database_doctor_findings (
          id,
          run_id,
          association_id,
          severity,
          finding_type,
          object_type,
          object_name,
          parent_object_name,
          expected_definition,
          actual_definition,
          repair_available,
          repair_status,
          message,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NOT_ATTEMPTED', ?, CURRENT_TIMESTAMP)
        `
      )
      .bind(
        id,
        input.runId,
        input.associationId,
        input.severity,
        input.findingType,
        input.objectType,
        input.objectName,
        input.parentObjectName || null,
        input.expectedDefinition || null,
        input.actualDefinition || null,
        input.repairAvailable ? 1 : 0,
        input.message
      )
      .run();

    return id;
  }

  private async applyRepair(input: {
    runId: string;
    findingId: string;
    associationId: string | null;
    repairType: string;
    objectName: string;
    sqlStatement: string;
  }) {
    const repairId = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO database_doctor_repairs (
          id,
          run_id,
          finding_id,
          association_id,
          repair_type,
          object_name,
          sql_statement,
          status,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', CURRENT_TIMESTAMP)
        `
      )
      .bind(
        repairId,
        input.runId,
        input.findingId,
        input.associationId,
        input.repairType,
        input.objectName,
        input.sqlStatement
      )
      .run();

    try {
      await this.db.prepare(input.sqlStatement).run();

      await this.db
        .prepare(
          `
          UPDATE database_doctor_repairs
          SET status = 'APPLIED',
              executed_at = CURRENT_TIMESTAMP
          WHERE id = ?
          `
        )
        .bind(repairId)
        .run();

      await this.db
        .prepare(
          `
          UPDATE database_doctor_findings
          SET repair_status = 'REPAIRED'
          WHERE id = ?
          `
        )
        .bind(input.findingId)
        .run();

      return true;
    } catch (error: any) {
      await this.db
        .prepare(
          `
          UPDATE database_doctor_repairs
          SET status = 'FAILED',
              executed_at = CURRENT_TIMESTAMP,
              error_message = ?
          WHERE id = ?
          `
        )
        .bind(error?.message || String(error), repairId)
        .run();

      await this.db
        .prepare(
          `
          UPDATE database_doctor_findings
          SET repair_status = 'FAILED'
          WHERE id = ?
          `
        )
        .bind(input.findingId)
        .run();

      return false;
    }
  }
}