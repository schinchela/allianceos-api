import type {
  DecisionGraph,
  DecisionGraphExecutionResult,
  DecisionGraphNode,
  DecisionGraphTraceStep,
} from "../entities";

export class DecisionGraphService {
  execute<TContext, TResult>(
    graph: DecisionGraph<TContext, TResult>,
    context: TContext,
  ): DecisionGraphExecutionResult<TResult> {
    const nodeMap = new Map<string, DecisionGraphNode<TContext, TResult>>();

    for (const node of graph.nodes) {
      nodeMap.set(node.nodeCode, node);
    }

    let currentNode = nodeMap.get(graph.startNodeCode);

    if (!currentNode) {
      throw new Error(
        `Start node '${graph.startNodeCode}' not found.`,
      );
    }

    const trace: DecisionGraphTraceStep[] = [];
    let step = 1;

    while (true) {
      trace.push({
        step: step++,
        nodeCode: currentNode.nodeCode,
        nodeType: currentNode.nodeType,
        message: currentNode.description,
      });

      if (
        currentNode.nodeType === "ACTION" ||
        currentNode.nodeType === "TERMINAL"
      ) {
        if (!currentNode.resolve) {
          throw new Error(
            `Node '${currentNode.nodeCode}' does not provide a resolver.`,
          );
        }

        return {
          result: currentNode.resolve(context),
          trace,
        };
      }

      const edge = currentNode.edges?.find((e) =>
        e.condition(context),
      );

      if (!edge) {
        throw new Error(
          `No matching edge from node '${currentNode.nodeCode}'.`,
        );
      }

      trace.push({
        step: step++,
        nodeCode: currentNode.nodeCode,
        nodeType: currentNode.nodeType,
        matchedEdgeCode: edge.edgeCode,
        message: edge.description,
      });

      const next = nodeMap.get(edge.toNodeCode);

      if (!next) {
        throw new Error(
          `Node '${edge.toNodeCode}' not found.`,
        );
      }

      currentNode = next;
    }
  }
}