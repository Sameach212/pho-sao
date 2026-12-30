import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';
import { SAVE_VERSION } from './data';
import { createInitialState } from './state';
import type { GameState } from './types';

export const SAVE_KEY = 'phosao.save.current';
const BACKUP_MAGIC = 'pho-sao-backup';

export function isNative(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/** Đọc/ghi dữ liệu thô. App dùng Preferences, web dùng localStorage. */
export async function loadRaw(): Promise<string | null> {
  try {
    if (isNative()) {
      const r = await Preferences.get({ key: SAVE_KEY });
      return r.value ?? null;
    }
    return globalThis.localStorage?.getItem(SAVE_KEY) ?? null;
  } catch {
    return null;
  }
}

export async function saveRaw(data: string): Promise<void> {
  try {
    if (isNative()) {
      await Preferences.set({ key: SAVE_KEY, value: data });
    } else {
      globalThis.localStorage?.setItem(SAVE_KEY, data);
    }
  } catch (e) {
    console.warn('Không lưu được', e);
  }
}

export async function clearRaw(): Promise<void> {
  try {
    if (isNative()) await Preferences.remove({ key: SAVE_KEY });
    else globalThis.localStorage?.removeItem(SAVE_KEY);
  } catch {
    /* bỏ qua */
  }
}

export function serializeState(state: GameState): string {
  return JSON.stringify({ v: state.version, state });
}

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/** Gộp bản lưu cũ vào khung mới để cài đè bản mới không mất dữ liệu. */
export function migrateState(raw: unknown, now: number): GameState {
  const base = createInitialState(now);
  if (!isObject(raw)) return base;
  const src = isObject(raw.state) ? raw.state : raw;
  const out = base as unknown as Record<string, unknown>;
  for (const key of Object.keys(base)) {
    const v = (src as Record<string, unknown>)[key];
    if (v === undefined || v === null) continue;
    if (isObject(out[key]) && isObject(v)) {
      out[key] = { ...(out[key] as Record<string, unknown>), ...v };
    } else {
      out[key] = v;
    }
  }
  // Gộp sâu các nhánh quan trọng để không mất khoá mới thêm.
  const s = src as Partial<GameState>;
  const state = out as unknown as GameState;
  if (isObject(s.farm)) state.farm = { ...base.farm, ...s.farm };
  if (isObject(s.protection)) state.protection = { ...base.protection, ...s.protection };
  if (isObject(s.home)) state.home = { ...base.home, ...s.home };
  if (isObject(s.restaurant)) state.restaurant = { ...base.restaurant, ...s.restaurant };
  if (isObject(s.radio)) state.radio = { ...base.radio, ...s.radio };
  if (isObject(s.settings)) state.settings = { ...base.settings, ...s.settings };
  if (isObject(s.collection)) state.collection = { ...base.collection, ...s.collection };
  if (isObject(s.stats)) state.stats = { ...base.stats, ...s.stats };
  if (isObject(s.player)) state.player = { ...base.player, ...s.player };
  if (!isObject(s.residents)) state.residents = base.residents;
  else {
    for (const id of Object.keys(base.residents)) {
      if (s.residents[id]) state.residents[id] = { ...base.residents[id], ...s.residents[id] };
    }
  }
  if (!Array.isArray(state.unlocked) || state.unlocked.length === 0) state.unlocked = base.unlocked;
  if (!Array.isArray(state.newspaper)) state.newspaper = [];
  if (!Array.isArray(state.secrets)) state.secrets = [];
  if (!Array.isArray(state.pets)) state.pets = [];
  state.version = SAVE_VERSION;
  return state;
}

export function deserializeState(text: string | null, now: number): { state: GameState; fresh: boolean } {
  if (!text) return { state: createInitialState(now), fresh: true };
  try {
    const parsed: unknown = JSON.parse(text);
    return { state: migrateState(parsed, now), fresh: false };
  } catch {
    return { state: createInitialState(now), fresh: true };
  }
}

export function backupText(state: GameState, now: number): string {
  return JSON.stringify({ magic: BACKUP_MAGIC, v: SAVE_VERSION, exportedAt: new Date(now).toISOString(), state }, null, 2);
}

export function parseBackup(text: string, now: number): { ok: true; state: GameState; exportedAt?: string } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'File không phải JSON hợp lệ.' };
  }
  if (!isObject(parsed)) return { ok: false, error: 'Nội dung sao lưu không đúng.' };
  const payload = parsed.magic === BACKUP_MAGIC ? parsed.state : parsed.state ?? parsed;
  if (!isObject(payload)) return { ok: false, error: 'Thiếu dữ liệu game trong bản sao lưu.' };
  if (!('coins' in payload) && !('timeMinutes' in payload) && !('farm' in payload) && !('inventory' in payload)) {
    return { ok: false, error: 'Tệp này không phải bản sao lưu Phố Sao.' };
  }
  const version = Number((parsed as Record<string, unknown>).v ?? (payload as Record<string, unknown>).version ?? 1);
  if (!Number.isFinite(version) || version > SAVE_VERSION) {
    return { ok: false, error: 'Bản sao lưu thuộc phiên bản mới hơn. Hãy cập nhật game.' };
  }
  return { ok: true, state: migrateState(payload, now), exportedAt: String((parsed as Record<string, unknown>).exportedAt ?? '') };
}

export function backupFilename(now: number): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `phosao-saoluu-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;
}

/** Ghi bản sao lưu vào thư mục Documents (app) hoặc trả về để web tải xuống. */
export async function writeNativeBackup(filename: string, text: string): Promise<boolean> {
  if (!isNative()) return false;
  try {
    await Filesystem.writeFile({
      path: filename,
      data: text,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return true;
  } catch (e) {
    console.warn('Không ghi được tệp sao lưu', e);
    return false;
  }
}
