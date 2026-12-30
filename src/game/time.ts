import {
  DAY_MIN, GAME_MIN_PER_MS, MARKET_MAX, MARKET_MIN, SEASONS, START_MINUTES, ZONE_BY_ID,
} from './data';
import type { Season, Weather } from './data';

/** Băm chuỗi/số thành số thực trong [0, 1). Ổn định, không cần trạng thái. */
export function hash01(key: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

export function hashRange(key: string, min: number, max: number): number {
  return min + hash01(key) * (max - min);
}

export interface Clock {
  day: number; // 1-based
  minuteOfDay: number;
  hour: number;
  minute: number;
  seasonIndex: number; // 0..3
  season: Season;
  seasonName: string;
  weather: Weather;
  isNight: boolean;
  isRain: boolean;
  isWeekendFestival: boolean;
  isMusicNight: boolean;
  isMidnight: boolean;
  timeLabel: string;
}

export function weatherOfDay(day: number): Weather {
  const r = hash01(`weather:${day}`);
  if (r < 0.5) return 'nang';
  if (r < 0.7) return 'mua';
  if (r < 0.86) return 'gio';
  return 'suong';
}

export function clockOf(timeMinutes: number, now: number): Clock {
  const total = Math.max(0, timeMinutes);
  const day = Math.floor(total / DAY_MIN) + 1;
  const minuteOfDay = Math.floor(total % DAY_MIN);
  const hour = Math.floor(minuteOfDay / 60);
  const minute = minuteOfDay % 60;
  const seasonIndex = Math.floor((day - 1) / 7) % 4;
  const seasonDef = SEASONS[seasonIndex];
  const weather = weatherOfDay(day);
  const isNight = hour >= 19 || hour < 5;
  const dow = new Date(now).getDay();
  return {
    day,
    minuteOfDay,
    hour,
    minute,
    seasonIndex,
    season: seasonDef.id,
    seasonName: seasonDef.name,
    weather,
    isNight,
    isRain: weather === 'mua',
    isWeekendFestival: dow === 6,
    isMusicNight: day % 3 === 0 && hour >= 20 && hour < 23,
    isMidnight: hour === 23 || hour === 0,
    timeLabel: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  };
}

export function seasonOfDay(day: number): Season {
  return SEASONS[Math.floor((day - 1) / 7) % 4].id;
}

/** Tiến thời gian game theo thời gian thật. Trả về ngày cũ/mới để xử lý sang ngày. */
export function advanceClock(
  state: { timeMinutes: number; lastTick: number },
  now: number,
): { changedDays: boolean; oldDay: number; newDay: number; elapsedMs: number } {
  const elapsedMs = Math.max(0, now - state.lastTick);
  const oldDay = Math.floor(Math.max(0, state.timeMinutes) / DAY_MIN) + 1;
  state.timeMinutes += elapsedMs * GAME_MIN_PER_MS;
  state.lastTick = now;
  const newDay = Math.floor(state.timeMinutes / DAY_MIN) + 1;
  return { changedDays: newDay !== oldDay, oldDay, newDay, elapsedMs };
}

/** Giá chợ: 70% đến 140% giá gốc, đổi mỗi ngày game. */
export function marketMultiplier(day: number, itemId: string): number {
  const r = hash01(`price:${day}:${itemId}`);
  return Math.round((MARKET_MIN + r * (MARKET_MAX - MARKET_MIN)) * 100) / 100;
}

export function marketPrice(baseSell: number, day: number, itemId: string): number {
  if (baseSell <= 0) return 0;
  return Math.max(1, Math.round(baseSell * marketMultiplier(day, itemId)));
}

export function forecastTrend(day: number, itemId: string): 'up' | 'down' | 'flat' {
  const today = marketMultiplier(day, itemId);
  const tomorrow = marketMultiplier(day + 1, itemId);
  if (tomorrow > today + 0.05) return 'up';
  if (tomorrow < today - 0.05) return 'down';
  return 'flat';
}

/** Khu mở khi đủ danh tiếng. */
export function zoneAvailable(zoneId: string, reputation: number): boolean {
  const z = ZONE_BY_ID[zoneId];
  return !!z && reputation >= z.repNeeded;
}

export { START_MINUTES };

/** Số giờ thật còn lại của một mốc thời gian (khiên, thuê...). */
export function hoursLeft(until: number, now: number): number {
  return Math.max(0, (until - now) / 3_600_000);
}
