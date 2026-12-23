const vscode = require("vscode");
const { execFile } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const TH_SUGGESTIONS = [
  {
    label: "allow",
    detail: "Security Manifest · O(1) compile-time check",
    doc: "Declare explicit OS permissions (`fs`, `net`, `exec`). Default is all disabled.",
    snippet: "allow { fs: false, net: false }"
  },
  {
    label: "fn",
    detail: "Function · O(1) call overhead",
    doc: "Define a typed function (`int`, `float`, `decimal`, `str`, `bool`).",
    snippet: "fn ${1:name}(${2:x}: float) -> float {\n\treturn ${2:x}\n}"
  },
  {
    label: "dec",
    detail: "Exact Base-10 Decimal · Time: O(d), Space: O(d) digits",
    doc: "Exact decimal math (0.1 + 0.2 == 0.3). Use for billing, counting, and exact logic.",
    snippet: "dec(\"${1:0.1}\")"
  },
  {
    label: "print",
    detail: "Output · Time: O(n) message length",
    doc: "Print values cleanly to stdout.",
    snippet: "print(${1:value})"
  },
  {
    label: "py.run",
    detail: "Python ML Bridge · Time: IPC + Python, Space: O(n) payload",
    doc: "Execute Python code with structured JSON/Arrow data exchange.",
    snippet: "py.run(\"return ${1:data}\", ${2:{}})"
  },
  {
    label: "rust.run",
    detail: "Native Rust Bridge · Time: O(1) cached binary, near-zero overhead",
    doc: "Compile (cached by SHA-256) and run high-speed native Rust code.",
    snippet: "rust.run(\"println!(\\\"${1:hello}\\\");\")"
  },
  {
    label: "os.readText",
    detail: "Sandboxed File Read · Time: O(n) file size · Requires allow { fs }",
    doc: "Read a UTF-8 file inside the permitted `allow { fs }` directory.",
    snippet: "os.readText(\"${1:path}\")"
  },
  {
    label: "∑ (sigma / sum)",
    filterText: "sigma sum ∑",
    detail: "Summation · Time: O(n), Space: O(1)",
    doc: "Sum all elements in an array: `∑([1, 2, 3])` (alias: `sum`).",
    snippet: "∑(${1:[1, 2, 3]})"
  },
  {
    label: "∫ (integral / integrate)",
    filterText: "integral integrate int ∫",
    detail: "Definite Integral (Simpson) · Time: O(1000), Space: O(1)",
    doc: "Numeric integral from a to b: `∫((x) => x * x, 0, 3)` (alias: `integrate`).",
    snippet: "∫((x: float) => ${1:x * x}, ${2:0}, ${3:1})"
  },
  {
    label: "∂ (derivative / deriv)",
    filterText: "derivative deriv partial ∂",
    detail: "Derivative · Time: O(1), Space: O(1)",
    doc: "Numeric derivative at x: `∂((x) => x * x, 3)` (alias: `deriv`).",
    snippet: "∂((x: float) => ${1:x * x}, ${2:1})"
  },
  {
    label: "√ (sqrt)",
    filterText: "sqrt root √",
    detail: "Square Root · Time: O(1), Space: O(1)",
    doc: "Square root with negative-input guard: `√(16)` (alias: `sqrt`).",
    snippet: "√(${1:16})"
  },
  {
    label: "dot (vector dot product)",
    filterText: "dot vector",
    detail: "Vector Dot Product · Time: O(n), Space: O(1)",
    doc: "Dot product with dimension check: `dot([1, 2], [3, 4])`.",
    snippet: "dot(${1:[1, 2]}, ${2:[3, 4]})"
  },
  {
    label: "matrix.mul (multiply matrices)",
    filterText: "matrix matmul multiply",
    detail: "Matrix Multiplication · Time: O(n³), Space: O(n²)",
    doc: "Multiply two 2D matrices with dimension check: `matrix.mul([[1, 2], [3, 4]], [[5, 6], [7, 8]])`.",
    snippet: "matrix.mul(${1:[[1, 2], [3, 4]]}, ${2:[[5, 6], [7, 8]]})"
  },
  {
    label: "input (terminal input)",
    filterText: "input stdin prompt",
    detail: "Terminal Input · Reads one line from stdin",
    doc: "Prompt the user in Terminal and return their input string: `name = input(\"Name: \")`.",
    snippet: "input(\"${1:Enter value: }\")"
  },
  {
    label: "π (PI)",
    filterText: "pi π",
    detail: "Constant 3.14159... · Time: O(1)",
    doc: "Mathematical constant π (alias: `PI`).",
    snippet: "π"
  },
  {
    label: "trap.canary (AI honeypot)",
    filterText: "trap canary honeypot",
    detail: "Decoy Canary Token · Time: O(1)",
    doc: "Generate a decoy key that triggers RED_FLAG if scraped by an AI/bot.",
    snippet: "trap.canary(\"th_canary\")"
  },
  {
    label: "trap.challenge (Math Tarpit)",
    filterText: "trap challenge tarpit pow",
    detail: "Proof-of-Work Math Challenge · Verify: O(1)",
    doc: "Create a SHA-256 math puzzle to slow down flagged scrapers.",
    snippet: "trap.challenge(4)"
  }
];

function activate(context) {
  const provider = vscode.languages.registerCompletionItemProvider("typehuman", {
    provideCompletionItems() {
      return TH_SUGGESTIONS.map((item) => {
        const completion = new vscode.CompletionItem(
          item.label,
          vscode.CompletionItemKind.Function
        );
        if (item.filterText) completion.filterText = item.filterText;
        completion.detail = item.detail;
        completion.documentation = new vscode.MarkdownString(item.doc);
        completion.insertText = new vscode.SnippetString(item.snippet);
        return completion;
      });
    }
  });

  const diagnostics = vscode.languages.createDiagnosticCollection("typehuman");
  let debounceTimer = null;

  function checkViaTempOrFile(doc, callback) {
    const filePath = doc.isDirty || doc.isUntitled
      ? path.join(os.tmpdir(), `th-live-${Date.now()}.th`)
      : doc.fileName;
    const cleanup = doc.isDirty || doc.isUntitled;
    if (cleanup) {
      try {
        fs.writeFileSync(filePath, doc.getText(), "utf8");
      } catch {
        return;
      }
    }
    execFile("th", ["check", "--json", filePath], (_err, stdout) => {
      if (cleanup) {
        try { fs.unlinkSync(filePath); } catch {}
      }
      callback(stdout);
    });
  }

  function refreshDiagnostics(doc) {
    if (doc.languageId !== "typehuman") return;
    checkViaTempOrFile(doc, (stdout) => {
      const raw = stdout && stdout.trim();
      if (!raw) {
        diagnostics.delete(doc.uri);
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        const items = (parsed.diagnostics || []).map((d) => {
          const line = Math.max(0, (d.line || 1) - 1);
          const col = Math.max(0, (d.column || 1) - 1);
          const range = new vscode.Range(line, col, line, col + 10);
          return new vscode.Diagnostic(
            range,
            `[${d.code}] ${d.message}`,
            vscode.DiagnosticSeverity.Error
          );
        });
        diagnostics.set(doc.uri, items);
      } catch {
        diagnostics.delete(doc.uri);
      }
    });
  }

  const hoverProvider = vscode.languages.registerHoverProvider("typehuman", {
    provideHover(doc, position) {
      const wordRange = doc.getWordRangeAtPosition(position);
      if (!wordRange) return null;
      const word = doc.getText(wordRange);
      return new Promise((resolve) => {
        execFile("th", ["graph", doc.fileName], (err, stdout) => {
          if (err || !stdout) {
            resolve(null);
            return;
          }
          try {
            const graph = JSON.parse(stdout);
            const matched = (graph.nodes || []).find((n) => n.label === word || n.id.endsWith(`:${word}`));
            const caps = graph.capabilities || { fs: false, net: false, exec: false };
            const md = new vscode.MarkdownString();
            if (matched) {
              md.appendMarkdown(`**TypeHuman Knowledge Graph — \`${matched.label}\`** (${matched.kind})\n\n`);
              if (matched.meta) {
                md.appendMarkdown(`- Time: \`${matched.meta.estimatedTime || "O(1)"}\` · Space: \`${matched.meta.estimatedSpace || "O(1)"}\`\n`);
              }
            } else {
              md.appendMarkdown(`**TypeHuman (\`.th\`) — \`${word}\`**\n\n`);
            }
            md.appendMarkdown(`- Sandbox: \`fs=${JSON.stringify(caps.fs)}, net=${caps.net}, exec=${caps.exec}\`\n`);
            md.appendMarkdown(`- Connected nodes: \`${(graph.nodes || []).length}\` · Edges: \`${(graph.edges || []).length}\``);
            resolve(new vscode.Hover(md, wordRange));
          } catch {
            resolve(null);
          }
        });
      });
    }
  });

  function getOrCreateTerminal() {
    const existing = vscode.window.terminals.find((t) => t.name === "TypeHuman");
    if (existing) return existing;
    return vscode.window.createTerminal("TypeHuman");
  }

  function runInTerminal(subcommandWithArgs) {
    const term = getOrCreateTerminal();
    term.show(true);
    // Uses `th` if installed globally, otherwise falls back to `npx --yes typehuman`
    term.sendText(
      `if command -v th >/dev/null 2>&1; then th ${subcommandWithArgs}; else npx --yes typehuman ${subcommandWithArgs}; fi`
    );
  }

  const runCmd = vscode.commands.registerCommand("typehuman.runFile", async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showWarningMessage("Open a .th file to run.");
      return;
    }
    if (editor.document.isDirty) await editor.document.save();
    runInTerminal(`"${editor.document.fileName}"`);
  });

  const checkCmd = vscode.commands.registerCommand("typehuman.checkFile", async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;
    if (editor.document.isDirty) await editor.document.save();
    runInTerminal(`explain "${editor.document.fileName}"`);
  });

  const ideCmd = vscode.commands.registerCommand("typehuman.openIde", () => {
    runInTerminal("ide");
  });

  const bridgeDecorationType = vscode.window.createTextEditorDecorationType({
    after: {
      margin: "0 0 0 12px",
      color: new vscode.ThemeColor("editorCodeLens.foreground")
    }
  });

  const BRIDGE_BADGES = [
    [/\bpy\.(run|require)\b/, "🐍 Python"],
    [/\brust\.run\b/, "🦀 Rust"],
    [/\bgo\.run\b/, "🐹 Go"],
    [/\bcpp\.run\b/, "⚡ C++20"],
    [/\bc\.run\b/, "⚡ C"],
    [/\bphp\.run\b/, "🐘 PHP"],
    [/\br\.run\b/, "📊 R"],
    [/\bdotnet\.run\b/, "💎 .NET"]
  ];

  function updateBridgeDecorations(editor) {
    if (!editor || editor.document.languageId !== "typehuman") return;
    const decorations = [];
    for (let i = 0; i < editor.document.lineCount; i++) {
      const line = editor.document.lineAt(i);
      for (const [regex, badge] of BRIDGE_BADGES) {
        if (regex.test(line.text)) {
          decorations.push({
            range: new vscode.Range(i, line.text.length, i, line.text.length),
            renderOptions: { after: { contentText: `  ${badge}` } }
          });
          break;
        }
      }
    }
    editor.setDecorations(bridgeDecorationType, decorations);
  }

  if (vscode.window.activeTextEditor) {
    updateBridgeDecorations(vscode.window.activeTextEditor);
  }

  // Non-blocking release update check (notifies when a newer CLI / .dmg / extension is out)
  try {
    const https = require("node:https");
    const extVersion = context.extension?.packageJSON?.version || "0.6.6";
    const req = https.get("https://registry.npmjs.org/typehuman/latest", { timeout: 3000 }, (res) => {
      let body = "";
      res.on("data", (c) => { body += c; });
      res.on("end", () => {
        try {
          const parsed = JSON.parse(body);
          if (parsed.version && parsed.version !== extVersion) {
            vscode.window
              .showInformationMessage(
                `TypeHuman v${parsed.version} is available (installed: v${extVersion}).`,
                "Update CLI",
                "Download .dmg"
              )
              .then((choice) => {
                if (choice === "Update CLI") runInTerminal("update");
                if (choice === "Download .dmg") {
                  vscode.env.openExternal(
                    vscode.Uri.parse("https://github.com/yakkshit/TypeHuman/releases/latest")
                  );
                }
              });
          }
        } catch {
          // ignore parse errors
        }
      });
    });
    req.on("error", () => {});
  } catch {
    // ignore offline errors
  }

  context.subscriptions.push(
    provider,
    hoverProvider,
    diagnostics,
    bridgeDecorationType,
    runCmd,
    checkCmd,
    ideCmd,
    vscode.window.onDidChangeActiveTextEditor(updateBridgeDecorations),
    vscode.workspace.onDidOpenTextDocument(refreshDiagnostics),
    vscode.workspace.onDidSaveTextDocument(refreshDiagnostics),
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.languageId !== "typehuman") return;
      if (vscode.window.activeTextEditor && vscode.window.activeTextEditor.document === e.document) {
        updateBridgeDecorations(vscode.window.activeTextEditor);
      }
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => refreshDiagnostics(e.document), 250);
    })
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
