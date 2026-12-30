import { ANIMAL_BY_ID, CROP_BY_ID, FISH_BY_ID, seedId } from './data';
import type { AnimalState, FishState, PlotState, TileState } from './types';

export const TILE_SIZE = 10;
export const GRID = 10;
export const PLOT_OFFSETS: [number, number][] = [
  [-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4],
];
export const PLOTS_PER_TILE = 4;
export const FISH_GROW_MS = 30 * 60_000;
export const BREED_COOLDOWN_MS = 30 * 60_000;
export const WATER_VALID_MIN_MS = 30 * 60_000;

export function tileCenter(tx: number, ty: number): { x: number; z: number } {
  return { x: (tx - (GRID - 1) / 2) * TILE_SIZE, z: (ty - (GRID - 1) / 2) * TILE_SIZE };
}

export function tileKey(tx: number, ty: number): string {
  return `${tx},${ty}`;
}

export function parseTileKey(key: string): { tx: number; ty: number } {
  const [tx, ty] = key.split(',').map(Number);
  return { tx, ty };
}

export function plotWorldPos(tx: number, ty: number, index: number): { x: number; z: number } {
  const c = tileCenter(tx, ty);
  const [ox, oz] = PLOT_OFFSETS[index];
  return { x: c.x + ox, z: c.z + oz };
}

/** Hồi ban đầu: 4x4 ô quanh gốc toạ độ. Nhà ở ô (3,3). */
export function createInitialFarm(now: number): {
  tiles: Record<string, TileState>;
  animals: AnimalState[];
  pondFish: FishState[];
  hiredUntil: number;
  sprinkler: boolean;
  wellWishDay: number;
  growBoostUntil: number;
} {
  const tiles: Record<string, TileState> = {};
  for (let ty = 3; ty <= 6; ty++) {
    for (let tx = 3; tx <= 6; tx++) {
      let type: TileState['type'] = 'grass';
      if ((tx === 3 || tx === 4) && ty >= 4) type = 'field';
      if ((tx === 5 || tx === 6) && (ty === 4 || ty === 5)) type = 'pond';
      tiles[tileKey(tx, ty)] = type === 'field'
        ? { type, plots: [null, null, null, null] }
        : { type };
    }
  }
  // Vài luống rau có sẵn cho vườn ban đầu thêm sinh động (có luống sắp chín để thu hoạch ngay).
  const plant = (tx: number, ty: number, idx: number, crop: string, ageMin: number) => {
    const t = tiles[tileKey(tx, ty)];
    if (t && t.plots) {
      t.plots[idx] = { crop, plantedAt: now - ageMin * 60_000, wateredAt: now, lastHarvest: 0 };
    }
  };
  plant(3, 4, 0, 'cai', 6);
  plant(3, 4, 2, 'cai', 6);
  plant(3, 4, 1, 'rauMuong', 4);
  plant(3, 4, 3, 'rauMuong', 3);
  plant(4, 4, 0, 'cai', 2);
  plant(4, 4, 1, 'cai', 2);
  plant(4, 4, 2, 'rauMuong', 1);
  plant(4, 4, 3, 'rauMuong', 1);
  plant(3, 5, 0, 'caRot', 8);
  plant(3, 5, 1, 'caRot', 8);
  plant(3, 5, 2, 'caRot', 3);
  plant(3, 5, 3, 'caChua', 5);
  plant(4, 5, 0, 'caChua', 5);
  plant(4, 5, 1, 'caRot', 3);
  return {
    tiles,
    animals: [],
    pondFish: [makeFish('caChep', now, false, 0), makeFish('caVang', now, false, 1)],
    hiredUntil: 0,
    sprinkler: false,
    wellWishDay: 0,
    growBoostUntil: 0,
  };
}

export function countTiles(tiles: Record<string, TileState>, type?: TileState['type']): number {
  return Object.values(tiles).filter((t) => !type || t.type === type).length;
}

export function pondCapacity(tiles: Record<string, TileState>): number {
  return countTiles(tiles, 'pond') * 4;
}

export function waterValidMs(cropId: string): number {
  const def = CROP_BY_ID[cropId];
  if (!def) return WATER_VALID_MIN_MS;
  const growMs = def.growMin * 60_000;
  // Cây ăn quả giữ ẩm lâu: đủ cho cả lần lớn đầu và một chu kỳ ra quả.
  if (def.regrowMin) return growMs + def.regrowMin * 60_000;
  return Math.max(WATER_VALID_MIN_MS, growMs * 0.6);
}

export interface CropStatus {
  cropId: string;
  ratio: number; // 0..1
  ripe: boolean;
  readyAt: number;
  watered: boolean;
  ripeAt: number;
  isTree: boolean;
}

/** Trạng thái cây: lớn nhanh khi đủ nước (100%), thiếu nước chỉ 45%. */
export function cropStatus(plot: PlotState, now: number, raining = false): CropStatus {
  const def = CROP_BY_ID[plot.crop];
  if (!def) {
    return { cropId: plot.crop, ratio: 1, ripe: true, readyAt: now, watered: true, ripeAt: now, isTree: false };
  }
  const valid = waterValidMs(plot.crop);
  const watered = raining || (plot.wateredAt > 0 && now - plot.wateredAt < valid);
  const growMs = def.growMin * 60_000;
  const rate = watered ? 1 : 0.45;
  const elapsed = Math.max(0, now - plot.plantedAt);
  const isTree = !!def.regrowMin;
  const growRatio = (elapsed * rate) / growMs;
  const ripeAt = plot.plantedAt + growMs / rate;
  if (!isTree) {
    const ratio = Math.min(1, growRatio);
    return { cropId: plot.crop, ratio, ripe: growRatio >= 1, readyAt: ripeAt, watered, ripeAt, isTree };
  }
  const regrowMs = def.regrowMin! * 60_000;
  const sinceHarvest = plot.lastHarvest > 0 ? now - plot.lastHarvest : elapsed * rate - growMs;
  if (growRatio < 1) {
    return { cropId: plot.crop, ratio: Math.min(1, growRatio), ripe: false, readyAt: ripeAt, watered, ripeAt, isTree };
  }
  const fruitRipeAt = plot.lastHarvest > 0 ? plot.lastHarvest + regrowMs : ripeAt;
  const fruitRatio = plot.lastHarvest > 0 ? Math.max(0, Math.min(1, sinceHarvest / regrowMs)) : 1;
  return {
    cropId: plot.crop,
    ratio: 1,
    ripe: fruitRatio >= 1,
    readyAt: fruitRipeAt,
    watered,
    ripeAt: fruitRipeAt,
    isTree,
  };
}

/** Thu hoạch một luống. Trả về danh sách vật phẩm và luống còn lại (null nếu cây mất). */
export function harvestPlot(
  plot: PlotState,
  now: number,
  raining = false,
  rng: () => number = Math.random,
): { items: [string, number][]; keep: PlotState | null; grafted: boolean } | null {
  const st = cropStatus(plot, now, raining);
  if (!st.ripe) return null;
  const def = CROP_BY_ID[plot.crop]!;
  let count = def.kind === 'lua' ? 2 : def.kind === 'qua' || def.kind === 'keo' ? 2 : 1;
  if (plot.graftBonus) count += 1;
  if (def.kind === 'rau' && rng() < 0.2) count += 1;
  const items: [string, number][] = [[def.fruit, count]];
  if (def.kind === 'keo' && rng() < 0.35) items.push(['hatKeo', 1]);
  if (def.kind === 'qua' || def.kind === 'keo') {
    return { items, keep: { ...plot, lastHarvest: now, wateredAt: now }, grafted: !!plot.graftBonus };
  }
  return { items, keep: null, grafted: !!plot.graftBonus };
}

export function plantCrop(plot: PlotState | null, cropId: string, now: number, graft?: string, graftBonus?: number): PlotState | null {
  if (plot) return null;
  if (!CROP_BY_ID[cropId]) return null;
  return { crop: cropId, plantedAt: now, wateredAt: 0, lastHarvest: 0, graft, graftBonus };
}

export function seedItemForCrop(cropId: string): string {
  return cropId === 'keo' ? 'hatKeo' : seedId(cropId);
}

// ---------------- Vật nuôi ----------------
export const FEED_VALID_MS = 6 * 3_600_000;

export interface AnimalStatus {
  fed: boolean;
  canProduce: boolean;
  produce: string | null;
  readyAt: number;
  grown: boolean;
  sellValue: number;
}

export function animalStatus(a: AnimalState, now: number, day: number): AnimalStatus {
  const def = ANIMAL_BY_ID[a.kind];
  const fed = now < a.fedUntil;
  const feeds = a.lastFeedDay === day ? a.feedsToday : 0;
  if (!def) return { fed, canProduce: false, produce: null, readyAt: now, grown: true, sellValue: 0 };
  const grown = !def.growMin || now - a.bornAt >= def.growMin * 60_000;
  if (def.produce && def.intervalMin) {
    const interval = def.intervalMin * 60_000;
    const readyAt = Math.max(a.lastProduce, a.bornAt) + interval;
    const enough = def.feedTimesToFly ? feeds >= def.feedTimesToFly : fed;
    return { fed, canProduce: enough && now >= readyAt, produce: def.produce, readyAt, grown, sellValue: def.sell ?? 0 };
  }
  return { fed, canProduce: false, produce: null, readyAt: now, grown, sellValue: grown ? def.sell ?? 0 : Math.floor((def.sell ?? 0) * 0.4) };
}

export function feedAnimal(a: AnimalState, now: number, day: number): { flew: boolean } {
  if (a.lastFeedDay !== day) {
    a.lastFeedDay = day;
    a.feedsToday = 0;
  }
  a.fedUntil = now + FEED_VALID_MS;
  a.feedsToday += 1;
  const def = ANIMAL_BY_ID[a.kind];
  if (def?.feedTimesToFly && a.feedsToday >= def.feedTimesToFly) {
    a.flewAt = now;
    return { flew: true };
  }
  return { flew: false };
}

export function collectAnimal(a: AnimalState, now: number, day: number): string | null {
  const st = animalStatus(a, now, day);
  if (!st.canProduce || !st.produce) return null;
  a.lastProduce = now;
  if (ANIMAL_BY_ID[a.kind]?.feedTimesToFly) a.feedsToday = 0;
  return st.produce;
}

// ---------------- Cá hồ ----------------
let fishSeq = 0;
export function nextId(prefix: string): string {
  fishSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${fishSeq}_${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export function makeFish(species: string, now: number, rareColor: boolean, seq = 0, name?: string): FishState {
  const def = FISH_BY_ID[species];
  return {
    id: `f${now.toString(36)}${seq}${Math.floor(Math.random() * 1e5).toString(36)}`,
    species,
    bornAt: now,
    growMs: FISH_GROW_MS,
    rareColor,
    lastBreed: 0,
    name: name ?? def?.name ?? 'Cá',
  };
}

export function fishIsAdult(f: FishState, now: number): boolean {
  return now - f.bornAt >= f.growMs;
}

export function fishValue(f: FishState, now: number): number {
  const def = FISH_BY_ID[f.species];
  if (!def) return 0;
  const base = def.price * (fishIsAdult(f, now) ? 1 : 0.5) * (f.rareColor ? 2.5 : 1);
  return Math.max(1, Math.round(base));
}

export const RARE_COLOR_CHANCE = 0.08;

/** Lai hai cá trưởng thành. Trả về cá con mới, hoặc null nếu chưa đủ điều kiện. */
export function breedFish(a: FishState, b: FishState, now: number, rng: () => number = Math.random): FishState | null {
  if (a.id === b.id) return null;
  if (!fishIsAdult(a, now) || !fishIsAdult(b, now)) return null;
  if (now - a.lastBreed < BREED_COOLDOWN_MS || now - b.lastBreed < BREED_COOLDOWN_MS) return null;
  a.lastBreed = now;
  b.lastBreed = now;
  const species = rng() < 0.5 ? a.species : b.species;
  const rare = rng() < RARE_COLOR_CHANCE || (a.rareColor && b.rareColor);
  return makeFish(species, now, rare);
}
