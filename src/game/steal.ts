import { STEAL_MAX_RATIO } from './data';

export interface StealParams {
  isNight: boolean;
  hasDog: boolean;
  guardDogs: number; // số chó thuê đang canh
  isRain: boolean;
}

/** Xác suất trộm thành công. Ban đêm dễ hơn, có chó thì khó hơn. */
export function stealChance(p: StealParams): number {
  let c = 0.55;
  if (p.isNight) c += 0.2;
  if (p.isRain) c += 0.05;
  if (p.hasDog) c -= 0.4;
  if (p.guardDogs > 0) c -= p.guardDogs >= 3 ? 0.4 : 0.25;
  return Math.max(0.05, Math.min(0.9, Math.round(c * 100) / 100));
}

/** Số món lấy được: tối đa 20% sản lượng chín, làm tròn xuống. */
export function computeStolen(ripeCount: number): number {
  if (ripeCount <= 0) return 0;
  return Math.floor(ripeCount * STEAL_MAX_RATIO);
}

export interface NpcTheftInput {
  ripe: Record<string, number>;
  shielded: boolean;
  dogs: number;
  rng?: () => number;
}

/** Cư dân / Cáo Trộm trộm vườn người chơi lúc sang ngày. */
export function computeNpcTheft(input: NpcTheftInput): {
  stolen: Record<string, number>;
  totalStolen: number;
  caughtByDog: boolean;
} {
  const rng = input.rng ?? Math.random;
  const stolen: Record<string, number> = {};
  let totalStolen = 0;
  const hasRipe = Object.values(input.ripe).some((n) => n > 0);
  if (input.shielded || !hasRipe) return { stolen, totalStolen, caughtByDog: false };
  if (input.dogs > 0 && rng() < (input.dogs >= 3 ? 0.85 : 0.6)) {
    return { stolen, totalStolen, caughtByDog: true };
  }
  for (const [item, count] of Object.entries(input.ripe)) {
    const n = computeStolen(count);
    if (n > 0) {
      stolen[item] = n;
      totalStolen += n;
    }
  }
  return { stolen, totalStolen, caughtByDog: false };
}
