import ts from "typescript";
import { getAdapter } from "./adapters.js";
import { checkSource } from "./checker.js";
import { CapabilityManifest, preprocessThSource } from "./preprocessor.js";

export interface GraphNode {
  id: string;
  kind: "file" | "capability" | "function" | "bridge";
  label: string;
  meta?: Record<string, unknown>;
}

export interface GraphEdge {
  from: string;
  to: string;
  relation: "declares" | "enforces" | "calls";
}

export interface KnowledgeGraph {
  file: string;
  ok: boolean;
  astHash: string;
  capabilities: CapabilityManifest;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

/**
 * Builds a deterministic Code-to-Execution Knowledge Graph for a `.th` file
 * so humans, IDEs, and AI agents can trace functions, bridges, and OS permissions.
 */
export function buildKnowledgeGraph(
  fileName: string,
  sourceText: string
): KnowledgeGraph {
  const check = checkSource(fileName, sourceText);
  const { tsLikeSource } = preprocessThSource(sourceText);
  const sf = ts.createSourceFile(fileName, tsLikeSource, ts.ScriptTarget.ES2022, true);

  const fileId = `file:${fileName}`;
  const nodes: GraphNode[] = [
    { id: fileId, kind: "file", label: fileName, meta: { astHash: check.astHash } },
    {
      id: "cap:manifest",
      kind: "capability",
      label: "allow",
      meta: { ...check.capabilities }
    }
  ];
  const edges: GraphEdge[] = [
    { from: fileId, to: "cap:manifest", relation: "enforces" }
  ];

  const seenBridges = new Set<string>();

  function visit(node: ts.Node, currentFnId: string): void {
    let scopeId = currentFnId;

    if (ts.isFunctionDeclaration(node) && node.name) {
      const fnName = node.name.text;
      scopeId = `fn:${fnName}`;
      const { maxLoopDepth, allocatesCollection } = estimateComplexity(node);
      const timeHint =
        maxLoopDepth === 0
          ? "O(1)"
          : maxLoopDepth === 1
            ? "O(n)"
            : `O(n^${maxLoopDepth})`;
      const spaceHint = allocatesCollection ? "O(n)" : "O(1)";
      nodes.push({
        id: scopeId,
        kind: "function",
        label: fnName,
        meta: {
          params: node.parameters.map((p) => p.name.getText(sf)),
          estimatedTime: timeHint,
          estimatedSpace: spaceHint
        }
      });
      edges.push({ from: fileId, to: scopeId, relation: "declares" });
    }

    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const receiver = node.expression.expression.getText(sf);
      const method = node.expression.name.text;
      if (receiver === "os" || getAdapter(receiver)) {
        const bridgeId = `bridge:${receiver}.${method}`;
        if (!seenBridges.has(bridgeId)) {
          seenBridges.add(bridgeId);
          nodes.push({
            id: bridgeId,
            kind: "bridge",
            label: `${receiver}.${method}`,
            meta: { target: receiver }
          });
        }
        edges.push({ from: scopeId, to: bridgeId, relation: "calls" });
      }
    }

    ts.forEachChild(node, (child) => visit(child, scopeId));
  }

  visit(sf, fileId);

  return {
    file: fileName,
    ok: check.ok,
    astHash: check.astHash,
    capabilities: check.capabilities,
    nodes,
    edges
  };
}

function estimateComplexity(fnNode: ts.FunctionDeclaration): {
  maxLoopDepth: number;
  allocatesCollection: boolean;
} {
  let maxLoopDepth = 0;
  let allocatesCollection = false;

  function walk(n: ts.Node, depth: number): void {
    const isLoop =
      ts.isForStatement(n) ||
      ts.isForOfStatement(n) ||
      ts.isForInStatement(n) ||
      ts.isWhileStatement(n) ||
      ts.isDoStatement(n);
    const nextDepth = isLoop ? depth + 1 : depth;
    if (nextDepth > maxLoopDepth) maxLoopDepth = nextDepth;

    if (ts.isArrayLiteralExpression(n) || ts.isNewExpression(n)) {
      allocatesCollection = true;
    }
    ts.forEachChild(n, (c) => walk(c, nextDepth));
  }

  walk(fnNode, 0);
  return { maxLoopDepth, allocatesCollection };
}
