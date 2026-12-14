import { useEffect, useRef, useState } from "react";
import { Game, H, MAX_AMMO, W, type HudState } from "@/game/engine";
import {
  emptyProgress, isBossLevel, levelReward, loadProgress, MAX_LEVEL, saveProgress,
  upgradeCost, UPGRADES, type Progress,
} from "@/game/progress";

type Screen = "menu" | "shop" | "play" | "result";

export function GalaxyFighter() {
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [screen, setScreen] = useState<Screen>("menu");
  const [level, setLevel] = useState(1);
  const [result, setResult] = useState<{ win: boolean; coins: number; level: number; score: number; kills: number } | null>(null);

  useEffect(() => { setProgress(loadProgress()); }, []);
  const update = (p: Progress) => { setProgress(p); saveProgress(p); };

  const finish = (win: boolean, earned: number, lvl: number, score: number, kills: number, duration: number) => {
    const reward = win ? levelReward(lvl) : 0;
    const coins = earned + reward;
    const next: Progress = {
      ...progress,
      coins: progress.coins + coins,
      unlocked: win ? Math.max(progress.unlocked, Math.min(MAX_LEVEL, lvl + 1)) : progress.unlocked,
      beaten: progress.beaten || (win && lvl === MAX_LEVEL),
      stats: {
        ...progress.stats,
        highScore: Math.max(progress.stats.highScore, score),
        gamesPlayed: progress.stats.gamesPlayed + 1,
        wins: progress.stats.wins + (win ? 1 : 0),
        losses: progress.stats.losses + (win ? 0 : 1),
        totalScore: progress.stats.totalScore + score,
        totalKills: progress.stats.totalKills + kills,
        totalPlayTime: progress.stats.totalPlayTime + Math.round(duration),
        levelsCompleted: progress.stats.levelsCompleted + (win ? 1 : 0),
        lastPlayedAt: new Date().toISOString(),
      },
    };
    update(next);
    setResult({ win, coins, level: lvl, score, kills });
    setScreen("result");
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
      <div className="w-full max-w-[480px]">
        {screen === "menu" && (
          <Menu progress={progress} onPlay={(l) => { setLevel(l); setScreen("play"); }} onShop={() => setScreen("shop")} />
        )}
        {screen === "shop" && <Shop progress={progress} onBuy={update} onBack={() => setScreen("menu")} />}
        {screen === "play" && <Play key={level} level={level} progress={progress} onEnd={finish} onQuit={() => setScreen("menu")} />}
        {screen === "result" && result && (
          <div className="panel text-center space-y-5 py-10">
            <h2 className="font-display text-4xl" style={{ color: result.win ? "var(--accent)" : "var(--destructive)" }}>
              {result.win ? (result.level === MAX_LEVEL ? "¡GALAXIA SALVADA!" : "NIVEL SUPERADO") : "DERRIBADO"}
            </h2>
            <p className="text-muted-foreground">Nivel {result.level}</p>
            <p className="text-2xl">+{result.coins} 🪙</p>
            <p className="text-lg">Puntuación: <strong>{result.score.toLocaleString("es-CO")}</strong></p>
            <p className="text-sm text-muted-foreground">Aliens derrotados: {result.kills}</p>
            <div className="flex gap-3 justify-center flex-wrap">
              {result.win && result.level < MAX_LEVEL && (
                <button className="btn-primary" onClick={() => { setLevel(result.level + 1); setScreen("play"); }}>Siguiente nivel</button>
              )}
              {!result.win && <button className="btn-primary" onClick={() => setScreen("play")}>Reintentar</button>}
              <button className="btn-ghost" onClick={() => setScreen("shop")}>Hangar</button>
              <button className="btn-ghost" onClick={() => setScreen("menu")}>Menú</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Menu({ progress, onPlay, onShop }: { progress: Progress; onPlay: (l: number) => void; onShop: () => void }) {
  return (
    <div className="space-y-5">
      <div className="text-center">
        <h1 className="font-display text-5xl tracking-wider text-primary drop-shadow-[0_0_18px_var(--primary)]">GALAXY<br />FIGHTER</h1>
        <p className="text-muted-foreground mt-2 text-sm">Derriba la invasión alien en 50 niveles</p>
      </div>
      <div className="flex justify-between items-center panel">
        <span className="text-xl">🪙 {progress.coins}</span>
        <button className="btn-primary" onClick={onShop}>Hangar de mejoras</button>
      </div>
      <div className="panel grid grid-cols-2 gap-2 text-sm">
        <p>🏆 Récord: <strong>{progress.stats.highScore.toLocaleString("es-CO")}</strong></p>
        <p>🎮 Partidas: <strong>{progress.stats.gamesPlayed}</strong></p>
        <p>👾 Eliminados: <strong>{progress.stats.totalKills}</strong></p>
        <p>✅ Niveles: <strong>{progress.stats.levelsCompleted}</strong></p>
        <p>🏅 Victorias: <strong>{progress.stats.wins}</strong></p>
        <p>⏱️ Tiempo: <strong>{Math.floor(progress.stats.totalPlayTime / 60)} min</strong></p>
      </div>
      <div className="panel">
        <p className="text-xs text-muted-foreground mb-3">Selecciona nivel · 👾 = jefe</p>
        <div className="grid grid-cols-10 gap-1.5">
          {Array.from({ length: MAX_LEVEL }, (_, i) => i + 1).map((l) => {
            const locked = l > progress.unlocked;
            const boss = isBossLevel(l);
            return (
              <button
                key={l} disabled={locked} onClick={() => onPlay(l)}
                aria-label={`Nivel ${l}`}
                className={`aspect-square rounded text-xs font-bold transition ${locked ? "bg-muted text-muted-foreground/40" : boss ? "bg-destructive text-white hover:scale-110" : "bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground"}`}
              >
                {boss && !locked ? "👾" : l}
              </button>
            );
          })}
        </div>
      </div>
      <p className="text-xs text-center text-muted-foreground">Mover: flechas / WASD o arrastra el dedo · Disparar: clic izquierdo sobre el juego · Bomba: clic derecho o B (o botón DISPARAR en el celular) · las balas aumentan según la vida de los enemigos · P para pausar</p>
    </div>
  );
}

function Shop({ progress, onBuy, onBack }: { progress: Progress; onBuy: (p: Progress) => void; onBack: () => void }) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <button className="btn-ghost" onClick={onBack}>← Volver</button>
        <h2 className="font-display text-2xl text-primary">HANGAR</h2>
        <span className="text-xl">🪙 {progress.coins}</span>
      </div>
      {UPGRADES.map((u) => {
        const lvl = progress.upgrades[u.id];
        const maxed = lvl >= u.max;
        const cost = upgradeCost(u, lvl);
        const can = !maxed && progress.coins >= cost;
        return (
          <div key={u.id} className="panel flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-bold">{u.name}</p>
              <p className="text-xs text-muted-foreground">{u.desc}</p>
              <div className="flex gap-1 mt-2">
                {Array.from({ length: u.max }, (_, i) => (
                  <span key={i} className={`h-2 flex-1 rounded-sm ${i < lvl ? "bg-primary" : "bg-muted"}`} />
                ))}
              </div>
            </div>
            <button
              disabled={!can}
              className="btn-primary shrink-0 w-24 disabled:opacity-40"
              onClick={() => onBuy({ ...progress, coins: progress.coins - cost, upgrades: { ...progress.upgrades, [u.id]: lvl + 1 } })}
            >
              {maxed ? "MÁX" : `🪙 ${cost}`}
            </button>
          </div>
        );
      })}
    </div>
  );
}

function Play({ level, progress, onEnd, onQuit }: { level: number; progress: Progress; onEnd: (win: boolean, coins: number, lvl: number, score: number, kills: number, duration: number) => void; onQuit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hud, setHud] = useState<HudState | null>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const gameRef = useRef<Game | null>(null);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const game = new Game(level, progress);
    gameRef.current = game;
    let raf = 0, last = performance.now(), done = false, hudT = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      if (!pausedRef.current) game.update(dt);
      game.draw(ctx);
      hudT += dt;
      if (hudT > 0.1) { hudT = 0; setHud(game.hud()); }
      if (game.over && game.endTimer <= 0 && !done) { done = true; endRef.current(game.over === "win", game.earned, level, game.score, game.kills, game.elapsed); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const kd = (e: KeyboardEvent) => {
      if (e.key === "p" || e.key === "Escape") { pausedRef.current = !pausedRef.current; setPaused(pausedRef.current); return; }
      game.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      if (e.key.startsWith("Arrow")) e.preventDefault();
    };
    const ku = (e: KeyboardEvent) => game.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    const toGame = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
    // mouse: hold left button to fire; touch: drag to move
    const pd = (e: PointerEvent) => {
      if (e.pointerType === "mouse") { if (e.button === 0) game.fireHeld = true; else if (e.button === 2) game.bombQueued = true; return; }
      game.pointer = toGame(e); canvas.setPointerCapture(e.pointerId);
    };
    const pm = (e: PointerEvent) => { if (game.pointer) game.pointer = toGame(e); };
    const pu = (e: PointerEvent) => { if (e.pointerType === "mouse") game.fireHeld = false; else game.pointer = null; };
    const mu = () => { game.fireHeld = false; };
    window.addEventListener("mouseup", mu);
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    canvas.addEventListener("pointerdown", pd); canvas.addEventListener("pointermove", pm);
    canvas.addEventListener("pointerup", pu); canvas.addEventListener("pointercancel", pu);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mouseup", mu);
      window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center text-sm">
        <span className="font-display text-primary">NIVEL {level}{isBossLevel(level) ? " · JEFE" : ""}</span>
        <span>{hud ? "❤️".repeat(Math.max(0, hud.hp)) + "🖤".repeat(Math.max(0, hud.maxHp - hud.hp)) : ""}{hud && hud.shield > 0 ? ` 🛡️${hud.shield}` : ""}</span>
        <span className={hud && hud.ammo <= 20 ? "text-destructive font-bold" : ""}>🔫 {hud?.ammo ?? MAX_AMMO}</span>
        <span>💣 {hud?.bombs ?? 0}</span>
        <span>🏆 {hud?.score.toLocaleString("es-CO") ?? 0}</span>
        <span>🪙 {hud?.coins ?? 0}</span>
      </div>
      {hud?.bossHp != null && (
        <div className="h-3 bg-muted rounded overflow-hidden"><div className="h-full bg-destructive transition-all" style={{ width: `${hud.bossHp * 100}%` }} /></div>
      )}
      <div className="relative">
        <canvas ref={canvasRef} width={W} height={H} className="w-full rounded-lg border border-border touch-none block" data-testid="game-canvas" />
        {paused && (
          <div className="absolute inset-0 bg-background/80 flex flex-col items-center justify-center gap-3 rounded-lg">
            <p className="font-display text-3xl">PAUSA</p>
            <button className="btn-primary" onClick={() => { pausedRef.current = false; setPaused(false); }}>Continuar</button>
            <button className="btn-ghost" onClick={onQuit}>Abandonar</button>
          </div>
        )}
      </div>
      <div className="flex justify-between items-center gap-2">
        <button
          className="btn-primary select-none touch-none flex-1 py-4 text-lg"
          onPointerDown={() => { if (gameRef.current) gameRef.current.fireHeld = true; }}
          onPointerUp={() => { if (gameRef.current) gameRef.current.fireHeld = false; }}
          onPointerLeave={() => { if (gameRef.current) gameRef.current.fireHeld = false; }}
          onPointerCancel={() => { if (gameRef.current) gameRef.current.fireHeld = false; }}
        >
          🔥 DISPARAR
        </button>
        <button className="btn-ghost text-xs" onClick={() => { pausedRef.current = !pausedRef.current; setPaused(pausedRef.current); }}>{paused ? "Continuar" : "Pausa"}</button>
      </div>
    </div>
  );
}