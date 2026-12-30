import {
  ACCESSORIES, ANIMAL_BY_ID, ANIMALS, CROPS, CROP_BY_ID, DAY_MIN, DOG_HIRE, ENERGY_COST,
  FAMILY_ROLES, FISH, FISH_BY_ID, HIRES, ITEMS, LAND_BASE_COST, LAND_COST_STEP, MAX_ENERGY,
  POND_TILE_COST, RECIPES, RECIPE_BY_ID, RESIDENTS, RESIDENT_BY_ID, SECRETS, SHIELDS,
  SPRINKLER_COST, TUTORIAL_STEPS, ZONES, ZONE_BY_ID, itemName, seedId,
} from './data';
import type { RelationType } from './data';
import * as farm from './farming';
import type { FishingSpot } from './fishing';
import { fishCandidates } from './fishing';
import { saveRaw, serializeState } from './save';
import { computeNpcTheft, computeStolen, stealChance } from './steal';
import { advanceClock, clockOf, hash01, marketMultiplier, marketPrice } from './time';
import type { Clock } from './time';
import type { GameState, NewsItem, PetState, PlayerLook, PlotState, ResidentState, TileState } from './types';

export interface LogEntry {
  t: number;
  text: string;
  tone: 'good' | 'bad' | 'info';
}

export interface ActionResult {
  ok: boolean;
  message?: string;
}

export interface NpcView {
  def: (typeof RESIDENTS)[number];
  st: ResidentState;
  index: number;
  zone: string;
}

const LOG_LIMIT = 40;

export class Game {
  state: GameState;
  logs: LogEntry[] = [];
  selectedSeed: string | null = null;
  private listeners = new Set<() => void>();
  private logListeners = new Set<(e: LogEntry) => void>();
  private lastSalesAt: number;
  private tickCount = 0;

  constructor(state: GameState) {
    this.state = state;
    this.lastSalesAt = performance.now();
  }

  // ---------- hạ tầng ----------
  onChange(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  onLog(fn: (e: LogEntry) => void): () => void {
    this.logListeners.add(fn);
    return () => this.logListeners.delete(fn);
  }

  emit(): void {
    for (const fn of this.listeners) fn();
  }

  log(text: string, tone: LogEntry['tone'] = 'info'): void {
    const e: LogEntry = { t: Date.now(), text, tone };
    this.logs.push(e);
    if (this.logs.length > LOG_LIMIT) this.logs.shift();
    for (const fn of this.logListeners) fn(e);
  }

  clock(now: number = Date.now()): Clock {
    return clockOf(this.state.timeMinutes, now);
  }

  persist(): void {
    this.state.lastTick = Date.now();
    void saveRaw(serializeState(this.state));
  }

  // ---------- thời gian, năng lượng, tiền ----------
  tick(now: number = Date.now()): void {
    const adv = advanceClock(this.state, now);
    // Hồi năng lượng: 1 điểm mỗi phút thật
    const regen = Math.floor((now - this.state.energyAt) / 60_000);
    if (regen > 0) {
      this.state.energy = Math.min(MAX_ENERGY, this.state.energy + regen);
      this.state.energyAt += regen * 60_000;
      if (this.state.energy >= MAX_ENERGY) this.state.energyAt = now;
    }
    if (adv.changedDays) {
      let day = adv.oldDay;
      let guard = 0;
      while (day < adv.newDay && guard < 30) {
        day += 1;
        this.processNewDay(day, now);
        guard += 1;
      }
      this.emit();
    }
    this.tickCount++;
    if (this.tickCount % 30 === 0) this.autoWork(now);
    if (now - this.lastSalesAt > 20_000) {
      this.lastSalesAt = now;
      this.processRestaurantSales(now);
    }
  }

  spendEnergy(n: number): boolean {
    if (this.state.energy < n) {
      this.log('Hết năng lượng rồi. Nghỉ chút, ăn gì đó hoặc đi ngủ nhé.', 'bad');
      return false;
    }
    this.state.energy = Math.max(0, this.state.energy - n);
    this.state.energyAt = Date.now();
    return true;
  }

  addCoins(n: number): void {
    this.state.coins = Math.max(0, this.state.coins + n);
  }

  spendCoins(n: number): boolean {
    if (this.state.coins < n) {
      this.log(`Không đủ xu (cần ${n} xu).`, 'bad');
      return false;
    }
    this.state.coins -= n;
    return true;
  }

  addRep(n: number): void {
    const before = this.state.reputation;
    this.state.reputation = Math.max(0, before + n);
    if (n > 0) {
      for (const z of ZONES) {
        if (before < z.repNeeded && this.state.reputation >= z.repNeeded && !this.state.unlocked.includes(z.id)) {
          this.log(`Đủ danh tiếng mở ${z.name}! Vào Bản đồ để mở khu.`, 'good');
        }
      }
    }
  }

  // ---------- kho đồ ----------
  countItem(id: string): number {
    return this.state.inventory[id] ?? 0;
  }

  addItem(id: string, n = 1): void {
    if (n <= 0) return;
    this.state.inventory[id] = (this.state.inventory[id] ?? 0) + n;
    if (ITEMS[id]?.cat === 'thuySan') this.addCollection('fish', id);
    else if (ITEMS[id]?.cat === 'nong') this.addCollection('crops', id);
    else if (ITEMS[id]?.cat === 'mon') this.addCollection('dishes', id);
    else if (ITEMS[id]?.cat === 'dacBiet') this.addCollection('treasures', id);
  }

  removeItem(id: string, n = 1): boolean {
    if (this.countItem(id) < n) return false;
    this.state.inventory[id] = this.countItem(id) - n;
    if (this.state.inventory[id] <= 0) delete this.state.inventory[id];
    return true;
  }

  addCollection(kind: keyof GameState['collection'], id: string): void {
    const arr = this.state.collection[kind];
    if (!arr.includes(id)) {
      arr.push(id);
      this.log(`Sổ sưu tầm: đã thêm ${itemName(id)}!`, 'good');
    }
  }

  // ---------- di chuyển khu ----------
  travelTo(zoneId: string, now: number = Date.now()): ActionResult {
    const z = ZONE_BY_ID[zoneId];
    if (!z) return { ok: false, message: 'Khu không tồn tại.' };
    if (zoneId === this.state.zone) return { ok: true };
    if (!this.state.unlocked.includes(zoneId)) {
      if (this.state.reputation < z.repNeeded) {
        return { ok: false, message: `${z.name} cần ${z.repNeeded} danh tiếng (bạn có ${this.state.reputation}).` };
      }
      return { ok: false, message: `${z.name} chưa mở. Vào Bản đồ để mở khu (${z.unlockCost} xu).` };
    }
    if (z.nightOnly && !this.clock(now).isNight) {
      return { ok: false, message: 'Đảo Sao Đêm chỉ đi thuyền được khi trời tối (sau 19:00).' };
    }
    if (z.busCost > 0 && !this.spendCoins(z.busCost)) {
      return { ok: false, message: `Cần ${z.busCost} xu tiền xe.` };
    }
    this.state.zone = zoneId;
    this.addRep(0);
    this.tutorial('bus');
    this.log(`Đã đến ${z.name}.`, 'info');
    this.emit();
    this.persist();
    return { ok: true };
  }

  unlockZone(zoneId: string): ActionResult {
    const z = ZONE_BY_ID[zoneId];
    if (!z) return { ok: false, message: 'Khu không tồn tại.' };
    if (this.state.unlocked.includes(zoneId)) return { ok: false, message: 'Khu này đã mở.' };
    if (this.state.reputation < z.repNeeded) return { ok: false, message: `Cần ${z.repNeeded} danh tiếng.` };
    if (!this.spendCoins(z.unlockCost)) return { ok: false, message: `Cần ${z.unlockCost} xu.` };
    this.state.unlocked.push(zoneId);
    this.log(`Đã mở ${z.name}!`, 'good');
    this.emit();
    this.persist();
    return { ok: true };
  }

  // ---------- hướng dẫn ----------
  tutorial(stepId: string): void {
    const idx = TUTORIAL_STEPS.findIndex((s) => s.id === stepId);
    if (idx > this.state.tutorialStep && idx <= this.state.tutorialStep + 2) {
      this.state.tutorialStep = Math.min(TUTORIAL_STEPS.length - 1, idx + 1);
    }
  }

  // ---------- nông trại: ô đất ----------
  plotKey(tx: number, ty: number, i: number): string {
    return `${tx},${ty}#${i}`;
  }

  getTile(tx: number, ty: number): TileState | undefined {
    return this.state.farm.tiles[farm.tileKey(tx, ty)];
  }

  canExpandTo(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= farm.GRID || ty >= farm.GRID) return false;
    if (this.getTile(tx, ty)) return false;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    return dirs.some(([dx, dy]) => !!this.getTile(tx + dx, ty + dy));
  }

  landCost(): number {
    const owned = farm.countTiles(this.state.farm.tiles);
    return LAND_BASE_COST + LAND_COST_STEP * Math.max(0, owned - 16);
  }

  /** Vẽ thêm ô đất hoặc ô hồ lên lưới 10x10. */
  paintTile(tx: number, ty: number, type: 'field' | 'pond'): ActionResult {
    if (!this.canExpandTo(tx, ty)) return { ok: false, message: 'Chỉ mở được ô sát cạnh khu đang có.' };
    const cost = this.landCost() + (type === 'pond' ? POND_TILE_COST : 0);
    if (!this.spendCoins(cost)) return { ok: false, message: `Cần ${cost} xu để mở ô này.` };
    if (!this.spendEnergy(ENERGY_COST.paintTile)) return { ok: false, message: 'Hết năng lượng.' };
    this.state.farm.tiles[farm.tileKey(tx, ty)] = type === 'field'
      ? { type, plots: [null, null, null, null] }
      : { type };
    this.log(`Đã mở ô (${tx}, ${ty}) thành ${type === 'field' ? 'đất trồng' : 'hồ cá'}.`, 'good');
    this.emit();
    return { ok: true };
  }

  notifyChange(): void {
    this.emit();
  }

  /** Bấm nút hành động ở một ô đất: ưu tiên thu hoạch, rồi đến tưới, rồi trồng. */
  farmTileAction(tx: number, ty: number, now: number = Date.now()): ActionResult {
    const tile = this.getTile(tx, ty);
    if (!tile) return { ok: false, message: 'Ô này chưa mở.' };
    if (tile.type === 'pond') return { ok: false };
    if (tile.type !== 'field' || !tile.plots) return { ok: false, message: 'Ô cỏ này chưa phải đất trồng. Vào Nông trại → Lưới để vẽ đất.' };
    const clock = this.clock(now);
    const ripeIdx = tile.plots.map((p, i) => (p && farm.cropStatus(p, now, clock.isRain).ripe ? i : -1)).filter((i) => i >= 0);
    if (ripeIdx.length > 0) return this.harvestTile(tx, ty, now);
    const dryIdx = tile.plots.map((p, i) => (p && !farm.cropStatus(p, now, clock.isRain).watered ? i : -1)).filter((i) => i >= 0);
    if (dryIdx.length > 0) return this.waterTile(tx, ty, now);
    const emptyIdx = tile.plots.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);
    if (emptyIdx.length > 0) {
      const crop = this.resolveSeedCrop();
      if (!crop) return { ok: false, message: 'Không có hạt giống. Mua ở Cửa hàng hoặc chọn hạt trong Nông trại.' };
      return this.plantTile(tx, ty, crop, now);
    }
    return { ok: false, message: 'Cây đang lớn. Chờ chút nhé (hoặc tưới thêm nếu đất khô).' };
  }

  resolveSeedCrop(): string | null {
    if (this.selectedSeed && this.countItem(this.selectedSeed) > 0) {
      if (this.selectedSeed === 'hatKeo') return 'keo';
      const crop = CROPS.find((c) => seedId(c.id) === this.selectedSeed);
      if (crop) return crop.id;
    }
    for (const c of CROPS) {
      const sid = farm.seedItemForCrop(c.id);
      if (this.countItem(sid) > 0) return c.id;
    }
    return null;
  }

  plantTile(tx: number, ty: number, cropId: string, now: number = Date.now()): ActionResult {
    const tile = this.getTile(tx, ty);
    if (!tile || tile.type !== 'field' || !tile.plots) return { ok: false, message: 'Không phải đất trồng.' };
    const def = CROP_BY_ID[cropId];
    if (!def) return { ok: false, message: 'Loại cây không hợp lệ.' };
    const sid = farm.seedItemForCrop(cropId);
    if (this.countItem(sid) <= 0) return { ok: false, message: `Hết ${itemName(sid)}.` };
    const idx = tile.plots.findIndex((p) => !p);
    if (idx < 0) return { ok: false, message: 'Ô này trồng đầy rồi.' };
    if (!this.spendEnergy(ENERGY_COST.plant)) return { ok: false, message: 'Hết năng lượng.' };
    this.removeItem(sid, 1);
    tile.plots[idx] = farm.plantCrop(null, cropId, now)!;
    const g = this.state.flags['graft_' + cropId];
    if (typeof g === 'string') {
      tile.plots[idx] = farm.plantCrop(null, cropId, now, g, 1.6)!;
      delete this.state.flags['graft_' + cropId];
      this.log(`Đã trồng ${g} (cây ghép: nhanh hơn, sai quả hơn).`, 'good');
    } else {
      this.log(`Đã trồng ${def.name} ở (${tx}, ${ty}).`, 'info');
    }
    this.tutorial('plant');
    this.emit();
    return { ok: true };
  }

  waterTile(tx: number, ty: number, now: number = Date.now()): ActionResult {
    const tile = this.getTile(tx, ty);
    if (!tile || tile.type !== 'field' || !tile.plots) return { ok: false, message: 'Không phải đất trồng.' };
    const clock = this.clock(now);
    const dry = tile.plots.filter((p) => p && !farm.cropStatus(p, now, clock.isRain).watered);
    if (dry.length === 0) return { ok: false, message: clock.isRain ? 'Trời đang mưa, cây đã đủ nước.' : 'Cây ở ô này đã đủ nước.' };
    if (!this.spendEnergy(ENERGY_COST.water)) return { ok: false, message: 'Hết năng lượng.' };
    for (const p of dry) p!.wateredAt = now;
    this.log('Đã tưới nước.', 'info');
    this.tutorial('water');
    this.emit();
    return { ok: true };
  }

  harvestTile(tx: number, ty: number, now: number = Date.now()): ActionResult {
    const tile = this.getTile(tx, ty);
    if (!tile || tile.type !== 'field' || !tile.plots) return { ok: false, message: 'Không phải đất trồng.' };
    const clock = this.clock(now);
    const ripeIdx = tile.plots.map((p, i) => (p && farm.cropStatus(p, now, clock.isRain).ripe ? i : -1)).filter((i) => i >= 0);
    if (ripeIdx.length === 0) return { ok: false, message: 'Chưa có gì chín để thu hoạch.' };
    if (!this.spendEnergy(ENERGY_COST.harvest)) return { ok: false, message: 'Hết năng lượng.' };
    const gained: string[] = [];
    for (const i of ripeIdx) {
      const res = farm.harvestPlot(tile.plots[i]!, now, clock.isRain);
      if (!res) continue;
      tile.plots[i] = res.keep;
      for (const [id, n] of res.items) {
        this.addItem(id, n);
        gained.push(`${n} ${itemName(id)}`);
      }
      if (res.grafted) this.addRep(1);
    }
    this.log(`Thu hoạch: ${gained.join(', ')}.`, 'good');
    this.state.stats.totalEarned += 0; // giữ nguyên, chỉ tính khi bán
    this.tutorial('harvest');
    this.emit();
    return { ok: true, message: gained.join(', ') };
  }

  /** Thu hoạch toàn bộ ruộng (dùng cho nút "Thu hoạch hết" và người làm thuê). NoEnergy = miễn phí. */
  harvestAll(now: number = Date.now(), free = false): number {
    const clock = this.clock(now);
    let total = 0;
    for (const tile of Object.values(this.state.farm.tiles)) {
      if (tile.type !== 'field' || !tile.plots) continue;
      for (let i = 0; i < tile.plots.length; i++) {
        const p = tile.plots[i];
        if (!p || !farm.cropStatus(p, now, clock.isRain).ripe) continue;
        if (!free && !this.spendEnergy(ENERGY_COST.harvest)) break;
        const res = farm.harvestPlot(p, now, clock.isRain);
        if (!res) continue;
        tile.plots[i] = res.keep;
        for (const [id, n] of res.items) this.addItem(id, n);
        total++;
      }
    }
    return total;
  }

  waterAll(now: number = Date.now(), free = false): number {
    let n = 0;
    for (const tile of Object.values(this.state.farm.tiles)) {
      if (tile.type !== 'field' || !tile.plots) continue;
      for (const p of tile.plots) {
        if (!p) continue;
        if (p.wateredAt > 0 && now - p.wateredAt < farm.waterValidMs(p.crop)) continue;
        if (!free && !this.spendEnergy(ENERGY_COST.water)) break;
        p.wateredAt = now;
        n++;
      }
    }
    return n;
  }

  /** Ghép giống: chọn 2 nông sản khác loại trong kho (mỗi loại 1) + 25 xu → hạt ghép cho cây thứ nhất. */
  graftCrops(itemA: string, itemB: string): ActionResult {
    if (itemA === itemB) return { ok: false, message: 'Chọn hai loại khác nhau.' };
    const cropA = CROPS.find((c) => c.fruit === itemA);
    const cropB = CROPS.find((c) => c.fruit === itemB);
    if (!cropA || !cropB) return { ok: false, message: 'Chỉ ghép được rau, lúa, hoa, quả.' };
    if (this.countItem(itemA) < 1 || this.countItem(itemB) < 1) return { ok: false, message: 'Không đủ nguyên liệu.' };
    if (!this.spendCoins(25)) return { ok: false, message: 'Cần 25 xu.' };
    if (!this.spendEnergy(ENERGY_COST.craft)) return { ok: false, message: 'Hết năng lượng.' };
    this.removeItem(itemA, 1);
    this.removeItem(itemB, 1);
    const name = `${cropA.name} ghép ${cropB.name.toLowerCase()}`;
    this.state.flags['graft_' + cropA.id] = name;
    this.addRep(1);
    this.log(`Ghép giống thành công: ${name}. Trồng ${cropA.name} để dùng!`, 'good');
    this.emit();
    return { ok: true, message: name };
  }

  // ---------- vật nuôi ----------
  buyAnimal(kind: string): ActionResult {
    const def = ANIMAL_BY_ID[kind];
    if (!def) return { ok: false, message: 'Con giống không hợp lệ.' };
    if (def.price <= 0) return { ok: false, message: 'Con này không bán ở cửa hàng.' };
    if (!this.spendCoins(def.price)) return { ok: false, message: `Cần ${def.price} xu.` };
    this.addAnimal(kind);
    this.log(`Đã mua 1 ${def.name}.`, 'good');
    this.emit();
    return { ok: true };
  }

  addAnimal(kind: string, now: number = Date.now()): void {
    const def = ANIMAL_BY_ID[kind];
    const count = this.state.farm.animals.filter((a) => a.kind === kind).length;
    this.state.farm.animals.push({
      id: farm.nextId('a'),
      kind,
      name: `${def?.name ?? 'Con'} ${count + 1}`,
      bornAt: now,
      fedUntil: 0,
      lastProduce: now,
      feedsToday: 0,
      lastFeedDay: 0,
      flewAt: 0,
    });
  }

  feedAnimals(now: number = Date.now()): ActionResult {
    const day = this.clock(now).day;
    let fed = 0;
    const flewNames: string[] = [];
    for (const a of this.state.farm.animals) {
      if (a.kind === 'cho') continue;
      if (!this.spendEnergy(ENERGY_COST.feed)) break;
      const res = farm.feedAnimal(a, now, day);
      fed++;
      if (res.flew) {
        flewNames.push(a.name);
        for (const tile of Object.values(this.state.farm.tiles)) {
          if (tile.type !== 'field' || !tile.plots) continue;
          for (const p of tile.plots) if (p) p.wateredAt = now + 2 * 3_600_000;
        }
        this.state.farm.growBoostUntil = now + 2 * 3_600_000;
        this.tutorial('water');
      }
    }
    if (fed === 0) return { ok: false, message: 'Không còn năng lượng để cho ăn.' };
    if (flewNames.length > 0) {
      this.log(`${flewNames.join(', ')} no quá hóa mây, bay lên rải mưa xuống ruộng!`, 'good');
      this.queueNews('🐖', 'Heo Mây rải mưa', `${flewNames[0]} nhà bạn vừa bay lên trời rải mưa mát cả cánh đồng.`);
    } else {
      this.log(`Đã cho ${fed} con ăn.`, 'info');
    }
    this.emit();
    return { ok: true };
  }

  collectAnimals(now: number = Date.now()): ActionResult {
    const day = this.clock(now).day;
    const got: string[] = [];
    for (const a of this.state.farm.animals) {
      const item = farm.collectAnimal(a, now, day);
      if (item) {
        this.addItem(item, 1);
        got.push(itemName(item));
      }
    }
    if (got.length === 0) return { ok: false, message: 'Chưa có trứng/sữa. Nhớ cho ăn nhé!' };
    this.log(`Thu được: ${got.join(', ')}.`, 'good');
    this.emit();
    return { ok: true, message: got.join(', ') };
  }

  sellAnimal(id: string, now: number = Date.now()): ActionResult {
    const idx = this.state.farm.animals.findIndex((a) => a.id === id);
    if (idx < 0) return { ok: false, message: 'Không tìm thấy con này.' };
    const a = this.state.farm.animals[idx];
    if (a.kind === 'meoBuuTa' || a.kind === 'cao') return { ok: false, message: 'Bạn thân không bán đâu!' };
    if (a.kind === 'ho' || a.kind === 'cho') return { ok: false, message: 'Chó giữ vườn không bán.' };
    const st = farm.animalStatus(a, now, this.clock(now).day);
    if (!st.grown) return { ok: false, message: 'Còn nhỏ, chưa bán được.' };
    const value = Math.max(1, Math.round(st.sellValue));
    this.state.farm.animals.splice(idx, 1);
    this.addCoins(value);
    this.state.stats.totalEarned += value;
    this.log(`Đã bán ${a.name} được ${value} xu.`, 'good');
    this.emit();
    return { ok: true, message: `+${value} xu` };
  }

  feedPond(): void {
    // Cá hồ tự lớn theo thời gian; cho ăn giúp cá con lớn nhanh (giảm 5 phút).
    for (const f of this.state.farm.pondFish) f.bornAt -= 5 * 60_000;
  }

  breedPond(aIdx: number, bIdx: number, now: number = Date.now(), rng: () => number = Math.random): ActionResult {
    const list = this.state.farm.pondFish;
    if (!list[aIdx] || !list[bIdx]) return { ok: false, message: 'Chọn hai con cá.' };
    if (list.length >= farm.pondCapacity(this.state.farm.tiles)) return { ok: false, message: 'Hồ đã đầy. Bán bớt cá hoặc mở rộng hồ.' };
    if (!this.spendEnergy(1)) return { ok: false, message: 'Hết năng lượng.' };
    const child = farm.breedFish(list[aIdx], list[bIdx], now, rng);
    if (!child) return { ok: false, message: 'Cần hai cá trưởng thành, mỗi con nghỉ lai 30 phút.' };
    list.push(child);
    this.log(`Cá lai ra con mới: ${child.name}${child.rareColor ? ' MÀU HIẾM ✨' : ''}!`, 'good');
    if (child.rareColor) this.addRep(1);
    this.emit();
    return { ok: true, message: child.rareColor ? `${child.name} màu hiếm!` : child.name };
  }

  sellPondFish(idx: number, now: number = Date.now()): ActionResult {
    const list = this.state.farm.pondFish;
    const f = list[idx];
    if (!f) return { ok: false, message: 'Không có cá.' };
    const value = farm.fishValue(f, now);
    list.splice(idx, 1);
    this.addCoins(value);
    this.state.stats.totalEarned += value;
    this.addCollection('fish', f.species);
    this.log(`Bán ${f.name}${f.rareColor ? ' màu hiếm' : ''} được ${value} xu.`, 'good');
    this.emit();
    return { ok: true, message: `+${value} xu` };
  }

  releaseLanternFish(): ActionResult {
    if (this.countItem('caDenLong') < 1) return { ok: false, message: 'Bạn chưa có Cá Đèn Lồng. Câu vào đêm mưa nhé!' };
    if (this.state.farm.pondFish.length >= farm.pondCapacity(this.state.farm.tiles)) return { ok: false, message: 'Hồ đã đầy.' };
    this.removeItem('caDenLong', 1);
    this.state.farm.pondFish.push(farm.makeFish('caDenLong', Date.now(), false));
    this.addRep(2);
    this.log('Thả Cá Đèn Lồng vào hồ. Cả hồ cá phát sáng lung linh!', 'good');
    this.queueNews('🏮', 'Hồ cá phát sáng', 'Hồ cá nhà bạn vừa thả Cá Đèn Lồng, đêm xuống sáng rực cả nông trại.');
    this.emit();
    return { ok: true };
  }

  pondGlows(): boolean {
    return this.state.farm.pondFish.some((f) => f.species === 'caDenLong');
  }

  hireWorker(hours: number): ActionResult {
    const h = HIRES.find((x) => x.hours === hours);
    if (!h) return { ok: false, message: 'Gói thuê không hợp lệ.' };
    if (!this.spendCoins(h.cost)) return { ok: false, message: `Cần ${h.cost} xu.` };
    const now = Date.now();
    this.state.farm.hiredUntil = Math.max(now, this.state.farm.hiredUntil) + h.hours * 3_600_000;
    this.log(`Đã thuê người làm ${h.hours} giờ. Họ sẽ tưới, cho ăn và thu hoạch giúp.`, 'good');
    this.emit();
    return { ok: true };
  }

  buySprinkler(): ActionResult {
    if (this.state.farm.sprinkler) return { ok: false, message: 'Đã có máy tưới.' };
    if (!this.spendCoins(SPRINKLER_COST)) return { ok: false, message: `Cần ${SPRINKLER_COST} xu.` };
    this.state.farm.sprinkler = true;
    this.log('Đã mua máy tưới. Máy tự tưới cả ruộng mỗi lần đất khô.', 'good');
    this.emit();
    return { ok: true };
  }

  autoWork(now: number): void {
    if (this.state.farm.sprinkler) {
      for (const tile of Object.values(this.state.farm.tiles)) {
        if (tile.type !== 'field' || !tile.plots) continue;
        for (const p of tile.plots) {
          if (p && (p.wateredAt === 0 || now - p.wateredAt >= farm.waterValidMs(p.crop))) p.wateredAt = now;
        }
      }
    }
    if (now < this.state.farm.hiredUntil) {
      this.waterAll(now, true);
      const day = this.clock(now).day;
      for (const a of this.state.farm.animals) {
        if (a.kind !== 'cho' && now >= a.fedUntil) farm.feedAnimal(a, now, day);
      }
      const n = this.harvestAll(now, true);
      if (n > 0) this.log(`Người làm thu hoạch giúp ${n} luống.`, 'info');
    }
  }

  // ---------- chợ, cửa hàng, nấu ăn ----------
  price(itemId: string, now: number = Date.now()): number {
    const def = ITEMS[itemId];
    if (!def) return 0;
    return marketPrice(def.sell, this.clock(now).day, itemId);
  }

  multiplier(itemId: string, now: number = Date.now()): number {
    return marketMultiplier(this.clock(now).day, itemId);
  }

  sellItem(itemId: string, qty: number, now: number = Date.now()): ActionResult {
    if (qty <= 0) return { ok: false, message: 'Số lượng không hợp lệ.' };
    if (this.countItem(itemId) < qty) return { ok: false, message: 'Không đủ hàng.' };
    const unit = this.price(itemId, now);
    if (unit <= 0) return { ok: false, message: 'Món này không bán được.' };
    const total = unit * qty;
    this.removeItem(itemId, qty);
    this.addCoins(total);
    this.state.stats.totalEarned += total;
    this.state.stats.totalSold += total;
    this.addRep(Math.max(1, Math.floor(total / 120)));
    this.tutorial('sell');
    this.log(`Bán ${qty} ${itemName(itemId)} được ${total} xu.`, 'good');
    this.emit();
    return { ok: true, message: `+${total} xu` };
  }

  seedPrice(cropId: string): number {
    const def = CROP_BY_ID[cropId];
    return def ? Math.max(2, Math.ceil(def.seedCost * 1.6)) : 0;
  }

  buySeed(cropId: string, qty = 1): ActionResult {
    const def = CROP_BY_ID[cropId];
    if (!def || def.kind === 'keo') return { ok: false, message: 'Hạt này không bán.' };
    const cost = this.seedPrice(cropId) * qty;
    if (!this.spendCoins(cost)) return { ok: false, message: `Cần ${cost} xu.` };
    const sid = seedId(cropId);
    this.addItem(sid, qty);
    this.tutorial('shop');
    this.log(`Đã mua ${qty} ${itemName(sid)} (−${cost} xu).`, 'info');
    this.emit();
    return { ok: true };
  }

  buySpecial(itemId: string, cost: number, qty = 1): ActionResult {
    if (!ITEMS[itemId]) return { ok: false, message: 'Món không có.' };
    if (!this.spendCoins(cost * qty)) return { ok: false, message: `Cần ${cost * qty} xu.` };
    this.addItem(itemId, qty);
    this.log(`Đã mua ${qty} ${itemName(itemId)} (−${cost * qty} xu).`, 'info');
    this.emit();
    return { ok: true };
  }

  buyShield(hours: number): ActionResult {
    const s = SHIELDS.find((x) => x.hours === hours);
    if (!s) return { ok: false, message: 'Gói khiên không hợp lệ.' };
    if (!this.spendCoins(s.cost)) return { ok: false, message: `Cần ${s.cost} xu.` };
    const now = Date.now();
    this.state.protection.shieldUntil = Math.max(now, this.state.protection.shieldUntil) + s.hours * 3_600_000;
    this.log(`Đã bật khiên bảo vệ ${s.hours} giờ.`, 'good');
    this.emit();
    return { ok: true };
  }

  hireDogs(n: 1 | 3): ActionResult {
    const cost = n === 1 ? DOG_HIRE.cost1 : DOG_HIRE.cost3;
    if (!this.spendCoins(cost)) return { ok: false, message: `Cần ${cost} xu.` };
    const now = Date.now();
    this.state.protection.dogsUntil = Math.max(now, this.state.protection.dogsUntil) + DOG_HIRE.hours * 3_600_000;
    this.state.protection.dogs = n;
    this.log(`Đã thuê đội ${n} chó canh vườn 24 giờ.`, 'good');
    this.emit();
    return { ok: true };
  }

  activeGuardDogs(now: number = Date.now()): number {
    let dogs = now < this.state.protection.dogsUntil ? this.state.protection.dogs : 0;
    dogs += this.state.farm.animals.filter((a) => a.kind === 'cho').length;
    dogs += this.state.pets.filter((p) => p.kind === 'cho').length;
    return dogs;
  }

  canCook(recipeId: string): boolean {
    const r = RECIPE_BY_ID[recipeId];
    if (!r) return false;
    return r.inputs.every(([id, n]) => this.countItem(id) >= n);
  }

  cook(recipeId: string): ActionResult {
    const r = RECIPE_BY_ID[recipeId];
    if (!r) return { ok: false, message: 'Món không tồn tại.' };
    if (!this.canCook(recipeId)) return { ok: false, message: 'Thiếu nguyên liệu.' };
    if (this.state.energy < r.energy) return { ok: false, message: 'Hết năng lượng.' };
    this.spendEnergy(r.energy);
    for (const [id, n] of r.inputs) this.removeItem(id, n);
    this.state.restaurant.stock[recipeId] = (this.state.restaurant.stock[recipeId] ?? 0) + 1;
    this.state.stats.dishesCooked += 1;
    this.addCollection('dishes', recipeId);
    this.log(`Đã nấu ${r.name}. Mang ra quán bán nhé!`, 'good');
    this.emit();
    return { ok: true };
  }

  toggleMenu(recipeId: string): ActionResult {
    const menu = this.state.restaurant.menu;
    const i = menu.indexOf(recipeId);
    if (i >= 0) {
      menu.splice(i, 1);
      this.emit();
      return { ok: true, message: 'Đã bỏ khỏi thực đơn.' };
    }
    if (menu.length >= 3) return { ok: false, message: 'Thực đơn tối đa 3 món.' };
    menu.push(recipeId);
    this.emit();
    return { ok: true, message: 'Đã thêm vào thực đơn.' };
  }

  eatDish(recipeId: string): ActionResult {
    if (this.countItem(recipeId) < 1) return { ok: false, message: 'Không có món này trong kho.' };
    this.removeItem(recipeId, 1);
    this.state.energy = Math.min(MAX_ENERGY, this.state.energy + 25);
    this.log(`Ăn ${itemName(recipeId)}: hồi 25 năng lượng.`, 'good');
    this.emit();
    return { ok: true };
  }

  eatSimplet(productId: string): ActionResult {
    if (this.countItem(productId) < 1) return { ok: false, message: 'Không có.' };
    this.removeItem(productId, 1);
    this.state.energy = Math.min(MAX_ENERGY, this.state.energy + 15);
    this.log(`Ăn ${itemName(productId)}: hồi 15 năng lượng.`, 'good');
    this.emit();
    return { ok: true };
  }

  processRestaurantSales(now: number): void {
    const r = this.state.restaurant;
    const steps = Math.min(10, Math.floor((now - r.salesAt) / 20_000));
    if (steps <= 0) return;
    r.salesAt += steps * 20_000;
    if (r.menu.length === 0) return;
    let changed = false;
    for (let s = 0; s < steps; s++) {
      const available = r.menu.filter((id) => (r.stock[id] ?? 0) > 0);
      if (available.length === 0) break;
      const chance = Math.min(0.85, 0.2 + this.state.reputation / 250 + available.length * 0.08);
      const rnd = hash01(`rest:${this.clock(now).day}:${r.salesAt}:${s}`);
      if (rnd > chance) continue;
      const dish = available[Math.floor(rnd * 1000) % available.length];
      const def = RECIPE_BY_ID[dish];
      if (!def) continue;
      r.stock[dish] -= 1;
      if (r.stock[dish] <= 0) delete r.stock[dish];
      const income = Math.round(def.sell * (1.15 + Math.min(0.35, this.state.reputation / 400)));
      this.addCoins(income);
      r.totalSold += 1;
      this.state.stats.totalEarned += income;
      this.addRep(1);
      changed = true;
    }
    if (changed) this.emit();
  }

  // ---------- cư dân, quan hệ ----------
  residentZone(id: string, now: number = Date.now()): string {
    const def = RESIDENT_BY_ID[id];
    if (!def) return 'town';
    const h = this.clock(now).hour;
    if (h >= 6 && h < 11) return def.hangouts.sang;
    if (h >= 11 && h < 14) return def.hangouts.trua;
    if (h >= 14 && h < 19) return def.hangouts.chieu;
    return def.hangouts.toi;
  }

  residentsInZone(zoneId: string, now: number = Date.now()): NpcView[] {
    const out: NpcView[] = [];
    let index = 0;
    for (const def of RESIDENTS) {
      const inZone = this.residentZone(def.id, now) === zoneId;
      if (inZone) out.push({ def, st: this.state.residents[def.id], index: out.length, zone: zoneId });
      index++;
    }
    void index;
    return out;
  }

  residentState(id: string): ResidentState {
    return this.state.residents[id];
  }

  private computeRelation(st: ResidentState): RelationType {
    if (FAMILY_ROLES.includes(st.relation) || st.relation === 'nguoiYeu' || st.relation === 'voChong' || st.relation === 'doiThu') return st.relation;
    if (st.affinity >= 85) return 'banThan';
    if (st.affinity >= 55) return 'ban';
    if (st.affinity >= 25) return 'quen';
    return 'nguoiLa';
  }

  changeAffinity(id: string, delta: number, memory?: string, now: number = Date.now()): void {
    const st = this.state.residents[id];
    if (!st) return;
    st.affinity = Math.max(0, Math.min(100, st.affinity + delta));
    st.relation = this.computeRelation(st);
    if (memory) {
      st.memories.push({ t: now, text: memory });
      if (st.memories.length > 12) st.memories.shift();
    }
  }

  talkTo(id: string, now: number = Date.now()): ActionResult {
    const def = RESIDENT_BY_ID[id];
    const st = this.state.residents[id];
    if (!def || !st) return { ok: false, message: 'Không có cư dân này.' };
    const day = this.clock(now).day;
    const first = st.lastTalkDay !== day;
    st.met = true;
    if (first) {
      st.lastTalkDay = day;
      this.changeAffinity(id, 3, undefined, now);
      st.relation = this.computeRelation(st);
    } else {
      this.changeAffinity(id, 0, undefined, now);
    }
    this.emit();
    return { ok: true, message: 'talk' };
  }

  giveGift(id: string, itemId: string, now: number = Date.now()): ActionResult {
    const def = RESIDENT_BY_ID[id];
    const st = this.state.residents[id];
    if (!def || !st) return { ok: false, message: 'Không có cư dân này.' };
    if (this.countItem(itemId) < 1) return { ok: false, message: 'Bạn không có món quà này.' };
    const day = this.clock(now).day;
    if (st.lastGiftDay === day) return { ok: false, message: `${def.name} đã nhận quà hôm nay rồi. Mai nhé!` };
    this.removeItem(itemId, 1);
    st.lastGiftDay = day;
    let delta = 3;
    let note = `${def.name} nhận ${itemName(itemId)}.`;
    if (def.likes.includes(itemId)) {
      delta = 9;
      note = `${def.name} rất thích ${itemName(itemId)}!`;
      this.addRep(1);
    } else if (def.dislikes.includes(itemId)) {
      delta = -6;
      note = `${def.name} không thích ${itemName(itemId)} cho lắm.`;
    }
    this.changeAffinity(id, delta, `Được tặng ${itemName(itemId)} (ngày ${day}).`, now);
    st.relation = this.computeRelation(st);
    this.log(`${note} (${delta >= 0 ? '+' : ''}${delta} thân thiết)`, delta >= 0 ? 'good' : 'bad');
    this.emit();
    return { ok: true, message: `${delta >= 0 ? '+' : ''}${delta} thân thiết` };
  }

  praise(id: string, now: number = Date.now()): ActionResult {
    const def = RESIDENT_BY_ID[id];
    if (!def) return { ok: false, message: 'Không có cư dân này.' };
    const delta = def.personality === 'nóng nảy' || def.personality === 'nghiêm nghị' ? 1 : 2;
    this.changeAffinity(id, delta, 'Được khen.', now);
    this.log(`${def.name} vui vẻ nhận lời khen. (+${delta})`, 'good');
    this.emit();
    return { ok: true };
  }

  tease(id: string, now: number = Date.now()): ActionResult {
    const def = RESIDENT_BY_ID[id];
    if (!def) return { ok: false, message: 'Không có cư dân này.' };
    const delta = def.personality === 'hài hước' || def.personality === 'vui vẻ' ? 1 : -4;
    this.changeAffinity(id, delta, 'Bị trêu.', now);
    this.log(delta > 0 ? `${def.name} cười khúc khích vì bị trêu. (+${delta})` : `${def.name} phật lòng vì bị trêu. (${delta})`, delta > 0 ? 'good' : 'bad');
    this.emit();
    return { ok: true };
  }

  canRomance(id: string): boolean {
    const def = RESIDENT_BY_ID[id];
    const st = this.state.residents[id];
    if (!def || !st) return false;
    if (!def.adult) return false;
    if (FAMILY_ROLES.includes(st.relation)) return false;
    return true;
  }

  confess(id: string, now: number = Date.now()): ActionResult {
    const def = RESIDENT_BY_ID[id];
    const st = this.state.residents[id];
    if (!def || !st) return { ok: false, message: 'Không có cư dân này.' };
    if (!def.adult) return { ok: false, message: `${def.name} còn nhỏ. Chỉ kết bạn, kết nghĩa thôi nhé.` };
    if (FAMILY_ROLES.includes(st.relation)) return { ok: false, message: 'Quan hệ gia đình/thầy trò không thể hẹn hò.' };
    if (st.relation === 'nguoiYeu' || st.relation === 'voChong') return { ok: false, message: 'Hai người đã là một đôi rồi.' };
    if (st.affinity < 60) return { ok: false, message: `Cần ít nhất 60 thân thiết (hiện ${st.affinity}).` };
    st.relation = 'nguoiYeu';
    this.addRep(2);
    this.state.flags['dating_' + id] = this.clock(now).day;
    this.queueNews('💞', `${this.state.player.name} hẹn hò ${def.name}`, `Tin vui: ${this.state.player.name} và ${def.name} vừa chính thức hẹn hò sau nhiều lần trò chuyện ở ${ZONE_BY_ID[this.residentZone(id, now)]?.name ?? 'phố'}.`);
    this.log(`Bạn và ${def.name} chính thức hẹn hò! 💞`, 'good');
    this.emit();
    return { ok: true };
  }

  propose(id: string, now: number = Date.now()): ActionResult {
    const def = RESIDENT_BY_ID[id];
    const st = this.state.residents[id];
    if (!def || !st) return { ok: false, message: 'Không có cư dân này.' };
    if (!def.adult) return { ok: false, message: 'Không thể.' };
    if (st.relation !== 'nguoiYeu') return { ok: false, message: 'Phải hẹn hò trước đã.' };
    if (st.affinity < 85) return { ok: false, message: `Cần 85 thân thiết để cầu hôn (hiện ${st.affinity}).` };
    st.relation = 'voChong';
    this.addRep(8);
    this.state.flags['weddingDay'] = this.clock(now).day;
    this.queueNews('💒', `Đám cưới ${this.state.player.name} và ${def.name}`, `Cả Phố Sao rộn ràng trong đám cưới của ${this.state.player.name} và ${def.name}. Họ chính thức về chung một nhà!`);
    this.log(`Đám cưới rộn ràng! Bạn và ${def.name} đã thành vợ chồng. 💒`, 'good');
    this.emit();
    return { ok: true };
  }

  breakup(id: string, now: number = Date.now()): ActionResult {
    const def = RESIDENT_BY_ID[id];
    const st = this.state.residents[id];
    if (!def || !st) return { ok: false, message: 'Không có cư dân này.' };
    if (st.relation !== 'nguoiYeu' && st.relation !== 'voChong') return { ok: false, message: 'Hai người đâu có hẹn hò.' };
    const wasMarried = st.relation === 'voChong';
    st.relation = 'doiThu';
    this.changeAffinity(id, -25, 'Chia tay.', now);
    st.relation = 'doiThu';
    this.queueNews('💔', `${this.state.player.name} và ${def.name} chia tay`, `${def.name} xác nhận đường ai nấy đi${wasMarried ? ' sau thời gian chung sống' : ''}.`);
    this.log(`Bạn và ${def.name} đã chia tay.`, 'bad');
    this.emit();
    return { ok: true };
  }

  setFamilyRole(id: string, role: RelationType): ActionResult {
    const def = RESIDENT_BY_ID[id];
    const st = this.state.residents[id];
    if (!def || !st) return { ok: false, message: 'Không có cư dân này.' };
    if (!FAMILY_ROLES.includes(role)) return { ok: false, message: 'Quan hệ không hợp lệ.' };
    if (st.relation === 'nguoiYeu' || st.relation === 'voChong') return { ok: false, message: 'Đang hẹn hò/kết hôn thì không nhận quan hệ gia đình.' };
    if (st.affinity < 35) return { ok: false, message: `Cần 35 thân thiết (hiện ${st.affinity}).` };
    st.relation = role;
    this.log(`Quan hệ mới với ${def.name}: đã nhận làm ${role === 'anhChiEmKetNghia' ? 'anh chị em kết nghĩa' : role === 'thayTro' ? 'thầy trò' : role === 'chuChau' ? 'chú cháu' : 'mẹ con'}.`, 'good');
    this.emit();
    return { ok: true };
  }

  rivalize(id: string, now: number = Date.now()): ActionResult {
    const st = this.state.residents[id];
    if (!st) return { ok: false, message: 'Không có cư dân này.' };
    if (st.affinity < 30) return { ok: false, message: 'Cần quen biết chút đã (30 thân thiết).' };
    st.relation = 'doiThu';
    this.log(`Bạn và ${RESIDENT_BY_ID[id].name} giờ là đối thủ lành mạnh.`, 'info');
    void now;
    this.emit();
    return { ok: true };
  }

  /** Trộm vườn nhà cư dân. */
  stealFrom(id: string, now: number = Date.now(), rng: () => number = Math.random): ActionResult {
    const def = RESIDENT_BY_ID[id];
    const st = this.state.residents[id];
    if (!def || !st) return { ok: false, message: 'Không có nhà này.' };
    const clock = this.clock(now);
    if (clock.isWeekendFestival) return { ok: false, message: 'Hôm nay lễ hội, cả phố đi chơi, đừng trộm nhé.' };
    if (this.state.flags['caughtBy_' + id + '_' + clock.day]) return { ok: false, message: `${def.name} canh chừng rồi, mai hãy quay lại.` };
    if (st.gardenRipe <= 0) return { ok: false, message: 'Vườn nhà này chẳng còn gì chín.' };
    if (this.state.energy < ENERGY_COST.steal) return { ok: false, message: 'Hết năng lượng để trộm.' };
    this.spendEnergy(ENERGY_COST.steal);
    const chance = stealChance({ isNight: clock.isNight, hasDog: st.hasDog, guardDogs: this.activeGuardDogs(now), isRain: clock.isRain });
    if (rng() < chance) {
      const amount = Math.max(1, computeStolen(st.gardenRipe));
      st.gardenRipe -= amount;
      const item = def.likes.find((x) => ITEMS[x]?.cat === 'nong' && this.price(x, now) > 0) ?? 'cai';
      this.addItem(item, amount);
      this.state.stats.stealsDone += 1;
      this.state.flags['stoleFrom_' + id + '_' + clock.day] = 1;
      this.log(`Trộm thành công ${amount} ${itemName(item)} từ vườn ${def.name}.`, 'info');
      this.queueNews('🦝', `Vườn ${def.name} bị trộm`, `Đêm qua kẻ trộm lẻn vào vườn ${def.name} lấy ${amount} ${itemName(item)}. Cư dân đồn rằng hung thủ là ${this.state.player.name}.`);
      this.emit();
      return { ok: true, message: `Lấy được ${amount} ${itemName(item)}` };
    }
    st.affinity = Math.max(0, st.affinity - 12);
    st.memories.push({ t: now, text: `Bắt gặp ${this.state.player.name} trộm vườn (ngày ${clock.day}).` });
    this.state.flags['caughtBy_' + id + '_' + clock.day] = 1;
    this.addRep(-3);
    this.queueNews('🚨', `${def.name} bắt quả tang kẻ trộm`, `${def.name} đuổi được ${this.state.player.name} đang lẻn vào vườn nhà mình. Hàng xóm được phen cười ra nước mắt.`);
    this.log(`${def.name}${st.hasDog ? ' cùng chú chó' : ''} phát hiện và đuổi bạn té khói! (−3 danh tiếng)`, 'bad');
    this.emit();
    return { ok: false, message: 'Bị phát hiện!' };
  }

  // ---------- câu cá ----------
  castFishing(spot: FishingSpot): ActionResult {
    if (!this.spendEnergy(ENERGY_COST.fish)) return { ok: false, message: 'Hết năng lượng.' };
    return { ok: true };
  }

  finishCatch(spot: FishingSpot, fishId: string, now: number = Date.now()): ActionResult {
    const def = FISH_BY_ID[fishId];
    if (!def) return { ok: false, message: 'Cá không hợp lệ.' };
    this.addItem(fishId, 1);
    this.state.stats.fishCaught += 1;
    this.addRep(def.rarity === 'cucHiem' ? 4 : def.rarity === 'hiem' ? 2 : 1);
    void spot;
    this.log(`Câu được ${def.name}!${def.rarity !== 'thuong' ? ' ✨' : ''}`, 'good');
    this.emit();
    return { ok: true };
  }

  candidatesAt(spot: FishingSpot, now: number = Date.now()) {
    const c = this.clock(now);
    return fishCandidates(spot, c.isNight, c.isRain);
  }

  // ---------- bí mật, sự kiện ----------
  discoverSecret(secretId: string, now: number = Date.now()): boolean {
    if (this.state.secrets.includes(secretId)) return false;
    const s = SECRETS.find((x) => x.id === secretId);
    if (!s) return false;
    this.state.secrets.push(secretId);
    this.state.stats.secretsFound += 1;
    this.addRep(5);
    this.addCoins(50);
    this.queueNews('🔍', `Bí mật ${ZONE_BY_ID[s.zone]?.name ?? ''}: ${s.name}`, `${this.state.player.name} vừa khám phá ${s.name}. Phố Sao xôn xao bàn tán!`);
    this.log(`Bí mật mới: ${s.name}! (+5 danh tiếng, +50 xu)`, 'good');
    this.tutorial('done');
    this.emit();
    return true;
  }

  wishAtWell(choice: 'energy' | 'rain' | 'luck', now: number = Date.now()): ActionResult {
    const clock = this.clock(now);
    if (!clock.isMidnight) return { ok: false, message: 'Giếng ước chỉ linh nghiệm từ 23:00 đến 01:00.' };
    if (this.state.farm.wellWishDay === clock.day) return { ok: false, message: 'Hôm nay bạn đã ước một điều rồi.' };
    this.state.farm.wellWishDay = clock.day;
    if (choice === 'energy') {
      this.state.energy = MAX_ENERGY;
      this.log('Giếng ước ban cho bạn tràn đầy năng lượng!', 'good');
    } else if (choice === 'rain') {
      this.state.flags['wishRainDay'] = clock.day + 1;
      this.log('Ngày mai trời sẽ đổ mưa mát mẻ (Cây khỏi cần tưới!).', 'good');
    } else {
      this.state.flags['wishLuckDay'] = clock.day + 1;
      this.log('Ngày mai đi đâu cũng gặp may!', 'good');
    }
    this.discoverSecret('giengUoc', now);
    this.emit();
    return { ok: true };
  }

  shareWith(id: string, itemId: string, now: number = Date.now()): ActionResult {
    return this.giveGift(id, itemId, now);
  }

  // ---------- Báo Phố Sao, đài phát thanh ----------
  queueNews(emoji: string, title: string, body: string): void {
    this.state.pendingNews.push({ emoji, title, body });
    if (this.state.pendingNews.length > 20) this.state.pendingNews.shift();
  }

  private fillerNews(day: number, now: number): NewsItem[] {
    const out: NewsItem[] = [];
    const c = this.clock(now);
    const weatherTomorrow = ['nang', 'mua', 'gio', 'suong'][Math.floor(hash01(`wt:${day + 1}`) * 4)];
    const wName: Record<string, string> = { nang: 'nắng đẹp', mua: 'có mưa', gio: 'gió mát', suong: 'sương mù' };
    out.push({ emoji: '🌤️', title: 'Dự báo thời tiết', body: `Ngày mai ${clockOf(this.state.timeMinutes + (DAY_MIN - (this.state.timeMinutes % DAY_MIN)) + 360, now).timeLabel} trời ${wName[weatherTomorrow] ?? 'đẹp'}.` });
    if (c.isWeekendFestival) out.push({ emoji: '🏅', title: 'Lễ hội thể thao hôm nay!', body: 'Sân vận động mở cửa cả ngày thứ Bảy: thi câu cá, đá bóng, cổ vũ. Ai thắng cũng có thưởng lớn!' });
    if (this.state.unlocked.includes('island')) out.push({ emoji: '🌙', title: 'Đảo Sao Đêm', body: 'Đêm xuống, thuyền ra Đảo Sao Đêm đón khách. Nhớ mang cần câu và lưới hứng sao.' });
    const shop = hash01(`news:${day}`) > 0.5 ? 'Chợ phố' : 'Tiệm chỉ mở khi mưa';
    out.push({ emoji: '📣', title: `Người dân ${ZONE_BY_ID.park.name.toLowerCase()}`, body: `Hôm nay ${shop} có nhiều hàng mới. Mọi người nhớ ghé Báo Phố Sao đọc tin mỗi sáng.` });
    return out;
  }

  private publishNews(day: number, now: number): void {
    const items: NewsItem[] = [];
    for (const n of this.state.pendingNews) items.push(n);
    for (const f of this.fillerNews(day, now)) items.push(f);
    if (items.length === 0) items.push({ emoji: '🌼', title: 'Một ngày yên bình', body: 'Phố Sao hôm nay thật bình yên.' });
    this.state.newspaper.unshift({ day, items });
    if (this.state.newspaper.length > 30) this.state.newspaper.pop();
    this.state.pendingNews = [];
  }

  latestNews(): { day: number; items: NewsItem[] } | null {
    return this.state.newspaper[0] ?? null;
  }

  radioForecast(now: number = Date.now()): { title: string; lines: string[] } {
    const c = this.clock(now);
    const tomorrow = c.day + 1;
    const lines: string[] = [];
    const weatherNext = clockOf((this.state.timeMinutes - (this.state.timeMinutes % DAY_MIN)) + DAY_MIN + 420, now).weather;
    const wName: Record<string, string> = { nang: 'nắng', mua: 'mưa (cây khỏi tưới, cá hiếm dễ cắn)', gio: 'gió', suong: 'sương' };
    lines.push(`Ngày mai (ngày ${tomorrow}) thời tiết: ${wName[weatherNext]}.`);
    for (const id of ['cai', 'caRot', 'lua', 'cam', 'caThu', 'caDenLong']) {
      const m = marketMultiplier(tomorrow, id);
      const trend = m >= 1.2 ? 'tăng mạnh 📈' : m >= 1.0 ? 'nhích nhẹ' : m >= 0.85 ? 'giảm nhẹ' : 'giảm sâu 📉';
      lines.push(`${itemName(id)}: giá mai dự báo ${Math.round(m * 100)}% — ${trend}.`);
    }
    lines.push(c.isMusicNight ? 'Tối nay là Đêm ca nhạc tại quán cà phê!' : 'Đêm ca nhạc sẽ diễn ra vào ngày chia hết cho 3.');
    if (c.isWeekendFestival) lines.push('Hôm nay là thứ Bảy — Lễ hội thể thao tại sân vận động!');
    return { title: `Bản tin radio ngày ${c.day}`, lines };
  }

  // ---------- chế đồ phép ----------
  craftMagic(): ActionResult {
    if (this.countItem('saoBang') < 2) return { ok: false, message: 'Cần 2 mảnh sao băng.' };
    if (this.state.energy < ENERGY_COST.craft) return { ok: false, message: 'Hết năng lượng.' };
    this.spendEnergy(ENERGY_COST.craft);
    this.removeItem('saoBang', 2);
    this.addItem('botPhep', 1);
    this.state.stats.itemsCrafted += 1;
    this.log('Chế được 1 Bột phép từ 2 mảnh sao băng.', 'good');
    this.queueNews('✨', 'Phép thuật trên Đảo Sao Đêm', `${this.state.player.name} vừa chế thành công Bột phép từ mảnh sao băng.`);
    this.emit();
    return { ok: true };
  }

  useMagic(kind: 'mua' | 'nangLuong' | 'may'): ActionResult {
    if (this.countItem('botPhep') < 1) return { ok: false, message: 'Không có Bột phép.' };
    this.removeItem('botPhep', 1);
    const now = Date.now();
    const day = this.clock(now).day;
    if (kind === 'mua') {
      this.state.flags['wishRainDay'] = day + 1;
      for (const tile of Object.values(this.state.farm.tiles)) {
        if (tile.type === 'field' && tile.plots) for (const p of tile.plots) if (p) p.wateredAt = now + 3 * 3_600_000;
      }
      this.log('Bột phép gọi mưa: ruộng được tưới và ngày mai có mưa.', 'good');
    } else if (kind === 'nangLuong') {
      this.state.energy = MAX_ENERGY;
      this.log('Bột phép hồi đầy năng lượng.', 'good');
    } else {
      this.state.flags['wishLuckDay'] = day + 1;
      this.log('Bột phép may mắn: ngày mai đi đâu cũng gặp lộc.', 'good');
    }
    this.emit();
    return { ok: true };
  }

  // ---------- cá voi mây, mèo bưu tá, cáo trộm ----------
  whaleIsHere(now: number = Date.now()): boolean {
    const c = this.clock(now);
    return (c.day - 1) % 7 === 0; // ngày đầu mỗi mùa, cá voi bay qua
  }

  whaleGift(now: number = Date.now()): ActionResult {
    const c = this.clock(now);
    if (!this.whaleIsHere(now)) return { ok: false, message: 'Cá Voi Mây chỉ bay qua vào ngày đầu mỗi mùa.' };
    if (this.state.flags['whaleGiftSeason'] === c.seasonIndex && this.state.flags['whaleGiftDay'] === c.day) {
      return { ok: false, message: 'Hôm nay bạn đã hứng quà Cá Voi rồi.' };
    }
    this.state.flags['whaleGiftSeason'] = c.seasonIndex;
    this.state.flags['whaleGiftDay'] = c.day;
    const roll = hash01(`whale:${c.day}:${this.state.player.name}`);
    if (roll < 0.3) {
      this.addItem('hatKeo', 1);
      this.log('Cá Voi Mây thả xuống 1 Hạt lạ!', 'good');
    } else if (roll < 0.6) {
      this.addItem('saoBang', 1);
      this.log('Cá Voi Mây thả xuống 1 Mảnh sao băng!', 'good');
    } else {
      this.addCoins(80);
      this.state.stats.totalEarned += 80;
      this.log('Cá Voi Mây thả xuống 80 xu!', 'good');
    }
    this.queueNews('🐋', 'Cá Voi Mây ghé Phố Sao', `Cá Voi Mây khổng lồ bay ngang bầu trời Phố Sao đầu mùa. ${this.state.player.name} kịp hứng được quà rơi xuống!`);
    this.emit();
    return { ok: true };
  }

  caoAppears(now: number = Date.now()): boolean {
    if (this.state.pets.some((p) => p.kind === 'cao') || this.state.farm.animals.some((a) => a.kind === 'cao')) return false;
    if (this.state.flags['caoTamed']) return true; // thành thú cưng
    const c = this.clock(now);
    if (!c.isNight) return false;
    return hash01(`cao:${c.day}`) < 0.6;
  }

  catchCao(now: number = Date.now(), rng: () => number = Math.random): ActionResult {
    if (this.state.pets.some((p) => p.kind === 'cao')) return { ok: false, message: 'Bạn đã thuần Cáo Trộm rồi.' };
    if (!this.spendEnergy(ENERGY_COST.catchCao)) return { ok: false, message: 'Hết năng lượng.' };
    const c = this.clock(now);
    const chance = c.isNight ? 0.6 : 0.35;
    if (rng() < chance) {
      const pet: PetState = { id: farm.nextId('p'), kind: 'cao', name: 'Cáo Mun', bornAt: now, level: 1, lastSniffDay: 0 };
      this.state.pets.push(pet);
      this.state.flags['caoTamed'] = true;
      this.addRep(3);
      this.log('Bạn bắt và thuần được Cáo Trộm! Từ nay nó là thú cưng đi theo bạn.', 'good');
      this.queueNews('🦊', 'Cáo Trộm quy hàng', `${this.state.player.name} đã thuần phục Cáo Trộm đầu tiên của Phố Sao. Nó được đặt tên là Cáo Mun.`);
      this.emit();
      return { ok: true, message: 'Cáo Mun đã về đội!' };
    }
    // Trượt: cáo chạy mất, và lấy trộm chút đồ chín
    const stolen: string[] = [];
    for (const tile of Object.values(this.state.farm.tiles)) {
      if (tile.type !== 'field' || !tile.plots) continue;
      for (let i = 0; i < tile.plots.length; i++) {
        const p = tile.plots[i];
        if (p && farm.cropStatus(p, now, c.isRain).ripe) {
          const res = farm.harvestPlot(p, now, c.isRain);
          if (res) { tile.plots[i] = res.keep; stolen.push(itemName(res.items[0][0])); }
        }
      }
    }
    this.log(stolen.length > 0 ? `Cáo Trộm chạy thoát và tha mất ${stolen[0]}!` : 'Cáo Trộm chạy thoát vào rừng đêm.', 'bad');
    this.emit();
    return { ok: false, message: 'Cáo Trộm chạy thoát!' };
  }

  petSniff(petId: string, now: number = Date.now()): ActionResult {
    const pet = this.state.pets.find((p) => p.id === petId);
    if (!pet) return { ok: false, message: 'Không có thú cưng này.' };
    const day = this.clock(now).day;
    if (pet.lastSniffDay === day) return { ok: false, message: 'Hôm nay nó đã đánh hơi rồi, mai nhé.' };
    pet.lastSniffDay = day;
    const roll = hash01(`sniff:${day}:${pet.id}`);
    if (roll < 0.45) {
      this.addItem('saoBang', 1);
      this.log(`${pet.name} đánh hơi thấy 1 Mảnh sao băng!`, 'good');
      this.emit();
      return { ok: true, message: '+1 Mảnh sao băng' };
    }
    if (roll < 0.75) {
      const coins = 20 + Math.floor(hash01(`sniffc:${day}`) * 40);
      this.addCoins(coins);
      this.state.stats.totalEarned += coins;
      this.log(`${pet.name} đào được ${coins} xu!`, 'good');
      this.emit();
      return { ok: true, message: `+${coins} xu` };
    }
    this.log(`${pet.name} ngửi mãi mà chẳng thấy gì.`, 'info');
    this.emit();
    return { ok: true, message: 'Không có gì hôm nay' };
  }

  // ---------- tùy biến nhân vật ----------
  updateLook(patch: Partial<PlayerLook>): void {
    const validAccessory = ACCESSORIES.some((a) => a.id === (patch.accessory as string));
    if (patch.accessory && !validAccessory) delete patch.accessory;
    this.state.player = { ...this.state.player, ...patch };
    this.emit();
  }

  // ---------- sang ngày mới ----------
  private processNewDay(day: number, now: number): void {
    const c = clockOf((day - 1) * DAY_MIN + 360, now);
    let rain = c.weather === 'mua';
    if (this.state.flags['wishRainDay'] === day) {
      rain = true;
      this.state.flags['weatherOverride_' + day] = 'mua';
      delete this.state.flags['wishRainDay'];
    }
    // 1. Mưa tưới cả ruộng
    if (rain) {
      for (const tile of Object.values(this.state.farm.tiles)) {
        if (tile.type === 'field' && tile.plots) for (const p of tile.plots) if (p) p.wateredAt = now;
      }
    }
    // 2. Thu hoạch chín để tính trộm
    const ripe: Record<string, number> = {};
    for (const tile of Object.values(this.state.farm.tiles)) {
      if (tile.type !== 'field' || !tile.plots) continue;
      for (const p of tile.plots) {
        if (p && farm.cropStatus(p, now, rain).ripe) {
          const fruit = CROP_BY_ID[p.crop]?.fruit ?? 'cai';
          ripe[fruit] = (ripe[fruit] ?? 0) + 1;
        }
      }
    }
    const theft = computeNpcTheft({
      ripe,
      shielded: now < this.state.protection.shieldUntil,
      dogs: this.activeGuardDogs(now),
      rng: () => hash01(`theft:${day}`),
    });
    if (theft.caughtByDog) {
      this.queueNews('🐕', 'Chó nhà bạn đuổi được Cáo Trộm', 'Nửa đêm, đàn chó nhà bạn sủa vang và đuổi Cáo Trộm khỏi vườn. Cây trái an toàn.');
      this.log('Nửa đêm, chó nhà bạn đuổi được Cáo Trộm!', 'good');
      this.addRep(1);
    } else if (theft.totalStolen > 0) {
      let left = theft.totalStolen;
      for (const tile of Object.values(this.state.farm.tiles)) {
        if (tile.type !== 'field' || !tile.plots) continue;
        for (let i = 0; i < tile.plots.length && left > 0; i++) {
          const p: PlotState | null = tile.plots[i];
          if (!p || !farm.cropStatus(p, now, rain).ripe) continue;
          const fruit = CROP_BY_ID[p.crop]?.fruit;
          if (fruit && (theft.stolen[fruit] ?? 0) > 0) {
            theft.stolen[fruit] -= 1;
            left -= 1;
            if (CROP_BY_ID[p.crop]?.regrowMin) p.lastHarvest = now;
            else tile.plots[i] = null;
          }
        }
      }
      this.state.stats.timesRobbed += 1;
      const what = Object.entries(theft.stolen).filter(([, n]) => n > 0).map(([id, n]) => `${n} ${itemName(id)}`).join(', ');
      this.log(`Đêm qua bạn bị trộm mất ${theft.totalStolen} món chín! (Bật khiên hoặc thuê chó để giữ vườn.)`, 'bad');
      this.queueNews('🦝', 'Vườn nhà bị trộm', `Đêm qua kẻ trộm lấy mất ${theft.totalStolen} món chín ở vườn nhà ${this.state.player.name}. Cần Thơ cho biết kẻ trộm là Cáo Trộm.`);
      void what;
    }
    // 3. Mèo Bưu Tá đưa thư
    if (this.state.farm.animals.some((a) => a.kind === 'meoBuuTa')) {
      const r = hash01(`meo:${day}`);
      if (r < 0.25) {
        const secret = SECRETS[Math.floor(hash01(`meosec:${day}`) * SECRETS.length)];
        this.queueNews('🐈', 'Mèo Bưu Tá đưa nhầm thư', `Mèo Bưu Tá nhà ${this.state.player.name} giao nhầm một lá thư. Nội dung lộ ra manh mối: "${secret.hint}"`);
        this.log(`Mèo Bưu Tá đưa nhầm thư, lộ manh mối: ${secret.hint}`, 'info');
      } else {
        const gifts: [string, number][] = [['trung', 1], ['sua', 1], ['hoaHong', 1], ['saoBang', 1]];
        const g = gifts[Math.floor(hash01(`meog:${day}`) * gifts.length)];
        this.addItem(g[0], g[1]);
        this.log(`Mèo Bưu Tá mang đến ${g[1]} ${itemName(g[0])}.`, 'good');
      }
    }
    // 4. Cáo Trộm có thể ghé thăm hàng xóm
    if (hash01(`cao:${day}`) < 0.6) {
      const names = RESIDENTS.filter((r) => !r.id.startsWith('be'));
      const victim = names[Math.floor(hash01(`caov:${day}`) * names.length)];
      this.queueNews('🦊', `Cáo Trộm ghé vườn ${victim.name}`, `Cáo Trộm ban đêm lén lấy trái chín ở vườn ${victim.name}. Người dân kháo nhau nên nuôi chó giữ vườn.`);
    }
    // 5. Vườn hàng xóm mọc lại
    for (const r of RESIDENTS) {
      const st = this.state.residents[r.id];
      st.gardenRipe = 3 + Math.floor(hash01(`garden:${day}:${r.id}`) * 4);
      st.gardenAt = now;
    }
    // 6. Báo Phố Sao
    this.publishNews(day, now);
    this.log(`Báo Phố Sao ngày ${day} đã ra! Mở ☰ → Báo để đọc.`, 'info');
  }
}
