import { execFile } from "node:child_process";
import http from "node:http";
import path from "node:path";
import { buildKnowledgeGraph } from "./graph.js";

export interface ProjectDeck {
  file: string;
  astHash: string;
  ok: boolean;
  goodTokens: Array<{ icon: string; label: string; tip: string }>;
  badTokens: Array<{ icon: string; label: string; reason: string }>;
  functions: string[];
  bridges: string[];
}

function iconForBridge(name: string): string {
  if (name.startsWith("py")) return "🐍";
  if (name.startsWith("rust")) return "🦀";
  if (name.startsWith("go")) return "🐹";
  if (name.startsWith("c.") || name.startsWith("cpp")) return "⚡";
  if (name.startsWith("php")) return "🐘";
  if (name.startsWith("r.")) return "📊";
  if (name.startsWith("dotnet")) return "💎";
  if (name.startsWith("rest") || name.startsWith("api") || name.startsWith("mcp")) return "🌐";
  return "🔌";
}

export function extractProjectDeck(fileName: string, source: string): ProjectDeck {
  const safeName = path.basename(fileName);
  const kg = buildKnowledgeGraph(safeName, source);
  const functions = kg.nodes.filter((n) => n.kind === "function").map((n) => n.label);
  const bridges = kg.nodes.filter((n) => n.kind === "bridge").map((n) => n.label);

  const goodTokens: Array<{ icon: string; label: string; tip: string }> = [
    ...functions.map((f) => ({
      icon: "⚡",
      label: `fn ${f}()`,
      tip: `Project function \`${f}\` — deterministic return & AST tracked.`
    })),
    ...bridges.map((b) => ({
      icon: iconForBridge(b),
      label: b,
      tip: `Polyglot bridge \`${b}\` — gated by allow { exec / net }.`
    })),
    { icon: "🛡️", label: "allow {}", tip: "Capability sandbox: fs, net, exec are false by default." },
    { icon: "💎", label: "dec()", tip: "Exact base-10 decimal math — zero 0.1 + 0.2 float drift." },
    { icon: "📐", label: "π", tip: "Unicode constant PI (3.14159...) built straight into .th." },
    { icon: "➕", label: "∑(arr)", tip: "Sum all elements cleanly without boilerplate loops." },
    { icon: "∫", label: "∫(f,a,b)", tip: "Definite integral calculus right in your code." },
    { icon: "🔢", label: "matrix()", tip: "Linear algebra with natural a * b multiplication." },
    { icon: "🕸️", label: "Graph()", tip: "Built-in graph with BFS & shortestPath()." },
    { icon: "📜", label: "requires()", tip: "Design-by-Contract precondition check." }
  ];

  const badTokens: Array<{ icon: string; label: string; reason: string }> = [
    { icon: "💩", label: "var", reason: "Banned legacy JS trap: use `x = ...` or `let`/`const`." },
    { icon: "💣", label: "===", reason: "Banned in .th: `==` is always strict." },
    { icon: "🔥", label: "null", reason: "Banned in .th: use `none` instead." },
    { icon: "🐿️", label: "O(n^2)", reason: "Squirrel poop! Optimize nested loops or use rust.run()." },
    { icon: "⚠️", label: "any", reason: "Banned in .th: use `int`, `float`, `decimal`, `str`, `bool`." }
  ];

  return {
    file: safeName,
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
      min-height: 100vh; padding: 16px;
    }
    .top {
      width: 100%; max-width: 960px; display: flex; flex-wrap: wrap;
      justify-content: space-between; align-items: center; gap: 10px;
      margin-bottom: 14px;
    }
    .brand { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 17px; }
    .badge {
      font-family: ui-monospace, monospace; font-size: 12px;
      padding: 4px 8px; border-radius: 6px;
      border: 1px solid var(--border); background: var(--card); color: var(--cyan);
    }
    .tabs { display: flex; flex-wrap: wrap; gap: 6px; }
    button {
      cursor: pointer; font-family: ui-monospace, monospace; font-size: 12px;
      border: 1px solid var(--border); background: var(--card); color: var(--fg);
      padding: 7px 12px; border-radius: 8px; transition: 0.15s;
    }
    button.active { background: var(--fg); color: var(--bg); border-color: var(--fg); font-weight: 600; }
    button:hover { border-color: var(--cyan); }
    .layout {
      width: 100%; max-width: 960px; display: grid;
      grid-template-columns: 1fr 310px; gap: 14px;
    }
    @media (max-width: 800px) { .layout { grid-template-columns: 1fr; } }
    .stage {
      background: var(--card); border: 1px solid var(--border); border-radius: 12px;
      padding: 14px; display: flex; flex-direction: column; align-items: center; gap: 10px;
    }
    canvas {
      background: #050507; border: 1px solid var(--border); border-radius: 8px;
      max-width: 100%; height: auto;
    }
    .panel {
      background: var(--card); border: 1px solid var(--border); border-radius: 12px;
      padding: 14px; display: flex; flex-direction: column; gap: 10px;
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
    .share-row { display: flex; flex-wrap: wrap; gap: 6px; }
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
      <button id="tabSnake" class="active" onclick="switchMode('snake')">🐍 Snake</button>
      <button id="tabTetris" onclick="switchMode('tetris')">🧱 Tetris</button>
      <button id="tabLadders" onclick="switchMode('ladders')">🎲 Snakes &amp; Ladders</button>
      <button id="tabRace" onclick="switchMode('race')">🏁 Polyglot Race</button>
      <button onclick="restartGame()">Restart</button>
    </div>
  </div>

  <div class="layout">
    <div class="stage">
      <canvas id="game" width="440" height="440"></canvas>
      <div id="actionBar" style="display:none;gap:8px;">
        <button id="rollBtn" onclick="rollDice()">🎲 Roll Dice</button>
        <button id="raceBtn" onclick="startRace()">🏁 Start Polyglot Race</button>
      </div>
    </div>
    <div class="panel">
      <div class="stat"><span>Mode</span><strong id="modeName">SNAKE</strong></div>
      <div class="stat"><span>Score</span><strong id="score">0</strong></div>
      <div class="stat"><span>Best</span><strong id="best">0</strong></div>
      <div class="stat"><span>Achievement</span><strong id="badgeTitle">Explorer</strong></div>
      <div class="stat"><span>AST Hash</span><span id="astHash"></span></div>
      <div class="tip" id="tipBox">Eat .th icons from your project. Dodge 💩 legacy traps!</div>
      <div class="share-box" id="shareBox">
        <div style="font-size:13px;font-weight:600;" id="gameOverTitle">Achievement Unlocked!</div>
        <div class="share-row">
          <button onclick="shareX()">Post on X</button>
          <button onclick="shareLinkedIn()">LinkedIn</button>
          <button onclick="copyShare()">Copy Badge</button>
        </div>
      </div>
      <div class="controls">
        <strong>Controls:</strong><br/>
        • Snake: Arrow keys or WASD<br/>
        • Tetris: ←/→ move, ↑ rotate, ↓ drop, Space hard drop<br/>
        • Snakes &amp; Ladders / Race: Click action button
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

    function getBadge(s) {
      if (s >= 300) return "🏆 Polyglot Architect";
      if (s >= 150) return "🛡️ Sandbox Guardian";
      if (s >= 50) return "⚡ .th Sprinter";
      return "🌱 .th Explorer";
    }

    function setTip(msg, isBad = false) {
      const el = document.getElementById("tipBox");
      el.textContent = msg;
      el.style.color = isBad ? "#ef4444" : "#22c55e";
    }

    function updateScore(delta) {
      score += delta;
      document.getElementById("score").textContent = String(score);
      document.getElementById("badgeTitle").textContent = getBadge(score);
      if (score > best) {
        best = score;
        localStorage.setItem("th_arcade_best", String(best));
        document.getElementById("best").textContent = String(best);
      }
    }

    function endGame(reason, won = false) {
      gameOver = true;
      if (timer) clearInterval(timer);
      setTip(reason, !won);
      document.getElementById("gameOverTitle").textContent = getBadge(score) + " — " + score + " pts";
      document.getElementById("shareBox").classList.add("show");
    }

    function buildShareText() {
      // Strictly sanitized: no local file paths, usernames, or secrets
      return "Unlocked " + getBadge(score) + " (" + score + " pts) in TypeHuman (.th) Arcade! Zero legacy bugs, sandboxed polyglot execution. https://typehuman.cedzlabs.com";
    }

    function copyShare() {
      navigator.clipboard.writeText(buildShareText()).then(() => setTip("Copied badge card (zero secrets leaked)!"));
    }

    function shareX() {
      window.open("https://twitter.com/intent/tweet?text=" + encodeURIComponent(buildShareText()), "_blank", "noopener");
    }

    function shareLinkedIn() {
      window.open("https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent("https://typehuman.cedzlabs.com"), "_blank", "noopener");
    }

    // --- 1. SNAKE MODE (Icons instead of cubes) ---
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
      document.getElementById("badgeTitle").textContent = getBadge(0);
      document.getElementById("shareBox").classList.remove("show");
      snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
      dir = { x: 1, y: 0 }; nextDir = { x: 1, y: 0 };
      spawnOrbAndTrap();
      setTip("Eat green .th icons from " + DECK.file + ". Dodge 💩/🐿️ traps!");
      if (timer) clearInterval(timer);
      timer = setInterval(tickSnake, 115);
    }

    function tickSnake() {
      if (gameOver) return;
      dir = nextDir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID) return endGame("SANDBOX_BOUNDARY: Hit wall!");
      if (snake.some((s) => s.x === head.x && s.y === head.y)) return endGame("CYCLE_ERROR: Bit yourself!");
      if (head.x === trap.x && head.y === trap.y) return endGame(trap.icon + " " + trap.label + ": " + trap.reason);
      snake.unshift(head);
      if (head.x === orb.x && head.y === orb.y) {
        updateScore(10);
        setTip("+10 " + orb.icon + " [" + orb.label + "] " + orb.tip);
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
      ctx.font = "16px sans-serif";
      ctx.fillText(orb.icon, orb.x * CELL + 2, orb.y * CELL + 18);
      ctx.font = "10px monospace"; ctx.fillStyle = "#86efac";
      ctx.fillText(orb.label.slice(0, 7), orb.x * CELL, orb.y * CELL - 2);

      ctx.font = "16px sans-serif";
      ctx.fillText(trap.icon, trap.x * CELL + 2, trap.y * CELL + 18);
      ctx.font = "10px monospace"; ctx.fillStyle = "#fca5a5";
      ctx.fillText(trap.label, trap.x * CELL, trap.y * CELL - 2);

      snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? "#06b6d4" : "#22c55e";
        ctx.beginPath();
        ctx.roundRect(s.x * CELL + 2, s.y * CELL + 2, CELL - 4, CELL - 4, 5);
        ctx.fill();
      });
    }

    // --- 2. TETRIS MODE (Icon-stamped blocks) ---
    const COLS = 10, ROWS = 20, TCELL = 22, OX = 110;
    const SHAPES = [
      { m: [[1,1,1,1]], c: "#06b6d4", l: "⚡" },
      { m: [[1,1],[1,1]], c: "#22c55e", l: "🛡️" },
      { m: [[0,1,0],[1,1,1]], c: "#a855f7", l: "💎" },
      { m: [[1,0,0],[1,1,1]], c: "#f59e0b", l: "🦀" },
      { m: [[0,0,1],[1,1,1]], c: "#3b82f6", l: "🐍" },
      { m: [[1,1,0],[0,1,1]], c: "#10b981", l: "🐹" },
      { m: [[0,1,1],[1,1,0]], c: "#ec4899", l: "📐" }
    ];
    let board, piece;

    function newPiece() {
      const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      piece = { m: s.m.map((r) => [...r]), c: s.c, l: s.l, x: 3, y: 0 };
      if (collide(piece.m, piece.x, piece.y)) endGame("STACK_OVERFLOW: Board full!");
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
        if (v && piece.y + r >= 0) board[piece.y + r][piece.x + c] = { c: piece.c, l: piece.l };
      }));
      let cleared = 0;
      board = board.filter((row) => {
        if (row.every(Boolean)) { cleared++; return false; }
        return true;
      });
      while (board.length < ROWS) board.unshift(Array(COLS).fill(null));
      if (cleared > 0) {
        updateScore(cleared * 100);
        setTip("Cleared " + cleared + " line(s) with " + piece.l + "! +" + (cleared * 100));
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
      setTip("Stack icon blocks (🦀 Rust, 🐍 Python, 🐹 Go, 🛡️ allow, 💎 dec)!");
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
      ctx.font = "13px sans-serif";
      board.forEach((row, r) => row.forEach((cell, c) => {
        if (cell) {
          ctx.fillStyle = cell.c;
          ctx.fillRect(OX + c * TCELL + 1, r * TCELL + 1, TCELL - 2, TCELL - 2);
          ctx.fillText(cell.l, OX + c * TCELL + 3, r * TCELL + 16);
        }
      }));
      if (piece) {
        piece.m.forEach((row, r) => row.forEach((v, c) => {
          if (v) {
            ctx.fillStyle = piece.c;
            ctx.fillRect(OX + (piece.x + c) * TCELL + 1, (piece.y + r) * TCELL + 1, TCELL - 2, TCELL - 2);
            ctx.fillText(piece.l, OX + (piece.x + c) * TCELL + 3, (piece.y + r) * TCELL + 16);
          }
        }));
      }
    }

    // --- 3. SNAKES & LADDERS (.th Edition) ---
    let playerTile = 1;
    const LADDERS = { 4: 14, 9: 21, 17: 28, 22: 33 };
    const SNAKES = { 12: 3, 19: 8, 26: 15, 34: 18 };

    function initLadders() {
      score = 0; playerTile = 1; gameOver = false;
      document.getElementById("score").textContent = "0";
      document.getElementById("shareBox").classList.remove("show");
      if (timer) clearInterval(timer);
      setTip("Roll the dice! Climb 🪜 Ladders (allow, dec, rust), dodge 🐍/🐿️💩 Snakes!");
      drawLadders();
    }

    function rollDice() {
      if (mode !== "ladders" || gameOver) return;
      const roll = Math.floor(Math.random() * 6) + 1;
      playerTile = Math.min(36, playerTile + roll);
      updateScore(roll * 10);
      if (LADDERS[playerTile]) {
        const dest = LADDERS[playerTile];
        setTip("🎲 Rolled " + roll + "! 🪜 Ladder: allow{} & dec() boosted you from " + playerTile + " → " + dest + "!");
        playerTile = dest;
        updateScore(40);
      } else if (SNAKES[playerTile]) {
        const dest = SNAKES[playerTile];
        setTip("🎲 Rolled " + roll + "! 🐿️💩 O(n^2) Squirrel Snake slid you " + playerTile + " → " + dest + "!", true);
        playerTile = dest;
      } else {
        setTip("🎲 Rolled " + roll + " → landed on tile #" + playerTile + ".");
      }
      drawLadders();
      if (playerTile >= 36) {
        updateScore(100);
        endGame("🏆 Reached tile 36! Shipped production .th code!", true);
      }
    }

    function drawLadders() {
      ctx.fillStyle = "#050507";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const size = 68, pad = 16;
      for (let i = 1; i <= 36; i++) {
        const idx = i - 1;
        const row = 5 - Math.floor(idx / 6);
        const col = Math.floor(idx / 6) % 2 === 0 ? idx % 6 : 5 - (idx % 6);
        const x = pad + col * size, y = pad + row * size;
        ctx.strokeStyle = "#27272a";
        ctx.fillStyle = LADDERS[i] ? "#052e16" : SNAKES[i] ? "#3b0a0a" : "#111115";
        ctx.fillRect(x, y, size - 4, size - 4);
        ctx.strokeRect(x, y, size - 4, size - 4);
        ctx.fillStyle = "#a1a1aa"; ctx.font = "11px monospace";
        ctx.fillText(String(i), x + 5, y + 14);
        if (LADDERS[i]) { ctx.font = "16px sans-serif"; ctx.fillText("🪜", x + 22, y + 40); }
        if (SNAKES[i]) { ctx.font = "16px sans-serif"; ctx.fillText("🐍", x + 22, y + 40); }
        if (i === playerTile) { ctx.font = "22px sans-serif"; ctx.fillText("🚀", x + 18, y + 52); }
      }
    }

    // --- 4. POLYGLOT RACE (.th vs Rust vs Go vs Python) ---
    let racers = [];
    function initRace() {
      score = 0; gameOver = false;
      document.getElementById("score").textContent = "0";
      document.getElementById("shareBox").classList.remove("show");
      if (timer) clearInterval(timer);
      racers = [
        { name: ".th Native", icon: "⚡", x: 20, speed: 5.4, color: "#06b6d4" },
        { name: "Rust", icon: "🦀", x: 20, speed: 5.2, color: "#f59e0b" },
        { name: "Go", icon: "🐹", x: 20, speed: 4.6, color: "#22c55e" },
        { name: "Python (IPC)", icon: "🐍", x: 20, speed: 3.1, color: "#a855f7" }
      ];
      setTip("Click 'Start Polyglot Race' to watch .th, Rust, Go & Python race!");
      drawRace();
    }

    function startRace() {
      initRace();
      timer = setInterval(() => {
        let winner = null;
        for (const r of racers) {
          r.x += r.speed + Math.random() * 4.5;
          if (r.x >= 380 && !winner) winner = r;
        }
        drawRace();
        if (winner) {
          clearInterval(timer);
          updateScore(winner.name === ".th Native" ? 150 : 80);
          endGame("🏁 " + winner.icon + " " + winner.name + " won the polyglot race!", true);
        }
      }, 60);
    }

    function drawRace() {
      ctx.fillStyle = "#050507";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "#22c55e";
      ctx.beginPath(); ctx.moveTo(395, 20); ctx.lineTo(395, 410); ctx.stroke();
      racers.forEach((r, idx) => {
        const y = 75 + idx * 90;
        ctx.fillStyle = "#18181b";
        ctx.fillRect(20, y, 375, 40);
        ctx.fillStyle = r.color;
        ctx.fillRect(20, y, Math.min(375, r.x), 40);
        ctx.font = "22px sans-serif";
        ctx.fillText(r.icon, Math.min(370, r.x), y + 28);
        ctx.fillStyle = "#fafafa"; ctx.font = "12px monospace";
        ctx.fillText(r.name, 26, y - 8);
      });
    }

    function switchMode(next) {
      mode = next;
      ["tabSnake", "tabTetris", "tabLadders", "tabRace"].forEach((id) => {
        document.getElementById(id).classList.remove("active");
      });
      const map = { snake: "tabSnake", tetris: "tabTetris", ladders: "tabLadders", race: "tabRace" };
      document.getElementById(map[next]).classList.add("active");
      document.getElementById("modeName").textContent = next.toUpperCase();
      document.getElementById("actionBar").style.display = (next === "ladders" || next === "race") ? "flex" : "none";
      document.getElementById("rollBtn").style.display = next === "ladders" ? "inline-block" : "none";
      document.getElementById("raceBtn").style.display = next === "race" ? "inline-block" : "none";
      restartGame();
    }

    function restartGame() {
      if (mode === "snake") initSnake();
      else if (mode === "tetris") initTetris();
      else if (mode === "ladders") initLadders();
      else initRace();
    }

    window.addEventListener("keydown", (e) => {
      if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
      if (gameOver) return;
      if (mode === "snake") {
        if ((e.key === "ArrowUp" || e.key === "w") && dir.y !== 1) nextDir = { x: 0, y: -1 };
        if ((e.key === "ArrowDown" || e.key === "s") && dir.y !== -1) nextDir = { x: 0, y: 1 };
        if ((e.key === "ArrowLeft" || e.key === "a") && dir.x !== 1) nextDir = { x: -1, y: 0 };
        if ((e.key === "ArrowRight" || e.key === "d") && dir.x !== -1) nextDir = { x: 1, y: 0 };
      } else if (mode === "tetris" && piece) {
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
    console.log("Games: Snake, Tetris, Snakes & Ladders, Polyglot Race — Press Ctrl+C to exit.");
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
