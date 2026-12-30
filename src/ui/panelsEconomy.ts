import {
  ANIMAL_BY_ID, ANIMALS, CROPS, FISH, FISH_BY_ID, ITEMS, RECIPES, RECIPE_BY_ID, SHIELDS, HIRES, SPRINKLER_COST,
  ZONES, ZONE_BY_ID, itemEmoji, itemName, seedId,
} from '../game/data';
import * as farm from '../game/farming';
import { fishCandidates } from '../game/fishing';
import { forecastTrend, hoursLeft } from '../game/time';
import { bar, btn, card, fmtDuration, h, itemTag, pill, row } from './dom';
import { openBag, openHelp, openSave, openSecrets, openSettings } from './panelsMisc';
import { openCharacter, openResidents } from './panelsSocial';
import type { UI } from './ui';

export function openMainMenu(ui: UI): void {
  const g = ui.game;
  ui.open('Menu Phố Sao', '☰', (body) => {
    const grid = h('div', 'grid3');
    const add = (label: string, cls: string, fn: () => void) => {
      const b = btn(label, `${cls} small`, () => {
        ui.sound.sfx('click');
        fn();
      });
      grid.append(b);
    };
    add('🗺️ Bản đồ', 'blue', () => openMap(ui));
    add('🎒 Balo', 'blue', () => openBag(ui));
    add('🌱 Nông trại', 'green', () => openFarmPanel(ui));
    add('🐟 Hồ cá', 'blue', () => openPond(ui));
    add('🐄 Vật nuôi', 'green', () => openAnimals(ui));
    add('🏪 Chợ', '', () => openMarket(ui));
    add('🛒 Cửa hàng', 'purple', () => openShop(ui));
    add('🍳 Quán ăn & Bếp', '', () => openRestaurant(ui));
    add('📻 Đài phát thanh', 'blue', () => openRadio(ui));
    add('📰 Báo Phố Sao', '', () => openNewspaper(ui));
    add('💞 Cư dân', 'pink', () => openResidents(ui));
    add('🧑‍🎨 Nhân vật', 'purple', () => openCharacter(ui));
    add('🔍 Bí mật & Sưu tầm', 'green', () => openSecrets(ui));
    add('💾 Lưu & Sao lưu', 'gray', () => openSave(ui));
    add('⚙️ Cài đặt', 'gray', () => openSettings(ui));
    add('❓ Hướng dẫn', 'gray', () => openHelp(ui));
    body.append(grid);
    const c = g.clock();
    body.append(h('p', 'muted', `Ngày ${c.day} · ${c.seasonName} · ${c.timeLabel}. Chơi một mình (cư dân là nhân vật máy). Không có nạp tiền thật.`));
  });
}

// ---------- Bản đồ ----------
export function openMap(ui: UI): void {
  const g = ui.game;
  ui.open('Bản đồ Phố Sao', '🗺️', (body) => {
    const c = g.clock();
    body.append(h('p', 'muted', 'Mỗi khu là một bản đồ riêng. Đi xe buýt tốn ít xu. Đảo Sao Đêm chỉ đi được khi trời tối (sau 19:00).'));
    for (const z of ZONES) {
      const unlocked = g.state.unlocked.includes(z.id);
      const here = g.state.zone === z.id;
      const c2 = card();
      const head = row('between', h('h4', '', `${z.emoji} ${z.name}`), here ? pill('Đang ở đây', 'good') : unlocked ? pill('Đã mở', 'blue') : pill(`Cần ${z.repNeeded} ⭐`, 'purple'));
      c2.append(head);
      c2.append(h('div', 'sub', `${z.desc} · ${z.width}×${z.depth} m`));
      const act = row('');
      if (here) {
        act.append(h('span', 'muted', 'Bạn đang đứng ở khu này.'));
      } else if (unlocked) {
        const blocked = z.nightOnly && !c.isNight;
        act.append(btn(`🚌 Đi (${z.busCost} xu)`, blocked ? 'gray' : 'blue', () => {
          const res = g.travelTo(z.id);
          if (!res.ok) {
            ui.toast(res.message ?? 'Không đi được.', 'bad');
            ui.sound.sfx('bad');
            return;
          }
          ui.sound.sfx('good');
          ui.closeAll();
        }));
        if (blocked) act.append(h('span', 'muted', 'Chỉ đi được khi trời tối.'));
      } else if (g.state.reputation < z.repNeeded) {
        act.append(h('span', 'muted', `Cần thêm ${z.repNeeded - g.state.reputation} danh tiếng. Bán hàng, tặng quà, khám phá bí mật để tăng.`));
      } else {
        act.append(btn(`🔓 Mở khu (${z.unlockCost} xu)`, 'purple', () => {
          const res = g.unlockZone(z.id);
          if (!res.ok) {
            ui.toast(res.message ?? 'Không mở được.', 'bad');
            return;
          }
          ui.sound.sfx('coin');
          ui.refresh();
          refresh2();
        }));
      }
      c2.append(act);
      body.append(c2);
    }
  });
  const refresh2 = () => openMap(ui);
}

// ---------- Balo (ở panelsMisc) ----------
// ---------- Nông trại: lưới, hạt giống ----------
export function openFarmPanel(ui: UI): void {
  const g = ui.game;
  ui.open('Nông trại', '🌱', (body, refresh) => {
    const tiles = g.state.farm.tiles;
    const fieldCount = farm.countTiles(tiles, 'field');
    const pondCount = farm.countTiles(tiles, 'pond');
    const total = Object.keys(tiles).length;
    body.append(h('p', 'muted', `Ruộng: ${fieldCount} ô đất (${fieldCount * 4} luống) · Hồ: ${pondCount} ô · Tổng khu: ${total} ô. Mở ô mới sát cạnh khu hiện có — giá kế tiếp: ${g.landCost()} xu (+${180} xu nếu làm hồ).`));
    const actions = row('');
    actions.append(btn('🧺 Thu hoạch hết (1 NL/luống)', 'green small', () => {
      const n = g.harvestAll();
      ui.toast(n > 0 ? `Thu hoạch ${n} luống.` : 'Chưa có gì chín.', n > 0 ? 'good' : 'info');
      if (n > 0) ui.sound.sfx('good');
      g.persist();
      refresh();
    }));
    actions.append(btn('💧 Tưới hết (1 NL/ô)', 'blue small', () => {
      const n = g.waterAll();
      ui.toast(n > 0 ? `Đã tưới ${n} cây.` : 'Cây đều đủ nước rồi.', n > 0 ? 'good' : 'info');
      if (n > 0) ui.sound.sfx('water');
      g.persist();
      refresh();
    }));
    body.append(actions);

    // chọn hạt giống
    body.append(h('h4', '', 'Hạt giống trong kho (bấm để chọn loại muốn trồng)'));
    const seedRow = h('div', 'row');
    let any = false;
    for (const cr of CROPS) {
      const sid = farm.seedItemForCrop(cr.id);
      const n = g.countItem(sid);
      if (n <= 0) continue;
      any = true;
      const active = g.selectedSeed === sid;
      const b = btn(`${cr.emoji} ${cr.name} ×${n}`, `${active ? 'green' : 'gray'} small`, () => {
        g.selectedSeed = active ? null : sid;
        ui.sound.sfx('click');
        refresh();
      });
      seedRow.append(b);
    }
    if (!any) seedRow.append(h('span', 'muted', 'Hết hạt rồi. Mua ở Cửa hàng nhé!'));
    body.append(seedRow);
    body.append(h('p', 'muted', 'Ra ruộng, đứng gần ô đất rồi bấm nút Dùng: ưu tiên thu hoạch → tưới → trồng hạt đang chọn.'));

    // lưới 10x10
    const grid = h('div', 'farm-grid');
    for (let ty = 0; ty < 10; ty++) {
      for (let tx = 0; tx < 10; tx++) {
        const t = g.getTile(tx, ty);
        const cell = h('button', 'farm-cell');
        cell.type = 'button';
        if (t) {
          cell.classList.add(t.type, 'own');
          cell.textContent = t.type === 'field' ? '🌱' : t.type === 'pond' ? '💧' : '🍀';
          cell.title = `Ô (${tx}, ${ty})`;
          cell.addEventListener('click', () => {
            if (t.type === 'grass') ui.toast(`Ô cỏ (${tx}, ${ty}) quanh nhà. Ô đất trồng mới thêm sẽ có luống.`, 'info');
            else ui.toast(t.type === 'field' ? `Ô đất (${tx}, ${ty}): ${t.plots?.filter(Boolean).length ?? 0}/4 luống đang trồng.` : `Ô hồ (${tx}, ${ty}).`, 'info');
          });
        } else if (g.canExpandTo(tx, ty)) {
          cell.classList.add('can');
          cell.textContent = '+';
          cell.addEventListener('click', () => openPaintChoice(ui, tx, ty));
        } else {
          cell.classList.add('locked');
          cell.textContent = '·';
        }
        grid.append(cell);
      }
    }
    body.append(grid);
    body.append(h('p', 'muted', 'Ô vàng dấu + là ô có thể mở thêm (sát cạnh khu đang có). Chạm để chọn đất trồng hoặc hồ cá.'));

    // ghép giống
    body.append(h('h4', '', 'Ghép giống cây (25 xu + 2 NL)'));
    body.append(h('p', 'muted', 'Chọn 2 loại nông sản khác nhau trong kho để tạo cây ghép: nhanh hơn, mỗi lần thu thêm 1 quả.'));
    const graftRow = h('div', 'row');
    const produce = CROPS.filter((cr) => g.countItem(cr.fruit) > 0 && cr.kind !== 'keo');
    if (produce.length < 2) graftRow.append(h('span', 'muted', 'Cần ít nhất 2 loại nông sản trong kho.'));
    for (let i = 0; i < produce.length; i++) {
      for (let j = i + 1; j < produce.length; j++) {
        const a = produce[i];
        const b = produce[j];
        graftRow.append(btn(`${a.emoji}+${b.emoji}`, 'purple small', () => {
          const res = g.graftCrops(a.fruit, b.fruit);
          ui.toast(res.ok ? `Đã ghép: ${res.message}. Trồng ${a.name} để dùng!` : res.message ?? 'Không ghép được.', res.ok ? 'good' : 'bad');
          if (res.ok) ui.sound.sfx('magic');
          g.persist();
          refresh();
        }));
      }
    }
    body.append(graftRow);
  });
}

function openPaintChoice(ui: UI, tx: number, ty: number): void {
  const g = ui.game;
  const base = g.landCost();
  ui.open(`Mở ô (${tx}, ${ty})`, '🧱', (body) => {
    body.append(h('p', 'muted', `Mở rộng khu thêm một ô 10×10 m. Giá đất: ${base} xu. Ô hồ cá cộng thêm 180 xu.`));
    body.append(btn(`🌱 Đất trồng (${base} xu)`, 'green', () => {
      const res = g.paintTile(tx, ty, 'field');
      ui.toast(res.ok ? `Đã mở đất trồng (${tx}, ${ty}).` : res.message ?? 'Không mở được.', res.ok ? 'good' : 'bad');
      if (res.ok) {
        ui.sound.sfx('coin');
        ui.world.refreshDynamic();
        g.persist();
      }
      ui.closeAll();
      openFarmPanel(ui);
    }));
    body.append(btn(`💧 Hồ cá (${base + 180} xu)`, 'blue', () => {
      const res = g.paintTile(tx, ty, 'pond');
      ui.toast(res.ok ? `Đã mở hồ cá (${tx}, ${ty}).` : res.message ?? 'Không mở được.', res.ok ? 'good' : 'bad');
      if (res.ok) {
        ui.sound.sfx('water');
        ui.world.refreshDynamic();
        g.persist();
      }
      ui.closeAll();
      openFarmPanel(ui);
    }));
  }, { backLabel: 'Quay lại', narrow: true });
}

// ---------- Hồ cá ----------
export function openPond(ui: UI): void {
  const g = ui.game;
  ui.open('Hồ cá', '🐟', (body, refresh) => {
    const now = Date.now();
    const list = g.state.farm.pondFish;
    const cap = farm.pondCapacity(g.state.farm.tiles);
    body.append(h('p', 'muted', `Cá trong hồ: ${list.length}/${cap} (mỗi ô hồ chứa 4 con — mở thêm ô hồ ở Nông trại). Cá con lớn sau 30 phút. Lai hai cá trưởng thành (nghỉ 30 phút/con) để ra cá con; 8% ra màu hiếm (giá ×2,5).`));
    if (list.length === 0) body.append(h('p', 'muted', 'Hồ đang trống. Câu cá rồi thả vào hồ? (Cá câu được nằm trong Balo — bán hoặc giữ làm sưu tầm.)'));
    list.forEach((f, i) => {
      const def = FISH_BY_ID[f.species];
      const adult = farm.fishIsAdult(f, now);
      const c = card();
      const head = row('between',
        h('h4', '', `${def?.emoji ?? '🐟'} ${def?.name ?? 'Cá'}${f.rareColor ? ' ✨ màu hiếm' : ''}`),
        pill(adult ? 'Trưởng thành' : `Còn nhỏ · ${fmtDuration(f.bornAt + f.growMs - now)}`, adult ? 'good' : 'blue'),
      );
      c.append(head);
      c.append(h('div', 'sub', `Giá bán: ${farm.fishValue(f, now)} xu · ${def?.rarity === 'thuong' ? 'Thường' : def?.rarity === 'hiem' ? 'Hiếm' : 'Cực hiếm'}`));
      const acts = row('');
      acts.append(btn('💰 Bán', 'small', () => {
        const res = g.sellPondFish(i, now);
        if (res.ok) ui.sound.sfx('coin');
        ui.toast(res.message ?? '', res.ok ? 'good' : 'bad');
        g.persist();
        refresh();
      }));
      acts.append(btn('🧬 Chọn lai', 'purple small', () => {
        openBreedPicker(ui, i);
      }));
      c.append(acts);
      body.append(c);
    });
    const acts = row('');
    acts.append(btn('🍤 Cho cá ăn (1 NL, cá con lớn nhanh 5 phút)', 'blue small', () => {
      if (!g.spendEnergy(1)) return;
      g.feedPond();
      ui.sound.sfx('water');
      ui.toast('Cá ăn ngon lành, lớn nhanh hơn chút.', 'good');
      refresh();
    }));
    if (g.countItem('caDenLong') > 0) {
      acts.append(btn(`🏮 Thả Cá Đèn Lồng (${g.countItem('caDenLong')})`, 'purple small', () => {
        const res = g.releaseLanternFish();
        ui.toast(res.ok ? 'Hồ cá phát sáng lung linh! ✨' : res.message ?? '', res.ok ? 'good' : 'bad');
        if (res.ok) {
          ui.sound.sfx('magic');
          ui.world.refreshDynamic();
        }
        g.persist();
        refresh();
      }));
    }
    body.append(acts);
    body.append(h('h4', '', 'Sổ sưu tầm cá'));
    body.append(h('p', 'muted', `Đã ghi nhận ${g.state.collection.fish.length}/${FISH.length} loài: ` + FISH.map((f) => (g.state.collection.fish.includes(f.id) ? `${f.emoji}${f.name}` : '❔')).join(' · ')));
  });
}

function openBreedPicker(ui: UI, firstIdx: number): void {
  const g = ui.game;
  const now = Date.now();
  ui.open('Chọn cá để lai', '🧬', (body) => {
    body.append(h('p', 'muted', `Đã chọn: ${g.state.farm.pondFish[firstIdx]?.name}. Chọn con thứ hai (cả hai phải trưởng thành).`));
    g.state.farm.pondFish.forEach((f, i) => {
      if (i === firstIdx) return;
      const adult = farm.fishIsAdult(f, now);
      const b = btn(`${FISH_BY_ID[f.species]?.emoji ?? '🐟'} ${f.name}${f.rareColor ? ' ✨' : ''} · ${adult ? 'trưởng thành' : 'còn nhỏ'}`, adult ? 'purple small' : 'gray small', () => {
        const res = g.breedPond(firstIdx, i, now);
        ui.toast(res.ok ? `Lai thành công: ${res.message}!` : res.message ?? 'Không lai được.', res.ok ? 'good' : 'bad');
        if (res.ok) {
          ui.sound.sfx('magic');
          ui.world.refreshDynamic();
        }
        g.persist();
        ui.back();
        ui.refresh();
      });
      b.disabled = !adult;
      body.append(b);
      body.append(document.createTextNode(' '));
    });
  }, { backLabel: 'Quay lại', narrow: true });
}

// ---------- Vật nuôi ----------
export function openAnimals(ui: UI): void {
  const g = ui.game;
  ui.open('Vật nuôi', '🐄', (body, refresh) => {
    const now = Date.now();
    const day = g.clock(now).day;
    const list = g.state.farm.animals;
    const top = row('');
    top.append(btn('🍚 Cho tất cả ăn (1 NL/con)', 'green small', () => {
      const res = g.feedAnimals(now);
      ui.toast(res.ok ? 'Đã cho vật nuôi ăn no.' : res.message ?? 'Không cho ăn được.', res.ok ? 'good' : 'bad');
      if (res.ok) ui.sound.sfx('good');
      g.persist();
      refresh();
    }));
    top.append(btn('🥚 Thu trứng & sữa', 'blue small', () => {
      const res = g.collectAnimals(now);
      ui.toast(res.ok ? `Thu được: ${res.message}.` : res.message ?? '', res.ok ? 'good' : 'info');
      if (res.ok) ui.sound.sfx('pop');
      g.persist();
      refresh();
    }));
    body.append(top);
    if (list.length === 0) body.append(h('p', 'muted', 'Chuồng đang trống. Mua con giống ở Cửa hàng → Con giống.'));
    for (const a of list) {
      const def = ANIMAL_BY_ID[a.kind];
      const st = farm.animalStatus(a, now, day);
      const c = card();
      const statusText = def.produce
        ? st.canProduce
          ? `Sẵn sàng thu ${itemEmoji(def.produce)} ${itemName(def.produce)}!`
          : def.feedTimesToFly
            ? `Đã cho ăn ${a.lastFeedDay === day ? a.feedsToday : 0}/${def.feedTimesToFly} lần hôm nay`
            : `${st.fed ? 'Đã no' : 'Đang đói'} · ${st.produce ? itemName(st.produce) : ''} sau ${fmtDuration(st.readyAt - now)}`
        : `${st.grown ? 'Đã lớn, bán được' : `Còn nhỏ · lớn sau ${fmtDuration(a.bornAt + (def.growMin ?? 0) * 60_000 - now)}`}`;
      c.append(row('between', h('h4', '', `${def.emoji} ${a.name}`), pill(st.fed ? 'No' : 'Đói', st.fed ? 'good' : 'bad')));
      c.append(h('div', 'sub', statusText));
      const acts = row('');
      if (a.kind !== 'cho') {
        acts.append(btn('🌾 Cho ăn (1 NL)', 'green small', () => {
          if (!g.spendEnergy(1)) return;
          const res = farm.feedAnimal(a, now, day);
          if (res.flew) {
            for (const tile of Object.values(g.state.farm.tiles)) {
              if (tile.type === 'field' && tile.plots) for (const p of tile.plots) if (p) p.wateredAt = now + 2 * 3_600_000;
            }
            g.log(`${a.name} no quá hóa mây, bay lên rải mưa xuống ruộng!`, 'good');
            ui.sound.sfx('magic');
          } else {
            ui.sound.sfx('pop');
          }
          g.emit();
          g.persist();
          refresh();
        }));
      }
      if (def.produce) {
        acts.append(btn('📦 Thu', 'blue small', () => {
          const item = farm.collectAnimal(a, now, day);
          if (item) {
            g.addItem(item, 1);
            ui.sound.sfx('pop');
            g.log(`Thu được 1 ${itemName(item)}.`, 'good');
            g.emit();
            g.persist();
          } else {
            ui.toast('Chưa có gì để thu. Nhớ cho ăn nhé!', 'info');
          }
          refresh();
        }));
      }
      if (a.kind !== 'meoBuuTa' && a.kind !== 'cao' && a.kind !== 'cho') {
        acts.append(btn(`💰 Bán (${st.sellValue} xu)`, 'small', () => {
          const res = g.sellAnimal(a.id, now);
          if (res.ok) ui.sound.sfx('coin');
          ui.toast(res.ok ? `Đã bán ${a.name}: ${res.message}` : res.message ?? '', res.ok ? 'good' : 'bad');
          g.persist();
          refresh();
        }));
      }
      c.append(acts);
      body.append(c);
    }
    body.append(h('p', 'muted', 'Mẹo: Heo Mây cho ăn đủ 3 lần trong ngày sẽ bay lên tưới mưa cả ruộng. Chó giữ vườn và chó thuê giúp chống trộm ban đêm.'));
  });
}

// ---------- Chợ ----------
export function openMarket(ui: UI): void {
  const g = ui.game;
  ui.open('Chợ Phố Sao', '🏪', (body, refresh) => {
    const c = g.clock();
    body.append(h('p', 'muted', `Giá chợ ngày ${c.day} đổi mỗi ngày trong khoảng 70%–140% giá gốc. Mũi tên là dự báo ngày mai (theo đài phát thanh).`));
    const bulk = row('');
    bulk.append(btn('🛒 Bán tất cả nông sản', 'green small', () => {
      let total = 0;
      let n = 0;
      for (const id of Object.keys({ ...g.state.inventory })) {
        const def = ITEMS[id];
        if (!def || def.sell <= 0 || def.cat === 'hat' || def.cat === 'dacBiet') continue;
        const res = g.sellItem(id, g.countItem(id));
        if (res.ok) {
          total += Number(res.message?.replace(/[^0-9]/g, '') ?? 0);
          n++;
        }
      }
      ui.toast(n > 0 ? `Đã bán xong, thu về ${total} xu.` : 'Không có gì để bán.', n > 0 ? 'good' : 'info');
      if (n > 0) ui.sound.sfx('coin');
      g.persist();
      refresh();
    }));
    body.append(bulk);
    const ids = Object.keys(g.state.inventory).filter((id) => g.countItem(id) > 0 && (ITEMS[id]?.sell ?? 0) > 0 && ITEMS[id].cat !== 'dacBiet');
    if (ids.length === 0) body.append(h('p', 'muted', 'Kho chưa có hàng để bán. Hãy trồng rau, câu cá hoặc nấu ăn nhé!'));
    ids.sort((a, b) => (ITEMS[a].cat === 'hat' ? 1 : 0) - (ITEMS[b].cat === 'hat' ? 1 : 0));
    for (const id of ids) {
      const def = ITEMS[id];
      const qty = g.countItem(id);
      const unit = g.price(id);
      const mult = g.multiplier(id);
      const trend = forecastTrend(c.day, id);
      const trendTxt = trend === 'up' ? '📈 mai tăng' : trend === 'down' ? '📉 mai giảm' : '➡️ mai ổn định';
      const cc = card();
      cc.append(row('between',
        h('h4', '', `${def.emoji} ${def.name} ×${qty}`),
        row('', h('span', 'pill', `${Math.round(mult * 100)}%`), h('span', `pill ${mult >= 1.15 ? 'good' : mult < 0.9 ? 'bad' : ''}`, trendTxt)),
      ));
      cc.append(h('div', 'sub', `Giá hôm nay: ${unit} xu/cái${def.cat === 'hat' ? ' (mua lại ở Cửa hàng)' : ''}`));
      if (def.sell > 0) {
        const acts = row('');
        acts.append(btn(`Bán 1 (+${unit})`, 'small', () => {
          const res = g.sellItem(id, 1);
          if (res.ok) ui.sound.sfx('coin');
          ui.toast(res.message ?? '', res.ok ? 'good' : 'bad');
          g.persist();
          refresh();
        }));
        acts.append(btn(`Bán hết (+${unit * qty})`, 'green small', () => {
          const res = g.sellItem(id, qty);
          if (res.ok) ui.sound.sfx('coin');
          ui.toast(res.message ?? '', res.ok ? 'good' : 'bad');
          g.persist();
          refresh();
        }));
        cc.append(acts);
      }
      body.append(cc);
    }
  });
}

// ---------- Cửa hàng ----------
export function openShop(ui: UI): void {
  const g = ui.game;
  ui.open('Cửa hàng Phố Sao', '🛒', (body, refresh) => {
    const tabs = ['🌱 Hạt giống', '🐄 Con giống', '🛡️ Bảo vệ & thuê', '⭐ Hàng đặc biệt'];
    const tabRow = h('div', 'tabs');
    let tab = 0;
    const draw = () => {
      tabRow.innerHTML = '';
      tabs.forEach((t, i) => {
        const b = h('button', `tab ${i === tab ? 'active' : ''}`, t);
        b.type = 'button';
        b.addEventListener('click', () => {
          tab = i;
          draw();
        });
        tabRow.append(b);
      });
    };
    body.append(tabRow);
    const content = h('div');
    body.append(content);
    const renderTab = () => {
      content.innerHTML = '';
      const c = g.clock();
      if (tab === 0) {
        content.append(h('p', 'muted', 'Hạt giống trồng ra nông sản bán ở chợ. Hạt cây ăn quả lớn sau 2 ngày thật rồi cho quả mỗi 8 giờ.'));
        for (const cr of CROPS) {
          if (cr.kind === 'keo') continue;
          const sid = seedId(cr.id);
          const price = g.seedPrice(cr.id);
          const cc = card();
          const mult = g.multiplier(cr.fruit);
          cc.append(row('between', h('h4', '', `${cr.emoji} ${cr.name}`), pill(`${price} xu/hạt`, 'blue')));
          cc.append(h('div', 'sub', `Lớn sau ${fmtDuration(cr.growMin * 60_000)}${cr.regrowMin ? ` · cho quả mỗi ${fmtDuration(cr.regrowMin * 60_000)}` : ''} · giá bán gốc ${cr.sell} xu (hôm nay ${g.price(cr.fruit)} xu, ${Math.round(mult * 100)}%)`));
          const acts = row('');
          acts.append(btn('Mua 1', 'green small', () => {
            const res = g.buySeed(cr.id, 1);
            if (res.ok) ui.sound.sfx('coin');
            ui.toast(res.ok ? `Đã mua 1 ${itemName(sid)}.` : res.message ?? '', res.ok ? 'good' : 'bad');
            g.persist();
            refresh();
          }));
          acts.append(btn('Mua 5', 'green small', () => {
            const res = g.buySeed(cr.id, 5);
            if (res.ok) ui.sound.sfx('coin');
            ui.toast(res.ok ? `Đã mua 5 ${itemName(sid)}.` : res.message ?? '', res.ok ? 'good' : 'bad');
            g.persist();
            refresh();
          }));
          cc.append(acts);
          content.append(cc);
        }
        void c;
        content.append(h('p', 'muted', 'Cây Kẹo chỉ trồng được từ Hạt lạ (Cáo Trộm, Cá Voi Mây, tiệm mưa).'));
      } else if (tab === 1) {
        content.append(h('p', 'muted', 'Con giống mua về nằm ở chuồng Nông trại. Nhớ cho ăn để có trứng, sữa.'));
        for (const a of ANIMALS) {
          if (a.price <= 0) continue;
          const cc = card();
          cc.append(row('between', h('h4', '', `${a.emoji} ${a.name}`), pill(`${a.price} xu`, 'blue')));
          cc.append(h('div', 'sub', a.desc));
          cc.append(btn(`Mua ${a.price} xu`, 'green small', () => {
            const res = g.buyAnimal(a.id);
            if (res.ok) {
              ui.sound.sfx('coin');
              ui.world.refreshDynamic();
            }
            ui.toast(res.ok ? `Đã mua ${a.name}.` : res.message ?? '', res.ok ? 'good' : 'bad');
            g.persist();
            refresh();
          }));
          content.append(cc);
        }
      } else if (tab === 2) {
        content.append(h('p', 'muted', `Khiên chặn kẻ trộm vườn nhà. Chó thuê giúp đuổi Cáo Trộm. Đang có: khiên ${Math.ceil(hoursLeft(g.state.protection.shieldUntil, Date.now()))} giờ, đội chó ${g.activeGuardDogs()} con.`));
        for (const s of SHIELDS) {
          content.append(btn(`🛡️ Khiên ${s.hours} giờ — ${s.cost} xu`, 'blue small', () => {
            const res = g.buyShield(s.hours);
            if (res.ok) ui.sound.sfx('coin');
            ui.toast(res.ok ? `Đã bật khiên ${s.hours} giờ.` : res.message ?? '', res.ok ? 'good' : 'bad');
            g.persist();
            refresh();
          }));
        }
        content.append(h('h4', '', 'Đội chó thuê (24 giờ)'));
        content.append(btn('🐕 1 con — 300 xu', 'small', () => {
          const res = g.hireDogs(1);
          if (res.ok) ui.sound.sfx('coin');
          ui.toast(res.ok ? 'Đã thuê 1 chó canh vườn.' : res.message ?? '', res.ok ? 'good' : 'bad');
          g.persist();
          refresh();
        }));
        content.append(btn('🐕🐕🐕 3 con — 750 xu', 'small', () => {
          const res = g.hireDogs(3);
          if (res.ok) ui.sound.sfx('coin');
          ui.toast(res.ok ? 'Đã thuê đội 3 chó canh vườn.' : res.message ?? '', res.ok ? 'good' : 'bad');
          g.persist();
          refresh();
        }));
        content.append(h('h4', '', 'Người làm thuê (tự tưới, cho ăn, thu hoạch)'));
        for (const hr of HIRES) {
          content.append(btn(`👷 ${hr.hours} giờ — ${hr.cost} xu`, 'green small', () => {
            const res = g.hireWorker(hr.hours);
            if (res.ok) ui.sound.sfx('coin');
            ui.toast(res.ok ? `Đã thuê người làm ${hr.hours} giờ.` : res.message ?? '', res.ok ? 'good' : 'bad');
            g.persist();
            refresh();
          }));
        }
        content.append(h('h4', '', 'Máy tưới tự động'));
        content.append(btn(g.state.farm.sprinkler ? '💧 Đã có máy tưới' : `💧 Mua máy tưới — ${SPRINKLER_COST} xu`, g.state.farm.sprinkler ? 'gray small' : 'blue small', () => {
          const res = g.buySprinkler();
          if (res.ok) ui.sound.sfx('coin');
          ui.toast(res.ok ? 'Đã mua máy tưới.' : res.message ?? '', res.ok ? 'good' : 'bad');
          g.persist();
          refresh();
        }));
      } else {
        content.append(h('p', 'muted', 'Quà tặng và đồ quý. Dùng để tặng cư dân, tăng thân thiết nhanh.'));
        const specials: [string, number][] = [['hoaHong', 90], ['hoaHuongDuong', 140], ['nam', 45]];
        for (const [id, cost] of specials) {
          content.append(btn(`${itemEmoji(id)} ${itemName(id)} — ${cost} xu`, 'pink small', () => {
            const res = g.buySpecial(id, cost);
            if (res.ok) ui.sound.sfx('coin');
            ui.toast(res.ok ? `Đã mua 1 ${itemName(id)}.` : res.message ?? '', res.ok ? 'good' : 'bad');
            g.persist();
            refresh();
          }));
          content.append(document.createTextNode(' '));
        }
      }
      void c;
    };
    draw();
    renderTab();
    tabRow.addEventListener('click', () => window.setTimeout(renderTab, 0));
  });
}

// ---------- Quán ăn & bếp ----------
export function openRestaurant(ui: UI): void {
  const g = ui.game;
  ui.open('Quán ăn của bạn', '🍳', (body, refresh) => {
    const r = g.state.restaurant;
    body.append(h('p', 'muted', `Nấu món từ rau, cá, trứng, sữa. Thêm món vào thực đơn (tối đa 3) để khách ghé quán mua theo danh tiếng (${g.state.reputation} ⭐). Mỗi món bán ~20 giây/lượt khách. Đã bán: ${r.totalSold} món.`));
    body.append(h('h4', '', 'Thực đơn & tồn kho'));
    if (r.menu.length === 0) body.append(h('p', 'muted', 'Thực đơn trống — khách chưa ghé quán. Hãy thêm món bên dưới.'));
    for (const id of r.menu) {
      const def = RECIPE_BY_ID[id];
      if (!def) continue;
      body.append(row('between',
        h('span', '', `${def.emoji} ${def.name} — còn ${r.stock[id] ?? 0} · giá ~${Math.round(def.sell * (1.15 + Math.min(0.35, g.state.reputation / 400)))} xu`),
        btn('Bỏ khỏi thực đơn', 'gray small', () => {
          g.toggleMenu(id);
          refresh();
        }),
      ));
    }
    body.append(h('h4', '', 'Nấu món'));
    for (const rc of RECIPES) {
      const cc = card();
      const stock = r.stock[rc.id] ?? 0;
      cc.append(row('between', h('h4', '', `${rc.emoji} ${rc.name} ×${stock}`), pill(`Bán gốc ${rc.sell} xu`, 'blue')));
      cc.append(h('div', 'sub', 'Cần: ' + rc.inputs.map(([id, n]) => `${itemEmoji(id)} ${itemName(id)} ×${n} (có ${g.countItem(id)})`).join(' · ') + ` · ${rc.energy} NL`));
      const acts = row('');
      const can = g.canCook(rc.id);
      const cookB = btn(can ? `Nấu (${rc.energy} NL)` : 'Thiếu nguyên liệu', can ? 'green small' : 'gray small', () => {
        const res = g.cook(rc.id);
        ui.toast(res.ok ? `Đã nấu ${rc.name}.` : res.message ?? '', res.ok ? 'good' : 'bad');
        if (res.ok) ui.sound.sfx('pop');
        g.persist();
        refresh();
      });
      cookB.disabled = !can;
      acts.append(cookB);
      const inMenu = r.menu.includes(rc.id);
      if (stock > 0) {
        acts.append(btn('🍽️ Ăn thử (+25 NL)', 'blue small', () => {
          const res = g.eatDish(rc.id);
          ui.toast(res.ok ? `Ăn ${rc.name}: hồi 25 năng lượng.` : res.message ?? '', res.ok ? 'good' : 'bad');
          if (res.ok) ui.sound.sfx('pop');
          g.persist();
          refresh();
        }));
      }
      if (!inMenu) {
        acts.append(btn('➕ Thêm vào thực đơn', 'purple small', () => {
          const res = g.toggleMenu(rc.id);
          ui.toast(res.message ?? '', res.ok ? 'good' : 'bad');
          g.persist();
          refresh();
        }));
      }
      cc.append(acts);
      body.append(cc);
    }
  });
}

// ---------- Đài phát thanh ----------
export function openRadio(ui: UI): void {
  const g = ui.game;
  ui.open('Đài phát thanh Phố Sao', '📻', (body, refresh) => {
    const f = g.radioForecast();
    body.append(h('p', 'muted', 'Thầy Lâm đọc bản tin mỗi ngày: dự báo giá chợ ngày mai và thời tiết.'));
    const c = card(h('h4', '', `📻 ${f.title}`));
    for (const line of f.lines) c.append(h('div', '', `• ${line}`));
    body.append(c);
    body.append(btn('🔊 Nghe đài (bật âm thanh)', 'blue small', () => {
      g.state.radio.lastBroadcastDay = g.clock().day;
      ui.sound.sfx('good');
      ui.toast('Đài phát thanh: "Xin chào Phố Sao!..."', 'info');
      g.emit();
      g.persist();
      refresh();
    }));
    const issue = g.latestNews();
    if (issue) {
      body.append(h('h4', '', `Báo Phố Sao số mới (ngày ${issue.day})`));
      for (const it of issue.items) body.append(h('div', 'sub', `${it.emoji} ${it.title}`));
    }
  });
}

// ---------- Báo Phố Sao ----------
export function openNewspaper(ui: UI): void {
  const g = ui.game;
  ui.open('Báo Phố Sao', '📰', (body) => {
    const issues = g.state.newspaper;
    body.append(h('p', 'muted', 'Mỗi sáng ra một số mới, tự sinh từ những việc xảy ra ở Phố Sao: ai trộm ai, ai thắng giải, ai đang hẹn hò...'));
    if (issues.length === 0) {
      body.append(card(h('h4', '', 'Chưa có số báo nào'), h('div', 'sub', 'Sang ngày mới (ngủ một giấc ở nhà) là có số đầu tiên.')));
      return;
    }
    issues.forEach((issue, idx) => {
      const c = card();
      c.append(row('between', h('h4', '', `📰 Số ngày ${issue.day}`), idx === 0 ? pill('Mới nhất', 'good') : null));
      for (const it of issue.items) {
        const art = h('div', '');
        art.style.margin = '5px 0';
        art.append(row('', h('span', 'item-icon', it.emoji), h('b', '', it.title)));
        art.append(h('div', 'sub', it.body));
        c.append(art);
      }
      body.append(c);
    });
  });
}

export { bar, openBag, openHelp, openSave, openSecrets, openSettings, ZONE_BY_ID, ZONES, fishCandidates };
