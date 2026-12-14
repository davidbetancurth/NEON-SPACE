export type UpgradeId = "damage" | "fireRate" | "multiShot" | "speed" | "hp" | "shield" | "missiles";

export interface Upgrade {
  id: UpgradeId;
  name: string;
  desc: string;
  max: number;
  baseCost: number;
}

export const UPGRADES: Upgrade[] = [
  { id: "damage", name: "Cañón reforzado", desc: "+25% daño por disparo", max: 10, baseCost: 40 },
  { id: "fireRate", name: "Cadencia de fuego", desc: "Dispara más rápido", max: 10, baseCost: 35 },
  { id: "multiShot", name: "Disparo múltiple", desc: "Más proyectiles por ráfaga", max: 4, baseCost: 150 },
  { id: "speed", name: "Motores turbo", desc: "Mayor velocidad de vuelo", max: 6, baseCost: 30 },
  { id: "hp", name: "Blindaje", desc: "+1 punto de vida máximo", max: 7, baseCost: 60 },
  { id: "shield", name: "Escudo de energía", desc: "Bloquea golpes y se recarga", max: 5, baseCost: 120 },
  { id: "missiles", name: "Misiles teledirigidos", desc: "Lanza misiles que buscan aliens", max: 5, baseCost: 200 },
];

export function upgradeCost(u: Upgrade, level: number): number {
  return Math.round(u.baseCost * Math.pow(1.6, level));
}

export interface PlayerStats {
  highScore: number;
  gamesPlayed: number;
  wins: number;
  losses: number;
  totalScore: number;
  totalKills: number;
  totalPlayTime: number;
  levelsCompleted: number;
  lastPlayedAt: string | null;
}

export const emptyStats = (): PlayerStats => ({
  highScore: 0, gamesPlayed: 0, wins: 0, losses: 0, totalScore: 0,
  totalKills: 0, totalPlayTime: 0, levelsCompleted: 0, lastPlayedAt: null,
});

export interface Progress {
  coins: number;
  stats: PlayerStats;
  unlocked: number; // highest level available
  upgrades: Record<UpgradeId, number>;
  beaten: boolean;
}

export const emptyProgress = (): Progress => ({
  coins: 0,
  stats: emptyStats(),
  unlocked: 1,
  beaten: false,
  upgrades: { damage: 0, fireRate: 0, multiShot: 0, speed: 0, hp: 0, shield: 0, missiles: 0 },
});

const KEY = "galaxy-fighter-progress-v1";

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyProgress();
    const p = JSON.parse(raw) as Partial<Progress>;
    const base = emptyProgress();
    return { ...base, ...p, stats: { ...base.stats, ...(p.stats ?? {}) }, upgrades: { ...base.upgrades, ...(p.upgrades ?? {}) } };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(p: Progress) {
  localStorage.setItem(KEY, JSON.stringify(p));
}

/** Coins awarded for clearing a level. */
export function levelReward(level: number): number {
  return 20 + level * 8 + (level % 10 === 0 ? 150 : 0);
}

export const MAX_LEVEL = 50;
export const isBossLevel = (l: number) => l % 10 === 0;