import type {
  IndiaGstRateDeterminationInput,
  IndiaGstRateDeterminationResult,
} from "../types/indiaGstRate.types";

export interface IndiaGstRateDeterminationRequest
  extends IndiaGstRateDeterminationInput {
  requestId?: string;
  sourceModule?:
    | "SALES"
    | "PURCHASE"
    | "INVENTORY"
    | "FINANCE"
    | "OTHER";
  sourceDocumentType?: string;
  sourceDocumentId?: string;
  sourceLineId?: string;
}

export interface IndiaGstRateDeterminationResponse {
  requestId: string | null;
  sourceModule: string | null;
  sourceDocumentType: string | null;
  sourceDocumentId: string | null;
  sourceLineId: string | null;
  determination: IndiaGstRateDeterminationResult;
}

export interface IndiaGstRateDeterminationAdapter {
  determine(
    request:
      IndiaGstRateDeterminationRequest,
  ): Promise<IndiaGstRateDeterminationResponse>;
}
