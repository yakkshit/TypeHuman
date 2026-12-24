"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  FileCode2,
  Flame,
  Play,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  Terminal,
  Volume2,
  VolumeX,
  X
} from "lucide-react";
import roomsData from "@/data/dungeonRooms.json";
import { runDungeonCode, type DungeonExecResult } from "@/lib/dungeonRunner";

interface DungeonRoom {
  id: string;
  zone: string;
  number: number;
  name: string;
  fileName: string;
  enemy: string;
  prompt: string;
  starterCode: string;
  hint: string;
  codexTitle: string;
  codexLesson: string;
  docSlug: string;
  errorCode: string;
  xp: number;
}

const ROOMS = roomsData as DungeonRoom[];

const INERT_NON_TH_FILES = ["package.json", "README.md", "tsconfig.json"];

function getRank(xp: number): string {
  if (xp >= 900) return "AST Knight";
  if (xp >= 500) return "Sandbox Guardian";
  if (xp >= 200) return "Verified Human";
  return "Draft AI";
}

function playTone(muted: boolean, freq: number, dur = 0.08) {
  if (muted || typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    gain.gain.value = 0.035;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // ignore
  }
}

export default function PlayPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [roomIdx, setRoomIdx] = useState(0);
  const [code, setCode] = useState(ROOMS[0].starterCode);
  const [hp, setHp] = useState(5);
  const [xp, setXp] = useState(0);
  const [drift, setDrift] = useState(0);
  const [codex, setCodex] = useState<string[]>([]);
  const [unlockedRooms, setUnlockedRooms] = useState<string[]>([]);
  const [execResult, setExecResult] = useState<DungeonExecResult | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showCodex, setShowCodex] = useState(false);
  const [crtOn, setCrtOn] = useState(true);
  const [muted, setMuted] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [player, setPlayer] = useState({ x: 1, y: 3 });
  const [enemyPos, setEnemyPos] = useState({ x: 7, y: 3, dx: 0, dy: 1 });
  const [roomNotice, setRoomNotice] = useState("Approach the Code Lock (🔒) or run .th in the Dungeon Terminal!");

  const room = ROOMS[roomIdx];
  const isUnlocked = unlockedRooms.includes(room.id);
  const hasArmor = codex.includes(room.id);

  // Load saved state + ?room= deep link
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem("th_dungeon_save") || "null");
      if (saved) {
        if (typeof saved.xp === "number") setXp(saved.xp);
        if (typeof saved.hp === "number") setHp(Math.max(1, saved.hp));
        if (Array.isArray(saved.codex)) setCodex(saved.codex);
        if (Array.isArray(saved.unlockedRooms)) setUnlockedRooms(saved.unlockedRooms);
      }
      const params = new URLSearchParams(window.location.search);
      const qRoom = params.get("room");
      if (qRoom) {
        const found = ROOMS.findIndex((r) => r.id === qRoom);
        if (found !== -1) {
          setRoomIdx(found);
          setCode(ROOMS[found].starterCode);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  // Persist save
  useEffect(() => {
    try {
      window.localStorage.setItem(
        "th_dungeon_save",
        JSON.stringify({ xp, hp, codex, unlockedRooms })
      );
    } catch {
      // ignore
    }
  }, [xp, hp, codex, unlockedRooms]);

  const selectRoom = useCallback((idx: number) => {
    setRoomIdx(idx);
    setCode(ROOMS[idx].starterCode);
    setExecResult(null);
    setShowHint(false);
    setPlayer({ x: 1, y: 3 });
    setEnemyPos({ x: 7, y: 3, dx: 0, dy: 1 });
    setRoomNotice(`Entered ${ROOMS[idx].name} (${ROOMS[idx].fileName})`);
  }, []);

  function triggerShake() {
    setShaking(true);
    setTimeout(() => setShaking(false), 320);
  }

  function handleRunTerminal() {
    const res = runDungeonCode(room.id, code);
    setExecResult(res);

    if (res.driftDelta !== 0) {
      setDrift((prev) => {
        const next = Math.max(0, Math.min(100, prev + res.driftDelta));
        if (next >= 100) {
          playTone(muted, 110, 0.2);
          triggerShake();
          setHp((h) => Math.max(0, h - 1));
          setRoomNotice("🌊 Drift Meter hit 100%! Room flooded (-1 HP). Meter reset.");
          return 0;
        }
        return next;
      });
    }

    if (res.errorCode) {
      playTone(muted, 140, 0.14);
      triggerShake();
      setHp((h) => Math.max(0, h - 1));
      setRoomNotice(`Trap ${res.errorCode} triggered! (-1 HP)`);
      return;
    }

    if (res.passed) {
      playTone(muted, 780, 0.15);
      if (!unlockedRooms.includes(room.id)) {
        setUnlockedRooms((prev) => [...prev, room.id]);
        setCodex((prev) => (prev.includes(room.id) ? prev : [...prev, room.id]));
        setXp((prev) => prev + room.xp);
      }
      setRoomNotice(`✨ Code Lock opened! +${room.xp} XP · Codex unlocked: ${room.codexTitle}`);
    } else {
      playTone(muted, 240, 0.08);
      setRoomNotice(res.feedback);
    }
  }

  const movePlayer = useCallback(
    (dx: number, dy: number) => {
      if (hp <= 0) return;
      const nx = player.x + dx;
      const ny = player.y + dy;
      if (nx <= 0 || nx >= 11 || ny <= 0 || ny >= 6) return;
      // Door tile at (10, 3)
      if (nx === 10 && ny === 3) {
        if (!isUnlocked) {
          playTone(muted, 180, 0.07);
          setRoomNotice("🔒 Code Lock is sealed! Solve the prompt in the Dungeon Terminal below.");
          return;
        }
        if (roomIdx < ROOMS.length - 1) {
          playTone(muted, 880, 0.12);
          selectRoom(roomIdx + 1);
          return;
        }
        setRoomNotice("🏆 You defeated THE AMBIGUITY and restored the Lost AST!");
        return;
      }
      // Inert non-.th prop at (4, 1)
      if (nx === 4 && ny === 1) {
        setRoomNotice(`📦 Inert Prop (${INERT_NON_TH_FILES[roomIdx % INERT_NON_TH_FILES.length]}): Not .th — the dungeon ignores this.`);
        return;
      }
      setPlayer({ x: nx, y: ny });
    },
    [hp, isUnlocked, muted, player.x, player.y, roomIdx, selectRoom]
  );

  // Patrol enemy
  useEffect(() => {
    if (hp <= 0 || isUnlocked) return;
    const timer = setInterval(() => {
      setEnemyPos((prev) => {
        const ny = prev.y + prev.dy;
        if (ny <= 1 || ny >= 5) return { ...prev, dy: -prev.dy };
        return { ...prev, y: ny };
      });
    }, 650);
    return () => clearInterval(timer);
  }, [hp, isUnlocked]);

  // Enemy collision — Knowledge is Armor!
  useEffect(() => {
    if (hp <= 0 || isUnlocked) return;
    if (player.x === enemyPos.x && player.y === enemyPos.y) {
      if (hasArmor) {
        playTone(muted, 660, 0.08);
        setRoomNotice(`🛡️ Codex Armor active! ${room.enemy} flees from your knowledge.`);
      } else {
        playTone(muted, 120, 0.15);
        triggerShake();
        setHp((h) => Math.max(0, h - 1));
        setRoomNotice(`💥 Hit by ${room.enemy}! (-1 HP) — Unlock this rule in the Codex for armor.`);
      }
    }
  }, [enemyPos.x, enemyPos.y, hasArmor, hp, isUnlocked, muted, player.x, player.y, room.enemy]);

  // Keyboard movement (ignored when typing in textarea)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT") return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
      const k = e.key.toLowerCase();
      if (k === "arrowup" || k === "w") movePlayer(0, -1);
      else if (k === "arrowdown" || k === "s") movePlayer(0, 1);
      else if (k === "arrowleft" || k === "a") movePlayer(-1, 0);
      else if (k === "arrowright" || k === "d") movePlayer(1, 0);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [movePlayer]);

  // Render 12x7 Dungeon Room Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const CELL = 40;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#0A0A0B";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 12; x++) {
        const px = x * CELL;
        const py = y * CELL;
        const isWall = x === 0 || x === 11 || y === 0 || y === 6;
        if (isWall) {
          ctx.fillStyle = "#1F3D2B";
          ctx.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
        } else {
          ctx.fillStyle = (x + y) % 2 === 0 ? "#0e1311" : "#121815";
          ctx.fillRect(px, py, CELL, CELL);
        }
      }
    }

    // Drift lava tint along bottom row if drift > 0
    if (drift > 0) {
      ctx.fillStyle = `rgba(255, 77, 77, ${Math.min(0.45, drift / 180)})`;
      ctx.fillRect(CELL, 5 * CELL, 10 * CELL, CELL);
    }

    ctx.font = "22px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Inert non-.th crate at (4,1)
    ctx.fillText("📦", 4 * CELL + CELL / 2, 1 * CELL + CELL / 2);

    // Code Lock Door at (10,3)
    ctx.fillText(isUnlocked ? "🚪" : "🔒", 10 * CELL + CELL / 2, 3 * CELL + CELL / 2);

    // Enemy
    if (!isUnlocked) {
      const emoji = room.enemy.split(" ")[0] || "👾";
      ctx.fillText(emoji, enemyPos.x * CELL + CELL / 2, enemyPos.y * CELL + CELL / 2);
    }

    // Provenance Knight
    ctx.fillText("🛡️", player.x * CELL + CELL / 2, player.y * CELL + CELL / 2);
  }, [drift, enemyPos.x, enemyPos.y, isUnlocked, player.x, player.y, room.enemy]);

  const activeThFiles = useMemo(
    () => Array.from(new Set(ROOMS.map((r) => r.fileName).filter((f) => f.endsWith(".th")))),
    []
  );

  function restartRun() {
    setHp(5);
    setDrift(0);
    selectRoom(0);
  }

  function shareRank() {
    const text = `I reached ${getRank(xp)} (${xp} XP, ${codex.length}/${ROOMS.length} Codex rules) in TH DUNGEON: The Lost AST! Play at https://typehuman.cedzlabs.com/play`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <main className={`mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6 ${shaking ? "animate-pulse" : ""}`}>
      {/* Pixel HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
          <Link href="/community" className="text-muted-foreground hover:text-foreground">
            ← Community
          </Link>
          <span className="font-semibold text-primary">TH DUNGEON: The Lost AST</span>
          <span className="rounded bg-background px-2 py-0.5 text-foreground">
            Rank: {getRank(xp)} ({xp} XP)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded border border-border bg-background px-2.5 py-1">
            HP: {"❤️".repeat(hp) || "💀"}
          </span>
          <button
            type="button"
            onClick={() => setShowCodex((c) => !c)}
            className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1 text-foreground hover:bg-accent"
          >
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            Codex ({codex.length}/{ROOMS.length})
          </button>
          <button
            type="button"
            onClick={() => setCrtOn((c) => !c)}
            className="rounded border border-border bg-background px-2 py-1 text-muted-foreground hover:text-foreground"
          >
            CRT: {crtOn ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            aria-label="Toggle sound"
            onClick={() => setMuted((m) => !m)}
            className="rounded border border-border bg-background p-1.5 text-muted-foreground hover:text-foreground"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={shareRank}
            className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1 text-muted-foreground hover:text-foreground"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </button>
        </div>
      </div>

      {/* Drift Meter */}
      <div className="rounded-xl border border-border bg-card px-4 py-2.5 space-y-1.5">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            Float Drift Meter
          </span>
          <span className={drift >= 70 ? "text-red-400 font-semibold" : "text-muted-foreground"}>
            {drift}% (100% floods room)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-amber-400 transition-all"
            style={{ width: `${drift}%` }}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Rooms + .th-only World Filter */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="font-mono text-xs font-semibold text-foreground">
              Dungeon Zones (15 Rooms)
            </div>
            <div className="max-h-[300px] space-y-1.5 overflow-y-auto shadcn-scroll pr-1">
              {ROOMS.map((r, idx) => {
                const done = unlockedRooms.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => selectRoom(idx)}
                    className={`w-full rounded-lg border px-3 py-2 text-left font-mono text-xs transition-colors ${
                      idx === roomIdx
                        ? "border-primary bg-accent text-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>
                        {r.number}. {r.name}
                      </span>
                      <span className={done ? "text-emerald-400" : "text-muted-foreground"}>
                        {done ? "✓" : `+${r.xp}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-border pt-3 space-y-2">
              <div className="font-mono text-[11px] text-muted-foreground">
                Active .th World Files
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeThFiles.map((f) => (
                  <span
                    key={f}
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] ${
                      room.fileName === f
                        ? "border border-primary bg-primary/15 text-foreground"
                        : "border border-border bg-background text-muted-foreground"
                    }`}
                  >
                    <FileCode2 className="h-2.5 w-2.5" />
                    {f}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {INERT_NON_TH_FILES.map((f) => (
                  <span
                    key={f}
                    title="Not .th — the dungeon ignores this."
                    className="rounded border border-border/40 bg-background/40 px-2 py-0.5 font-mono text-[10px] text-muted-foreground/50 line-through"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Right: Dungeon Canvas + Real .th Terminal */}
        <section className="space-y-4 lg:col-span-8">
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[11px] text-primary">{room.zone}</div>
                <h1 className="text-lg font-semibold text-foreground">
                  Room {room.number}: {room.name}
                </h1>
              </div>
              <button
                type="button"
                onClick={restartRun}
                className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1 font-mono text-xs text-foreground hover:bg-accent"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restart
              </button>
            </div>

            <div className="relative flex justify-center overflow-x-auto rounded-lg border border-border bg-[#0A0A0B] p-3">
              <canvas ref={canvasRef} width={480} height={280} className="max-w-full rounded" />
              {crtOn && (
                <div className="pointer-events-none absolute inset-0 opacity-15 [background:repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(0,229,255,0.25)_2px,rgba(0,229,255,0.25)_4px)]" />
              )}
            </div>

            <div aria-live="polite" className="rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground">
              {hp <= 0 ? "💀 Out of HP! Click Restart to respawn." : roomNotice}
            </div>

            {/* Movement D-Pad */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <button type="button" aria-label="Left" onClick={() => movePlayer(-1, 0)} className="rounded border border-border bg-background p-2 hover:bg-accent"><ArrowLeft className="h-4 w-4" /></button>
                <button type="button" aria-label="Up" onClick={() => movePlayer(0, -1)} className="rounded border border-border bg-background p-2 hover:bg-accent"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" aria-label="Down" onClick={() => movePlayer(0, 1)} className="rounded border border-border bg-background p-2 hover:bg-accent"><ArrowDown className="h-4 w-4" /></button>
                <button type="button" aria-label="Right" onClick={() => movePlayer(1, 0)} className="rounded border border-border bg-background p-2 hover:bg-accent"><ArrowRight className="h-4 w-4" /></button>
                <span className="ml-2 font-mono text-[11px] text-muted-foreground">WASD / Arrows · Walk to 🚪 after unlocking</span>
              </div>
              {isUnlocked && roomIdx < ROOMS.length - 1 && (
                <button
                  type="button"
                  onClick={() => selectRoom(roomIdx + 1)}
                  className="rounded-md bg-primary px-3 py-1.5 font-mono text-xs font-semibold text-primary-foreground"
                >
                  Next Room →
                </button>
              )}
            </div>
          </div>

          {/* Code Lock Terminal */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                <Terminal className="h-3.5 w-3.5 text-primary" />
                Code Lock Prompt ({room.fileName})
              </div>
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="font-mono text-xs text-primary hover:underline"
              >
                {showHint ? "Hide Hint" : "Hint"}
              </button>
            </div>

            <p className="text-sm text-foreground">{room.prompt}</p>
            {showHint && (
              <div className="rounded border border-border bg-background px-3 py-2 font-mono text-xs text-muted-foreground">
                Hint: <span className="text-foreground">{room.hint}</span>
              </div>
            )}

            <textarea
              aria-label="Dungeon .th terminal"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              rows={5}
              spellCheck={false}
              className="w-full rounded-lg border border-border bg-background p-3 font-mono text-xs text-foreground outline-none sm:text-[13px]"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRunTerminal}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                <Play className="h-3.5 w-3.5" />
                Run .th in Dungeon
              </button>
              <Link
                href={`/doc/${room.docSlug}`}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-2 font-mono text-xs text-muted-foreground hover:text-foreground"
              >
                Read {room.docSlug} →
              </Link>
            </div>

            {execResult && (
              <div
                aria-live="polite"
                className={`rounded-lg border p-3 font-mono text-xs space-y-1.5 ${
                  execResult.passed
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : execResult.errorCode
                      ? "border-red-500/40 bg-red-500/10 text-red-300"
                      : "border-amber-500/40 bg-amber-500/10 text-amber-300"
                }`}
              >
                {execResult.logs.length > 0 && (
                  <div className="text-foreground">▷ OUTPUT: {execResult.logs.join(" | ")}</div>
                )}
                {execResult.errorMessage && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {execResult.errorMessage}
                    </span>
                    <Link href="/doc/Error-Codes" className="underline">
                      Read the rule →
                    </Link>
                  </div>
                )}
                {execResult.driftWarning && <div>🌊 {execResult.driftWarning}</div>}
                <div>{execResult.feedback}</div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Codex Modal */}
      {showCodex && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 px-4 backdrop-blur-sm"
          onClick={() => setShowCodex(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-border bg-card p-6 space-y-4 max-h-[80vh] overflow-y-auto shadcn-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 font-mono text-sm font-semibold text-foreground">
                <Sparkles className="h-4 w-4 text-primary" />
                AST Codex ({codex.length}/{ROOMS.length} Rules Mastered)
              </div>
              <button type="button" onClick={() => setShowCodex(false)} aria-label="Close codex">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {ROOMS.map((r) => {
                const unlocked = codex.includes(r.id);
                return (
                  <div
                    key={r.id}
                    className={`rounded-xl border p-3 text-xs space-y-1 ${
                      unlocked ? "border-emerald-500/40 bg-background" : "border-border bg-background/40 opacity-50"
                    }`}
                  >
                    <div className="font-mono font-semibold text-foreground">
                      {unlocked ? "✓" : "🔒"} {r.codexTitle}
                    </div>
                    <p className="text-muted-foreground">
                      {unlocked ? r.codexLesson : `Unlock Room ${r.number} (${r.name}) to learn this rule.`}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
