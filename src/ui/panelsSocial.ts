import {
  ACCESSORIES, COLORS, DIALOGUES, HAIR_STYLES, ITEMS, RELATION_NAMES, RESIDENTS, RESIDENT_BY_ID, SECRETS,
  TALENT_DANCES, ZONE_BY_ID, itemEmoji, itemName,
} from '../game/data';
import type { RelationType } from '../game/data';
import { bar, btn, card, fmtDuration, h, pill, row } from './dom';
import { HOUSE_RESIDENTS } from '../three/zones1';
import type { UI } from './ui';

const DECOR: { id: string; name: string; emoji: string; cost: number }[] = [
  { id: 'ghe', name: 'Ghế gỗ', emoji: '🪑', cost: 60 },
  { id: 'bongDen', name: 'Đèn lồng', emoji: '🏮', cost: 90 },
  { id: 'tham', name: 'Thảm hoa', emoji: '🧶', cost: 80 },
  { id: 'tranh', name: 'Tranh phố', emoji: '🖼️', cost: 120 },
  { id: 'chau', name: 'Chậu cây', emoji: '🪴', cost: 70 },
  { id: 'sofa', name: 'Sofa mây', emoji: '🛋️', cost: 150 },
  { id: 'beCa', name: 'Bể cá mini', emoji: '🐠', cost: 140 },
  { id: 'keSach', name: 'Kệ sách', emoji: '📚', cost: 100 },
];

function tierOf(affinity: number): 'xaLa' | 'quen' | 'ban' | 'than' {
  if (affinity < 25) return 'xaLa';
  if (affinity < 55) return 'quen';
  if (affinity < 85) return 'ban';
  return 'than';
}

function relationClass(rel: RelationType): string {
  if (rel === 'voChong' || rel === 'nguoiYeu') return 'pink';
  if (rel === 'doiThu') return 'bad';
  if (rel === 'banThan' || rel === 'ban') return 'good';
  return 'purple';
}

export function openResidents(ui: UI): void {
  const g = ui.game;
  ui.open('Cư dân Phố Sao', '💞', (body) => {
    body.append(h('p', 'muted', `20 cư dân. Mỗi người có tính cách, sở thích, lịch sinh hoạt riêng. Trò chuyện và tặng quà mỗi ngày để tăng thân thiết. Hẹn hò và cưới chỉ dành cho nhân vật người lớn; quan hệ gia đình/thầy trò không bao giờ có nội dung tình cảm lứa đôi.`));
    for (const def of RESIDENTS) {
      const st = g.state.residents[def.id];
      const c = card();
      const head = row('between',
        h('h4', '', `${st.met ? '' : '❔ '}${def.name} — ${def.role}`),
        row('', pill(RELATION_NAMES[st.relation], relationClass(st.relation)), pill(`${st.affinity} 💗`, st.affinity >= 55 ? 'good' : '')),
      );
      c.append(head);
      c.append(h('div', 'sub', `Tính cách: ${def.personality} · Thích: ${def.likes.map(itemName).join(', ')} · Đang ở: ${ZONE_BY_ID[g.residentZone(def.id)]?.name ?? '?'}${def.adult ? '' : ' · Trẻ em'}`));
      c.append(row('', bar(st.affinity, 100, 'pink'), btn('Xem & tương tác', 'pink small', () => openNpc(ui, def.id))));
      body.append(c);
    }
  });
}

export function openNpc(ui: UI, id: string, inPlace = true): void {
  const g = ui.game;
  const def = RESIDENT_BY_ID[id];
  if (!def) return;
  g.talkTo(id);
  if (inPlace) {
    ui.world.facePoint(ui.world.playerPosition.x, ui.world.playerPosition.z);
  }
  let line = '';
  const pickLine = () => {
    const st = g.state.residents[id];
    const arr = DIALOGUES[def.personality][tierOf(st.affinity)];
    line = arr[Math.floor(Math.random() * arr.length)];
  };
  pickLine();
  const render = (body: HTMLElement, refresh: () => void) => {
    const st = g.state.residents[id];
    const now = Date.now();
    const head = row('', h('span', 'item-icon', '💬'), h('b', '', `${def.name} — ${def.role}`));
    body.append(head);
    body.append(row('', pill(RELATION_NAMES[st.relation], relationClass(st.relation)), pill(`Thân thiết ${st.affinity}/100`, 'purple'), pill(def.personality), def.adult ? pill('Người lớn') : pill('Trẻ em', 'blue')));
    body.append(row('', bar(st.affinity, 100, 'pink')));
    const say = card(h('div', '', `“${line}”`));
    body.append(say);

    const acts = h('div', 'grid2');
    acts.append(btn('💬 Trò chuyện', 'green small', () => {
      g.talkTo(id);
      pickLine();
      ui.sound.sfx('pop');
      g.persist();
      refresh();
    }));
    acts.append(btn('🎁 Tặng quà', 'pink small', () => {
      ui.pickItem(`Tặng quà cho ${def.name}`, (item) => ITEMS[item] && ITEMS[item].cat !== 'hat', (item) => {
        const res = g.giveGift(id, item);
        ui.toast(res.ok ? res.message ?? '' : res.message ?? '', res.ok ? 'good' : 'bad');
        if (res.ok) ui.sound.sfx('coin');
        g.persist();
      });
    }));
    acts.append(btn('👍 Khen', 'blue small', () => {
      g.praise(id);
      pickLine();
      ui.sound.sfx('pop');
      g.persist();
      refresh();
    }));
    acts.append(btn('😜 Trêu', 'small', () => {
      g.tease(id);
      pickLine();
      ui.sound.sfx('pop');
      g.persist();
      refresh();
    }));

    const romantic = st.relation === 'nguoiYeu' || st.relation === 'voChong';
    if (g.canRomance(id) && !romantic) {
      acts.append(btn('💘 Tỏ tình', 'pink small', () => {
        const res = g.confess(id, now);
        ui.toast(res.ok ? `Bạn và ${def.name} chính thức hẹn hò! 💞` : res.message ?? '', res.ok ? 'good' : 'bad');
        if (res.ok) ui.sound.sfx('good');
        pickLine();
        g.persist();
        refresh();
      }));
    }
    if (st.relation === 'nguoiYeu') {
      acts.append(btn('💍 Cầu hôn', 'pink small', () => {
        const res = g.propose(id, now);
        ui.toast(res.ok ? `Đám cưới rộn ràng! Bạn và ${def.name} thành vợ chồng. 💒` : res.message ?? '', res.ok ? 'good' : 'bad');
        if (res.ok) ui.sound.sfx('good');
        g.persist();
        refresh();
      }));
    }
    if (romantic) {
      acts.append(btn('💔 Chia tay', 'danger small', () => {
        const res = g.breakup(id, now);
        ui.toast(res.ok ? `Bạn và ${def.name} đã chia tay.` : res.message ?? '', res.ok ? 'bad' : 'info');
        pickLine();
        g.persist();
        refresh();
      }));
    }
    if (!romantic && !['anhChiEmKetNghia', 'thayTro', 'chuChau', 'meCon'].includes(st.relation)) {
      acts.append(btn('🤝 Kết nghĩa anh chị em', 'purple small', () => family(ui, id, 'anhChiEmKetNghia', refresh)));
      acts.append(btn('🎓 Thầy trò', 'purple small', () => family(ui, id, 'thayTro', refresh)));
      acts.append(btn('🧓 Chú cháu', 'purple small', () => family(ui, id, 'chuChau', refresh)));
      acts.append(btn('👩‍👧 Mẹ con', 'purple small', () => family(ui, id, 'meCon', refresh)));
    }
    if (!romantic && !['doiThu', 'banThan', 'anhChiEmKetNghia', 'thayTro', 'chuChau', 'meCon'].includes(st.relation)) {
      acts.append(btn('⚔️ Kết đối thủ', 'gray small', () => {
        const res = g.rivalize(id, now);
        ui.toast(res.ok ? `Bạn và ${def.name} giờ là đối thủ lành mạnh.` : res.message ?? '', res.ok ? 'info' : 'bad');
        g.persist();
        refresh();
      }));
    }
    body.append(acts);

    body.append(h('p', 'muted', `Thích: ${def.likes.map(itemName).join(', ')} · Không thích: ${def.dislikes.map(itemName).join(', ')}. Mỗi ngày tặng quà 1 lần, trò chuyện lần đầu +3 thân thiết.`));
    if (st.memories.length > 0) {
      body.append(h('h4', '', `${def.name} nhớ gì về bạn`));
      for (const m of st.memories.slice(-5).reverse()) {
        body.append(h('div', 'sub', `• ${m.text} (ngày ${g.clock(m.t).day})`));
      }
    }
  };
  ui.open(def.name, '💬', render, { backLabel: 'Quay lại' });
  ui.world.setPlayerAnimation('wave', false);
  window.setTimeout(() => {
    if (!ui.isOpen()) ui.world.releaseAnimation();
  }, 900);
}

function family(ui: UI, id: string, role: RelationType, refresh: () => void): void {
  const g = ui.game;
  const res = g.setFamilyRole(id, role);
  ui.toast(res.ok ? 'Đã nhận quan hệ mới.' : res.message ?? '', res.ok ? 'good' : 'bad');
  if (res.ok) ui.sound.sfx('good');
  g.persist();
  refresh();
}

// ---------- Nhà hàng xóm (khu nhà ở) ----------
export function openNeighbor(ui: UI, houseIdx: number): void {
  const g = ui.game;
  const ids = HOUSE_RESIDENTS[houseIdx] ?? [];
  ui.open('Nhà hàng xóm', '🏡', (body, refresh) => {
    body.append(h('p', 'muted', 'Trò chuyện, tặng quà hoặc lén hái trộm vườn lúc đêm vắng (ban đêm dễ hơn; nhà có chó thì khó hơn; mỗi lần tối đa 20% sản lượng chín).'));
    for (const id of ids) {
      const def = RESIDENT_BY_ID[id];
      const st = g.state.residents[id];
      const c = card();
      c.append(row('between', h('h4', '', `${def.name} — ${def.role}`), row('', pill(RELATION_NAMES[st.relation], relationClass(st.relation)), pill(`💗 ${st.affinity}`))));
      c.append(h('div', 'sub', `Đang ở: ${ZONE_BY_ID[g.residentZone(id)]?.name ?? '?'} · Vườn còn ${st.gardenRipe} món chín${st.hasDog ? ' · Nhà có chó 🐕' : ''}`));
      const acts = row('');
      acts.append(btn('💬 Nói chuyện', 'green small', () => openNpc(ui, id)));
      acts.append(btn('🦝 Trộm vườn (3 NL)', 'danger small', () => {
        const res = g.stealFrom(id);
        ui.toast(res.ok ? res.message ?? 'Trộm thành công!' : res.message ?? 'Bị phát hiện!', res.ok ? 'info' : 'bad');
        ui.sound.sfx(res.ok ? 'coin' : 'bad');
        g.persist();
        refresh();
      }));
      c.append(acts);
      body.append(c);
    }
  }, { backLabel: 'Quay lại' });
}

// ---------- Nhà của bạn ----------
function sleepTo(ui: UI, hour: 6 | 19): void {
  const g = ui.game;
  const st = g.state;
  const dayStart = Math.floor(st.timeMinutes / 1440) * 1440;
  let target = dayStart + hour * 60;
  if (target <= st.timeMinutes + 1) target += 1440;
  st.timeMinutes = target;
  st.lastTick = Date.now();
  st.energy = 100;
  st.energyAt = Date.now();
  g.cook; // no-op
  g.log(hour === 6 ? 'Bạn ngủ một giấc thật ngon. Sáng ra tràn đầy năng lượng!' : 'Bạn nằm nghỉ một lúc đến khi trời tối.', 'good');
  g.tick(Date.now());
  g.emit();
  g.persist();
  ui.sound.sfx('good');
  ui.closeAll();
}

export function openHome(ui: UI): void {
  const g = ui.game;
  ui.open('Nhà của bạn', '🏠', (body, refresh) => {
    const home = g.state.home;
    const c = g.clock();
    body.append(h('p', 'muted', `Trang trí: ${home.decor.length}/${DECOR.length} món. Điểm trang trí: ${home.decor.length * 10}. Ngày ${c.day} · ${c.timeLabel}.`));
    const acts = row('');
    acts.append(btn('🛏️ Ngủ đến 6:00 sáng mai (+năng lượng) ', 'purple small', () => sleepTo(ui, 6)));
    acts.append(btn('🌙 Nằm nghỉ đến 19:00 tối (không qua ngày)', 'blue small', () => sleepTo(ui, 19)));
    body.append(acts);
    const acts2 = row('');
    acts2.append(btn('🪑 Trang trí nhà', 'green small', () => openDecor(ui)));
    acts2.append(btn('🎉 Mời khách dự tiệc', 'pink small', () => openParty(ui)));
    acts2.append(btn('🪜 Lên gác xếp', 'small', () => openAttic(ui)));
    body.append(acts2);
    body.append(h('p', 'muted', `Món đã có: ${home.decor.length > 0 ? home.decor.map((d) => DECOR.find((x) => x.id === d)?.emoji ?? '').join(' ') : 'chưa có gì — ngôi nhà còn trống trải.'}`));
    const issue = g.latestNews();
    if (issue) {
      body.append(h('h4', '', `📰 Báo sáng nay (ngày ${issue.day})`));
      for (const it of issue.items.slice(0, 3)) body.append(h('div', 'sub', `${it.emoji} ${it.title} — ${it.body}`));
    }
    void refresh;
  }, { backLabel: 'Quay lại' });
}

function openDecor(ui: UI): void {
  const g = ui.game;
  ui.open('Trang trí nhà', '🪑', (body, refresh) => {
    const home = g.state.home;
    body.append(h('p', 'muted', `Mỗi món trang trí tốn xu một lần. Có từ 3 món trở lên là mở tiệc thành công. Điểm hiện tại: ${home.decor.length * 10}.`));
    const grid = h('div', 'grid2');
    for (const d of DECOR) {
      const owned = home.decor.includes(d.id);
      const b = btn(`${d.emoji} ${d.name}${owned ? ' ✓' : ` — ${d.cost} xu`}`, owned ? 'gray small' : 'green small', () => {
        if (owned) return;
        if (!g.spendCoins(d.cost)) {
          g.log(`Cần ${d.cost} xu để mua ${d.name}.`, 'bad');
          g.emit();
          return;
        }
        home.decor.push(d.id);
        ui.sound.sfx('coin');
        g.log(`Đã mua ${d.name} về trang trí nhà.`, 'good');
        g.emit();
        g.persist();
        refresh();
      });
      grid.append(b);
    }
    body.append(grid);
  }, { backLabel: 'Quay lại' });
}

function openParty(ui: UI): void {
  const g = ui.game;
  ui.open('Tiệc tại nhà', '🎉', (body, refresh) => {
    const home = g.state.home;
    const c = g.clock();
    const guests = RESIDENTS.filter((r) => g.state.residents[r.id].affinity >= 30 && g.residentZone(r.id, Date.now()) !== 'nowhere').slice(0, 4);
    const score = home.decor.length * 10;
    body.append(h('p', 'muted', `Điểm trang trí: ${score} (cần ít nhất 30 — tức 3 món — để khách khen). Khách mời: ${guests.length > 0 ? guests.map((x) => x.name).join(', ') : 'chưa có ai thân thiết (cần 30 thân thiết)'}.`));
    body.append(btn('🎉 Bắt đầu tiệc!', 'pink', () => {
      if (home.lastPartyDay === c.day) {
        ui.toast('Hôm nay đã mở tiệc rồi, mai nhé!', 'info');
        return;
      }
      home.lastPartyDay = c.day;
      if (score >= 30 && guests.length > 0) {
        const coins = 30 + score;
        g.addCoins(coins);
        g.state.stats.totalEarned += coins;
        g.addRep(2 + Math.floor(score / 20));
        home.partyBest = Math.max(home.partyBest, score);
        for (const guest of guests) g.changeAffinity(guest.id, 2, 'Dự tiệc tại nhà bạn.');
        g.log(`Tiệc thành công rực rỡ! Khách khen nhà đẹp. (+${coins} xu, +${2 + Math.floor(score / 20)} danh tiếng)`, 'good');
        g.queueNews('🎉', `${g.state.player.name} mở tiệc chiêu đãi`, `Nhà ${g.state.player.name} rộn ràng tiếng cười. ${guests.map((x) => x.name).join(', ')} đều khen cách trang trí.`);
        ui.sound.sfx('good');
      } else {
        g.log(score < 30 ? 'Khách đến thấy nhà còn trống trải quá. Trang trí thêm nhé!' : 'Chưa có khách nào thân thiết để mời.', 'bad');
        ui.sound.sfx('bad');
      }
      g.emit();
      g.persist();
      refresh();
    }));
  }, { backLabel: 'Quay lại' });
}

function openAttic(ui: UI): void {
  ui.open('Gác xếp', '🪜', (body) => {
    const g = ui.game;
    if (!g.state.secrets.includes('gacXep')) {
      g.discoverSecret('gacXep');
      g.addItem('banDoCo', 1);
      if (!g.state.farm.animals.some((a) => a.kind === 'meoBuuTa')) g.addAnimal('meoBuuTa');
      g.log('Trong gác xếp có tấm Bản đồ cũ và một chú Mèo Bưu Tá! Mèo sẽ đưa thư, quà mỗi sáng (thỉnh thoảng đưa nhầm thư làm lộ bí mật).', 'good');
      ui.sound.sfx('magic');
      g.persist();
      body.append(h('p', '', 'Bạn tìm thấy 🗺️ Bản đồ cũ (đánh dấu 2 chỗ kho báu ở khu nhà ở) và một chú 🐈 Mèo Bưu Tá!'));
      body.append(h('p', 'muted', 'Từ nay mỗi sáng Mèo Bưu Tá mang quà tới, thỉnh thoảng đưa nhầm thư làm lộ manh mối bí mật. Hai chỗ đánh dấu trên bản đồ đã hiện dấu hiệu ở khu nhà ở (phía nam và bắc).'));
    } else {
      body.append(h('p', 'muted', 'Gác xếp giờ chỉ còn bụi và vài thùng đồ cũ. Bản đồ cũ đã lấy rồi.'));
    }
  }, { backLabel: 'Quay lại' });
}

// ---------- Tùy biến nhân vật ----------
export function openCharacter(ui: UI): void {
  const g = ui.game;
  ui.open('Nhân vật của bạn', '🧑‍🎨', (body, refresh) => {
    const p = g.state.player;
    const set = (patch: Partial<typeof p>) => {
      g.updateLook(patch);
      g.persist();
      refresh();
    };
    const nameRow = row('');
    const input = h('input');
    input.type = 'text';
    input.value = p.name;
    input.maxLength = 16;
    input.style.maxWidth = '220px';
    input.addEventListener('change', () => set({ name: input.value.trim() || 'Bạn' }));
    nameRow.append(h('b', '', 'Tên:'), input);
    body.append(card(nameRow));

    const genderRow = row('');
    for (const gd of ['nam', 'nu'] as const) {
      genderRow.append(btn(gd === 'nam' ? '👦 Nam' : '👧 Nữ', p.gender === gd ? 'purple small' : 'gray small', () => set({ gender: gd })));
    }
    body.append(card(h('h4', '', 'Giới tính'), genderRow));

    const swatchRow = (colors: string[], current: string, onPick: (c: string) => void) => {
      const r = h('div', 'swatches');
      for (const c of colors) {
        const b = h('button', `swatch ${c === current ? 'active' : ''}`);
        b.type = 'button';
        b.style.background = c;
        b.addEventListener('click', () => {
          ui.sound.sfx('click');
          onPick(c);
        });
        r.append(b);
      }
      return r;
    };
    body.append(card(h('h4', '', 'Màu da'), swatchRow(COLORS.skin, p.skin, (c) => set({ skin: c }))));
    body.append(card(h('h4', '', 'Màu tóc'), swatchRow(COLORS.hair, p.hair, (c) => set({ hair: c }))));
    const styleRow = row('');
    const styleNames: Record<string, string> = { short: 'Ngắn', bob: 'Tóc ngang', bun: 'Búi', spiky: 'Dựng', long: 'Dài', curly: 'Xoăn' };
    for (const hs of HAIR_STYLES) {
      styleRow.append(btn(styleNames[hs] ?? hs, p.hairStyle === hs ? 'purple small' : 'gray small', () => set({ hairStyle: hs })));
    }
    body.append(card(h('h4', '', 'Kiểu tóc'), styleRow));
    body.append(card(h('h4', '', 'Màu áo'), swatchRow(COLORS.cloth, p.shirt, (c) => set({ shirt: c }))));
    body.append(card(h('h4', '', 'Màu quần'), swatchRow(COLORS.pants, p.pants, (c) => set({ pants: c }))));
    const accRow = row('');
    for (const a of ACCESSORIES) {
      accRow.append(btn(a.name, p.accessory === a.id ? 'purple small' : 'gray small', () => set({ accessory: a.id })));
    }
    body.append(card(h('h4', '', 'Phụ kiện'), accRow));
    const wingRow = row('');
    wingRow.append(btn(p.wings ? '🪽 Có cánh' : '🪽 Không cánh', p.wings ? 'purple small' : 'gray small', () => set({ wings: !p.wings })));
    body.append(card(h('h4', '', 'Cánh'), wingRow));
    const vehRow = row('');
    const vehNames: Record<string, string> = { none: '🚶 Đi bộ', xeDap: '🚲 Xe đạp', xeMay: '🛵 Xe máy', vanTruot: '🛹 Ván trượt' };
    for (const v of ['none', 'xeDap', 'xeMay', 'vanTruot'] as const) {
      vehRow.append(btn(vehNames[v], p.vehicle === v ? 'purple small' : 'gray small', () => set({ vehicle: v })));
    }
    body.append(card(h('h4', '', 'Xe cộ & ván trượt'), h('p', 'muted', 'Trang trí đi kèm nhân vật (chưa có vật lý lái xe).'), vehRow));
    const expRow = row('');
    const expNames: Record<string, string> = { cuoi: '😊 Cười', binhThuong: '🙂 Bình thường', buon: '😢 Buồn', ngacNhien: '😮 Ngạc nhiên' };
    for (const ex of ['cuoi', 'binhThuong', 'buon', 'ngacNhien'] as const) {
      expRow.append(btn(expNames[ex], p.expression === ex ? 'purple small' : 'gray small', () => set({ expression: ex })));
    }
    body.append(card(h('h4', '', 'Biểu cảm'), expRow));
    const danceRow = row('');
    for (const d of TALENT_DANCES) {
      danceRow.append(btn(d, p.dance === d ? 'pink small' : 'gray small', () => set({ dance: d })));
    }
    body.append(card(h('h4', '', 'Điệu múa'), danceRow));
    body.append(h('p', 'muted', 'Xe cộ và ván trượt: thêm ở bản cập nhật sau (ghi trong TIENDO.md). Nhân vật đổi ngoại hình ngay lập tức trong game.'));
  }, { backLabel: 'Quay lại', wide: true });
}

export { fmtDuration, SECRETS, itemEmoji };
