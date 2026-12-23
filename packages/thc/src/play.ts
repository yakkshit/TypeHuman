import { execFile } from "node:child_process";
import http from "node:http";
import { buildKnowledgeGraph } from "./graph.js";

export interface ProjectDeck {
  file: string;
  astHash: string;
  ok: boolean;
  goodTokens: Array<{ label: string; tip: string }>;
  badTokens: Array<{ label: string; reason: string }>;
  functions: string[];
  bridges: string[];
}

export function extractProjectDeck(fileName: string, source: string): ProjectDeck {
  const kg = buildKnowledgeGraph(fileName, source);
  const functions = kg.nodes.filter((n) => n.kind === "function").map((n) => n.label);
  const bridges = kg.nodes.filter((n) => n.kind === "bridge").map((n) => n.label);

  const goodTokens: Array<{ label: string; tip: string }> = [
    ...functions.map((f) => ({
      label: `fn ${f}()`,
      tip: `Project function \`${f}\` — deterministic return & AST tracked.`
    })),
    ...bridges.map((b) => ({
      label: b,
      tip: `Polyglot bridge \`${b}\` — gated by allow { exec / net }.`
    })),
    { label: "allow {}", tip: "Capability sandbox: fs, net, exec are false by default." },
    { label: "dec()", tip: "Exact base-10 decimal math — zero 0.1 + 0.2 float drift." },
    { label: "π", tip: "Unicode constant PI (3.14159...) built straight into .th." },
    { label: "∑(arr)", tip: "Sum all elements cleanly without boilerplate loops." },
    { label: "∫(f,a,b)", tip: "Definite integral calculus right in your code." },
    { label: "matrix()", tip: "Linear algebra with natural a * b multiplication." },
    { label: "Graph()", tip: "Built-in graph with BFS & shortestPath()." },
    { label: "Queue()", tip: "O(1) FIFO queue primitive." }
  ];

  const badTokens: Array<{ label: string; reason: string }> = [
    { label: "var", reason: "Banned legacy JS trap: use `x = ...` or `let`/`const`." },
    { label: "===", reason: "Banned in .th: `==` is always strict." },
    { label: "null", reason: "Banned in .th: use `none` instead." },
    { label: "any", reason: "Banned in .th: use `int`, `float`, `decimal`, `str`, `bool`." },
    { label: "undefined", reason: "Banned in .th: use `none` for empty values." }
  ];

  return {
    file: fileName,
    astHash: kg.astHash,
    ok: kg.ok,
    goodTokens,
    badTokens,
    functions,
    bridges
  };
}

function openBrowserBestEffort(url: string): void {
  const opener =
    process.platform === "darwin"
      ? "open"
      : process.platform === "win32"
        ? "cmd"
        : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  try {
    execFile(opener, args, () => {});
  } catch {
    // Ignore if headless
  }
}

export function renderPlayHtml(deck: ProjectDeck): string {
  const deckJson = JSON.stringify(deck).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TypeHuman (.th) Arcade — ${deck.file}</title>
  <style>
    :root {
      --bg: #09090b; --card: #111115; --border: #27272a;
      --fg: #fafafa; --muted: #a1a1aa; --green: #22c55e;
      --cyan: #06b6d4; --red: #ef4444; --amber: #f59e0b;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
      background: var(--bg); color: var(--fg);
      display: flex; flex-direction: column; align-items: center;
      min-height: 100vh; padding: 20px;
    }
    .top {
      width: 100%; max-width: 920px; display: flex; flex-wrap: wrap;
      justify-content: space-between; align-items: center; gap: 12px;
      margin-bottom: 16px;
    }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 18px; }
    .badge {
      font-family: ui-monospace, monospace; font-size: 12px;
      padding: 4px 8px; border-radius: 6px;
      border: 1px solid var(--border); background: var(--card); color: var(--cyan);
    }
    .tabs { display: flex; gap: 8px; }
    button {
      cursor: pointer; font-family: ui-monospace, monospace; font-size: 13px;
      border: 1px solid var(--border); background: var(--card); color: var(--fg);
      padding: 8px 14px; border-radius: 8px; transition: 0.15s;
    }
    button.active { background: var(--fg); color: var(--bg); border-color: var(--fg); font-weight: 600; }
    button:hover { border-color: var(--cyan); }
    .layout {
      width: 100%; max-width: 920px; display: grid;
      grid-template-columns: 1fr 300px; gap: 16px;
    }
    @media (max-width: 780px) { .layout { grid-template-columns: 1fr; } }
    .stage {
      background: var(--card); border: 1px solid var(--border); border-radius: 12px;
      padding: 16px; display: flex; flex-direction: column; align-items: center;
    }
    canvas {
      background: #050507; border: 1px solid var(--border); border-radius: 8px;
      max-width: 100%;
    }
    .panel {
      background: var(--card); border: 1px solid var(--border); border-radius: 12px;
      padding: 16px; display: flex; flex-direction: column; gap: 12px;
    }
    .stat { display: flex; justify-content: space-between; font-family: ui-monospace, monospace; font-size: 13px; }
    .tip {
      font-family: ui-monospace, monospace; font-size: 12px; line-height: 1.5;
      padding: 10px; border-radius: 8px; background: #050507; border: 1px solid var(--border);
      color: var(--green); min-height: 54px;
    }
    .controls { font-size: 12px; color: var(--muted); line-height: 1.5; }
    .share-box {
      display: none; flex-direction: column; gap: 8px;
      padding: 12px; border-radius: 8px; border: 1px solid var(--cyan); background: #071318;
    }
    .share-box.show { display: flex; }
  </style>
</head>
<body>
  <div class="top">
    <div class="brand">
      <span class="badge">.th</span>
      <span>TypeHuman Arcade</span>
      <span class="badge" id="fileLabel"></span>
    </div>
    <div class="tabs">
      <button id="tabSnake" class="active" onclick="switchMode('snake')">Snake (.th)</button>
      <button id="tabTetris" onclick="switchMode('tetris')">Tetris (.th)</button>
      <button onclick="restartGame()">Restart</button>
    </div>
  </div>

  <div class="layout">
    <div class="stage">
      <canvas id="game" width="440" height="440"></canvas>
    </div>
    <div class="panel">
      <div class="stat"><span>Mode</span><strong id="modeName">SNAKE</strong></div>
      <div class="stat"><span>Score</span><strong id="score">0</strong></div>
      <div class="stat"><span>Best</span><strong id="best">0</strong></div>
      <div class="stat"><span>AST Hash</span><span id="astHash"></span></div>
      <div class="tip" id="tipBox">Eat green .th symbols from your project. Dodge red legacy traps (var, ===, null, any)!</div>
      <div class="share-box" id="shareBox">
        <div style="font-size:13px;font-weight:600;" id="gameOverTitle">Game Over!</div>
        <button onclick="copyShare()">Copy X/Twitter Score Card</button>
      </div>
      <div class="controls" id="controlsHint">
        <strong>Controls:</strong><br/>
        • Snake: Arrow keys or WASD<br/>
        • Tetris: ←/→ move, ↑ rotate, ↓ soft drop, Space hard drop
      </div>
    </div>
  </div>

  <script>
    const DECK = ${deckJson};
    document.getElementById("fileLabel").textContent = DECK.file;
    document.getElementById("astHash").textContent = DECK.astHash.slice(0, 10);

    const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d");
    let mode = "snake";
    let score = 0;
    let best = Number(localStorage.getItem("th_arcade_best") || "0");
    document.getElementById("best").textContent = String(best);
    let timer = null;
    let gameOver = false;

    function setTip(msg, isBad = false) {
      const el = document.getElementById("tipBox");
      el.textContent = msg;
      el.style.color = isBad ? "#ef4444" : "#22c55e";
    }

    function updateScore(delta) {
      score += delta;
      document.getElementById("score").textContent = String(score);
      if (score > best) {
        best = score;
        localStorage.setItem("th_arcade_best", String(best));
        document.getElementById("best").textContent = String(best);
      }
    }

    function endGame(reason) {
      gameOver = true;
      if (timer) clearInterval(timer);
      setTip(reason, true);
      document.getElementById("gameOverTitle").textContent = reason + " (Score: " + score + ")";
      document.getElementById("shareBox").classList.add("show");
    }

    function copyShare() {
      const text = "Scored " + score + " pts playing " + DECK.file + " in TypeHuman (.th) Arcade — 0 legacy bugs! typehuman.cedzlabs.com";
      navigator.clipboard.writeText(text).then(() => setTip("Copied viral score card to clipboard!"));
    }

    // --- SNAKE MODE ---
    const GRID = 20, CELL = 22;
    let snake, dir, nextDir, orb, trap;

    function randomCell(exclude) {
      while (true) {
        const p = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
        if (!exclude.some((e) => e.x === p.x && e.y === p.y)) return p;
      }
    }

    function spawnOrbAndTrap() {
      const g = DECK.goodTokens[Math.floor(Math.random() * DECK.goodTokens.length)];
      const b = DECK.badTokens[Math.floor(Math.random() * DECK.badTokens.length)];
      const occ = [...snake];
      const oPos = randomCell(occ);
      occ.push(oPos);
      const tPos = randomCell(occ);
      orb = { ...oPos, ...g };
      trap = { ...tPos, ...b };
    }

    function initSnake() {
      score = 0; gameOver = false;
      document.getElementById("score").textContent = "0";
      document.getElementById("shareBox").classList.remove("show");
      snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
      dir = { x: 1, y: 0 }; nextDir = { x: 1, y: 0 };
      spawnOrbAndTrap();
      setTip("Eat green .th symbols from " + DECK.file + ". Dodge red traps!");
      if (timer) clearInterval(timer);
      timer = setInterval(tickSnake, 115);
    }

    function tickSnake() {
      if (gameOver) return;
      dir = nextDir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID) {
        return endGame("SANDBOX_BOUNDARY: Hit wall!");
      }
      if (snake.some((s) => s.x === head.x && s.y === head.y)) {
        return endGame("CYCLE_ERROR: Bit yourself!");
      }
      if (head.x === trap.x && head.y === trap.y) {
        return endGame("COMPILER_ERROR [" + trap.label + "]: " + trap.reason);
      }
      snake.unshift(head);
      if (head.x === orb.x && head.y === orb.y) {
        updateScore(10);
        setTip("+" + 10 + " [" + orb.label + "] " + orb.tip);
        spawnOrbAndTrap();
      } else {
        snake.pop();
      }
      drawSnake();
    }

    function drawSnake() {
      ctx.fillStyle = "#050507";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "#141418";
      for (let i = 0; i <= GRID; i++) {
        ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, GRID * CELL); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(GRID * CELL, i * CELL); ctx.stroke();
      }
      // Good orb
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(orb.x * CELL + 2, orb.y * CELL + 2, CELL - 4, CELL - 4);
      ctx.fillStyle = "#fafafa"; ctx.font = "10px monospace";
      ctx.fillText(orb.label.slice(0, 7), orb.x * CELL, orb.y * CELL - 3);
      // Bad trap
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(trap.x * CELL + 2, trap.y * CELL + 2, CELL - 4, CELL - 4);
      ctx.fillStyle = "#fca5a5";
      ctx.fillText(trap.label, trap.x * CELL, trap.y * CELL - 3);
      // Snake
      snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? "#06b6d4" : "#38bdf8";
        ctx.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2);
      });
    }

    // --- TETRIS MODE ---
    const COLS = 10, ROWS = 20, TCELL = 22, OX = 110;
    const SHAPES = [
      { m: [[1,1,1,1]], c: "#06b6d4", l: "fn" },
      { m: [[1,1],[1,1]], c: "#22c55e", l: "allow" },
      { m: [[0,1,0],[1,1,1]], c: "#a855f7", l: "dec" },
      { m: [[1,0,0],[1,1,1]], c: "#f59e0b", l: "rust" },
      { m: [[0,0,1],[1,1,1]], c: "#3b82f6", l: "py" },
      { m: [[1,1,0],[0,1,1]], c: "#10b981", l: "go" },
      { m: [[0,1,1],[1,1,0]], c: "#ec4899", l: "matrix" }
    ];
    let board, piece;

    function newPiece() {
      const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      piece = { m: s.m.map((r) => [...r]), c: s.c, l: s.l, x: 3, y: 0 };
      if (collide(piece.m, piece.x, piece.y)) {
        endGame("STACK_OVERFLOW: Board full!");
      }
    }

    function collide(mat, px, py) {
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (!mat[r][c]) continue;
          const nx = px + c, ny = py + r;
          if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
          if (ny >= 0 && board[ny][nx]) return true;
        }
      }
      return false;
    }

    function mergeAndClear() {
      piece.m.forEach((row, r) => row.forEach((v, c) => {
        if (v && piece.y + r >= 0) board[piece.y + r][piece.x + c] = piece.c;
      }));
      let cleared = 0;
      board = board.filter((row) => {
        if (row.every(Boolean)) { cleared++; return false; }
        return true;
      });
      while (board.length < ROWS) board.unshift(Array(COLS).fill(null));
      if (cleared > 0) {
        updateScore(cleared * 100);
        setTip("Cleared " + cleared + " line(s) with [" + piece.l + "] block! +" + (cleared * 100));
      }
      newPiece();
    }

    function rotate(mat) {
      return mat[0].map((_, i) => mat.map((r) => r[i]).reverse());
    }

    function initTetris() {
      score = 0; gameOver = false;
      document.getElementById("score").textContent = "0";
      document.getElementById("shareBox").classList.remove("show");
      board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
      newPiece();
      setTip("Stack .th blocks (fn, allow, dec, rust, py, go, matrix) to clear lines!");
      if (timer) clearInterval(timer);
      timer = setInterval(() => {
        if (gameOver) return;
        if (!collide(piece.m, piece.x, piece.y + 1)) piece.y++;
        else mergeAndClear();
        drawTetris();
      }, 360);
      drawTetris();
    }

    function drawTetris() {
      ctx.fillStyle = "#050507";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "#27272a";
      ctx.strokeRect(OX, 0, COLS * TCELL, ROWS * TCELL);
      board.forEach((row, r) => row.forEach((col, c) => {
        if (col) {
          ctx.fillStyle = col;
          ctx.fillRect(OX + c * TCELL + 1, r * TCELL + 1, TCELL - 2, TCELL - 2);
        }
      }));
      if (piece) {
        piece.m.forEach((row, r) => row.forEach((v, c) => {
          if (v) {
            ctx.fillStyle = piece.c;
            ctx.fillRect(OX + (piece.x + c) * TCELL + 1, (piece.y + r) * TCELL + 1, TCELL - 2, TCELL - 2);
          }
        }));
      }
    }

    function switchMode(next) {
      mode = next;
      document.getElementById("tabSnake").classList.toggle("active", next === "snake");
      document.getElementById("tabTetris").classList.toggle("active", next === "tetris");
      document.getElementById("modeName").textContent = next.toUpperCase();
      restartGame();
    }

    function restartGame() {
      if (mode === "snake") initSnake();
      else initTetris();
    }

    window.addEventListener("keydown", (e) => {
      if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
      if (gameOver) return;
      if (mode === "snake") {
        if ((e.key === "ArrowUp" || e.key === "w") && dir.y !== 1) nextDir = { x: 0, y: -1 };
        if ((e.key === "ArrowDown" || e.key === "s") && dir.y !== -1) nextDir = { x: 0, y: 1 };
        if ((e.key === "ArrowLeft" || e.key === "a") && dir.x !== 1) nextDir = { x: -1, y: 0 };
        if ((e.key === "ArrowRight" || e.key === "d") && dir.x !== -1) nextDir = { x: 1, y: 0 };
      } else if (piece) {
        if (e.key === "ArrowLeft" && !collide(piece.m, piece.x - 1, piece.y)) piece.x--;
        if (e.key === "ArrowRight" && !collide(piece.m, piece.x + 1, piece.y)) piece.x++;
        if (e.key === "ArrowDown" && !collide(piece.m, piece.x, piece.y + 1)) piece.y++;
        if (e.key === "ArrowUp") {
          const r = rotate(piece.m);
          if (!collide(r, piece.x, piece.y)) piece.m = r;
        }
        if (e.key === " ") {
          while (!collide(piece.m, piece.x, piece.y + 1)) piece.y++;
          mergeAndClear();
        }
        drawTetris();
      }
    });

    initSnake();
  </script>
</body>
</html>`;
}

export function startPlayServer(fileName: string, source: string, port = 4322): http.Server {
  const deck = extractProjectDeck(fileName, source);
  const html = renderPlayHtml(deck);
  const server = http.createServer((_req, res) => {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  });

  const onListening = () => {
    const addr = server.address();
    const actualPort = typeof addr === "object" && addr ? addr.port : port;
    const url = `http://127.0.0.1:${actualPort}`;
    console.log(`TypeHuman (.th) Arcade running at ${url}`);
    console.log(`Loaded project: ${deck.file} (functions=${deck.functions.length}, bridges=${deck.bridges.length})`);
    console.log("Games: Snake (.th) & Tetris (.th) — Press Ctrl+C to exit.");
    openBrowserBestEffort(url);
  };

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      server.listen(0, "127.0.0.1", onListening);
    } else {
      throw err;
    }
  });

  server.listen(port, "127.0.0.1", onListening);
  return server;
}
