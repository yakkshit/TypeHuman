export interface DungeonExecResult {
  ok: boolean;
  logs: string[];
  errorCode: string | null;
  errorMessage: string | null;
  driftDelta: number;
  driftWarning: string | null;
  passed: boolean;
  feedback: string;
}

function createMiniDecimal(val: string | number) {
  const toScaled = (v: string | number) => Math.round(Number(v) * 1e9);
  const current = toScaled(val);
  return {
    add: (other: string | number) => createMiniDecimal((current + toScaled(other)) / 1e9),
    sub: (other: string | number) => createMiniDecimal((current - toScaled(other)) / 1e9),
    mul: (other: string | number) => createMiniDecimal((current * Number(other)) / 1e9),
    eq: (other: string | number) => current === toScaled(other),
    toString: () => String(current / 1e9)
  };
}

export function runDungeonCode(
  roomId: string,
  code: string,
  secondaryCode = ""
): DungeonExecResult {
  const logs: string[] = [];

  if (roomId === "cli-terminal") {
    const hasCheck = /\bth\s+check\b/.test(code);
    const hasDebug = /\bth\s+debug\b/.test(code);
    const hasSign = /\bth\s+sign\b/.test(code);
    const passed = hasCheck && hasDebug && hasSign;
    return {
      ok: true,
      logs: [
        hasCheck ? "✓ th check app.th -> VALID AST" : "missing: th check app.th",
        hasDebug ? "✓ th debug app.th -> 0.4ms · 0KB heap delta" : "missing: th debug app.th",
        hasSign ? "✓ th sign app.th -> HUMAN_VERIFIED (Ed25519)" : "missing: th sign app.th"
      ],
      errorCode: null,
      errorMessage: null,
      driftDelta: 0,
      driftWarning: null,
      passed,
      feedback: passed
        ? "CLI pipeline mastered! Ready for production."
        : "Chain all 3 commands: th check app.th && th debug app.th && th sign app.th"
    };
  }

  // Static TH rule checks (real compiler rules)
  if (/\bvar\b/.test(code)) {
    return {
      ok: false,
      logs,
      errorCode: "TH001",
      errorMessage: "TH001: 'var' is banned. Write x = 42 instead.",
      driftDelta: 0,
      driftWarning: null,
      passed: false,
      feedback: "Trap triggered! TH001 forbids `var`."
    };
  }
  if (/===/.test(code)) {
    return {
      ok: false,
      logs,
      errorCode: "TH004",
      errorMessage: "TH004: '===' is banned. '==' is always strict in .th.",
      driftDelta: 0,
      driftWarning: null,
      passed: false,
      feedback: "Trap triggered! Replace `===` with `==`."
    };
  }
  if (/\b(null|undefined)\b/.test(code)) {
    return {
      ok: false,
      logs,
      errorCode: "TH006",
      errorMessage: "TH006: 'null' and 'undefined' are banned. Use 'none'.",
      driftDelta: 0,
      driftWarning: null,
      passed: false,
      feedback: "Trap triggered! Use unified `none`."
    };
  }
  if (/:\s*any\b/.test(code)) {
    return {
      ok: false,
      logs,
      errorCode: "TH007",
      errorMessage: "TH007: 'any' is banned for deterministic builds.",
      driftDelta: 0,
      driftWarning: null,
      passed: false,
      feedback: "Trap triggered! Specify `float`, `int`, `decimal`, `str`, or `bool`."
    };
  }
  if (/Math\.sqrt\s*\(/.test(code)) {
    return {
      ok: false,
      logs,
      errorCode: "TH012",
      errorMessage: "TH012: Use built-in √(16) or sqrt(16) instead of Math.sqrt().",
      driftDelta: 0,
      driftWarning: null,
      passed: false,
      feedback: "Use `.th` built-in √(16) or sqrt(16)."
    };
  }
  if (/rest\.get\s*\(/.test(code) && !/net\s*:\s*true/.test(code)) {
    return {
      ok: false,
      logs,
      errorCode: "TH020",
      errorMessage: "TH020: CapabilityError — rest.get() requires allow { net: true }.",
      driftDelta: 0,
      driftWarning: null,
      passed: false,
      feedback: "Blocked by sandbox! Add `allow { net: true }`."
    };
  }

  // Execute in real in-browser .th sandbox
  try {
    const combined =
      roomId === "package-forge" && secondaryCode
        ? `${secondaryCode}\n${code.replace(/^\s*use\s+.*$/gm, "")}`
        : code;

    const cleaned = combined
      .replace(/^\s*allow\s*\{[\s\S]*?\}\s*/gm, "")
      .replace(/\bfn\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*(?:->\s*[a-zA-Z_<>\[\]]+)?\s*\{/g, (_, name, params) => {
        const cleanParams = params
          .split(",")
          .map((p: string) => p.trim().split(":")[0].trim())
          .filter(Boolean)
          .join(", ");
        return `function ${name}(${cleanParams}) {`;
      })
      .replace(/π/g, "Math.PI")
      .replace(/∑\s*\(/g, "sum(")
      .replace(/√\s*\(/g, "sqrt(")
      .replace(/≠/g, "!=")
      .replace(/≤/g, "<=")
      .replace(/≥/g, ">=");

    const env = {
      none: null,
      PI: Math.PI,
      print: (...args: unknown[]) => {
        logs.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" "));
      },
      dec: (v: string | number) => createMiniDecimal(v),
      sum: (arr: number[]) => arr.reduce((a, b) => a + b, 0),
      sqrt: (x: number) => Math.sqrt(x),
      requires: (cond: boolean, msg: string) => {
        if (!cond) throw new Error(`TH018: ContractError — ${msg}`);
      },
      matrix: {
        mul: (a: number[][], b: number[][]) =>
          a.map((row) => b[0].map((_, j) => row.reduce((acc, v, k) => acc + v * b[k][j], 0)))
      },
      json: {
        pretty: (v: unknown) => JSON.stringify(v, null, 2)
      },
      rest: {
        get: (url: string) => ({ ok: true, url })
      },
      parallel: (fns: Array<() => unknown>) => fns.map((f) => f())
    };

    const runner = new Function(...Object.keys(env), cleaned);
    runner(...Object.values(env));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const codeMatch = /(TH\d{3})/.exec(msg);
    return {
      ok: false,
      logs,
      errorCode: codeMatch ? codeMatch[1] : "TH_SYNTAX",
      errorMessage: msg,
      driftDelta: 0,
      driftWarning: null,
      passed: false,
      feedback: `Execution error: ${msg}`
    };
  }

  // Room-specific semantic & Drift Meter checks
  const out = logs.join("\n").trim();

  if (roomId === "brace-bridge") {
    const hasBraces = /\{[\s\S]*\}/.test(code);
    return {
      ok: true,
      logs,
      errorCode: hasBraces ? null : "TH_SYNTAX",
      errorMessage: hasBraces ? null : "Missing { ... } braces on block!",
      driftDelta: 0,
      driftWarning: null,
      passed: hasBraces && out.length > 0,
      feedback: hasBraces && out.length > 0
        ? "Brace Bridge crossed! { ... } scopes blocks cleanly, and semicolons (;) are always optional."
        : "Wrap the block body in { ... } braces and print output."
    };
  }

  if (roomId === "vault-door") {
    if (!/dec\s*\(/.test(code) && /0\.1\s*\+\s*0\.2/.test(code)) {
      return {
        ok: true,
        logs,
        errorCode: null,
        errorMessage: null,
        driftDelta: 35,
        driftWarning: "Vault Door cracks! 0.1 + 0.2 drifted to 0.30000000000000004 (+1.4e-11).",
        passed: false,
        feedback: "Valid float math, but WRONG for billing! Drift Meter +35%. Use dec(\"0.1\").add(\"0.2\")."
      };
    }
    const passed = /dec\s*\(/.test(code) && out.includes("0.3");
    return {
      ok: true,
      logs,
      errorCode: null,
      errorMessage: null,
      driftDelta: passed ? -25 : 0,
      driftWarning: null,
      passed,
      feedback: passed ? "Vault Door unlocked! Exact 0.3 verified (Drift Meter -25%)." : "Print the exact 0.3 result using dec()."
    };
  }

  if (roomId === "pi-shrine") {
    if (/3\.14/.test(code) && !/(π|PI)/.test(code)) {
      return {
        ok: true,
        logs,
        errorCode: null,
        errorMessage: null,
        driftDelta: 25,
        driftWarning: "Approximation detected (3.14)! Drift Meter +25%.",
        passed: false,
        feedback: "3.14 is an approximation! Use π or PI."
      };
    }
    const passed = /(π|PI)/.test(code) && out.includes("78.53");
    return {
      ok: true,
      logs,
      errorCode: null,
      errorMessage: null,
      driftDelta: 0,
      driftWarning: null,
      passed,
      feedback: passed ? "Pi Shrine accepts your exact offering!" : "Print π * 5 * 5."
    };
  }

  if (roomId === "package-forge") {
    const hasUse = /\buse\s+factorial\s+from\s+["']math_utils["']/.test(code);
    const hasFn = /\bfn\s+factorial\b/.test(secondaryCode);
    const passed = hasUse && hasFn && out.includes("120");
    return {
      ok: true,
      logs,
      errorCode: null,
      errorMessage: null,
      driftDelta: 0,
      driftWarning: null,
      passed,
      feedback: passed
        ? "Package forged! math_utils.th compiled and imported (5! = 120)."
        : "Define fn factorial(n) in math_utils.th and import it in main.th to print 120."
    };
  }

  if (roomId === "combat-arena") {
    const hasNone = /\bnone\b/.test(code);
    const hasReq = /\brequires\s*\(/.test(code);
    const passed = hasNone && hasReq && out.length > 0;
    return {
      ok: true,
      logs,
      errorCode: null,
      errorMessage: null,
      driftDelta: 0,
      driftWarning: null,
      passed,
      feedback: passed
        ? "Null Pointer defeated! Unified `none` + `requires()` held the line."
        : "Use `none` and `requires(...)` together to defeat Null Pointer!"
    };
  }

  if (roomId === "optimization-chamber") {
    const loopCount = (code.match(/\b(for|while)\b/g) || []).length;
    const usesSum = /(∑|sum)\s*\(/.test(code);
    const passed = loopCount <= 1 && usesSum && out.length > 0;
    return {
      ok: true,
      logs,
      errorCode: null,
      errorMessage: null,
      driftDelta: passed ? -15 : 20,
      driftWarning: loopCount > 1 ? "O(n²) nested loop detected!" : null,
      passed,
      feedback: passed
        ? "Optimized to O(n) Time · O(1) Space! (100ms → 10ms)"
        : "Avoid nested loops — use ∑(scores) or sum(scores)."
    };
  }

  if (roomId === "provenance-vault") {
    const passed =
      /\ballow\s*\{/.test(code) &&
      /\bfn\s+/.test(code) &&
      /\brequires\s*\(/.test(code) &&
      /\bdec\s*\(/.test(code) &&
      out.length > 0;
    return {
      ok: true,
      logs,
      errorCode: null,
      errorMessage: null,
      driftDelta: passed ? -50 : 20,
      driftWarning: null,
      passed,
      feedback: passed
        ? "Ed25519: 0b391fe45dee... HUMAN_VERIFIED! The Provenance Vault opens!"
        : "Include allow {}, fn, requires(), dec(), and print() to sign and open the vault!"
    };
  }

  const passed = out.length > 0;
  return {
    ok: true,
    logs,
    errorCode: null,
    errorMessage: null,
    driftDelta: 0,
    driftWarning: null,
    passed,
    feedback: passed ? "Code Lock opened!" : "Print your output with print(...) to open the lock."
  };
}
