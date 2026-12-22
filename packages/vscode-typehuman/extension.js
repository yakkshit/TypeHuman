const vscode = require("vscode");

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
        completion.detail = item.detail;
        completion.documentation = new vscode.MarkdownString(item.doc);
        completion.insertText = new vscode.SnippetString(item.snippet);
        return completion;
      });
    }
  });

  context.subscriptions.push(provider);
}

function deactivate() {}

module.exports = { activate, deactivate };
