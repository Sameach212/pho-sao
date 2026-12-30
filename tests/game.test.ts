import { describe, expect, it } from 'vitest';
import { CROP_BY_ID, DAY_MIN, MAX_ENERGY, SAVE_VERSION, seedId } from '../src/game/data';
import { Game } from '../src/game/game';
import {
  animalStatus, breedFish, collectAnimal, cropStatus, feedAnimal, fishIsAdult, fishValue, harvestPlot, makeFish,
  plantCrop, FISH_GROW_MS, BREED_COOLDOWN_MS,
} from '../src/game/farming';
import { fishCandidates, pickFish } from '../src/game/fishing';
import { backupText, deserializeState, migrateState, parseBackup, serializeState } from '../src/game/save';
import { createInitialState } from '../src/game/state';
import { computeNpcTheft, computeStolen, stealChance } from '../src/game/steal';
import { advanceClock, clockOf, marketMultiplier, marketPrice, weatherOfDay } from '../src/game/time';

const T0 = new Date('2026-12-30T03:00:00Z').getTime();

describe('thời gian', () => {
  it('1 giờ thật = 1 ngày game', () => {
    const st = { timeMinutes: 0, lastTick: T0 };
    const res = advanceClock(st, T0 + 3_600_000);
    expect(st.timeMinutes).toBeCloseTo(DAY_MIN, 5);
    expect(res.newDay).toBe(2);
    expect(res.changedDays).toBe(true);
  });
  it('ngày bắt đầu 06:00, đêm từ 19:00, sáng lại từ 05:00', () => {
    expect(clockOf(6 * 60, T0).hour).toBe(6);
    expect(clockOf(6 * 60, T0).isNight).toBe(false);
    expect(clockOf(19 * 60, T0).isNight).toBe(true);
    expect(clockOf(23 * 60, T0).isMidnight).toBe(true);
    expect(clockOf(0, T0).isMidnight).toBe(true);
    expect(clockOf(3 * 60, T0).isNight).toBe(true);
  });
  it('7 ngày game = 1 mùa, đủ 4 mùa', () => {
    expect(clockOf(0, T0).season).toBe('xuan');
    expect(clockOf(7 * DAY_MIN, T0).season).toBe('ha');
    expect(clockOf(14 * DAY_MIN, T0).season).toBe('thu');
    expect(clockOf(21 * DAY_MIN, T0).season).toBe('dong');
    expect(clockOf(28 * DAY_MIN, T0).season).toBe('xuan');
  });
  it('thời tiết ổn định theo ngày và có đủ 4 loại', () => {
    expect(weatherOfDay(3)).toBe(weatherOfDay(3));
    const kinds = new Set<string>();
    for (let d = 1; d <= 80; d++) kinds.add(weatherOfDay(d));
    expect(kinds.size).toBe(4);
  });
  it('đêm ca nhạc mỗi 3 ngày, từ 20:00', () => {
    expect(clockOf(2 * DAY_MIN + 20 * 60, T0).isMusicNight).toBe(true);
    expect(clockOf(2 * DAY_MIN + 15 * 60, T0).isMusicNight).toBe(false);
    expect(clockOf(3 * DAY_MIN + 20 * 60, T0).isMusicNight).toBe(false);
  });
});

describe('tiền và chợ', () => {
  it('giá chợ luôn trong khoảng 70%–140% và đổi theo ngày', () => {
    const seen = new Set<number>();
    for (let d = 1; d <= 30; d++) {
      const m = marketMultiplier(d, 'cai');
      expect(m).toBeGreaterThanOrEqual(0.7);
      expect(m).toBeLessThanOrEqual(1.4);
      seen.add(m);
    }
    expect(seen.size).toBeGreaterThan(10);
    expect(marketPrice(100, 1, 'cai')).toBe(Math.round(100 * marketMultiplier(1, 'cai')));
  });
  it('bán hàng cộng xu, trừ hàng, tăng danh tiếng', () => {
    const g = new Game(createInitialState(T0));
    g.addItem('cai', 3);
    const price = g.price('cai');
    const coinsBefore = g.state.coins;
    const res = g.sellItem('cai', 2);
    expect(res.ok).toBe(true);
    expect(g.countItem('cai')).toBe(1);
    expect(g.state.coins).toBe(coinsBefore + price * 2);
    expect(g.state.stats.totalSold).toBe(price * 2);
    expect(g.state.reputation).toBeGreaterThan(0);
  });
  it('không mua được khi thiếu xu, không bán quá số lượng', () => {
    const g = new Game(createInitialState(T0));
    g.state.coins = 3;
    expect(g.buySeed('cai', 1).ok).toBe(false);
    expect(g.state.coins).toBe(3);
    expect(g.sellItem('cai', 1).ok).toBe(false);
  });
  it('hạt bán lại rẻ hơn giá mua (không có lãi vô hạn từ hạt)', () => {
    const g = new Game(createInitialState(T0));
    for (const id of ['cai', 'caRot', 'lua', 'hoaHong']) {
      const sid = seedId(id);
      const buy = g.seedPrice(id);
      const sellMax = Math.round((CROP_BY_ID[id].sell) * 1.4);
      expect(g.price(sid)).toBeLessThan(buy);
      expect(sellMax).toBeLessThanOrEqual(Math.ceil(CROP_BY_ID[id].sell * 1.4));
    }
  });
  it('năng lượng: tốn khi làm việc, hồi 1 điểm mỗi phút thật, không âm', () => {
    const g = new Game(createInitialState(T0));
    g.state.energy = 10;
    g.state.energyAt = T0;
    expect(g.spendEnergy(4)).toBe(true);
    expect(g.state.energy).toBe(6);
    g.state.energyAt = Date.now() - 5 * 60_000;
    const before = g.state.energy;
    g.tick(Date.now());
    expect(g.state.energy).toBe(Math.min(MAX_ENERGY, before + 5));
    g.state.energy = 1;
    expect(g.spendEnergy(3)).toBe(false);
    expect(g.state.energy).toBe(1);
  });
  it('đói năng lượng vẫn đi lại, trò chuyện được', () => {
    const g = new Game(createInitialState(T0));
    g.state.energy = 0;
    const res = g.talkTo('bacTu');
    expect(res.ok).toBe(true);
  });
});

describe('cây trồng', () => {
  const growMs = CROP_BY_ID.cai.growMin * 60_000;
  it('cây cần nước để lớn nhanh; thiếu nước chỉ 45% tốc độ', () => {
    const wet: ReturnType<typeof plantCrop> = plantCrop(null, 'cai', T0);
    expect(wet).not.toBeNull();
    wet!.wateredAt = T0;
    expect(cropStatus(wet!, T0 + growMs * 0.5).ratio).toBeCloseTo(0.5, 2);
    expect(cropStatus(wet!, T0 + growMs + 10).ripe).toBe(true);
    const dry = plantCrop(null, 'cai', T0)!;
    const st = cropStatus(dry, T0 + growMs);
    expect(st.ripe).toBe(false);
    expect(st.watered).toBe(false);
    expect(st.ratio).toBeCloseTo(0.45, 2);
  });
  it('mưa thay nước tưới', () => {
    const dry = plantCrop(null, 'cai', T0)!;
    expect(cropStatus(dry, T0 + growMs + 10, true).ripe).toBe(true);
  });
  it('thu hoạch ra nông sản, rau thì mất gốc, cây ăn quả giữ gốc và cho quả lại', () => {
    const plot = plantCrop(null, 'cai', T0)!;
    plot.wateredAt = T0;
    expect(harvestPlot(plot, T0 + 1000)).toBeNull();
    const r = harvestPlot(plot, T0 + growMs + 1000, false, () => 0.99);
    expect(r).not.toBeNull();
    expect(r!.keep).toBeNull();
    expect(r!.items[0][0]).toBe('cai');

    const tree = plantCrop(null, 'cam', T0)!;
    tree.wateredAt = T0;
    const growTree = CROP_BY_ID.cam.growMin * 60_000;
    const regrow = CROP_BY_ID.cam.regrowMin! * 60_000;
    expect(cropStatus(tree, T0 + growTree - 1000).ripe).toBe(false);
    expect(cropStatus(tree, T0 + growTree + 1000).ripe).toBe(true);
    const first = harvestPlot(tree, T0 + growTree + 1000);
    expect(first!.keep).not.toBeNull();
    const kept = first!.keep!;
    kept.wateredAt = T0 + growTree + 1000;
    expect(cropStatus(kept, T0 + growTree + 1000 + regrow - 1000).ripe).toBe(false);
    expect(cropStatus(kept, T0 + growTree + 1000 + regrow + 1000).ripe).toBe(true);
  });
  it('trồng cần hạt giống và năng lượng; thu hoạch vào kho', () => {
    const g = new Game(createInitialState(T0));
    // ô (4,5) để trống hẳn cho bài test này (vườn ban đầu có sẵn vài luống rau)
    g.getTile(4, 5)!.plots = [null, null, null, null];
    const before = g.countItem('hat_cai');
    expect(g.farmTileAction(4, 5, T0).ok).toBe(true);
    expect(g.countItem('hat_cai')).toBe(before - 1);
    expect(g.state.energy).toBe(MAX_ENERGY - 1);
    const plot = g.getTile(4, 5)!.plots![0]!;
    // chưa tưới: tưới
    expect(g.farmTileAction(4, 5, T0 + 1000).ok).toBe(true);
    expect(plot.wateredAt).toBe(T0 + 1000);
    // đủ thời gian: thu hoạch
    const later = T0 + 1000 + growMs + 5000;
    const res = g.farmTileAction(4, 5, later);
    expect(res.ok).toBe(true);
    expect(g.countItem('cai')).toBeGreaterThanOrEqual(1);
  });
  it('mở ô đất kế cận tốn xu, ô không kế cận thì không mở được', () => {
    const g = new Game(createInitialState(T0));
    g.state.coins = 5000;
    expect(g.paintTile(9, 9, 'field').ok).toBe(false);
    const cost = g.landCost();
    const res = g.paintTile(7, 3, 'field');
    expect(res.ok).toBe(true);
    expect(g.state.coins).toBe(5000 - cost);
    expect(g.landCost()).toBeGreaterThan(cost);
    expect(g.getTile(7, 3)!.type).toBe('field');
  });
  it('vật nuôi: gà đẻ trứng khi được cho ăn, heo lớn sau 1 ngày', () => {
    const g = new Game(createInitialState(T0));
    g.addAnimal('ga', T0);
    g.addAnimal('heo', T0);
    const ga = g.state.farm.animals[0];
    const heo = g.state.farm.animals[1];
    expect(animalStatus(ga, T0 + 3_600_001, 1).canProduce).toBe(false);
    feedAnimal(ga, T0, 1);
    expect(animalStatus(ga, T0 + 3_600_001, 1).canProduce).toBe(true);
    expect(collectAnimal(ga, T0 + 3_600_001, 1)).toBe('trung');
    expect(animalStatus(heo, T0 + 3_600_000, 1).grown).toBe(false);
    expect(animalStatus(heo, T0 + 24 * 3_600_000, 2).grown).toBe(true);
    expect(animalStatus(heo, T0 + 24 * 3_600_000, 2).sellValue).toBeGreaterThan(0);
  });
  it('Heo Mây cho ăn đủ 3 lần thì bay và tưới mưa cả ruộng', () => {
    const g = new Game(createInitialState(T0));
    g.addAnimal('heoMay', T0);
    g.state.energy = 10;
    const tile = g.getTile(3, 4)!;
    tile.plots![0] = plantCrop(null, 'cai', T0);
    g.feedAnimals(T0);
    g.feedAnimals(T0);
    expect(g.state.farm.animals[0].flewAt).toBe(0);
    g.feedAnimals(T0);
    expect(g.state.farm.animals[0].flewAt).toBe(T0);
    expect(tile.plots![0]!.wateredAt).toBeGreaterThan(T0);
  });
});

describe('hồ cá', () => {
  it('cá con lớn sau 30 phút; cá trưởng thành mới lai được', () => {
    const a = makeFish('caChep', T0, false, 1);
    const b = makeFish('caVang', T0, false, 2);
    expect(fishIsAdult(a, T0 + 1000)).toBe(false);
    expect(breedFish(a, b, T0 + 1000)).toBeNull();
    const tAdult = T0 + FISH_GROW_MS + 1;
    const child = breedFish(a, b, tAdult, () => 0.01);
    expect(child).not.toBeNull();
    expect(child!.rareColor).toBe(true);
    expect(['caChep', 'caVang']).toContain(child!.species);
    // nghỉ lai 30 phút
    expect(breedFish(a, b, tAdult + 1000, () => 0.99)).toBeNull();
    expect(breedFish(a, b, tAdult + BREED_COOLDOWN_MS + 1, () => 0.99)).not.toBeNull();
  });
  it('cá màu hiếm giá gấp 2,5 lần', () => {
    const a = makeFish('caChep', T0, false, 1);
    const rare = makeFish('caChep', T0, true, 2);
    const t = T0 + FISH_GROW_MS + 1;
    expect(fishValue(rare, t)).toBeGreaterThanOrEqual(fishValue(a, t) * 2);
    expect(fishValue(a, T0 + 1)).toBeLessThan(fishValue(a, t));
  });
});

describe('câu cá', () => {
  it('Cá Đèn Lồng chỉ cắn vào đêm mưa', () => {
    const day = fishCandidates('hoCongVien', false, false).map((c) => c.fish.id);
    expect(day).not.toContain('caDenLong');
    expect(fishCandidates('hoCongVien', true, false).map((c) => c.fish.id)).not.toContain('caDenLong');
    expect(fishCandidates('hoCongVien', false, true).map((c) => c.fish.id)).not.toContain('caDenLong');
    expect(fishCandidates('hoCongVien', true, true).map((c) => c.fish.id)).toContain('caDenLong');
  });
  it('cá sao chỉ có ở Đảo Sao Đêm lúc đêm', () => {
    expect(fishCandidates('dao', true, false).map((c) => c.fish.id)).toContain('caSao');
    expect(fishCandidates('dao', false, false).map((c) => c.fish.id)).not.toContain('caSao');
    expect(fishCandidates('bien', true, false).map((c) => c.fish.id)).not.toContain('caSao');
  });
  it('luôn trả về cá hợp lệ theo nơi câu', () => {
    for (let i = 0; i < 30; i++) {
      const f = pickFish('bien', false, false, () => i / 30);
      expect(f).not.toBeNull();
      expect(f!.where).toContain('bien');
      expect(f!.nightOnly).toBeFalsy();
    }
  });
});

describe('trộm và bảo vệ', () => {
  it('mỗi lần trộm tối đa 20% sản lượng chín', () => {
    expect(computeStolen(10)).toBe(2);
    expect(computeStolen(4)).toBe(0);
    expect(computeStolen(5)).toBe(1);
    expect(computeStolen(100)).toBe(20);
    expect(computeStolen(0)).toBe(0);
  });
  it('đêm dễ trộm hơn, có chó thì khó hơn', () => {
    const day = stealChance({ isNight: false, hasDog: false, guardDogs: 0, isRain: false });
    const night = stealChance({ isNight: true, hasDog: false, guardDogs: 0, isRain: false });
    const dog = stealChance({ isNight: true, hasDog: true, guardDogs: 0, isRain: false });
    expect(night).toBeGreaterThan(day);
    expect(dog).toBeLessThan(night);
    expect(stealChance({ isNight: false, hasDog: true, guardDogs: 3, isRain: false })).toBeGreaterThanOrEqual(0.05);
  });
  it('khiên chặn trộm; chó có thể đuổi được kẻ trộm', () => {
    const ripe = { cai: 10, caRot: 5 };
    const shielded = computeNpcTheft({ ripe, shielded: true, dogs: 0, rng: () => 0 });
    expect(shielded.totalStolen).toBe(0);
    const noDog = computeNpcTheft({ ripe, shielded: false, dogs: 0, rng: () => 0.99 });
    expect(noDog.stolen.cai).toBe(2);
    expect(noDog.stolen.caRot).toBe(1);
    const dogCatch = computeNpcTheft({ ripe, shielded: false, dogs: 1, rng: () => 0 });
    expect(dogCatch.caughtByDog).toBe(true);
    expect(dogCatch.totalStolen).toBe(0);
  });
  it('trộm vườn hàng xóm: thành công lấy hàng, thất bại bị đuổi và giảm thân thiết', () => {
    const g = new Game(createInitialState(T0));
    g.state.timeMinutes = 22 * 60; // đêm
    g.state.energy = 50;
    g.state.residents.bacTu.gardenRipe = 10;
    g.state.residents.ongChin.gardenRipe = 10;
    const ok = g.stealFrom('bacTu', T0, () => 0);
    expect(ok.ok).toBe(true);
    expect(g.state.residents.bacTu.gardenRipe).toBe(8);
    expect(g.state.stats.stealsDone).toBe(1);
    const fail = g.stealFrom('ongChin', T0 + 1000, () => 0.999);
    expect(fail.ok).toBe(false);
    expect(g.state.residents.ongChin.affinity).toBeLessThan(0 + 1);
    expect(g.state.residents.ongChin.memories.length).toBeGreaterThan(0);
  });
});

describe('lưu game', () => {
  it('lưu rồi đọc lại giữ nguyên tiến độ', () => {
    const g = new Game(createInitialState(T0));
    g.addItem('cai', 5);
    g.discoverSecret('giengUoc', T0);
    g.state.coins = 1234;
    g.state.energy = 77;
    g.addAnimal('ga', T0);
    const raw = serializeState(g.state);
    const back = deserializeState(raw, T0 + 5000);
    expect(back.fresh).toBe(false);
    expect(back.state.coins).toBe(1234);
    expect(back.state.energy).toBe(77);
    expect(back.state.inventory.cai).toBe(5);
    expect(back.state.secrets).toContain('giengUoc');
    expect(back.state.farm.animals.length).toBe(1);
    expect(back.state.version).toBe(SAVE_VERSION);
  });
  it('bản lưu cũ thiếu trường mới vẫn đọc được, không mất dữ liệu cũ', () => {
    const old: Record<string, unknown> = {
      version: 1,
      coins: 999,
      timeMinutes: 3000,
      inventory: { cai: 4 },
      player: { name: 'An' },
    };
    const migrated = migrateState(old, T0);
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.coins).toBe(999);
    expect(migrated.inventory.cai).toBe(4);
    expect(migrated.player.name).toBe('An');
    expect(migrated.player.shirt).toBeTruthy();
    expect(migrated.farm.tiles['3,4']).toBeTruthy();
    expect(Object.keys(migrated.residents).length).toBe(20);
  });
  it('bản sao lưu: xuất rồi nhập đúng; dữ liệu hỏng bị từ chối', () => {
    const g = new Game(createInitialState(T0));
    g.state.coins = 4321;
    const text = backupText(g.state, T0);
    const parsed = parseBackup(text, T0 + 1000);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.state.coins).toBe(4321);
    expect(parseBackup('không phải json', T0).ok).toBe(false);
    expect(parseBackup('{"magic":"pho-sao-backup","v":999,"state":{}}', T0).ok).toBe(false);
    expect(parseBackup('{"foo":1}', T0).ok).toBe(false);
  });
  it('chuỗi lưu hỏng trả về game mới', () => {
    const res = deserializeState('{hỏng', T0);
    expect(res.fresh).toBe(true);
    expect(res.state.coins).toBe(300);
  });
});

describe('cư dân và quan hệ', () => {
  it('có đủ 20 cư dân, 6 nhân vật chính đúng tên', () => {
    const g = new Game(createInitialState(T0));
    expect(Object.keys(g.state.residents).length).toBe(20);
    for (const id of ['bacTu', 'coMan', 'tiNi', 'thayLam', 'beSuong', 'hungCoi']) {
      expect(g.state.residents[id]).toBeTruthy();
    }
  });
  it('trẻ em và quan hệ gia đình không thể hẹn hò; người lớn đủ thân thì được', () => {
    const g = new Game(createInitialState(T0));
    g.state.residents.beSuong.affinity = 100;
    expect(g.canRomance('beSuong')).toBe(false);
    expect(g.confess('beSuong', T0).ok).toBe(false);
    g.state.residents.hungCoi.affinity = 59;
    expect(g.confess('hungCoi', T0).ok).toBe(false);
    g.state.residents.hungCoi.affinity = 70;
    expect(g.confess('hungCoi', T0).ok).toBe(true);
    expect(g.state.residents.hungCoi.relation).toBe('nguoiYeu');
    g.state.residents.hungCoi.affinity = 90;
    expect(g.propose('hungCoi', T0).ok).toBe(true);
    expect(g.state.residents.hungCoi.relation).toBe('voChong');
  });
  it('quan hệ thầy trò/gia đình không thể chuyển sang hẹn hò', () => {
    const g = new Game(createInitialState(T0));
    g.state.residents.coTham.affinity = 100;
    expect(g.setFamilyRole('coTham', 'thayTro').ok).toBe(true);
    expect(g.canRomance('coTham')).toBe(false);
    expect(g.confess('coTham', T0).ok).toBe(false);
  });
  it('tặng quà đúng sở thích tăng thân thiết nhiều hơn, mỗi ngày một lần', () => {
    const g = new Game(createInitialState(T0));
    g.addItem('cam', 2);
    g.addItem('quang', 2);
    const r1 = g.giveGift('bacTu', 'cam', T0);
    expect(r1.ok).toBe(true);
    expect(g.state.residents.bacTu.affinity).toBe(9);
    expect(g.giveGift('bacTu', 'quang', T0).ok).toBe(false);
    g.tick(T0 + 3_600_000); // 1 giờ thật = sang ngày game mới
    const r2 = g.giveGift('bacTu', 'quang', T0 + 3_600_000);
    expect(r2.ok).toBe(true);
    expect(g.state.residents.bacTu.affinity).toBe(9 - 6);
    expect(g.state.residents.bacTu.memories.length).toBe(2);
  });
});

describe('báo, radio, sự kiện', () => {
  it('sang ngày mới ra Báo Phố Sao và có tin sự kiện', () => {
    const g = new Game(createInitialState(T0));
    g.state.timeMinutes = DAY_MIN - 1;
    g.state.lastTick = T0;
    g.queueNews('🦝', 'Tin thử', 'Nội dung thử');
    g.tick(T0 + 10_000);
    expect(g.state.newspaper.length).toBe(1);
    expect(g.state.newspaper[0].items.some((n) => n.title === 'Tin thử')).toBe(true);
    expect(g.state.newspaper[0].items.length).toBeGreaterThanOrEqual(2);
  });
  it('ngủ qua đêm có thể bị trộm mất tối đa 20% sản lượng chín nếu không khiên', () => {
    const g = new Game(createInitialState(T0));
    const tile = g.getTile(3, 4)!;
    const t = Date.now() - 200_000;
    for (let i = 0; i < 4; i++) {
      tile.plots![i] = plantCrop(null, 'cai', t)!;
      tile.plots![i]!.wateredAt = t;
    }
    g.state.timeMinutes = DAY_MIN - 1;
    g.state.lastTick = Date.now();
    g.state.protection.shieldUntil = 0;
    const totalBefore = g.state.farm.tiles['3,4']!.plots!.filter(Boolean).length;
    g.tick(Date.now() + 10_000);
    const totalAfter = g.state.farm.tiles['3,4']!.plots!.filter(Boolean).length;
    expect(totalAfter).toBeGreaterThanOrEqual(totalBefore - Math.floor(totalBefore * 0.2));
    expect(totalAfter).toBeGreaterThan(0);
  });
  it('khiên chặn trộm hoàn toàn khi qua ngày', () => {
    const g = new Game(createInitialState(T0));
    const tile = g.getTile(3, 4)!;
    const t = Date.now() - 200_000;
    for (let i = 0; i < 4; i++) {
      tile.plots![i] = plantCrop(null, 'cai', t)!;
      tile.plots![i]!.wateredAt = t;
    }
    g.state.timeMinutes = DAY_MIN - 1;
    g.state.lastTick = Date.now();
    g.state.protection.shieldUntil = Date.now() + 3_600_000;
    g.tick(Date.now() + 10_000);
    expect(g.state.farm.tiles['3,4']!.plots!.filter(Boolean).length).toBe(4);
    expect(g.state.stats.timesRobbed).toBe(0);
  });
  it('quán ăn bán món trong thực đơn theo thời gian', () => {
    const g = new Game(createInitialState(T0));
    g.addItem('cai', 2);
    g.state.energy = 100;
    g.state.energyAt = Date.now();
    expect(g.cook('mon_canhCai').ok).toBe(true);
    g.toggleMenu('mon_canhCai');
    g.state.reputation = 40;
    const before = g.state.coins;
    let sold = false;
    for (let i = 0; i < 400 && !sold; i++) {
      g.state.restaurant.salesAt = Date.now() - 21_000;
      g.processRestaurantSales(Date.now());
      g.state.restaurant.salesAt = Date.now();
      if (g.state.restaurant.totalSold > 0) sold = true;
      g.state.timeMinutes += 37;
    }
    expect(sold).toBe(true);
    expect(g.state.coins).toBeGreaterThan(before);
  });
  it('Cáo Trộm bắt được thì thành thú cưng', () => {
    const g = new Game(createInitialState(T0));
    g.state.timeMinutes = 22 * 60;
    g.state.energy = 50;
    g.state.energyAt = Date.now();
    const res = g.catchCao(T0, () => 0);
    expect(res.ok).toBe(true);
    expect(g.state.pets.some((p) => p.kind === 'cao')).toBe(true);
    expect(g.caoAppears(T0)).toBe(false);
  });
});
