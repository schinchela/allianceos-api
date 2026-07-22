import type {
  AdjustObligationInput,
  CancelObligationInput,
  RaiseObligationInput,
  ReopenObligationInput,
} from "../entities";

export interface ObligationAdapter {
  beforeRaise?(
    input: RaiseObligationInput,
  ): Promise<RaiseObligationInput> | RaiseObligationInput;

  afterRaise?(
    obligationId: string,
  ): Promise<void> | void;

  beforeAdjust?(
    input: AdjustObligationInput,
  ): Promise<AdjustObligationInput> | AdjustObligationInput;

  afterAdjust?(
    obligationId: string,
  ): Promise<void> | void;

  beforeCancel?(
    input: CancelObligationInput,
  ): Promise<CancelObligationInput> | CancelObligationInput;

  afterCancel?(
    obligationId: string,
  ): Promise<void> | void;

  beforeReopen?(
    input: ReopenObligationInput,
  ): Promise<ReopenObligationInput> | ReopenObligationInput;

  afterReopen?(
    obligationId: string,
  ): Promise<void> | void;
}

export const defaultObligationAdapter: ObligationAdapter = {};