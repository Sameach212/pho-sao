import { FISH, FISH_BY_ID } from './data';
import type { FishDef } from './data';

export type FishingSpot = 'hoCa' | 'hoCongVien' | 'bien' | 'dao';

export interface FishCandidate {
  fish: FishDef;
  weight: number;
}

const RARITY_WEIGHT = { thuong: 10, hiem: 3, cucHiem: 0.9 } as const;

/** Danh sách cá có thể cắn ở điểm câu, theo thời tiết và thời gian. */
export function fishCandidates(spot: FishingSpot, isNight: boolean, isRain: boolean): FishCandidate[] {
  const out: FishCandidate[] = [];
  for (const f of FISH) {
    if (!f.where.includes(spot)) continue;
    if (f.nightOnly && !isNight) continue;
    if (f.rainOnly && !isRain) continue;
    let w = RARITY_WEIGHT[f.rarity];
    if (isRain && f.rarity !== 'thuong') w *= 1.7;
    if (isNight && f.rarity !== 'thuong') w *= 1.35;
    out.push({ fish: f, weight: w });
  }
  return out;
}

export function pickFish(spot: FishingSpot, isNight: boolean, isRain: boolean, rng: () => number = Math.random): FishDef | null {
  const list = fishCandidates(spot, isNight, isRain);
  if (list.length === 0) return null;
  const total = list.reduce((s, c) => s + c.weight, 0);
  let r = rng() * total;
  for (const c of list) {
    r -= c.weight;
    if (r <= 0) return c.fish;
  }
  return list[list.length - 1].fish;
}

export function fishById(id: string): FishDef | undefined {
  return FISH_BY_ID[id];
}

/** Thời gian chờ cá cắn (ms). Mưa thì nhanh hơn. */
export function biteDelay(isRain: boolean, rng: () => number = Math.random): number {
  const min = isRain ? 1200 : 1600;
  const max = isRain ? 3200 : 4500;
  return min + rng() * (max - min);
}

export function catchWeightKg(fishId: string, rng: () => number = Math.random): number {
  const f = FISH_BY_ID[fishId];
  const base = f ? { thuong: 0.6, hiem: 1.8, cucHiem: 3.2 }[f.rarity] : 0.5;
  return Math.round((base + rng() * base) * 10) / 10;
}

export function displayName(f: FishDef): string {
  return f.name;
}
