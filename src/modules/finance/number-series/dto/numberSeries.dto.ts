import type {
  NumberSeriesResetPolicy,
  NumberSeriesStatus,
} from "../entities/numberSeries.entity";

export interface NumberSeriesDto {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  seriesCode: string;
  seriesName: string;
  documentType: string;

  prefix: string | null;
  suffix: string | null;
  separator: string;

  startingNumber: number;
  currentNumber: number;
  incrementBy: number;
  paddingLength: number;

  resetPolicy: NumberSeriesResetPolicy;
  financialYearId: string | null;

  allowManualOverride: boolean;
  isDefault: boolean;
  isSystem: boolean;

  status: NumberSeriesStatus;
  sequenceNumber: number;

  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface CreateNumberSeriesDto {
  organizationId: string;

  seriesCode: string;
  seriesName: string;
  documentType: string;

  prefix?: string | null;
  suffix?: string | null;
  separator?: string;

  startingNumber?: number;
  currentNumber?: number;
  incrementBy?: number;
  paddingLength?: number;

  resetPolicy?: NumberSeriesResetPolicy;
  financialYearId?: string | null;

  allowManualOverride?: boolean;
  isDefault?: boolean;
  isSystem?: boolean;

  status?: NumberSeriesStatus;
  sequenceNumber?: number;
}

export interface UpdateNumberSeriesDto {
  seriesCode?: string;
  seriesName?: string;
  documentType?: string;

  prefix?: string | null;
  suffix?: string | null;
  separator?: string;

  startingNumber?: number;
  currentNumber?: number;
  incrementBy?: number;
  paddingLength?: number;

  resetPolicy?: NumberSeriesResetPolicy;
  financialYearId?: string | null;

  allowManualOverride?: boolean;
  isDefault?: boolean;
  isSystem?: boolean;

  status?: NumberSeriesStatus;
  sequenceNumber?: number;
}

export interface PreviewNumberSeriesDto {
  seriesCode: string;
  prefix: string | null;
  suffix: string | null;
  separator: string;
  currentNumber: number;
  paddingLength: number;
  previewNumber: string;
}

export interface AllocateNumberSeriesDto {
  numberSeriesId: string;

  seriesCode: string;
  documentType: string;

  generatedNumber: string;

  allocatedNumber: number;
  nextNumber: number;

  allocatedAt: string;
}