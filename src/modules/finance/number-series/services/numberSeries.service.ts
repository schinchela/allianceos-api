import { BaseFinanceService } from "../../shared/base/BaseFinanceService";

import type {
  AllocateNumberSeriesDto,
  CreateNumberSeriesDto,
  PreviewNumberSeriesDto,
  UpdateNumberSeriesDto,
} from "../dto/numberSeries.dto";

import { NumberGenerator } from "../../shared/numbering/NumberGenerator";

import type {
  NumberSeriesEntity,
  NumberSeriesStatus,
} from "../entities/numberSeries.entity";

import { NumberSeriesRepository } from "../repository/numberSeries.repository";

interface NumberSeriesContext {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
}

interface NumberSeriesRecordContext
  extends NumberSeriesContext {
  id: string;
}

interface NumberSeriesValidationRecord {
  startingNumber: number;
  currentNumber: number;
  incrementBy: number;
  paddingLength: number;

  prefix: string | null;
  suffix: string | null;
  separator: string;

  resetPolicy:
    NumberSeriesEntity["resetPolicy"];

  financialYearId: string | null;
}

function formatPreviewNumber(
  record: Pick<
    NumberSeriesValidationRecord,
    | "prefix"
    | "suffix"
    | "separator"
    | "currentNumber"
    | "paddingLength"
  >,
): string {
  const paddedNumber = String(
    record.currentNumber,
  ).padStart(
    record.paddingLength,
    "0",
  );

  return [
    record.prefix,
    paddedNumber,
    record.suffix,
  ]
    .filter(
      (
        part,
      ): part is string =>
        typeof part === "string" &&
        part.length > 0,
    )
    .join(record.separator);
}

export class NumberSeriesService extends BaseFinanceService {
  private readonly repository:
    NumberSeriesRepository;

  constructor(db: D1Database) {
    super();

    this.repository =
      new NumberSeriesRepository(db);
  }

  async list(
    context: NumberSeriesContext & {
      status?: string;
    },
  ): Promise<NumberSeriesEntity[]> {
    return this.repository.list(context);
  }

  async get(
    context: NumberSeriesRecordContext,
  ): Promise<NumberSeriesEntity> {
    const item =
      await this.repository.findById(
        context,
      );

    return this.ensureFound(
      item,
      "Number series not found.",
    );
  }

  async preview(
  context: NumberSeriesRecordContext,
): Promise<PreviewNumberSeriesDto> {
  const series =
    await this.get(context);

  const previewNumber =
    NumberGenerator.preview({
      prefix: series.prefix,
      suffix: series.suffix,
      separator: series.separator,

      currentNumber:
        series.currentNumber,

      incrementBy:
        series.incrementBy,

      paddingLength:
        series.paddingLength,
    });

  return {
    seriesCode: series.seriesCode,

    prefix: series.prefix,
    suffix: series.suffix,
    separator: series.separator,

    currentNumber:
      series.currentNumber,

    paddingLength:
      series.paddingLength,

    previewNumber,
  };
}

async allocate(
  params: NumberSeriesRecordContext & {
    userId: string | null;
  },
): Promise<AllocateNumberSeriesDto> {
  const maximumAttempts = 5;

  for (
    let attempt = 1;
    attempt <= maximumAttempts;
    attempt += 1
  ) {
    const series =
      await this.repository.findById({
        tenantId: params.tenantId,

        financeTenantId:
          params.financeTenantId,

        organizationId:
          params.organizationId,

        id: params.id,
      });

    const current = this.ensureFound(
      series,
      "Number series not found.",
    );

    if (current.status !== "ACTIVE") {
      this.conflict(
        "Only an active number series can allocate document numbers.",
      );
    }

    const generated =
      NumberGenerator.next({
        prefix: current.prefix,
        suffix: current.suffix,
        separator: current.separator,

        currentNumber:
          current.currentNumber,

        incrementBy:
          current.incrementBy,

        paddingLength:
          current.paddingLength,
      });

    const now = this.now();

    const advanced =
      await this.repository
        .compareAndSwapCurrentNumber({
          tenantId: params.tenantId,

          financeTenantId:
            params.financeTenantId,

          organizationId:
            params.organizationId,

          id: params.id,

          expectedCurrentNumber:
            current.currentNumber,

          nextNumber:
            generated.nextNumber,

          userId: params.userId,
          now,
        });

    if (advanced) {
      return {
        numberSeriesId: current.id,

        seriesCode:
          current.seriesCode,

        documentType:
          current.documentType,

        generatedNumber:
          generated.value,

        allocatedNumber:
          generated.currentNumber,

        nextNumber:
          generated.nextNumber,

        allocatedAt: now,
      };
    }
  }

  this.conflict(
    "The number series is currently busy. Retry the allocation.",
  );
}


  async allocateDefault(params: NumberSeriesContext & {
    documentType: string;
    financialYearId: string;
    userId: string | null;
  }): Promise<AllocateNumberSeriesDto> {
    const documentType = this.normalizeCode(params.documentType);

    const series =
      await this.repository.findDefaultForDocumentType({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        documentType,
      });

    const current = this.ensureFound(
      series,
      `No default number series is configured for ${documentType}.`,
    );

    if (current.status !== "ACTIVE") {
      this.conflict(
        `The default number series for ${documentType} is not active.`,
      );
    }

    if (
      current.financialYearId &&
      current.financialYearId !== params.financialYearId
    ) {
      this.conflict(
        `The default number series for ${documentType} does not apply to the selected financial year.`,
      );
    }

    return this.allocate({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: current.id,
      userId: params.userId,
    });
  }


  async create(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    dto: CreateNumberSeriesDto;
  }): Promise<NumberSeriesEntity> {
    const seriesCode =
      this.normalizeCode(
        params.dto.seriesCode,
      );

    const documentType =
      this.normalizeCode(
        params.dto.documentType,
      );

    const normalizedDto:
      CreateNumberSeriesDto = {
        ...params.dto,

        seriesCode,
        seriesName:
          params.dto.seriesName.trim(),
        documentType,

        prefix:
          this.optionalString(
            params.dto.prefix,
          ),

        suffix:
          this.optionalString(
            params.dto.suffix,
          ),

        separator:
          params.dto.separator ?? "-",

        startingNumber:
          params.dto.startingNumber ??
          1,

        currentNumber:
          params.dto.currentNumber ??
          params.dto.startingNumber ??
          1,

        incrementBy:
          params.dto.incrementBy ?? 1,

        paddingLength:
          params.dto.paddingLength ?? 6,

        resetPolicy:
          params.dto.resetPolicy ??
          "FINANCIAL_YEAR",

        financialYearId:
          this.optionalString(
            params.dto.financialYearId,
          ),

        allowManualOverride:
          params.dto
            .allowManualOverride ??
          false,

        isDefault:
          params.dto.isDefault ?? false,

        isSystem:
          params.dto.isSystem ?? false,

        status:
          params.dto.status ?? "ACTIVE",

        sequenceNumber:
          params.dto.sequenceNumber ?? 0,
      };

    this.validateMergedRecord({
  startingNumber:
    normalizedDto.startingNumber ?? 1,

  currentNumber:
    normalizedDto.currentNumber ??
    normalizedDto.startingNumber ??
    1,

  incrementBy:
    normalizedDto.incrementBy ?? 1,

  paddingLength:
    normalizedDto.paddingLength ?? 6,

  prefix:
    normalizedDto.prefix ?? null,

  suffix:
    normalizedDto.suffix ?? null,

  separator:
    normalizedDto.separator ?? "-",

  resetPolicy:
    normalizedDto.resetPolicy ??
    "FINANCIAL_YEAR",

  financialYearId:
    normalizedDto.financialYearId ??
    null,
});
    const existingCode =
      await this.repository.findByCode({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          normalizedDto.organizationId,
        seriesCode,
      });

    if (existingCode) {
      this.conflict(
        "Series code already exists.",
      );
    }

    if (normalizedDto.isDefault) {
      const existingDefault =
        await this.repository
          .findDefaultForDocumentType({
            tenantId: params.tenantId,
            financeTenantId:
              params.financeTenantId,
            organizationId:
              normalizedDto.organizationId,
            documentType,
          });

      if (existingDefault) {
        this.conflict(
          "A default number series already exists for this document type.",
        );
      }
    }

    return this.repository.create({
      id: this.createId("fnum"),

      tenantId: params.tenantId,
      financeTenantId:
        params.financeTenantId,
      organizationId:
        normalizedDto.organizationId,

      dto: normalizedDto,

      userId: params.userId,
      now: this.now(),
    });
  }

  async update(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;

    id: string;

    userId: string | null;
    dto: UpdateNumberSeriesDto;
  }): Promise<NumberSeriesEntity> {
    const existing =
      await this.repository.findById({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
      });

    const current = this.ensureFound(
      existing,
      "Number series not found.",
    );

    if (
      current.isSystem &&
      params.dto.isSystem === false
    ) {
      this.conflict(
        "System number series flag cannot be removed.",
      );
    }

    const nextSeriesCode =
      params.dto.seriesCode !==
      undefined
        ? this.normalizeCode(
            params.dto.seriesCode,
          )
        : current.seriesCode;

    const nextSeriesName =
      params.dto.seriesName !==
      undefined
        ? params.dto.seriesName.trim()
        : current.seriesName;

    const nextDocumentType =
      params.dto.documentType !==
      undefined
        ? this.normalizeCode(
            params.dto.documentType,
          )
        : current.documentType;

    const nextRecord:
      NumberSeriesValidationRecord = {
        startingNumber:
          params.dto.startingNumber ??
          current.startingNumber,

        currentNumber:
          params.dto.currentNumber ??
          current.currentNumber,

        incrementBy:
          params.dto.incrementBy ??
          current.incrementBy,

        paddingLength:
          params.dto.paddingLength ??
          current.paddingLength,

        prefix:
          params.dto.prefix !==
          undefined
            ? this.optionalString(
                params.dto.prefix,
              )
            : current.prefix,

        suffix:
          params.dto.suffix !==
          undefined
            ? this.optionalString(
                params.dto.suffix,
              )
            : current.suffix,

        separator:
          params.dto.separator !==
          undefined
            ? params.dto.separator
            : current.separator,

        resetPolicy:
          params.dto.resetPolicy ??
          current.resetPolicy,

        financialYearId:
          params.dto.financialYearId !==
          undefined
            ? this.optionalString(
                params.dto
                  .financialYearId,
              )
            : current.financialYearId,
      };

    this.validateMergedRecord(
      nextRecord,
    );

    const duplicateCode =
      await this.repository.findByCode({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        seriesCode: nextSeriesCode,
        excludeId: params.id,
      });

    if (duplicateCode) {
      this.conflict(
        "Series code already exists.",
      );
    }

    const nextIsDefault =
      params.dto.isDefault ??
      current.isDefault;

    if (nextIsDefault) {
      const existingDefault =
        await this.repository
          .findDefaultForDocumentType({
            tenantId: params.tenantId,
            financeTenantId:
              params.financeTenantId,
            organizationId:
              params.organizationId,
            documentType:
              nextDocumentType,
            excludeId: params.id,
          });

      if (existingDefault) {
        this.conflict(
          "A default number series already exists for this document type.",
        );
      }
    }

    return this.repository.update({
      tenantId: params.tenantId,
      financeTenantId:
        params.financeTenantId,
      organizationId:
        params.organizationId,

      id: params.id,

      dto: {
        ...params.dto,

        seriesCode:
          params.dto.seriesCode !==
          undefined
            ? nextSeriesCode
            : undefined,

        seriesName:
          params.dto.seriesName !==
          undefined
            ? nextSeriesName
            : undefined,

        documentType:
          params.dto.documentType !==
          undefined
            ? nextDocumentType
            : undefined,

        prefix:
          params.dto.prefix !==
          undefined
            ? nextRecord.prefix
            : undefined,

        suffix:
          params.dto.suffix !==
          undefined
            ? nextRecord.suffix
            : undefined,

        separator:
          params.dto.separator !==
          undefined
            ? nextRecord.separator
            : undefined,

        financialYearId:
          params.dto.financialYearId !==
          undefined
            ? nextRecord
                .financialYearId
            : undefined,
      },

      userId: params.userId,
      now: this.now(),
    });
  }

  async activate(
    params: NumberSeriesRecordContext & {
      userId: string | null;
    },
  ): Promise<NumberSeriesEntity> {
    return this.changeStatus({
      ...params,
      status: "ACTIVE",
    });
  }

  async deactivate(
    params: NumberSeriesRecordContext & {
      userId: string | null;
    },
  ): Promise<NumberSeriesEntity> {
    return this.changeStatus({
      ...params,
      status: "INACTIVE",
    });
  }

  async archive(
    params: NumberSeriesRecordContext & {
      userId: string | null;
    },
  ): Promise<NumberSeriesEntity> {
    return this.changeStatus({
      ...params,
      status: "ARCHIVED",
    });
  }

  async delete(
    context: NumberSeriesRecordContext,
  ): Promise<void> {
    const existing =
      await this.repository.findById(
        context,
      );

    const current = this.ensureFound(
      existing,
      "Number series not found.",
    );

    if (current.isSystem) {
      this.conflict(
        "System number series cannot be deleted.",
      );
    }

    await this.repository.delete(
      context,
    );
  }

  private validateMergedRecord(
    record:
      NumberSeriesValidationRecord,
  ): void {
    const errors: Record<
      string,
      string
    > = {};

    if (
      !Number.isInteger(
        record.startingNumber,
      ) ||
      record.startingNumber < 0
    ) {
      errors.startingNumber =
        "Starting Number must be a whole number greater than or equal to zero.";
    }

    if (
      !Number.isInteger(
        record.currentNumber,
      ) ||
      record.currentNumber < 0
    ) {
      errors.currentNumber =
        "Current Number must be a whole number greater than or equal to zero.";
    }

    if (
      record.currentNumber <
      record.startingNumber
    ) {
      errors.currentNumber =
        "Current Number cannot be less than Starting Number.";
    }

    if (
      !Number.isInteger(
        record.incrementBy,
      ) ||
      record.incrementBy < 1
    ) {
      errors.incrementBy =
        "Increment By must be a whole number of at least one.";
    }

    if (
      !Number.isInteger(
        record.paddingLength,
      ) ||
      record.paddingLength < 1 ||
      record.paddingLength > 20
    ) {
      errors.paddingLength =
        "Padding Length must be between 1 and 20.";
    }

    if (
      record.separator.length > 10
    ) {
      errors.separator =
        "Separator cannot exceed 10 characters.";
    }

    if (
      record.prefix &&
      record.prefix.length > 40
    ) {
      errors.prefix =
        "Prefix cannot exceed 40 characters.";
    }

    if (
      record.suffix &&
      record.suffix.length > 40
    ) {
      errors.suffix =
        "Suffix cannot exceed 40 characters.";
    }

    if (
      Object.keys(errors).length > 0
    ) {
      this.validation(
        errors,
        "Invalid Number Series configuration.",
      );
    }
  }

  private async changeStatus(
    params: NumberSeriesRecordContext & {
      status: NumberSeriesStatus;
      userId: string | null;
    },
  ): Promise<NumberSeriesEntity> {
    const existing =
      await this.repository.findById({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        id: params.id,
      });

    const current = this.ensureFound(
      existing,
      "Number series not found.",
    );

    if (
      current.status ===
      params.status
    ) {
      return current;
    }

    return this.repository.setStatus({
      tenantId: params.tenantId,
      financeTenantId:
        params.financeTenantId,
      organizationId:
        params.organizationId,

      id: params.id,
      status: params.status,

      userId: params.userId,
      now: this.now(),
    });
  }
}