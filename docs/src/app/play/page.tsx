"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  FileCode2,
  RotateCcw,
  Share2,
  Volume2,
  VolumeX
} from "lucide-react";

type Tile = "." | "#" | "K" | "D" | "S" | "L" | "E" | "F" | "G";

interface LevelDef {
  id: string;
  name: string;
  fileName: string;
  subtitle: string;
  thLesson: string;
  map: string[];
  patrols: Array<{ x: number; y: number; dx: number; dy: number }>;
}

const LEVELS: LevelDef[] = [
  {
    id: "sandbox-clearing",
    name: "Sector 1: Sandbox Clearing",
    fileName: "hello.th",
    subtitle: "Grab the allow{} Key (🔑) to unlock the gate (🧱) and reach the Portal (🏁).",
    thLesson: "Every .th file starts locked. Explicit allow { ... } opens only what you permit.",
    map: [
      "############",
      "#P..#......#",
      "#.#.#.####.#",
      "#K#...#..#.#",
      "###.###.##.#",
      "#...F...G.E#",
      "############"
    ],
    patrols: [{ x: 6, y: 1, dx: 1, dy: 0 }]
  },
  {
    id: "drift-swamp",
    name: "Sector 2: Float Drift Swamp",
    fileName: "fintech_ledger.th",
    subtitle: "Collect the Decimal Gem (💎) to cross Float Drift (💧) without losing HP!",
    thLesson: "0.1 + 0.2 drifts in IEEE-754 floats; dec() keeps your ledger exact.",
    map: [
      "############",
      "#P.D.#.....#",
      "#.##.#.###.#",
      "#..F...#K#.#",
      "##.###.#G#.#",
      "#..F..S...E#",
      "############"
    ],
    patrols: [
      { x: 5, y: 1, dx: 0, dy: 1 },
      { x: 8, y: 5, dx: -1, dy: 0 }
    ]
  },
  {
    id: "squirrel-canopy",
    name: "Sector 3: O(n²) Squirrel Canopy",
    fileName: "vega_nav.th",
    subtitle: "Grab the Human Sign Shield (🛡️) to freeze AI Bots (👾) & reach the Temple!",
    thLesson: "th sign binds your Ed25519 key to the AST so unverified AI bots can't spoof you.",
    map: [
      "############",
      "#P...#..K..#",
      "#.##.#.###.#",
      "#D.F...#S..#",
      "####.#.#.#.#",
      "#....F...GE#",
      "############"
    ],
    patrols: [
      { x: 3, y: 1, dx: 1, dy: 0 },
      { x: 6, y: 5, dx: -1, dy: 0 },
      { x: 9, y: 3, dx: 0, dy: 1 }
    ]
  }
];

const PROJECT_FILES_SAMPLE = [
  { name: "hello.th", isTh: true },
  { name: "fintech_ledger.th", isTh: true },
  { name: "vega_nav.th", isTh: true },
  { name: "package.json", isTh: false },
  { name: "README.md", isTh: false },
  { name: "tsconfig.json", isTh: false }
];

function playBeep(muted: boolean, freq: number, dur = 0.08) {
  if (muted || typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // ignore audio block
  }
}

export default function PlayPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [levelIdx, setLevelIdx] = useState(0);
  const [muted, setMuted] = useState(false);
  const [selectedFile, setSelectedFile] = useState("hello.th");
  const [customThName, setCustomThName] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [hp, setHp] = useState(3);
  const [hasKey, setHasKey] = useState(false);
  const [hasDec, setHasDec] = useState(false);
  const [hasShield, setHasShield] = useState(false);
  const [statusMsg, setStatusMsg] = useState("Use Arrow Keys / WASD to survive the Code Jungle!");
  const [wonLevel, setWonLevel] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const level = LEVELS[levelIdx];

  const initialGrid = useMemo(() => {
    let px = 1;
    let py = 1;
    const grid: Tile[][] = level.map.map((row, y) =>
      row.split("").map((ch, x) => {
        if (ch === "P") {
          px = x;
          py = y;
          return ".";
        }
        return ch as Tile;
      })
    );
    return { grid, px, py };
  }, [level]);

  const [grid, setGrid] = useState<Tile[][]>(initialGrid.grid);
  const [player, setPlayer] = useState({ x: initialGrid.px, y: initialGrid.py });
  const [bots, setBots] = useState(level.patrols);

  const resetLevel = useCallback(
    (idx = levelIdx) => {
      const target = LEVELS[idx];
      let px = 1;
      let py = 1;
      const fresh = target.map.map((row, y) =>
        row.split("").map((ch, x) => {
          if (ch === "P") {
            px = x;
            py = y;
            return ".";
          }
          return ch as Tile;
        })
      );
      setGrid(fresh);
      setPlayer({ x: px, y: py });
      setBots(target.patrols.map((b) => ({ ...b })));
      setHp(3);
      setHasKey(false);
      setHasDec(false);
      setHasShield(false);
      setWonLevel(false);
      setGameOver(false);
      setStatusMsg(`Loaded ${target.fileName} — Use Arrow Keys / WASD!`);
    },
    [levelIdx]
  );

  useEffect(() => {
    const saved = Number(window.localStorage.getItem("th_jungle_best") || "0");
    setBest(saved);
  }, []);

  useEffect(() => {
    resetLevel(levelIdx);
  }, [levelIdx, resetLevel]);

  const updateBest = useCallback((nextScore: number) => {
    setBest((prev) => {
      const bestVal = Math.max(prev, nextScore);
      try {
        window.localStorage.setItem("th_jungle_best", String(bestVal));
      } catch {
        // ignore
      }
      return bestVal;
    });
  }, []);

  const movePlayer = useCallback(
    (dx: number, dy: number) => {
      if (wonLevel || gameOver) return;
      const nx = player.x + dx;
      const ny = player.y + dy;
      if (ny < 0 || ny >= grid.length || nx < 0 || nx >= grid[0].length) return;

      const tile = grid[ny][nx];
      if (tile === "#") {
        playBeep(muted, 140, 0.05);
        return;
      }
      if (tile === "G" && !hasKey) {
        playBeep(muted, 180, 0.07);
        setStatusMsg("Gate locked by allow { fs: false }! Grab the 🔑 Key first.");
        return;
      }

      const nextGrid = grid.map((r) => [...r]);
      if (tile === "G" && hasKey) {
        nextGrid[ny][nx] = ".";
        playBeep(muted, 520, 0.08);
        setStatusMsg("Gate unlocked with allow {} capability!");
      } else if (tile === "K") {
        nextGrid[ny][nx] = ".";
        setHasKey(true);
        playBeep(muted, 660, 0.1);
        setScore((s) => {
          const ns = s + 50;
          updateBest(ns);
          return ns;
        });
        setStatusMsg("Picked up 🔑 allow{} Key (+50 pts)!");
      } else if (tile === "D") {
        nextGrid[ny][nx] = ".";
        setHasDec(true);
        playBeep(muted, 740, 0.1);
        setScore((s) => {
          const ns = s + 60;
          updateBest(ns);
          return ns;
        });
        setStatusMsg("Picked up 💎 dec() Gem — immune to Float Drift (+60 pts)!");
      } else if (tile === "S") {
        nextGrid[ny][nx] = ".";
        setHasShield(true);
        playBeep(muted, 880, 0.12);
        setScore((s) => {
          const ns = s + 80;
          updateBest(ns);
          return ns;
        });
        setStatusMsg("Picked up 🛡️ th sign Shield — AI Bots won't hurt you (+80 pts)!");
      } else if (tile === "F") {
        if (hasDec) {
          setStatusMsg("💎 dec() protected you from Float Drift!");
          playBeep(muted, 440, 0.05);
        } else {
          playBeep(muted, 120, 0.15);
          setHp((prev) => {
            const nh = prev - 1;
            if (nh <= 0) {
              setGameOver(true);
              setStatusMsg("Lost to 0.1 + 0.2 Float Drift! Press R to retry.");
            } else {
              setStatusMsg("Stepped in 💧 Float Drift without dec()! (-1 HP)");
            }
            return nh;
          });
        }
      } else if (tile === "E") {
        playBeep(muted, 980, 0.18);
        setWonLevel(true);
        setScore((s) => {
          const ns = s + 150;
          updateBest(ns);
          return ns;
        });
        setStatusMsg(`🎉 Sector Cleared! ${level.thLesson}`);
      }

      setGrid(nextGrid);
      setPlayer({ x: nx, y: ny });
    },
    [gameOver, grid, hasDec, hasKey, level.thLesson, muted, player.x, player.y, updateBest, wonLevel]
  );

  // Patrol AI Bots every 550ms
  useEffect(() => {
    if (wonLevel || gameOver) return;
    const timer = setInterval(() => {
      setBots((prev) =>
        prev.map((bot) => {
          const bx = bot.x + bot.dx;
          const by = bot.y + bot.dy;
          const hitWall =
            by < 0 ||
            by >= grid.length ||
            bx < 0 ||
            bx >= grid[0].length ||
            grid[by][bx] === "#" ||
            grid[by][bx] === "G";
          if (hitWall) {
            return { ...bot, dx: -bot.dx, dy: -bot.dy };
          }
          return { ...bot, x: bx, y: by };
        })
      );
    }, 550);
    return () => clearInterval(timer);
  }, [gameOver, grid, wonLevel]);

  // Bot collision check
  useEffect(() => {
    if (wonLevel || gameOver) return;
    const hit = bots.some((b) => b.x === player.x && b.y === player.y);
    if (hit) {
      if (hasShield) {
        playBeep(muted, 620, 0.08);
        setStatusMsg("🛡️ th sign Shield blocked an unverified AI Bot!");
      } else {
        playBeep(muted, 110, 0.15);
        setHp((prev) => {
          const nh = prev - 1;
          if (nh <= 0) {
            setGameOver(true);
            setStatusMsg("Caught by unverified AI Bot! Grab 🛡️ th sign next time. Press R to retry.");
          } else {
            setStatusMsg("Hit by unverified AI Bot! (-1 HP)");
          }
          return nh;
        });
      }
    }
  }, [bots, gameOver, hasShield, muted, player.x, player.y, wonLevel]);

  // Keyboard controls
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
      }
      const k = e.key.toLowerCase();
      if (k === "arrowup" || k === "w") movePlayer(0, -1);
      else if (k === "arrowdown" || k === "s") movePlayer(0, 1);
      else if (k === "arrowleft" || k === "a") movePlayer(-1, 0);
      else if (k === "arrowright" || k === "d") movePlayer(1, 0);
      else if (k === "r") resetLevel(levelIdx);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [levelIdx, movePlayer, resetLevel]);

  // Retro Pixel Canvas Render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const CELL = 40;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#0a0f0d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    grid.forEach((row, y) => {
      row.forEach((tile, x) => {
        const px = x * CELL;
        const py = y * CELL;
        ctx.fillStyle = (x + y) % 2 === 0 ? "#0e1713" : "#111c17";
        ctx.fillRect(px, py, CELL, CELL);

        if (tile === "#") {
          ctx.fillStyle = "#1f352a";
          ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 4);
          ctx.fillStyle = "#2d523f";
          ctx.fillRect(px + 5, py + 5, CELL - 10, 6);
        } else if (tile === "G") {
          ctx.fillStyle = "#92400e";
          ctx.fillRect(px + 4, py + 4, CELL - 8, CELL - 8);
        } else if (tile === "F") {
          ctx.fillStyle = "#0c4a6e";
          ctx.fillRect(px + 4, py + 4, CELL - 8, CELL - 8);
        }

        ctx.font = "22px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const cx = px + CELL / 2;
        const cy = py + CELL / 2 + 1;
        if (tile === "K") ctx.fillText("🔑", cx, cy);
        else if (tile === "D") ctx.fillText("💎", cx, cy);
        else if (tile === "S") ctx.fillText("🛡️", cx, cy);
        else if (tile === "G") ctx.fillText("🔒", cx, cy);
        else if (tile === "F") ctx.fillText("💧", cx, cy);
        else if (tile === "E") ctx.fillText("🏁", cx, cy);
      });
    });

    bots.forEach((b) => {
      ctx.font = "22px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("👾", b.x * CELL + CELL / 2, b.y * CELL + CELL / 2 + 1);
    });

    ctx.font = "24px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🧑", player.x * CELL + CELL / 2, player.y * CELL + CELL / 2 + 1);
  }, [bots, grid, player]);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".th")) {
      setStatusMsg(`Ignored ${file.name} — only .th files are active in the Code Jungle!`);
      return;
    }
    setCustomThName(file.name);
    setSelectedFile(file.name);
    setStatusMsg(`Loaded ${file.name} (.th) into Jungle Sector!`);
    resetLevel(levelIdx);
  }

  function shareScore() {
    const text = `I survived ${level.name} in TypeHuman (.th) Code Jungle with ${score} pts! Play at https://typehuman.cedzlabs.com/play`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/community"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Community
        </Link>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-full border border-border bg-card px-3 py-1 text-foreground">
            HP: {"❤️".repeat(Math.max(0, hp)) || "💀"}
          </span>
          <span className="rounded-full border border-border bg-card px-3 py-1 text-primary">
            Score: {score} · Best: {best}
          </span>
          <button
            type="button"
            aria-label="Toggle sound"
            onClick={() => setMuted((m) => !m)}
            className="rounded-full border border-border bg-card p-1.5 text-muted-foreground hover:text-foreground"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={shareScore}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-muted-foreground hover:text-foreground"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Project .th Filter & Sector Picker */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <h1 className="text-xl font-semibold text-foreground">
              TypeHuman Code Jungle
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              A retro survival puzzle where you survive Float Drift (💧), unlock <code>allow &#123;&#125;</code> gates (🔑), and shield against unverified AI Bots (👾) using <code>th sign</code> (🛡️).
            </p>

            <div className="space-y-1.5 pt-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Select Jungle Sector
              </div>
              {LEVELS.map((lv, idx) => (
                <button
                  key={lv.id}
                  type="button"
                  onClick={() => {
                    setLevelIdx(idx);
                    setSelectedFile(lv.fileName);
                  }}
                  className={`w-full rounded-lg border px-3 py-2 text-left font-mono text-xs transition-colors ${
                    levelIdx === idx
                      ? "border-primary bg-accent text-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {lv.name} ({lv.fileName})
                </button>
              ))}
            </div>

            {/* Project Files Tray — only .th files are active */}
            <div className="border-t border-border pt-3 space-y-2">
              <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                <span>Project Scope (.th only)</span>
                <label className="cursor-pointer text-primary hover:underline">
                  Load .th
                  <input type="file" accept=".th" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PROJECT_FILES_SAMPLE.map((f) => (
                  <span
                    key={f.name}
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] ${
                      f.isTh
                        ? selectedFile === f.name
                          ? "border border-primary bg-primary/15 text-foreground"
                          : "border border-border bg-background text-foreground"
                        : "border border-border/40 bg-background/40 text-muted-foreground/50 line-through"
                    }`}
                    title={f.isTh ? "Active .th file" : "Non-.th file (ignored by Jungle)"}
                  >
                    <FileCode2 className="h-2.5 w-2.5" />
                    {f.name}
                  </span>
                ))}
                {customThName && (
                  <span className="rounded border border-primary bg-primary/15 px-2 py-0.5 font-mono text-[10px] text-primary">
                    {customThName}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-2 text-xs">
            <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              Inventory
            </div>
            <div className="flex flex-wrap gap-2 font-mono">
              <span className={`rounded px-2 py-1 ${hasKey ? "bg-emerald-500/20 text-emerald-300" : "bg-background text-muted-foreground"}`}>
                🔑 allow&#123;&#125; {hasKey ? "READY" : "MISSING"}
              </span>
              <span className={`rounded px-2 py-1 ${hasDec ? "bg-emerald-500/20 text-emerald-300" : "bg-background text-muted-foreground"}`}>
                💎 dec() {hasDec ? "ACTIVE" : "NONE"}
              </span>
              <span className={`rounded px-2 py-1 ${hasShield ? "bg-emerald-500/20 text-emerald-300" : "bg-background text-muted-foreground"}`}>
                🛡️ th sign {hasShield ? "SIGNED" : "UNVERIFIED"}
              </span>
            </div>
          </div>
        </aside>

        {/* Right: Retro Canvas + Controls */}
        <section className="space-y-4 lg:col-span-8">
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-mono text-sm font-semibold text-foreground">{level.name}</h2>
                <p className="text-xs text-muted-foreground">{level.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => resetLevel(levelIdx)}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 font-mono text-xs text-foreground hover:bg-accent"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restart (R)
              </button>
            </div>

            <div className="flex justify-center overflow-x-auto rounded-lg border border-border bg-[#0a0f0d] p-3">
              <canvas
                ref={canvasRef}
                width={480}
                height={280}
                className="max-w-full rounded"
              />
            </div>

            <div
              aria-live="polite"
              className={`rounded-lg border px-3 py-2 font-mono text-xs ${
                wonLevel
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : gameOver
                    ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                    : "border-border bg-background text-foreground"
              }`}
            >
              {statusMsg}
            </div>

            {/* Touch & Click D-Pad + Next Level */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-1.5">
                <button type="button" aria-label="Move Left" onClick={() => movePlayer(-1, 0)} className="rounded-md border border-border bg-background p-2 hover:bg-accent">
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button type="button" aria-label="Move Up" onClick={() => movePlayer(0, -1)} className="rounded-md border border-border bg-background p-2 hover:bg-accent">
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button type="button" aria-label="Move Down" onClick={() => movePlayer(0, 1)} className="rounded-md border border-border bg-background p-2 hover:bg-accent">
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button type="button" aria-label="Move Right" onClick={() => movePlayer(1, 0)} className="rounded-md border border-border bg-background p-2 hover:bg-accent">
                  <ArrowRight className="h-4 w-4" />
                </button>
                <span className="ml-2 font-mono text-[11px] text-muted-foreground">
                  WASD / Arrow Keys
                </span>
              </div>

              {wonLevel && levelIdx < LEVELS.length - 1 && (
                <button
                  type="button"
                  onClick={() => setLevelIdx((i) => i + 1)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 font-mono text-xs font-semibold text-primary-foreground"
                >
                  Next Sector →
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
