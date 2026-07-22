import {
  PostingRepository,
} from "../../../../posting-engine/repositories/posting.repository";

import {
  PostingService,
} from "../../../../posting-engine/services/posting.service";

import type {
  FinancePipelineExecutionContext,
  FinancePipelineExecutionResult,
} from "../../entities";

import type {
  FinancePipelineProvider,
} from "../financePipelineProvider.types";

type OnPostingCreated =
  (postingRequestId: string) => Promise<void>;

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isLineArray(
  value: unknown,
): value is Array<Record<string, unknown>> {
  return Array.isArray(value);
}

function numberValue(
  value: unknown,
): number {
  const result = Number(value ?? 0);

  return Number.isFinite(result)
    ? result
    : 0;
}

function stringValue(
  value: unknown,
  fallback: string,
): string {
  return typeof value === "string" &&
    value.trim().length > 0
    ? value.trim()
    : fallback;
}

function getDirectTaxPostingInstruction(
  directTaxOutput: unknown,
): Record<string, unknown> | null {
  if (!isRecord(directTaxOutput)) {
    return null;
  }

  const determination =
    directTaxOutput.determination;

  if (!isRecord(determination)) {
    return null;
  }

  const metadata =
    determination.metadata;

  if (!isRecord(metadata)) {
    return null;
  }

  const postingInstruction =
    metadata.postingInstruction;

  return isRecord(postingInstruction)
    ? postingInstruction
    : null;
}

function getDirectTaxPayableLine(
  postingInstruction: Record<string, unknown>,
): Record<string, unknown> | null {
  const instruction =
    postingInstruction.instruction;

  if (!isRecord(instruction)) {
    return null;
  }

  const lines =
    instruction.lines;

  if (!Array.isArray(lines)) {
    return null;
  }

  return (
    lines.find((line) => {
      if (!isRecord(line)) {
        return false;
      }

      const metadata =
        line.metadata;

      return (
        isRecord(metadata) &&
        metadata.role === "DIRECT_TAX_PAYABLE"
      );
    }) as Record<string, unknown> | undefined
  ) ?? null;
}

function applyDirectTaxPostingInstruction(
  postingInput: Record<string, unknown>,
  directTaxOutput: unknown,
): Record<string, unknown> {
  const postingInstruction =
    getDirectTaxPostingInstruction(
      directTaxOutput,
    );

  if (!postingInstruction) {
    return postingInput;
  }

  if (
    postingInstruction.generated !== true ||
    postingInstruction.applicable !== true
  ) {
    return postingInput;
  }

  const directTaxPayableLine =
    getDirectTaxPayableLine(
      postingInstruction,
    );

  if (!directTaxPayableLine) {
    return postingInput;
  }

  const taxAmount =
    numberValue(directTaxPayableLine.amount);

  if (taxAmount <= 0) {
    return postingInput;
  }

  const originalLines =
    postingInput.lines;

  if (!isLineArray(originalLines)) {
    return postingInput;
  }

  const creditLines =
    originalLines.filter(
      (line) => numberValue(line.credit) > 0,
    );

  const partyCreditLine =
    creditLines
      .slice()
      .sort(
        (left, right) =>
          numberValue(right.credit) -
          numberValue(left.credit),
      )[0];

  if (!partyCreditLine) {
    return postingInput;
  }

  const adjustedLines =
    originalLines.map((line) => {
      if (line !== partyCreditLine) {
        return line;
      }

      const existingCredit =
        numberValue(line.credit);

      return {
        ...line,
        credit:
          Math.max(
            0,
            existingCredit - taxAmount,
          ),
        lineNarration:
          stringValue(
            line.lineNarration,
            "Party payable",
          ) + " after Direct Tax withholding",
      };
    });

  const maxSequence =
    adjustedLines.reduce(
      (max, line) =>
        Math.max(
          max,
          numberValue(line.sequenceNumber),
        ),
      0,
    );

  adjustedLines.push({
    accountId:
      stringValue(
        directTaxPayableLine.ledgerCode,
        "TDS_PAYABLE",
      ),
    partyId: null,
    debit: 0,
    credit: taxAmount,
    lineNarration:
      stringValue(
        directTaxPayableLine.narration,
        "Direct Tax withholding payable.",
      ),
    sourceLineId: null,
    sequenceNumber:
      maxSequence + 10,
  });

  return {
    ...postingInput,
    lines: adjustedLines,
  };
}

function buildPostingInputWithPipelineContext(
  context: FinancePipelineExecutionContext,
): unknown {
  const postingInput =
    context.pipelinePayloads?.posting;

  if (!isRecord(postingInput)) {
    return postingInput;
  }

  const directTaxOutput =
    context.pipelineResults?.directTax?.output;

  const indirectTaxOutput =
    context.pipelineResults?.indirectTax?.output;

  const postingInputWithDirectTax =
    applyDirectTaxPostingInstruction(
      postingInput,
      directTaxOutput,
    );

  const existingMetadata =
    isRecord(postingInputWithDirectTax.metadata)
      ? postingInputWithDirectTax.metadata
      : {};

  return {
    ...postingInputWithDirectTax,

    metadata: {
      ...existingMetadata,

      framework: {
        eventCode: context.eventCode,
        voucherCode: context.voucherCode,
        sourceModule: context.sourceModule,
        sourceDocumentId:
          context.sourceDocumentId,
        sourceDocumentNumber:
          context.sourceDocumentNumber ?? null,
        sourceDocumentDate:
          context.sourceDocumentDate ?? null,
      },

      directTax: directTaxOutput
        ? {
            determination:
              directTaxOutput.determination ?? null,

            pipelineResult:
              directTaxOutput.directTaxPipelineResult ?? null,

            certificates:
              directTaxOutput.certificates ?? [],

            withholding:
              directTaxOutput.withholding ?? [],

            collection:
              directTaxOutput.collection ?? [],

            challans:
              directTaxOutput.challans ?? [],

            returns:
              directTaxOutput.returns ?? [],

            metadata:
              directTaxOutput.metadata ?? {},
          }
        : null,

      indirectTax: indirectTaxOutput
        ? {
            determination:
              indirectTaxOutput.determination ?? null,

            reporting:
              indirectTaxOutput.reporting ?? null,

            metadata:
              indirectTaxOutput.metadata ?? {},
          }
        : null,
    },
  };
}

export class PostingPipelineProvider
  implements FinancePipelineProvider
{
  readonly pipelineName = "posting" as const;

  supports(): boolean {
    return true;
  }

  async execute(
    context: FinancePipelineExecutionContext,
  ): Promise<FinancePipelineExecutionResult> {
    const db =
      context.metadata?.db as D1Database | undefined;

    if (!db) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: false,
        message:
          "Posting pipeline skipped because database context is missing.",
      };
    }

    const postingInput =
      buildPostingInputWithPipelineContext(
        context,
      );

    if (!postingInput) {
      return {
        pipelineName: this.pipelineName,
        executed: false,
        success: false,
        message:
          "Posting payload missing.",
      };
    }

    const service =
      new PostingService(
        new PostingRepository(db),
      );

    const postingRequest =
      await service.createRequest(
        postingInput as Parameters<
          PostingService["createRequest"]
        >[0],
      );

    const onPostingCreated =
      context.metadata?.onPostingCreated as
        | OnPostingCreated
        | undefined;

    await onPostingCreated?.(
      postingRequest.id,
    );

    await service.validateRequest(
      context.tenantId,
      context.financeTenantId,
      context.organizationId,
      postingRequest.id,
      context.metadata?.userId as string | null ?? null,
    );

    return {
      pipelineName: this.pipelineName,
      executed: true,
      success: true,
      message:
        "Posting pipeline executed.",
      output: {
        postingRequest,
        postingRequestId:
          postingRequest.id,

        directTax:
          context.pipelineResults?.directTax?.output ??
          null,

        indirectTax:
          context.pipelineResults?.indirectTax?.output ??
          null,
      },
    };
  }
}