"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  BookOpen,
  FileCode2,
  Flame,
  HelpCircle,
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
  mode?: "hack" | "combat" | "craft" | "verify" | "complexity" | "cli";
  name: string;
  fileName: string;
  enemy: string;
  prompt: string;
  starterCode: string;
  secondaryFile?: string;
  secondaryCode?: string;
  hint: string;
  codexTitle: string;
  codexLesson: string;
  docSlug: string;
  errorCode: string;
  xp: number;
  layout?: string[];
}

const DEFAULT_LAYOUT = [
  "############",
  "#P..X......#",
  "#..........#",
  "#......E..D#",
  "#..........#",
  "#..I.......#",
  "############"
];

function parseRoomLayout(layout?: string[]) {
  const rows = layout && layout.length === 7 ? layout : DEFAULT_LAYOUT;
  let player = { x: 1, y: 1 };
  let door = { x: 10, y: 3 };
  let enemy = { x: 7, y: 3 };
  let crate = { x: 4, y: 1 };
  let item: { x: number; y: number } | null = null as { x: number; y: number } | null;
  const grid = rows.map((r, y) =>
    r.split("").map((ch, x) => {
      if (ch === "P") { player = { x, y }; return "."; }
      if (ch === "D") { door = { x, y }; return "."; }
      if (ch === "E") { enemy = { x, y }; return "."; }
      if (ch === "X") { crate = { x, y }; return "."; }
      if (ch === "I") { item = { x, y }; return "."; }
      return ch;
    })
  );
  return { grid, player, door, enemy, crate, item };
}

const ROOMS = roomsData as DungeonRoom[];
const INERT_NON_TH_FILES = ["package.json", "README.md", "tsconfig.json"];

type ActiveModal = null | "lock" | "battle" | "free-terminal" | "inventory" | "codex" | "hint" | "victory";

function getRank(xp: number): string {
  if (xp >= 2500) return ".th Legend";
  if (xp >= 1700) return "Provenance Lord";
  if (xp >= 1200) return "Polyglot Master";
  if (xp >= 800) return "Code Wizard";
  if (xp >= 500) return "AST Knight";
  if (xp >= 250) return "Sandbox Guardian";
  if (xp >= 100) return "Verified Human";
  return "Draft AI";
}

function getSquirrelSkin(xp: number): string {
  if (xp >= 800) return "👑";
  if (xp >= 250) return "🦊";
  return "🐿️";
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
    // ignore audio block
  }
}

export default function PlayPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const terminalRef = useRef<HTMLTextAreaElement | null>(null);

  const [roomIdx, setRoomIdx] = useState(0);
  const [code, setCode] = useState(ROOMS[0].starterCode);
  const [secondaryCode, setSecondaryCode] = useState(ROOMS[0].secondaryCode ?? "");
  const [craftTab, setCraftTab] = useState<"primary" | "secondary">("primary");
  const [freeCode, setFreeCode] = useState('use { startDungeon } from "@typehuman/dungeon"\n\nstartDungeon("Squirrel")');
  const [hp, setHp] = useState(5);
  const [xp, setXp] = useState(0);
  const [combo, setCombo] = useState(0);
  const [roomEnteredAt, setRoomEnteredAt] = useState<number>(() => Date.now());
  const [drift, setDrift] = useState(0);
  const [codex, setCodex] = useState<string[]>([]);
  const [inventory, setInventory] = useState<string[]>(["🔑 allow()"]);
  const [unlockedRooms, setUnlockedRooms] = useState<string[]>([]);
  const [crackedDoor, setCrackedDoor] = useState(false);
  const [floatingXp, setFloatingXp] = useState<string | null>(null);

  const [modal, setModal] = useState<ActiveModal>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [execResult, setExecResult] = useState<DungeonExecResult | null>(null);
  const [crtOn, setCrtOn] = useState(false);
  const [muted, setMuted] = useState(false);
  const [shaking, setShaking] = useState(false);

  const [hudNotice, setHudNotice] = useState("Walk with WASD/Arrows. Press E next to 🔒 or walk into 👾!");

  const room = ROOMS[roomIdx];
  const parsedRoom = useMemo(() => parseRoomLayout(room.layout), [room.layout]);
  const [player, setPlayer] = useState(parsedRoom.player);
  const [enemyPos, setEnemyPos] = useState({ ...parsedRoom.enemy, dy: 1 });
  const [itemPos, setItemPos] = useState<{ x: number; y: number; label: string } | null>(
    parsedRoom.item ? { x: parsedRoom.item.x, y: parsedRoom.item.y, label: "💎 dec()" } : null
  );
  const [tick, setTick] = useState(0);

  const isUnlocked = unlockedRooms.includes(room.id);
  const hasArmor = codex.includes(room.id);

  // Load saved state + ?room=6 or ?room=vault-door
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem("th_dungeon_save") || "null");
      if (saved) {
        if (typeof saved.xp === "number") setXp(saved.xp);
        if (typeof saved.hp === "number") setHp(Math.max(1, saved.hp));
        if (Array.isArray(saved.codex)) setCodex(saved.codex);
        if (Array.isArray(saved.inventory)) setInventory(saved.inventory);
        if (Array.isArray(saved.unlockedRooms)) setUnlockedRooms(saved.unlockedRooms);
      }
      const params = new URLSearchParams(window.location.search);
      const qRoom = params.get("room");
      if (qRoom) {
        const byId = ROOMS.findIndex((r) => r.id === qRoom);
        const byNum = ROOMS.findIndex((r) => String(r.number) === qRoom);
        const found = byId !== -1 ? byId : byNum;
        if (found !== -1) {
          setRoomIdx(found);
          setCode(ROOMS[found].starterCode);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "th_dungeon_save",
        JSON.stringify({ xp, hp, codex, inventory, unlockedRooms })
      );
    } catch {
      // ignore
    }
  }, [xp, hp, codex, inventory, unlockedRooms]);

  // Auto-focus terminal when lock/battle/free-terminal opens
  useEffect(() => {
    if (modal === "lock" || modal === "battle" || modal === "free-terminal") {
      setTimeout(() => terminalRef.current?.focus(), 40);
    }
  }, [modal]);

  const selectRoom = useCallback((idx: number) => {
    const r = ROOMS[idx];
    const parsed = parseRoomLayout(r.layout);
    setRoomIdx(idx);
    setCode(r.starterCode);
    setSecondaryCode(r.secondaryCode ?? "");
    setCraftTab("primary");
    setRoomEnteredAt(Date.now());
    setExecResult(null);
    setCrackedDoor(false);
    setHintsUsed(0);
    setModal(null);
    setPlayer(parsed.player);
    setEnemyPos({ ...parsed.enemy, dy: 1 });
    setItemPos(
      parsed.item
        ? { x: parsed.item.x, y: parsed.item.y, label: idx % 2 === 1 ? "💎 dec()" : "📜 π" }
        : null
    );
    setHudNotice(`Entered Room ${r.number}: ${r.name} (${r.fileName})`);
  }, []);

  function triggerShake() {
    setShaking(true);
    setTimeout(() => setShaking(false), 320);
  }

  function handleRunInModal() {
    if (modal === "free-terminal") {
      const res = runDungeonCode("free", freeCode);
      setExecResult(res);
      playTone(muted, res.errorCode ? 140 : 660, 0.08);
      return;
    }

    const res = runDungeonCode(room.id, code, secondaryCode);
    setExecResult(res);

    if (res.driftDelta !== 0) {
      if (res.driftDelta > 0) setCrackedDoor(true);
      setDrift((prev) => {
        const next = Math.max(0, Math.min(100, prev + res.driftDelta));
        if (next >= 100) {
          playTone(muted, 110, 0.2);
          triggerShake();
          setHp((h) => Math.max(0, h - 1));
          setHudNotice("🌊 Drift Meter hit 100%! Room flooded (-1 HP).");
          return 0;
        }
        return next;
      });
    }

    if (res.errorCode) {
      playTone(muted, 140, 0.14);
      triggerShake();
      setCombo(0);
      setHp((h) => Math.max(0, h - 1));
      setHudNotice(`Trap ${res.errorCode} triggered! (-1 HP)`);
      return;
    }

    if (res.passed) {
      playTone(muted, 880, 0.16);
      setCrackedDoor(false);
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      const fastBonus = Date.now() - roomEnteredAt < 30000 ? 25 : 0;
      const comboBonus = nextCombo >= 3 ? 30 : 0;
      const earned = room.xp + fastBonus + comboBonus;
      if (!unlockedRooms.includes(room.id)) {
        setUnlockedRooms((prev) => [...prev, room.id]);
        setCodex((prev) => (prev.includes(room.id) ? prev : [...prev, room.id]));
        setXp((prev) => prev + earned);
      }
      setFloatingXp(`+${earned} XP${comboBonus ? " COMBO!" : fastBonus ? " SPEED!" : ""}`);
      setTimeout(() => setFloatingXp(null), 1600);
      setHudNotice(`✨ Unlocked! Walk through 🚪 (right wall) to advance.`);
      if (roomIdx === ROOMS.length - 1) {
        setModal("victory");
      } else {
        setTimeout(() => setModal(null), 900);
      }
    } else {
      setCombo(0);
      playTone(muted, 240, 0.08);
    }
  }

  const isNearDoor = Math.abs(player.x - parsedRoom.door.x) + Math.abs(player.y - parsedRoom.door.y) <= 1;
  const isNearEnemy = !isUnlocked && Math.abs(player.x - enemyPos.x) + Math.abs(player.y - enemyPos.y) <= 1;

  const movePlayer = useCallback(
    (dx: number, dy: number) => {
      if (hp <= 0 || modal !== null) return;
      const nx = player.x + dx;
      const ny = player.y + dy;
      if (ny < 0 || ny >= parsedRoom.grid.length || nx < 0 || nx >= parsedRoom.grid[0].length) return;

      const tile = parsedRoom.grid[ny][nx];
      if (tile === "#" || tile === "T") {
        playTone(muted, 140, 0.04);
        return;
      }

      // Inert non-.th crate
      if (nx === parsedRoom.crate.x && ny === parsedRoom.crate.y) {
        setHudNotice(`📦 ${INERT_NON_TH_FILES[roomIdx % INERT_NON_TH_FILES.length]}: Not .th — the dungeon ignores this.`);
        return;
      }

      // Door tile
      if (nx === parsedRoom.door.x && ny === parsedRoom.door.y) {
        if (!isUnlocked) {
          setExecResult(null);
          setModal("lock");
          playTone(muted, 420, 0.06);
          return;
        }
        if (roomIdx < ROOMS.length - 1) {
          playTone(muted, 920, 0.12);
          selectRoom(roomIdx + 1);
          return;
        }
        setModal("victory");
        return;
      }

      // Enemy encounter
      if (!isUnlocked && nx === enemyPos.x && ny === enemyPos.y) {
        if (hasArmor) {
          playTone(muted, 660, 0.08);
          setHudNotice(`🛡️ Codex Armor active! ${room.enemy} flees.`);
        } else {
          setExecResult(null);
          setModal("battle");
          playTone(muted, 220, 0.1);
          return;
        }
      }

      // Item pickup
      if (itemPos && nx === itemPos.x && ny === itemPos.y) {
        playTone(muted, 740, 0.1);
        setInventory((prev) => (prev.includes(itemPos.label) ? prev : [...prev, itemPos.label]));
        setHudNotice(`Collected ${itemPos.label} into Inventory!`);
        setItemPos(null);
      }

      playTone(muted, 320, 0.02);
      setPlayer({ x: nx, y: ny });
    },
    [enemyPos.x, enemyPos.y, hasArmor, hp, isUnlocked, itemPos, modal, muted, player.x, player.y, room.enemy, roomIdx, selectRoom]
  );

  // Patrol enemy + weather tick when no modal open
  useEffect(() => {
    const weatherTimer = setInterval(() => setTick((t) => t + 1), 350);
    return () => clearInterval(weatherTimer);
  }, []);

  useEffect(() => {
    if (hp <= 0 || isUnlocked || modal !== null) return;
    const timer = setInterval(() => {
      setEnemyPos((prev) => {
        const ny = prev.y + prev.dy;
        const blocked =
          ny <= 0 ||
          ny >= parsedRoom.grid.length - 1 ||
          parsedRoom.grid[ny][prev.x] === "#" ||
          parsedRoom.grid[ny][prev.x] === "T";
        if (blocked) return { ...prev, dy: -prev.dy };
        return { ...prev, y: ny };
      });
    }, 650);
    return () => clearInterval(timer);
  }, [hp, isUnlocked, modal, parsedRoom.grid]);

  // Global keyboard controls
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "Escape") {
        setModal(null);
        return;
      }
      if (tag === "TEXTAREA" || tag === "INPUT") return;

      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
      const k = e.key.toLowerCase();
      if (k === "arrowup" || k === "w") movePlayer(0, -1);
      else if (k === "arrowdown" || k === "s") movePlayer(0, 1);
      else if (k === "arrowleft" || k === "a") movePlayer(-1, 0);
      else if (k === "arrowright" || k === "d") movePlayer(1, 0);
      else if (k === "e" || k === "enter") {
        if (isNearEnemy) {
          setExecResult(null);
          setModal("battle");
        } else if (isNearDoor || !isUnlocked) {
          setExecResult(null);
          setModal("lock");
        }
      } else if (k === "t") {
        setExecResult(null);
        setModal("free-terminal");
      } else if (k === "h") {
        setModal("hint");
      } else if (k === "i") {
        setModal("inventory");
      } else if (e.key === "?") {
        setModal("codex");
      } else if (k === "r") {
        selectRoom(roomIdx);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isNearDoor, isNearEnemy, isUnlocked, movePlayer, roomIdx, selectRoom]);

  // Render 12x7 Retro Canvas with Zone Biomes & Weather
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const CELL = 40;
    ctx.imageSmoothingEnabled = false;

    const isVault = room.number >= 6 && room.number <= 10;
    const isDepths = room.number >= 11;
    const wallColor = isDepths ? "#3b0764" : isVault ? "#78350f" : "#1F3D2B";
    const floorA = isDepths ? "#100a1c" : isVault ? "#171209" : "#0e1311";
    const floorB = isDepths ? "#150e24" : isVault ? "#1d170b" : "#121815";

    ctx.fillStyle = "#0A0A0B";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    parsedRoom.grid.forEach((row, y) => {
      row.forEach((tile, x) => {
        const px = x * CELL;
        const py = y * CELL;
        if (tile === "#") {
          ctx.fillStyle = wallColor;
          ctx.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
        } else if (tile === "~") {
          ctx.fillStyle = isVault ? "#7c2d12" : "#0c4a6e";
          ctx.fillRect(px, py, CELL, CELL);
          ctx.fillStyle = "rgba(0,229,255,0.18)";
          ctx.fillRect(px + ((tick * 4) % 16), py + 16, 14, 3);
        } else {
          ctx.fillStyle = (x + y) % 2 === 0 ? floorA : floorB;
          ctx.fillRect(px, py, CELL, CELL);
        }
      });
    });

    if (drift > 0) {
      ctx.fillStyle = `rgba(255, 77, 77, ${Math.min(0.45, drift / 180)})`;
      ctx.fillRect(CELL, 5 * CELL, 10 * CELL, CELL);
    }

    ctx.font = "22px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Room-specific props (bookshelves/shrines/trees)
    parsedRoom.grid.forEach((row, y) => {
      row.forEach((tile, x) => {
        if (tile === "T") {
          const propIcon = isDepths ? "📚" : isVault ? "🗿" : "🌲";
          ctx.fillText(propIcon, x * CELL + CELL / 2, y * CELL + CELL / 2);
        }
      });
    });

    // Inert non-.th crate
    ctx.fillText("📦", parsedRoom.crate.x * CELL + CELL / 2, parsedRoom.crate.y * CELL + CELL / 2);

    // Collectible item
    if (itemPos) {
      ctx.fillText(itemPos.label.split(" ")[0], itemPos.x * CELL + CELL / 2, itemPos.y * CELL + CELL / 2);
    }

    // Door / Cracked Door / Open Portal
    const doorIcon = isUnlocked ? "🚪" : crackedDoor ? "⚠️" : "🔒";
    ctx.fillText(doorIcon, parsedRoom.door.x * CELL + CELL / 2, parsedRoom.door.y * CELL + CELL / 2);

    if (!isUnlocked) {
      ctx.fillText(room.enemy.split(" ")[0] || "👾", enemyPos.x * CELL + CELL / 2, enemyPos.y * CELL + CELL / 2);
    }

    // Squirrel Player Sprite (unlocks skins with XP)
    ctx.fillText(getSquirrelSkin(xp), player.x * CELL + CELL / 2, player.y * CELL + CELL / 2);

    // Subtle weather overlay (rain in Swamp, gold dust in Vault, cyan sparks in Depths)
    ctx.fillStyle = isDepths
      ? "rgba(0, 229, 255, 0.28)"
      : isVault
        ? "rgba(255, 176, 32, 0.28)"
        : "rgba(110, 231, 183, 0.25)";
    for (let i = 0; i < 10; i++) {
      const wx = ((i * 53 + tick * 11) % (canvas.width - 20)) + 10;
      const wy = ((i * 37 + tick * 17) % (canvas.height - 20)) + 10;
      ctx.fillRect(wx, wy, isVault ? 2 : 1, isVault ? 2 : 6);
    }
  }, [crackedDoor, drift, enemyPos.x, enemyPos.y, isUnlocked, itemPos, parsedRoom, player.x, player.y, room.enemy, room.number, tick, xp]);

  const activeThFiles = useMemo(
    () => Array.from(new Set(ROOMS.map((r) => r.fileName).filter((f) => f.endsWith(".th")))),
    []
  );

  function shareRank() {
    const text = `I reached ${getRank(xp)} (${xp} XP, ${codex.length}/${ROOMS.length} Codex rules) in TH DUNGEON: The Lost AST! https://typehuman.cedzlabs.com/play`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <main className={`mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-4 ${shaking ? "animate-pulse" : ""}`}>
      {/* Retro Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2.5 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/community" className="text-muted-foreground hover:text-foreground">
            ← Community
          </Link>
          <span className="font-semibold text-primary">TH DUNGEON</span>
          <span className="rounded bg-background px-2 py-0.5 text-foreground">
            {getRank(xp)} · {xp} XP
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded border border-border bg-background px-2 py-0.5">
            {"❤️".repeat(hp) || "💀"}
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-0.5">
            <Flame className="h-3 w-3 text-amber-400" />
            Drift: {drift}%
          </span>
          <button type="button" onClick={() => setModal("codex")} className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-0.5 hover:bg-accent">
            <BookOpen className="h-3 w-3 text-primary" />
            Codex {codex.length}/{ROOMS.length} (?)
          </button>
          <button type="button" onClick={() => setCrtOn((c) => !c)} className="rounded border border-border bg-background px-2 py-0.5 text-muted-foreground hover:text-foreground">
            CRT: {crtOn ? "ON" : "OFF"}
          </button>
          <button type="button" aria-label="Toggle sound" onClick={() => setMuted((m) => !m)} className="rounded border border-border bg-background p-1 text-muted-foreground hover:text-foreground">
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button type="button" onClick={shareRank} className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-0.5 text-muted-foreground hover:text-foreground">
            <Share2 className="h-3 w-3" />
            Share
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Room Selector + .th-only World */}
        <aside className="space-y-3 lg:col-span-3">
          <div className="rounded-xl border border-border bg-card p-3 space-y-2">
            <div className="font-mono text-xs font-semibold text-foreground">
              Rooms (15)
            </div>
            <div className="max-h-[260px] space-y-1 overflow-y-auto shadcn-scroll pr-1">
              {ROOMS.map((r, idx) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => selectRoom(idx)}
                  className={`w-full rounded px-2.5 py-1.5 text-left font-mono text-[11px] flex items-center justify-between ${
                    idx === roomIdx ? "bg-accent text-foreground font-semibold" : "text-muted-foreground hover:bg-accent/40"
                  }`}
                >
                  <span className="truncate">{r.number}. {r.name}</span>
                  <span>{unlockedRooms.includes(r.id) ? "✓" : ""}</span>
                </button>
              ))}
            </div>

            <div className="border-t border-border pt-2 space-y-1.5">
              <div className="font-mono text-[10px] uppercase text-muted-foreground">Active .th World</div>
              <div className="flex flex-wrap gap-1">
                {activeThFiles.map((f) => (
                  <span key={f} className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] ${room.fileName === f ? "border border-primary text-foreground" : "border border-border text-muted-foreground"}`}>
                    <FileCode2 className="h-2.5 w-2.5" />
                    {f}
                  </span>
                ))}
                {INERT_NON_TH_FILES.map((f) => (
                  <span key={f} title="Not .th — the dungeon ignores this." className="rounded border border-border/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground/50 line-through">
                    {f}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Center In-World Game Viewport (Modals appear INSIDE here) */}
        <section className="lg:col-span-9 space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[11px] text-primary">{room.zone}</div>
                <h1 className="text-base font-semibold text-foreground">
                  Room {room.number}: {room.name} ({room.fileName})
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setExecResult(null);
                    setModal(isNearEnemy ? "battle" : "lock");
                  }}
                  className="rounded bg-primary px-3 py-1 font-semibold text-primary-foreground"
                >
                  Hack Lock (E)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExecResult(null);
                    setModal("free-terminal");
                  }}
                  className="rounded border border-border bg-background px-2.5 py-1 text-foreground hover:bg-accent"
                >
                  Terminal (T)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHp(5);
                    setDrift(0);
                    selectRoom(roomIdx);
                  }}
                  className="rounded border border-border bg-background p-1.5 text-muted-foreground hover:text-foreground"
                  aria-label="Restart room"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Canvas Viewport */}
            <div className="relative flex justify-center rounded-lg border border-border bg-[#0A0A0B] p-3">
              <canvas ref={canvasRef} width={480} height={280} className="max-w-full rounded" />
              {floatingXp && (
                <div className="pointer-events-none absolute top-6 right-12 animate-bounce font-mono text-sm font-bold text-emerald-400">
                  {floatingXp}
                </div>
              )}
              {crtOn && (
                <div className="pointer-events-none absolute inset-0 opacity-15 [background:repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(0,229,255,0.25)_2px,rgba(0,229,255,0.25)_4px)]" />
              )}

              {/* IN-WORLD RPG MODAL OVERLAY (Inside the game viewport!) */}
              {(modal === "lock" || modal === "battle" || modal === "free-terminal") && (
                <div
                  className={`absolute inset-2 z-20 flex flex-col justify-between rounded-xl border-2 bg-[#0A0A0B]/95 p-4 font-mono text-xs shadow-2xl ${
                    modal === "free-terminal"
                      ? "border-primary"
                      : room.mode === "combat" || modal === "battle"
                        ? "border-red-500"
                        : room.mode === "craft"
                          ? "border-emerald-400"
                          : room.mode === "verify"
                            ? "border-purple-400"
                            : room.mode === "complexity"
                              ? "border-amber-400"
                              : "border-primary"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
                    <span className="font-semibold text-primary">
                      {modal === "free-terminal"
                        ? "⌘ FREE-FORM .th TERMINAL"
                        : room.mode === "combat" || modal === "battle"
                          ? `⚔️ BATTLE: ${room.enemy}`
                          : room.mode === "craft"
                            ? `🔨 FORGING PACKAGE: ${room.name.toUpperCase()}`
                            : room.mode === "verify"
                              ? `🔐 VERIFYING AST: ${room.name.toUpperCase()}`
                              : room.mode === "complexity"
                                ? `⚡ ANALYZING BIG-O: ${room.name.toUpperCase()}`
                                : room.mode === "cli"
                                  ? `💻 CLI TERMINAL: ${room.name.toUpperCase()}`
                                  : `🔓 DECRYPTING: ${room.name.toUpperCase()}`}
                    </span>
                    <div className="flex items-center gap-2">
                      {modal !== "free-terminal" && (
                        <button type="button" onClick={() => setModal("hint")} className="text-muted-foreground hover:text-foreground">
                          [Hint: H]
                        </button>
                      )}
                      <button type="button" onClick={() => setModal(null)} className="text-muted-foreground hover:text-foreground">
                        [Esc]
                      </button>
                    </div>
                  </div>

                  {room.mode === "craft" && room.secondaryFile && modal !== "free-terminal" && (
                    <div className="flex gap-1.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setCraftTab("primary")}
                        className={`rounded px-2.5 py-1 text-[11px] ${craftTab === "primary" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-card text-muted-foreground"}`}
                      >
                        {room.fileName}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCraftTab("secondary")}
                        className={`rounded px-2.5 py-1 text-[11px] ${craftTab === "secondary" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-card text-muted-foreground"}`}
                      >
                        {room.secondaryFile}
                      </button>
                    </div>
                  )}

                  <p className="py-1.5 text-xs leading-relaxed text-foreground">
                    {modal === "free-terminal" ? "Experiment with @typehuman/dungeon or any .th code:" : room.prompt}
                  </p>

                  <textarea
                    ref={terminalRef}
                    aria-label="In-world dungeon terminal"
                    value={
                      modal === "free-terminal"
                        ? freeCode
                        : room.mode === "craft" && craftTab === "secondary"
                          ? secondaryCode
                          : code
                    }
                    onChange={(e) => {
                      if (modal === "free-terminal") setFreeCode(e.target.value);
                      else if (room.mode === "craft" && craftTab === "secondary") setSecondaryCode(e.target.value);
                      else setCode(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                        e.preventDefault();
                        handleRunInModal();
                      }
                    }}
                    rows={4}
                    spellCheck={false}
                    className="w-full rounded border border-border bg-card p-2.5 font-mono text-xs text-emerald-300 outline-none"
                  />

                  {execResult && (
                    <div
                      aria-live="polite"
                      className={`mt-2 rounded border px-2.5 py-1.5 text-[11px] ${
                        execResult.passed
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                          : execResult.errorCode
                            ? "border-red-500/40 bg-red-500/10 text-red-300"
                            : "border-amber-500/40 bg-amber-500/10 text-amber-300"
                      }`}
                    >
                      {execResult.logs.length > 0 && <div>▷ {execResult.logs.join(" | ")}</div>}
                      {execResult.errorMessage && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1">
                            <ShieldAlert className="h-3 w-3" />
                            {execResult.errorMessage}
                          </span>
                          <Link href="/doc/Error-Codes" className="underline">Rule →</Link>
                        </div>
                      )}
                      {execResult.driftWarning && <div>🌊 {execResult.driftWarning}</div>}
                      <div>{execResult.feedback}</div>
                    </div>
                  )}

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleRunInModal}
                      className="inline-flex items-center gap-1.5 rounded bg-primary px-3 py-1.5 font-semibold text-primary-foreground"
                    >
                      <Play className="h-3 w-3" />
                      Execute (⌘↵)
                    </button>
                    <Link href={`/doc/${room.docSlug}`} className="text-[11px] text-muted-foreground hover:text-foreground">
                      Docs: {room.docSlug} →
                    </Link>
                  </div>
                </div>
              )}

              {/* Hint / Inventory / Codex / Victory In-World Overlays */}
              {modal === "hint" && (
                <div className="absolute inset-4 z-20 flex flex-col justify-between rounded-xl border-2 border-amber-400 bg-[#0A0A0B]/95 p-5 font-mono text-xs">
                  <div className="flex justify-between text-amber-400 font-semibold">
                    <span>💡 ROOM HINT ({Math.min(3, hintsUsed + 1)}/3)</span>
                    <button type="button" onClick={() => setModal("lock")}>[Back]</button>
                  </div>
                  <p className="text-sm text-foreground">{room.hint}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setHintsUsed((h) => h + 1);
                      setModal("lock");
                    }}
                    className="self-start rounded bg-primary px-3 py-1.5 font-semibold text-primary-foreground"
                  >
                    Return to Terminal
                  </button>
                </div>
              )}

              {modal === "inventory" && (
                <div className="absolute inset-4 z-20 flex flex-col justify-between rounded-xl border-2 border-primary bg-[#0A0A0B]/95 p-5 font-mono text-xs">
                  <div className="flex justify-between font-semibold text-primary">
                    <span>🎒 INVENTORY</span>
                    <button type="button" onClick={() => setModal(null)}>[Esc]</button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {inventory.map((item) => (
                      <span key={item} className="rounded border border-border bg-card px-3 py-1.5 text-foreground">
                        {item}
                      </span>
                    ))}
                  </div>
                  <div className="text-muted-foreground">Walk over items in rooms to collect them.</div>
                </div>
              )}

              {modal === "victory" && (
                <div className="absolute inset-2 z-20 flex flex-col justify-between rounded-xl border-2 border-emerald-400 bg-[#0A0A0B]/95 p-5 font-mono text-xs">
                  <div className="text-lg font-bold text-emerald-400">
                    🏆 YOU RESTORED THE LOST AST!
                  </div>
                  <p className="text-sm text-foreground">
                    “English is for intent. TypeHuman (.th) is for deterministic truth.” — Rank: {getRank(xp)} ({xp} XP)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link href="/ide" className="rounded bg-primary px-3 py-1.5 font-semibold text-primary-foreground">
                      Open IDE →
                    </Link>
                    <Link href="/doc" className="rounded border border-border bg-card px-3 py-1.5 text-foreground">
                      Read Docs →
                    </Link>
                    <button type="button" onClick={() => setModal(null)} className="rounded border border-border px-3 py-1.5 text-muted-foreground">
                      Keep Exploring
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div aria-live="polite" className="rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground">
              {hp <= 0 ? "💀 Out of HP! Press R or Restart." : hudNotice}
            </div>

            {/* Bottom Controls + Inventory Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <button type="button" aria-label="Left" onClick={() => movePlayer(-1, 0)} className="rounded border border-border bg-background p-2 hover:bg-accent"><ArrowLeft className="h-4 w-4" /></button>
                <button type="button" aria-label="Up" onClick={() => movePlayer(0, -1)} className="rounded border border-border bg-background p-2 hover:bg-accent"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" aria-label="Down" onClick={() => movePlayer(0, 1)} className="rounded border border-border bg-background p-2 hover:bg-accent"><ArrowDown className="h-4 w-4" /></button>
                <button type="button" aria-label="Right" onClick={() => movePlayer(1, 0)} className="rounded border border-border bg-background p-2 hover:bg-accent"><ArrowRight className="h-4 w-4" /></button>
                <span className="ml-2 font-mono text-[10px] text-muted-foreground">
                  WASD · E Interact · T Terminal · H Hint · I Bag · ? Codex
                </span>
              </div>

              <div className="flex items-center gap-1.5 font-mono text-[11px]">
                <button type="button" onClick={() => setModal("inventory")} className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-1 text-foreground">
                  <Backpack className="h-3 w-3 text-primary" />
                  {inventory.join(" · ")}
                </button>
                <button type="button" onClick={() => setModal("hint")} className="rounded border border-border bg-background p-1 text-muted-foreground hover:text-foreground" aria-label="Hint">
                  <HelpCircle className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Codex Modal */}
      {modal === "codex" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 px-4 backdrop-blur-sm"
          onClick={() => setModal(null)}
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
              <button type="button" onClick={() => setModal(null)} aria-label="Close codex">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {ROOMS.map((r) => {
                const unlocked = codex.includes(r.id);
                return (
                  <Link
                    key={r.id}
                    href={`/doc/${r.docSlug}`}
                    className={`block rounded-xl border p-3 text-xs space-y-1 transition-colors hover:border-primary/50 ${
                      unlocked ? "border-emerald-500/40 bg-background" : "border-border bg-background/40 opacity-50"
                    }`}
                  >
                    <div className="font-mono font-semibold text-foreground">
                      {unlocked ? "✓" : "🔒"} {r.codexTitle}
                    </div>
                    <p className="text-muted-foreground">
                      {unlocked ? r.codexLesson : `Unlock Room ${r.number} (${r.name}) to learn this rule.`}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
