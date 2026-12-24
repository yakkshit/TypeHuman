import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { checkSource, CheckResult } from "./checker.js";
import { preprocessThSource } from "./preprocessor.js";

export interface CompileResult {
  check: CheckResult;
  jsCode: string;
  tsCode: string;
}

/**
 * Lowers valid `.th` source into executable JavaScript AND clean TypeScript:
 * - Infers `const` vs `let` for bare `x = expr` assignments per scope
 * - Maps `==` / `!=` to strict JS `===` / `!==`
 * - Maps `none` to `null`
 */
const COMPILE_CACHE = new Map<string, CompileResult>();

export function compileSource(fileName: string, sourceText: string): CompileResult {
  const check = checkSource(fileName, sourceText);
  if (!check.ok) {
    return { check, jsCode: "", tsCode: "" };
  }
  const cacheKey = `${fileName}:${check.astHash}`;
  const cached = COMPILE_CACHE.get(cacheKey);
  if (cached) return cached;

  const dir = fs.existsSync(fileName) ? path.dirname(fileName) : undefined;
  const { tsLikeSource } = preprocessThSource(sourceText, dir);
  const sourceFile = ts.createSourceFile(
    fileName,
    tsLikeSource,
    ts.ScriptTarget.ES2022,
    true,
    fileName.endsWith(".thx") ? ts.ScriptKind.TSX : undefined
  );

  // First pass: collect assigned names and reassignment counts per scope block
  const assignedNames = new Map<ts.Node, Map<string, number>>();
  const explicitDecls = new Map<ts.Node, Set<string>>();

  function getScopeNode(node: ts.Node): ts.Node {
    let cur: ts.Node | undefined = node.parent;
    while (cur) {
      if (
        ts.isSourceFile(cur) ||
        ts.isBlock(cur) ||
        ts.isForStatement(cur) ||
        ts.isForOfStatement(cur) ||
        ts.isForInStatement(cur) ||
        ts.isCatchClause(cur) ||
        ts.isFunctionLike(cur)
      ) {
        return cur;
      }
      cur = cur.parent;
    }
    return sourceFile;
  }

  function findDeclaringScope(scope: ts.Node, name: string): ts.Node | undefined {
    let cur: ts.Node | undefined = scope;
    while (cur) {
      const explicit = explicitDecls.get(cur);
      if (explicit && explicit.has(name)) return cur;
      const map = assignedNames.get(cur);
      if (map && map.has(name)) return cur;
      cur = cur.parent;
    }
    return undefined;
  }

  function collectAssignments(node: ts.Node): void {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      const scope = getScopeNode(node);
      let set = explicitDecls.get(scope);
      if (!set) {
        set = new Set<string>();
        explicitDecls.set(scope, set);
      }
      set.add(node.name.text);
    }

    if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      ts.isIdentifier(node.left)
    ) {
      const scope = getScopeNode(node);
      const name = node.left.text;
      const targetScope = findDeclaringScope(scope, name) ?? scope;
      let map = assignedNames.get(targetScope);
      if (!map) {
        map = new Map<string, number>();
        assignedNames.set(targetScope, map);
      }
      map.set(name, (map.get(name) ?? 0) + 1);
    }

    if (ts.isFunctionLike(node)) {
      const set = explicitDecls.get(node) ?? new Set<string>();
      for (const p of node.parameters) {
        if (ts.isIdentifier(p.name)) {
          set.add(p.name.text);
        }
      }
      explicitDecls.set(node, set);
    }

    ts.forEachChild(node, collectAssignments);
  }

  collectAssignments(sourceFile);

  const declaredInScope = new WeakMap<ts.Node, Set<string>>();

  const transformer: ts.TransformerFactory<ts.SourceFile> = (context) => {
    const factory = context.factory;

    const visit: ts.Visitor = (node) => {
      // Rewrite `x = expr` first occurrence in a scope to `const x = expr` or `let x = expr`
      if (
        ts.isExpressionStatement(node) &&
        ts.isBinaryExpression(node.expression) &&
        node.expression.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
        ts.isIdentifier(node.expression.left)
      ) {
        const name = node.expression.left.text;
        const scope = getScopeNode(node);
        let seen = declaredInScope.get(scope);
        if (!seen) {
          seen = new Set<string>();
          declaredInScope.set(scope, seen);
        }

        // Only declare if not explicitly declared (`let`/`const`/param) or already declared in an outer scope
        const isExplicit = Boolean(explicitDecls.get(scope)?.has(name));
        const outerDecl = scope.parent ? findDeclaringScope(scope.parent, name) : undefined;

        if (!seen.has(name) && !isExplicit && !outerDecl) {
          seen.add(name);
          const count = assignedNames.get(scope)?.get(name) ?? 1;
          const flags = count === 1 ? ts.NodeFlags.Const : ts.NodeFlags.Let;
          const right = ts.visitNode(node.expression.right, visit) as ts.Expression;
          return factory.createVariableStatement(
            undefined,
            factory.createVariableDeclarationList(
              [factory.createVariableDeclaration(name, undefined, undefined, right)],
              flags
            )
          );
        }
      }

      // Map `==` -> `===` and `!=` -> `!==`
      if (ts.isBinaryExpression(node)) {
        if (node.operatorToken.kind === ts.SyntaxKind.EqualsEqualsToken) {
          return factory.createBinaryExpression(
            ts.visitNode(node.left, visit) as ts.Expression,
            factory.createToken(ts.SyntaxKind.EqualsEqualsEqualsToken),
            ts.visitNode(node.right, visit) as ts.Expression
          );
        }
        if (node.operatorToken.kind === ts.SyntaxKind.ExclamationEqualsToken) {
          return factory.createBinaryExpression(
            ts.visitNode(node.left, visit) as ts.Expression,
            factory.createToken(ts.SyntaxKind.ExclamationEqualsEqualsToken),
            ts.visitNode(node.right, visit) as ts.Expression
          );
        }
        const opHelper =
          node.operatorToken.kind === ts.SyntaxKind.PlusToken
            ? "__th_add"
            : node.operatorToken.kind === ts.SyntaxKind.MinusToken
              ? "__th_sub"
              : node.operatorToken.kind === ts.SyntaxKind.AsteriskToken
                ? "__th_mul"
                : null;
        if (
          opHelper &&
          !(ts.isNumericLiteral(node.left) && ts.isNumericLiteral(node.right))
        ) {
          return factory.createCallExpression(
            factory.createIdentifier(opHelper),
            undefined,
            [
              ts.visitNode(node.left, visit) as ts.Expression,
              ts.visitNode(node.right, visit) as ts.Expression
            ]
          );
        }
      }

      // Map `none` -> `null`
      if (ts.isIdentifier(node) && node.text === "none") {
        return factory.createNull();
      }

      return ts.visitEachChild(node, visit, context);
    };

    return (sf) => ts.visitNode(sf, visit) as ts.SourceFile;
  };

  const transformed = ts.transform(sourceFile, [transformer]);
  const printer = ts.createPrinter();
  const tsCode = printer.printFile(transformed.transformed[0]);
  transformed.dispose();

  const transpiled = ts.transpileModule(tsCode, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext
    }
  });

  const needsOpHelpers = /\b__th_(add|sub|mul)\(/.test(tsCode);
  const opPrelude = needsOpHelpers
    ? `const __th_add=(a,b)=>Array.isArray(a)&&Array.isArray(b)?(Array.isArray(a[0])?a.map((r,i)=>r.map((v,j)=>v+b[i][j])):a.map((v,i)=>v+b[i])):a+b;\nconst __th_sub=(a,b)=>Array.isArray(a)&&Array.isArray(b)?(Array.isArray(a[0])?a.map((r,i)=>r.map((v,j)=>v-b[i][j])):a.map((v,i)=>v-b[i])):a-b;\nconst __th_mul=(a,b)=>{if(typeof a==="number"&&Array.isArray(b))return Array.isArray(b[0])?b.map(r=>r.map(v=>a*v)):b.map(v=>a*v);if(Array.isArray(a)&&typeof b==="number")return __th_mul(b,a);if(Array.isArray(a)&&Array.isArray(b)){if(Array.isArray(a[0])&&Array.isArray(b[0])){if(a[0].length!==b.length)throw new RangeError("Matrix dimension mismatch: ("+a.length+"x"+a[0].length+") * ("+b.length+"x"+b[0].length+")");return a.map(r=>b[0].map((_,j)=>r.reduce((s,v,k)=>s+v*b[k][j],0)));}if(a.length!==b.length)throw new RangeError("Vector dimension mismatch: "+a.length+" vs "+b.length);return a.reduce((s,v,i)=>s+v*b[i],0);}return a*b;};\n`
    : "";

  const tsOpPrelude = needsOpHelpers
    ? `const __th_add=(a:any,b:any):any=>Array.isArray(a)&&Array.isArray(b)?(Array.isArray(a[0])?a.map((r:any[],i:number)=>r.map((v:number,j:number)=>v+b[i][j])):a.map((v:number,i:number)=>v+b[i])):a+b;\nconst __th_sub=(a:any,b:any):any=>Array.isArray(a)&&Array.isArray(b)?(Array.isArray(a[0])?a.map((r:any[],i:number)=>r.map((v:number,j:number)=>v-b[i][j])):a.map((v:number,i:number)=>v-b[i])):a-b;\nconst __th_mul=(a:any,b:any):any=>{if(typeof a==="number"&&Array.isArray(b))return Array.isArray(b[0])?b.map((r:number[])=>r.map((v:number)=>a*v)):b.map((v:number)=>a*v);if(Array.isArray(a)&&typeof b==="number")return __th_mul(b,a);if(Array.isArray(a)&&Array.isArray(b)){if(Array.isArray(a[0])&&Array.isArray(b[0])){if(a[0].length!==b.length)throw new RangeError("Matrix dimension mismatch");return a.map((r:number[])=>b[0].map((_:number,j:number)=>r.reduce((s:number,v:number,k:number)=>s+v*b[k][j],0)));}if(a.length!==b.length)throw new RangeError("Vector dimension mismatch");return a.reduce((s:number,v:number,i:number)=>s+v*b[i],0);}return a*b;};\n`
    : "";

  const result: CompileResult = {
    check,
    jsCode: `${opPrelude}${transpiled.outputText}`,
    tsCode: `// Generated by TypeHuman (thc) — AST: ${check.astHash.slice(0, 12)}\n${tsOpPrelude}${tsCode}`
  };
  if (COMPILE_CACHE.size >= 64) {
    const oldestKey = COMPILE_CACHE.keys().next().value;
    if (oldestKey !== undefined) COMPILE_CACHE.delete(oldestKey);
  }
  COMPILE_CACHE.set(cacheKey, result);
  return result;
}

/**
 * Emits an importable TypeScript module (exporting top-level functions)
 * for Next.js, React, Vite, and Node.js applications.
 */
export function compileToTypeScriptModule(fileName: string, sourceText: string): CompileResult {
  const res = compileSource(fileName, sourceText);
  if (!res.check.ok) return res;
  const exported = res.tsCode.replace(/^function\s+/gm, "export function ");
  return { ...res, tsCode: exported };
}

/**
 * Emits a Next.js / React Client Component (.tsx) wrapping compiled TypeHuman logic.
 */
export function compileToTsxComponent(fileName: string, sourceText: string): CompileResult {
  const res = compileToTypeScriptModule(fileName, sourceText);
  if (!res.check.ok) return res;
  const baseName = path
    .basename(fileName)
    .replace(/\.thx?$/, "")
    .replace(/[^A-Za-z0-9]+(.)/g, (_m, c: string) => c.toUpperCase())
    .replace(/^[a-z]/, (c) => c.toUpperCase()) || "TypeHumanWidget";
  const tsxCode = `"use client";\n\nimport React from "react";\n\n${res.tsCode}\n\nexport default function ${baseName}() {\n  return (\n    <div className="rounded-xl border p-4 font-mono text-sm">\n      TypeHuman (${baseName}) module ready.\n    </div>\n  );\n}\n`;
  return { ...res, tsCode: tsxCode };
}

/**
 * Emits a Next.js App Router Route Handler (`route.ts`) wrapping compiled TypeHuman logic.
 */
export function compileToNextApiRoute(fileName: string, sourceText: string): CompileResult {
  const res = compileToTypeScriptModule(fileName, sourceText);
  if (!res.check.ok) return res;
  const routeCode = `// Generated by TypeHuman (th build --target=nextjs-api)\n${res.tsCode}\n\nexport async function GET() {\n  return Response.json({ ok: true, runtime: "typehuman" });\n}\n\nexport async function POST(req: Request) {\n  const body = await req.json().catch(() => ({}));\n  return Response.json({ ok: true, input: body });\n}\n`;
  return { ...res, tsCode: routeCode };
}

/**
 * Compiles a `.thx` component file (TypeHuman + JSX) into a React `.tsx` component.
 */
export function compileThxComponent(fileName: string, sourceText: string): CompileResult {
  const res = compileToTypeScriptModule(fileName, sourceText);
  if (!res.check.ok) return res;
  const hasReactImport = /\bimport\s+React\b/.test(res.tsCode);
  const body = res.tsCode.replace(/^export\s+function\s+default\s+/gm, "export default function ");
  const tsxCode = `"use client";\n\n${hasReactImport ? "" : 'import React from "react";\n\n'}${body}\n`;
  return { ...res, tsCode: tsxCode };
}
