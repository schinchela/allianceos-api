export type DecisionGraphNodeType =
  | "START"
  | "QUESTION"
  | "ACTION"
  | "TERMINAL";

export interface DecisionGraphTraceStep {
  step: number;
  nodeCode: string;
  nodeType: DecisionGraphNodeType;
  message: string;
  matchedEdgeCode?: string | null;
  metadata?: Record<string, unknown>;
}

export interface DecisionGraphEdge<TContext> {
  edgeCode: string;
  description: string;
  toNodeCode: string;
  condition: (context: TContext) => boolean;
}

export interface DecisionGraphNode<TContext, TResult> {
  nodeCode: string;
  nodeType: DecisionGraphNodeType;
  description: string;
  edges?: DecisionGraphEdge<TContext>[];
  resolve?: (context: TContext) => TResult;
}

export interface DecisionGraph<TContext, TResult> {
  graphCode: string;
  graphName: string;
  startNodeCode: string;
  nodes: DecisionGraphNode<TContext, TResult>[];
}

export interface DecisionGraphExecutionResult<TResult> {
  result: TResult;
  trace: DecisionGraphTraceStep[];
}