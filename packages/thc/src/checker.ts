import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { CapabilityManifest, preprocessThSource } from "./preprocessor.js";

export interface Diagnostic {
  line: number;
  column: number;
  code: string;
  message: string;
}

export interface CheckResult {
  ok: boolean;
  astHash: string;
  diagnostics: Diagnostic[];
  functions: string[];
  capabilities: CapabilityManifest;
}

const BANNED_KEYWORDS: Record<number, { code: string; message: string }> = {
  [ts.SyntaxKind.VarKeyword]: {
    code: "TH001",
    message: "Avoid 'var'. In TypeHuman (.th), assign variables directly (e.g., x = 10)."
  },
  [ts.SyntaxKind.LetKeyword]: {
    code: "TH002",
    message: "Avoid 'let'. In TypeHuman (.th), assign variables directly (e.g., x = 10)."
  },
  [ts.SyntaxKind.ConstKeyword]: {
    code: "TH003",
    message: "Avoid 'const'. The compiler infers immutability automatically."
  },
  [ts.SyntaxKind.EqualsEqualsEqualsToken]: {
    code: "TH004",
    message: "Use '==' instead of '==='. Equality in .th is always strict."
  },
  [ts.SyntaxKind.ExclamationEqualsEqualsToken]: {
    code: "TH005",
    message: "Use '!=' instead of '!=='. Inequality in .th is always strict."
  },
  [ts.SyntaxKind.NullKeyword]: {
    code: "TH006",
    message: "Use 'none' instead of 'null'."
  },
  [ts.SyntaxKind.AnyKeyword]: {
    code: "TH007",
    message: "'any' is forbidden in .th to guarantee deterministic compilation."
  }
};

/**
 * Deterministically parses and validates a `.th` source string against
 * TypeHuman's Phase 1 language rules and computes a normalized AST hash.
 */
export function checkSource(fileName: string, sourceText: string): CheckResult {
  const dir = fs.existsSync(fileName) ? path.dirname(fileName) : undefined;
  const { tsLikeSource, capabilities } = preprocessThSource(sourceText, dir);
  const sourceFile = ts.createSourceFile(
    fileName,
    tsLikeSource,
    ts.ScriptTarget.ES2022,
    true
  );

  const diagnostics: Diagnostic[] = [];
  const functions: string[] = [];
  const normalizedTokens: string[] = [];

  // Friendly beginner hint if Python `def name():` is used instead of `fn name() {`
  const pyDefMatch = /^\s*def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*:/m.exec(sourceText);
  if (pyDefMatch) {
    const lineIdx = sourceText.slice(0, pyDefMatch.index).split("\n").length;
    diagnostics.push({
      line: lineIdx,
      column: 1,
      code: "TH023",
      message: `Python-style 'def ${pyDefMatch[1]}(...):' is not used in .th. Did you mean: fn ${pyDefMatch[1]}(${pyDefMatch[2]}) { ... }?`
    });
  }

  function visit(node: ts.Node): void {
    normalizedTokens.push(ts.SyntaxKind[node.kind]);

    if (ts.isOmittedExpression(node)) {
      const { line, character } = sourceFile.getLineAndCharacterOfPosition(
        node.getStart(sourceFile)
      );
      diagnostics.push({
        line: line + 1,
        column: character + 1,
        code: "TH008",
        message: "Empty array element (e.g. [, 2]). Remove the stray comma or provide a value."
      });
    }

    if (ts.isVariableDeclarationList(node)) {
      const { line, character } = sourceFile.getLineAndCharacterOfPosition(
        node.getStart(sourceFile)
      );
      if (
        !(node.flags & ts.NodeFlags.Const) &&
        !(node.flags & ts.NodeFlags.Let)
      ) {
        diagnostics.push({
          line: line + 1,
          column: character + 1,
          code: "TH001",
          message: "Avoid 'var'. Use direct assignment (x = 10) or let/const."
        });
      }
    }

    const banned = BANNED_KEYWORDS[node.kind];
    if (banned) {
      const { line, character } = sourceFile.getLineAndCharacterOfPosition(
        node.getStart(sourceFile)
      );
      diagnostics.push({
        line: line + 1,
        column: character + 1,
        code: banned.code,
        message: banned.message
      });
    }

    if (
      ts.isNumericLiteral(node) ||
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isRegularExpressionLiteral(node)
    ) {
      normalizedTokens.push(`lit:${node.text}`);
    }

    if (ts.isIdentifier(node)) {
      normalizedTokens.push(`id:${node.text}`);
      if (node.text === "undefined") {
        const { line, character } = sourceFile.getLineAndCharacterOfPosition(
          node.getStart(sourceFile)
        );
        diagnostics.push({
          line: line + 1,
          column: character + 1,
          code: "TH008",
          message: "Use 'none' instead of 'undefined'."
        });
      }
    }

    if (ts.isFunctionDeclaration(node) && node.name) {
      functions.push(node.name.text);
    }

    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "needs"
    ) {
      for (const arg of node.arguments) {
        if (ts.isStringLiteral(arg)) {
          const cap = arg.text;
          const { line, character } = sourceFile.getLineAndCharacterOfPosition(
            arg.getStart(sourceFile)
          );
          if (cap !== "fs" && cap !== "net" && cap !== "exec") {
            diagnostics.push({
              line: line + 1,
              column: character + 1,
              code: "TH021",
              message: `Unknown capability "${cap}" in needs(). Expected "fs", "net", or "exec".`
            });
          } else if (!capabilities[cap]) {
            diagnostics.push({
              line: line + 1,
              column: character + 1,
              code: "TH020",
              message: `needs("${cap}") requires allow { ${cap}: true } in the file's capability manifest.`
            });
          }
        }
      }
    }

    // Detect Read-After-Write / Write-After-Write hazards inside `parallel([...])`
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "parallel" &&
      node.arguments.length === 1 &&
      ts.isArrayLiteralExpression(node.arguments[0])
    ) {
      const branchWrites = new Map<string, number>();
      const tasks = node.arguments[0].elements;
      tasks.forEach((task, idx) => {
        const reads = new Set<string>();
        const writes = new Set<string>();
        const scanTask = (n: ts.Node) => {
          if (
            ts.isBinaryExpression(n) &&
            n.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
            ts.isIdentifier(n.left)
          ) {
            writes.add(n.left.text);
            ts.forEachChild(n.right, scanTask);
            return;
          }
          if (ts.isIdentifier(n)) reads.add(n.text);
          ts.forEachChild(n, scanTask);
        };
        scanTask(task);
        for (const r of reads) {
          const writerIdx = branchWrites.get(r);
          if (writerIdx !== undefined && writerIdx !== idx) {
            const { line, character } = sourceFile.getLineAndCharacterOfPosition(task.getStart(sourceFile));
            diagnostics.push({
              line: line + 1,
              column: character + 1,
              code: "TH022",
              message: `Data-race hazard in parallel(): branch ${idx + 1} reads "${r}" written by branch ${writerIdx + 1}. Run dependent steps sequentially.`
            });
          }
        }
        for (const w of writes) {
          if (branchWrites.has(w)) {
            const { line, character } = sourceFile.getLineAndCharacterOfPosition(task.getStart(sourceFile));
            diagnostics.push({
              line: line + 1,
              column: character + 1,
              code: "TH022",
              message: `Write-Write conflict in parallel(): multiple branches write "${w}".`
            });
          }
          branchWrites.set(w, idx);
        }
      });
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);

  const capToken = `cap:${JSON.stringify(capabilities)}`;
  const astHash = crypto
    .createHash("sha256")
    .update(`${capToken}|${normalizedTokens.join("|")}`)
    .digest("hex");

  return {
    ok: diagnostics.length === 0,
    astHash,
    diagnostics,
    functions,
    capabilities
  };
}
