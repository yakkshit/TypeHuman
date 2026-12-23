"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Gamepad2, RotateCcw, Share2 } from "lucide-react";

type Mode = "snake" | "tetris" | "ladders" | "race";

const GOOD_TOKENS = [
  { icon: "🛡️", label: "allow {}", tip: "Capability sandbox: fs, net, exec are false by default." },
  { icon: "💎", label: "dec()", tip: "Exact base-10 decimal math — zero 0.1 + 0.2 float drift." },
  { icon: "🐍", label: "py.import", tip: "Direct Python stdlib/pip/local module calls." },
  { icon: "🦀", label: "rust.call", tip: "Native Rust speed cached by SHA-256." },
  { icon: "🐹", label: "go.import", tip: "Native Go concurrency & stdlib bridge." },
  { icon: "📜", label: "requires()", tip: "Design-by-Contract precondition check." },
  { icon: "📐", label: "π / ∑", tip: "Built-in Unicode math & linear algebra." }
];

const BAD_TOKENS = [
  { icon: "💩", label: "var", reason: "Banned legacy JS trap: use `x = ...` or `let`/`const`." },
  { icon: "💣", label: "===", reason: "Banned in .th: `==` is always strict." },
  { icon: "🔥", label: "null", reason: "Banned in .th: use `none` instead." },
  { icon: "🐿️", label: "O(n^2)", reason: "Squirrel poop! Optimize nested loops or use rust.run()." }
];

function getBadge(s: number): string {
  if (s >= 300) return "🏆 Polyglot Architect";
  if (s >= 150) return "🛡️ Sandbox Guardian";
  if (s >= 50) return "⚡ .th Sprinter";
  return "🌱 .th Explorer";
}

export default function PlayPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<Mode>("snake");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [tip, setTip] = useState("Eat green .th icons. Dodge 💩/🐿️ legacy traps!");
  const [tipBad, setTipBad] = useState(false);
  const [gameOverText, setGameOverText] = useState<string | null>(null);
  const [runSeed, setRunSeed] = useState(0);

  const actionRef = useRef<{ rollDice?: () => void; startRace?: () => void }>({});

  useEffect(() => {
    const saved = Number(window.localStorage.getItem("th_arcade_best") || "0");
    setBest(saved);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let timer: ReturnType<typeof setInterval> | null = null;
    let over = false;
    let curScore = 0;

    const addScore = (delta: number) => {
      curScore += delta;
      setScore(curScore);
      setBest((prev) => {
        const next = Math.max(prev, curScore);
        window.localStorage.setItem("th_arcade_best", String(next));
        return next;
      });
    };

    const finish = (msg: string, won = false) => {
      over = true;
      if (timer) clearInterval(timer);
      setTip(msg);
      setTipBad(!won);
      setGameOverText(`${getBadge(curScore)} — ${curScore} pts`);
    };

    setScore(0);
    setGameOverText(null);
    setTipBad(false);

    // --- SNAKE ---
    const GRID = 20, CELL = 22;
    let snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    let dir = { x: 1, y: 0 };
    let nextDir = { x: 1, y: 0 };
    const randCell = (exclude: Array<{ x: number; y: number }>) => {
      while (true) {
        const p = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
        if (!exclude.some((e) => e.x === p.x && e.y === p.y)) return p;
      }
    };
    const spawn = () => {
      const g = GOOD_TOKENS[Math.floor(Math.random() * GOOD_TOKENS.length)];
      const b = BAD_TOKENS[Math.floor(Math.random() * BAD_TOKENS.length)];
      const oPos = randCell(snake);
      const tPos = randCell([...snake, oPos]);
      return { orb: { ...oPos, ...g }, trap: { ...tPos, ...b } };
    };
    let { orb, trap } = spawn();

    const drawSnake = () => {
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
    };

    // --- TETRIS ---
    const COLS = 10, ROWS = 20, TCELL = 22, OX = 110;
    const SHAPES = [
      { m: [[1, 1, 1, 1]], c: "#06b6d4", l: "⚡" },
      { m: [[1, 1], [1, 1]], c: "#22c55e", l: "🛡️" },
      { m: [[0, 1, 0], [1, 1, 1]], c: "#a855f7", l: "💎" },
      { m: [[1, 0, 0], [1, 1, 1]], c: "#f59e0b", l: "🦀" },
      { m: [[0, 0, 1], [1, 1, 1]], c: "#3b82f6", l: "🐍" },
      { m: [[1, 1, 0], [0, 1, 1]], c: "#10b981", l: "🐹" }
    ];
    let board: Array<Array<{ c: string; l: string } | null>> = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    const mkPiece = () => {
      const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      return { m: s.m.map((r) => [...r]), c: s.c, l: s.l, x: 3, y: 0 };
    };
    let piece = mkPiece();
    const collide = (mat: number[][], px: number, py: number) => {
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (!mat[r][c]) continue;
          const nx = px + c, ny = py + r;
          if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
          if (ny >= 0 && board[ny][nx]) return true;
        }
      }
      return false;
    };
    const drawTetris = () => {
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
      piece.m.forEach((row, r) => row.forEach((v, c) => {
        if (v) {
          ctx.fillStyle = piece.c;
          ctx.fillRect(OX + (piece.x + c) * TCELL + 1, (piece.y + r) * TCELL + 1, TCELL - 2, TCELL - 2);
          ctx.fillText(piece.l, OX + (piece.x + c) * TCELL + 3, (piece.y + r) * TCELL + 16);
        }
      }));
    };

    // --- SNAKES & LADDERS ---
    let tile = 1;
    const LADDERS: Record<number, number> = { 4: 14, 9: 21, 17: 28, 22: 33 };
    const SNAKES: Record<number, number> = { 12: 3, 19: 8, 26: 15, 34: 18 };
    const drawLadders = () => {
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
        if (i === tile) { ctx.font = "22px sans-serif"; ctx.fillText("🚀", x + 18, y + 52); }
      }
    };

    // --- POLYGLOT RACE ---
    const racers = [
      { name: ".th Native", icon: "⚡", x: 20, speed: 5.4, color: "#06b6d4" },
      { name: "Rust", icon: "🦀", x: 20, speed: 5.2, color: "#f59e0b" },
      { name: "Go", icon: "🐹", x: 20, speed: 4.6, color: "#22c55e" },
      { name: "Python (IPC)", icon: "🐍", x: 20, speed: 3.1, color: "#a855f7" }
    ];
    const drawRace = () => {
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
    };

    actionRef.current.rollDice = () => {
      if (over) return;
      const roll = Math.floor(Math.random() * 6) + 1;
      tile = Math.min(36, tile + roll);
      addScore(roll * 10);
      if (LADDERS[tile]) {
        const d = LADDERS[tile];
        setTip(`🎲 Rolled ${roll}! 🪜 Ladder boosted ${tile} → ${d}!`);
        setTipBad(false);
        tile = d;
        addScore(40);
      } else if (SNAKES[tile]) {
        const d = SNAKES[tile];
        setTip(`🎲 Rolled ${roll}! 🐿️💩 O(n^2) Squirrel Snake slid ${tile} → ${d}!`);
        setTipBad(true);
        tile = d;
      } else {
        setTip(`🎲 Rolled ${roll} → landed on tile #${tile}.`);
        setTipBad(false);
      }
      drawLadders();
      if (tile >= 36) {
        addScore(100);
        finish("🏆 Reached tile 36! Shipped production .th code!", true);
      }
    };

    actionRef.current.startRace = () => {
      if (timer) clearInterval(timer);
      racers.forEach((r) => { r.x = 20; });
      over = false;
      setGameOverText(null);
      timer = setInterval(() => {
        let winner: (typeof racers)[number] | null = null;
        for (const r of racers) {
          r.x += r.speed + Math.random() * 4.5;
          if (r.x >= 380 && !winner) winner = r;
        }
        drawRace();
        if (winner) {
          if (timer) clearInterval(timer);
          addScore(winner.name === ".th Native" ? 150 : 80);
          finish(`🏁 ${winner.icon} ${winner.name} won the polyglot race!`, true);
        }
      }, 60);
    };

    if (mode === "snake") {
      setTip("Eat green .th icons. Dodge 💩/🐿️ legacy traps!");
      drawSnake();
      timer = setInterval(() => {
        if (over) return;
        dir = nextDir;
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID) return finish("SANDBOX_BOUNDARY: Hit wall!");
        if (snake.some((s) => s.x === head.x && s.y === head.y)) return finish("CYCLE_ERROR: Bit yourself!");
        if (head.x === trap.x && head.y === trap.y) return finish(`${trap.icon} ${trap.label}: ${trap.reason}`);
        snake.unshift(head);
        if (head.x === orb.x && head.y === orb.y) {
          addScore(10);
          setTip(`+10 ${orb.icon} [${orb.label}] ${orb.tip}`);
          setTipBad(false);
          ({ orb, trap } = spawn());
        } else {
          snake.pop();
        }
        drawSnake();
      }, 115);
    } else if (mode === "tetris") {
      setTip("Stack icon blocks (🦀 Rust, 🐍 Python, 🐹 Go, 🛡️ allow, 💎 dec)!");
      drawTetris();
      timer = setInterval(() => {
        if (over) return;
        if (!collide(piece.m, piece.x, piece.y + 1)) {
          piece.y++;
        } else {
          piece.m.forEach((row, r) => row.forEach((v, c) => {
            if (v && piece.y + r >= 0) board[piece.y + r][piece.x + c] = { c: piece.c, l: piece.l };
          }));
          let cleared = 0;
          board = board.filter((row) => { if (row.every(Boolean)) { cleared++; return false; } return true; });
          while (board.length < ROWS) board.unshift(Array(COLS).fill(null));
          if (cleared > 0) {
            addScore(cleared * 100);
            setTip(`Cleared ${cleared} line(s) with ${piece.l}! +${cleared * 100}`);
            setTipBad(false);
          }
          piece = mkPiece();
          if (collide(piece.m, piece.x, piece.y)) finish("STACK_OVERFLOW: Board full!");
        }
        drawTetris();
      }, 360);
    } else if (mode === "ladders") {
      setTip("Click Roll Dice! Climb 🪜 Ladders, dodge 🐍/🐿️💩 Snakes.");
      drawLadders();
    } else {
      setTip("Click Start Polyglot Race to watch .th, Rust, Go & Python race!");
      drawRace();
    }

    const onKey = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
      if (over) return;
      if (mode === "snake") {
        if ((e.key === "ArrowUp" || e.key === "w") && dir.y !== 1) nextDir = { x: 0, y: -1 };
        if ((e.key === "ArrowDown" || e.key === "s") && dir.y !== -1) nextDir = { x: 0, y: 1 };
        if ((e.key === "ArrowLeft" || e.key === "a") && dir.x !== 1) nextDir = { x: -1, y: 0 };
        if ((e.key === "ArrowRight" || e.key === "d") && dir.x !== -1) nextDir = { x: 1, y: 0 };
      } else if (mode === "tetris") {
        if (e.key === "ArrowLeft" && !collide(piece.m, piece.x - 1, piece.y)) piece.x--;
        if (e.key === "ArrowRight" && !collide(piece.m, piece.x + 1, piece.y)) piece.x++;
        if (e.key === "ArrowDown" && !collide(piece.m, piece.x, piece.y + 1)) piece.y++;
        if (e.key === "ArrowUp") {
          const r = piece.m[0].map((_, i) => piece.m.map((row) => row[i]).reverse());
          if (!collide(r, piece.x, piece.y)) piece.m = r;
        }
        if (e.key === " ") {
          while (!collide(piece.m, piece.x, piece.y + 1)) piece.y++;
        }
        drawTetris();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      if (timer) clearInterval(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [mode, runSeed]);

  const shareText = `Unlocked ${getBadge(score)} (${score} pts) in TypeHuman (.th) Arcade! Zero legacy bugs, sandboxed polyglot execution. https://typehuman.cedzlabs.com/play`;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="mb-5 inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
            <Gamepad2 className="h-3.5 w-3.5" />
            Interactive Browser Arcade (or run `th play` locally)
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
            TypeHuman (<code>.th</code>) Arcade
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["snake", "tetris", "ladders", "race"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-md border px-3 py-1.5 font-mono text-xs transition-colors ${
                mode === m
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {m === "snake" && "🐍 Snake"}
              {m === "tetris" && "🧱 Tetris"}
              {m === "ladders" && "🎲 Snakes & Ladders"}
              {m === "race" && "🏁 Polyglot Race"}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setRunSeed((s) => s + 1)}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-1.5 font-mono text-xs text-foreground hover:bg-accent"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-4 lg:col-span-7">
          <canvas
            ref={canvasRef}
            width={440}
            height={440}
            className="max-w-full rounded-lg border border-border bg-[#050507]"
          />
          {mode === "ladders" && (
            <button
              type="button"
              onClick={() => actionRef.current.rollDice?.()}
              className="rounded-md bg-primary px-4 py-2 font-mono text-xs font-semibold text-primary-foreground"
            >
              🎲 Roll Dice
            </button>
          )}
          {mode === "race" && (
            <button
              type="button"
              onClick={() => actionRef.current.startRace?.()}
              className="rounded-md bg-primary px-4 py-2 font-mono text-xs font-semibold text-primary-foreground"
            >
              🏁 Start Polyglot Race
            </button>
          )}
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-5">
          <div className="space-y-2 font-mono text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Score</span>
              <strong className="text-foreground">{score}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Best</span>
              <strong className="text-foreground">{best}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Achievement</span>
              <strong className="text-foreground">{getBadge(score)}</strong>
            </div>
          </div>

          <div
            className={`rounded-lg border border-border bg-background p-3 font-mono text-xs leading-relaxed ${
              tipBad ? "text-red-400" : "text-emerald-400"
            }`}
          >
            {tip}
          </div>

          {gameOverText && (
            <div className="space-y-2 rounded-lg border border-primary/40 bg-background p-3">
              <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                <Share2 className="h-3.5 w-3.5" />
                {gameOverText}
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-md bg-primary px-3 py-1.5 font-mono text-xs font-medium text-primary-foreground"
                >
                  Post on X
                </a>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(shareText)}
                  className="rounded-md border border-border bg-card px-3 py-1.5 font-mono text-xs text-foreground"
                >
                  Copy Badge
                </button>
              </div>
            </div>
          )}

          <div className="text-xs leading-relaxed text-muted-foreground">
            <strong>Controls:</strong> Arrow keys or WASD for Snake; ←/→/↑/↓/Space for Tetris; click Roll Dice / Start Race for board &amp; race modes.
          </div>
        </div>
      </div>
    </main>
  );
}
