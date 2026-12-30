import { FISH, ITEMS, SECRETS, itemEmoji, itemName } from '../game/data';
import { runFootball, runHighLow, runLanes, runTicTacToe, runTiming } from '../minigames';
import type { Interactable } from '../three/zoneBuilder';
import { btn, card, h, pill, row } from './dom';
import { openAnimals, openMap, openMarket, openNewspaper, openPond, openRadio, openRestaurant, openShop } from './panelsEconomy';
import { openHome, openNeighbor } from './panelsSocial';
import type { UI } from './ui';

/** Chơi một trò bấm-đúng-lúc rồi trả kết quả. onDone trả về lời nhắn hiển thị. */
function timingGame(
  ui: UI, title: string, emoji: string, hint: string,
  rounds: number, need: number, zoneSize: number, speed: number, btnLabel: string,
  onDone: (hits: number, success: boolean) => string,
): void {
  ui.open(title, emoji, (body) => {
    body.append(h('p', 'muted', hint));
    const host = h('div');
    body.append(host);
    void runTiming(host, { rounds, need, zoneSize, speed, buttonLabel: btnLabel, hint: 'Bấm nút khi vạch cam nằm trong vùng xanh!' }).then((hits) => {
      const success = hits >= need;
      const msg = onDone(hits, success);
      if (!body.isConnected) return;
      body.innerHTML = '';
      body.append(h('p', '', msg));
      body.append(btn('Xong', 'green', () => ui.back()));
      ui.refresh();
    });
  });
}

function reward(ui: UI, coins: number, rep: number, text: string, emoji = '🎉'): void {
  const g = ui.game;
  if (coins > 0) {
    g.addCoins(coins);
    g.state.stats.totalEarned += coins;
  }
  if (rep > 0) g.addRep(rep);
  g.log(`${text}${coins > 0 ? ` (+${coins} xu` : ' ('}${rep > 0 ? `${coins > 0 ? ', ' : ''}+${rep} danh tiếng)` : coins > 0 ? ')' : ''}`, 'good');
  g.emit();
  g.persist();
  void emoji;
}

function isDoneToday(ui: UI, key: string): boolean {
  const g = ui.game;
  return g.state.flags[key] === g.clock().day;
}
function markToday(ui: UI, key: string): void {
  ui.game.state.flags[key] = ui.game.clock().day;
}

export function handlePlace(ui: UI, inter: Interactable): void {
  const d = inter.data ?? {};
  switch (inter.kind) {
    case 'bus': openMap(ui); break;
    case 'myhouse': openHome(ui); break;
    case 'neighbor': openNeighbor(ui, Number(d.house ?? 0)); break;
    case 'shop': openShop(ui); break;
    case 'market': openMarket(ui); break;
    case 'restaurant': openRestaurant(ui); break;
    case 'radio': openRadio(ui); break;
    case 'newspaper': openNewspaper(ui); break;
    case 'pen': openAnimals(ui); break;
    case 'pond': openPond(ui); break;
    case 'well': openWell(ui); break;
    case 'scarecrow': openScarecrow(ui); break;
    case 'auction': openAuction(ui); break;
    case 'rainshop': openRainShop(ui); break;
    case 'storytree': openStoryTree(ui); break;
    case 'kite': kite(ui); break;
    case 'picnic': picnic(ui); break;
    case 'sandcastle': sandcastle(ui); break;
    case 'surf': surf(ui); break;
    case 'dig': dig(ui, Number(d.spot ?? 0)); break;
    case 'bottle': bottle(ui); break;
    case 'whale': whale(ui); break;
    case 'ferris': openFerris(ui); break;
    case 'haunted': haunted(ui); break;
    case 'wheel': wheel(ui); break;
    case 'claw': claw(ui); break;
    case 'cards': cards(ui); break;
    case 'chess': chess(ui); break;
    case 'hide': hide(ui); break;
    case 'carrace': carRace(ui); break;
    case 'obstacle': obstacle(ui); break;
    case 'beastrace': beastRace(ui); break;
    case 'cafe': mixDrink(ui); break;
    case 'dance': dance(ui); break;
    case 'musicroom': musicRoom(ui); break;
    case 'football': football(ui); break;
    case 'cheer': cheer(ui); break;
    case 'stage': stage(ui); break;
    case 'locker': locker(ui); break;
    case 'fishcontest': fishContest(ui); break;
    case 'mine': mine(ui, 1); break;
    case 'camp': camp(ui); break;
    case 'quarry': quarry(ui); break;
    case 'mushroomvillage': mushroomVillage(ui); break;
    case 'lighthouse': lighthouse(ui); break;
    case 'starfall': starfall(ui); break;
    case 'magic': magic(ui); break;
    case 'catchcao': catchCao(ui); break;
    case 'treasure': treasure(ui); break;
    default: ui.toast('Chưa có gì ở đây.', 'info');
  }
}

// ---------- Nông trại ----------
function openWell(ui: UI): void {
  const g = ui.game;
  ui.open('Giếng ước', '🪣', (body) => {
    const c = g.clock();
    body.append(h('p', 'muted', `Giếng nước cũ của nông trại. Tương truyền ai ra giếng lúc nửa đêm (23:00–01:00) sẽ được ban một điều ước. Bây giờ là ${c.timeLabel}.`));
    if (!c.isMidnight) {
      body.append(card(h('div', 'sub', 'Giếng im lìm, chỉ có tiếng nước nhỏ giọt. Hãy quay lại lúc nửa đêm (có thể nằm nghỉ ở nhà đến 19:00 rồi chờ thêm).')));
      return;
    }
    if (g.state.farm.wellWishDay === c.day) {
      body.append(card(h('div', 'sub', 'Hôm nay giếng đã lắng nghe điều ước của bạn. Mai nhé!')));
      return;
    }
    body.append(h('p', '', 'Mặt nước lấp lánh ánh sao. Bạn muốn ước điều gì?'));
    body.append(btn('⚡ Tràn đầy năng lượng', 'green', () => {
      g.wishAtWell('energy');
      ui.sound.sfx('magic');
      g.persist();
      ui.refresh();
    }));
    body.append(btn('🌧️ Ngày mai trời mưa mát mẻ', 'blue', () => {
      g.wishAtWell('rain');
      ui.sound.sfx('magic');
      g.persist();
      ui.refresh();
    }));
    body.append(btn('🍀 Ngày mai gặp nhiều may mắn', 'purple', () => {
      g.wishAtWell('luck');
      ui.sound.sfx('magic');
      g.persist();
      ui.refresh();
    }));
  });
}

const RIDDLES: { q: string; opts: string[]; a: number }[] = [
  { q: 'Bù nhìn ơi: "Cây gì có mắt mà không thấy, có tay mà không víu?"', opts: ['Cây chuối', 'Cây tre', 'Cây bèo'], a: 0 },
  { q: 'Bù nhìn đố: "Hạt gì nằm dưới đất, uống nước xong đội mầm xanh?"', opts: ['Hạt đá', 'Hạt giống', 'Hạt bụi'], a: 1 },
  { q: 'Bù nhìn đố: "Trời mưa thì cây khỏi cần gì?"', opts: ['Khỏi tưới', 'Khỏi bón', 'Khỏi nắng'], a: 0 },
  { q: 'Bù nhìn đố: "Gà kêu cục ta cục tác là gà gì?"', opts: ['Gà trống', 'Gà mái', 'Gà con'], a: 1 },
];
function openScarecrow(ui: UI): void {
  const g = ui.game;
  ui.open('Bù nhìn biết nói', '🧑‍🌾', (body, refresh) => {
    if (isDoneToday(ui, 'scarecrowDay')) {
      body.append(h('p', '', 'Bù nhìn cười: "Hôm nay trả lời hay lắm! Mai lại ra đố tiếp nhé!"'));
      return;
    }
    const r = RIDDLES[g.clock().day % RIDDLES.length];
    body.append(h('p', '', `Bù nhìn vẫy tay: "${r.q}"`));
    r.opts.forEach((o, i) => {
      body.append(btn(o, 'purple', () => {
        markToday(ui, 'scarecrowDay');
        if (i === r.a) {
          g.addItem('hat_cai', 3);
          g.addItem('hat_caRot', 1);
          reward(ui, 40, 1, 'Bù nhìn gật gù khen giỏi: tặng 40 xu, 3 hạt cải và 1 hạt cà rốt', '🧑‍🌾');
          ui.sound.sfx('good');
        } else {
          g.log('Bù nhìn lắc đầu: "Sai rồi! Mai đoán lại nhé."', 'bad');
          g.emit();
          ui.sound.sfx('bad');
        }
        refresh();
      }));
    });
  });
}

// ---------- Khu phố ----------
function openAuction(ui: UI): void {
  const g = ui.game;
  ui.open('Phiên chợ đấu giá', '🔨', (body, refresh) => {
    const day = g.clock().day;
    if (g.state.flags.auctionDay === day) {
      body.append(h('p', '', 'Phiên đấu giá hôm nay đã tan. Mai ghé lại nhé!'));
      return;
    }
    const goods: [string, number][] = [['hoaHuongDuong', 3], ['mon_banhFlan', 2], ['saoBang', 2]];
    const [itemId, qty] = goods[day % goods.length];
    const npcBid = 45 + Math.floor(Math.random() * 8) * 10;
    body.append(h('p', 'muted', `Hôm nay đấu giá: ${itemEmoji(itemId)} ${itemName(itemId)} ×${qty}. Trả giá cao hơn người khác để thắng. (Một phiên mỗi ngày.)`));
    body.append(card(h('div', 'sub', 'Người dẫn phiên: "Ai trả giá nào! Bắt đầu từ 40 xu!"')));
    for (const bid of [40, 80, 120, 160]) {
      body.append(btn(`🔨 Trả ${bid} xu`, 'purple', () => {
        markToday(ui, 'auctionDay');
        if (bid >= npcBid && g.spendCoins(bid)) {
          g.addItem(itemId, qty);
          g.addRep(1);
          g.log(`Thắng đấu giá! Mua ${qty} ${itemName(itemId)} với giá ${bid} xu.`, 'good');
          ui.sound.sfx('coin');
        } else if (bid < npcBid) {
          g.log(`Có người trả ${npcBid} xu cao hơn. Lần sau thử trả cao hơn nhé!`, 'info');
          ui.sound.sfx('bad');
        } else {
          g.log(`Không đủ ${bid} xu.`, 'bad');
          delete g.state.flags.auctionDay;
        }
        g.emit();
        g.persist();
        refresh();
      }));
    }
  });
}

function openRainShop(ui: UI): void {
  const g = ui.game;
  ui.open('Tiệm chỉ mở khi mưa', '🌧️', (body, refresh) => {
    if (!g.clock().isRain) {
      body.append(card(h('div', 'sub', 'Cửa tiệm đóng im ỉm, trên cửa treo tấm biển: "Chỉ mở khi trời mưa". Hãy quay lại vào một ngày mưa (xem dự báo ở Đài phát thanh).')));
      return;
    }
    const shopItems: [string, number][] = [['hatKeo', 150], ['saoBang', 110], ['caDenLong', 320], ['hoaHuongDuong', 120]];
    body.append(card(h('div', 'sub', 'Trời mưa, cửa tiệm mở ra. Bên trong toàn là hàng quý hiếm!')));
    for (const [id, cost] of shopItems) {
      body.append(row('between',
        h('span', '', `${itemEmoji(id)} ${itemName(id)} — ${cost} xu`),
        btn('Mua', 'green small', () => {
          const res = g.buySpecial(id, cost);
          ui.toast(res.ok ? `Đã mua ${itemName(id)}.` : res.message ?? '', res.ok ? 'good' : 'bad');
          if (res.ok) ui.sound.sfx('coin');
          g.persist();
          refresh();
        }),
      ));
    }
  });
}

// ---------- Công viên ----------
const STORIES = [
  'Ngày xưa, ngọn hải đăng trên Đảo Sao Đêm được thắp bằng chính những mảnh sao băng người dân nhặt được.',
  'Hồ công viên có một chú cá rồng đỏ đã sống ở đây hơn trăm năm, chỉ nổi lên khi trời mưa.',
  'Giếng ước ở nông trại từng thuộc về một bà tiên trồng hoa. Bà chỉ hiện ra lúc nửa đêm.',
  'Toa đu quay số 13 ở khu vui chơi không dành cho ai hết... trừ người tò mò nhất Phố Sao.',
  'Mèo Bưu Tá vốn là bạn của người đưa thư đầu tiên ở Phố Sao. Chúng vẫn giữ thói quen đưa nhầm thư mỗi sáng.',
];
function openStoryTree(ui: UI): void {
  const g = ui.game;
  ui.open('Cây cổ thụ biết kể chuyện', '🌳', (body, refresh) => {
    body.append(h('p', '', `Gió thổi qua tán lá, cây cổ thụ thì thầm: "${STORIES[(g.clock().day + 4) % STORIES.length]}"`));
    if (!isDoneToday(ui, 'storyDay')) {
      body.append(btn('🍃 Ngồi nghe cây kể chuyện', 'green', () => {
        markToday(ui, 'storyDay');
        reward(ui, 10, 1, 'Bạn nghe cây kể chuyện say sưa', '🌳');
        g.discoverSecret('giengUoc') ? undefined : undefined;
        ui.sound.sfx('pop');
        refresh();
      }));
    } else {
      body.append(h('p', 'muted', 'Hôm nay cây đã kể chuyện rồi. Mai quay lại nghe tiếp nhé!'));
    }
  });
}

function kite(ui: UI): void {
  const g = ui.game;
  const done = isDoneToday(ui, 'kiteDay');
  timingGame(ui, 'Thả diều', '🪁', 'Giữ diều bay cao: bấm khi vạch cam trong vùng xanh để giật dây đúng lúc (3 nhịp, trúng 2).', 3, 2, 34, 72, 'GIẬT DÂY!', (_hits, ok) => {
    if (done) return 'Bạn thả diều cho vui. Hôm nay đã nhận thưởng rồi, mai thả tiếp nhé!';
    markToday(ui, 'kiteDay');
    if (ok) {
      reward(ui, 25, 1, 'Diều bay cao vút giữa trời xanh', '🪁');
      ui.sound.sfx('good');
      return 'Diều bay cao vút! Bạn nhận 25 xu và +1 danh tiếng.';
    }
    ui.sound.sfx('bad');
    return 'Diều rơi xuống bãi cỏ 😅 Thử lại ngày mai nhé!';
  });
  void g;
}

function picnic(ui: UI): void {
  const g = ui.game;
  ui.open('Picnic', '🧺', (body, refresh) => {
    body.append(h('p', 'muted', 'Trải thảm hoa, bày bánh trái và nghỉ ngơi giữa công viên.'));
    if (isDoneToday(ui, 'picnicDay')) {
      body.append(h('p', '', 'Hôm nay bạn đã picnic rồi. Ngồi ngắm hồ thôi cũng thư giãn!'));
      return;
    }
    body.append(btn('🧺 Picnic (+15 năng lượng)', 'green', () => {
      markToday(ui, 'picnicDay');
      g.state.energy = Math.min(100, g.state.energy + 15);
      reward(ui, 0, 1, 'Picnic vui vẻ bên hồ', '🧺');
      ui.sound.sfx('good');
      refresh();
    }));
  });
}

// ---------- Bãi biển ----------
function sandcastle(ui: UI): void {
  timingGame(ui, 'Lâu đài cát', '🏰', 'Đắp lâu đài cát thật khéo: bấm khi vạch cam trong vùng xanh (2 nhịp, trúng 1).', 2, 1, 38, 75, 'ĐẮP CÁT!', (_hits, ok) => {
    if (isDoneToday(ui, 'sandDay')) return 'Hôm nay đã nhận thưởng đắp lâu đài rồi, mai nhé!';
    markToday(ui, 'sandDay');
    if (ok) {
      reward(ui, 15, 2, 'Lâu đài cát đẹp như mơ', '🏰');
      ui.sound.sfx('good');
      return 'Lâu đài cát thật đẹp! +15 xu, +2 danh tiếng.';
    }
    ui.sound.sfx('bad');
    return 'Sóng đánh sập mất rồi 😅 Mai thử lại nhé!';
  });
}

function surf(ui: UI): void {
  timingGame(ui, 'Đua ván', '🏄', 'Lướt sóng về đích: giữ thăng bằng đúng lúc (4 nhịp, trúng 3).', 4, 3, 26, 108, 'GIỮ THĂNG BẰNG!', (_hits, ok) => {
    if (isDoneToday(ui, 'surfDay')) return 'Hôm nay đã đua ván rồi. Mai thi lại nhé!';
    markToday(ui, 'surfDay');
    if (ok) {
      reward(ui, 35, 2, 'Lướt sóng điêu luyện', '🏄');
      ui.sound.sfx('good');
      return 'Về đích thứ nhất! +35 xu, +2 danh tiếng.';
    }
    ui.sound.sfx('bad');
    return 'Ngã xuống nước rồi 😅 Mai phục thù nhé!';
  });
}

function dig(ui: UI, spot: number): void {
  const key = `digDay_${spot}`;
  timingGame(ui, 'Đào báu vật', '⛏️', 'Cắm xẻng thật chuẩn vào chỗ đánh dấu (1 nhịp, vùng xanh nhỏ).', 1, 1, 24, 105, 'ĐÀO!', (_hits, ok) => {
    if (isDoneToday(ui, key)) return 'Chỗ này hôm nay đào không còn gì. Mai nhé!';
    markToday(ui, key);
    const g = ui.game;
    if (!ok) {
      ui.sound.sfx('bad');
      return 'Đào trượt, chỉ thấy cát. Mai thử lại nhé!';
    }
    const roll = Math.random();
    if (roll < 0.16) {
      g.addItem('hatKeo', 1);
      reward(ui, 20, 1, 'Đào được 1 Hạt lạ!', '⛏️');
      return 'Đào được 🌱 Hạt lạ quý hiếm! (+20 xu)';
    }
    if (roll < 0.45) {
      g.addItem('saoBang', 1);
      reward(ui, 0, 1, 'Đào được 1 Mảnh sao băng', '⛏️');
      return 'Đào được 🌠 Mảnh sao băng!';
    }
    if (roll < 0.7) {
      g.addItem('nam', 1);
      reward(ui, 25, 1, 'Đào được nấm rừng', '⛏️');
      return 'Đào được 🍄 Nấm rừng và 25 xu!';
    }
    const coins = 35 + Math.floor(Math.random() * 45);
    reward(ui, coins, 1, 'Đào được rương xu nhỏ', '⛏️');
    return `Đào được rương nhỏ: +${coins} xu, +1 danh tiếng!`;
  });
}

function bottle(ui: UI): void {
  const g = ui.game;
  ui.open('Chai thư trôi dạt', '💌', (body, refresh) => {
    body.append(h('p', 'muted', 'Một chai thủy tinh trôi dạt vào bờ, bên trong có lá thư cuộn tròn.'));
    if (isDoneToday(ui, 'bottleDay')) {
      body.append(h('p', '', 'Hôm nay bạn đã nhặt chai thư rồi. Sóng còn đẩy thêm chai khác vào ngày mai!'));
      return;
    }
    body.append(btn('📜 Mở chai thư', 'blue', () => {
      markToday(ui, 'bottleDay');
      g.addItem('chaiThu', 1);
      const secret = SECRETS[Math.floor(Math.random() * SECRETS.length)];
      g.discoverSecret('chaiThu');
      g.log(`Lá thư viết: "Hãy tìm đến ${secret.name.toLowerCase()} — ${secret.hint}"`, 'info');
      reward(ui, 0, 1, 'Bạn đã tìm thấy chai thư trôi dạt', '💌');
      g.queueNews('💌', 'Chai thư trôi dạt vào bãi biển', `${g.state.player.name} nhặt được chai thư cổ. Nội dung nhắc đến ${secret.name}.`);
      ui.sound.sfx('magic');
      refresh();
    }));
    body.append(h('p', 'muted', `Manh mối mới nhất: ${SECRETS[(g.clock().day + 3) % SECRETS.length].hint}`));
  });
}

function whale(ui: UI): void {
  const g = ui.game;
  ui.open('Cá Voi Mây', '🐋', (body, refresh) => {
    if (!g.whaleIsHere()) {
      body.append(h('p', 'muted', 'Cá Voi Mây khổng lồ chỉ bay ngang Phố Sao một lần mỗi mùa — vào ngày đầu tiên của mùa (ngày 1, 8, 15, 22...). Cả phố kéo ra bãi biển ngắm nó.'));
      return;
    }
    body.append(h('p', '', 'Cá Voi Mây đang lơ lửng trên bầu trời, thân hình như một đám mây xanh khổng lồ. Nó thả những món quà nhỏ xuống!'));
    body.append(btn('🙌 Hứng quà Cá Voi Mây', 'purple', () => {
      const res = g.whaleGift();
      ui.toast(res.ok ? res.message ?? 'Hứng được quà!' : res.message ?? '', res.ok ? 'good' : 'info');
      if (res.ok) ui.sound.sfx('magic');
      g.persist();
      refresh();
    }));
  });
}

// ---------- Khu vui chơi ----------
function openFerris(ui: UI): void {
  const g = ui.game;
  ui.open('Đu quay', '🎡', (body, refresh) => {
    body.append(h('p', 'muted', 'Đu quay khổng lồ giữa khu vui chơi, có 13 toa. Toa số 13 màu vàng, lấp lánh ánh sao...'));
    body.append(btn('🎠 Đi toa thường (12 xu)', 'blue', () => {
      if (!g.spendCoins(12)) return;
      g.addRep(1);
      const coins = 8 + Math.floor(Math.random() * 14);
      g.addCoins(coins);
      g.state.stats.totalEarned += coins;
      g.log(`Ngồi đu quay ngắm toàn cảnh Phố Sao từ trên cao. (+${coins} xu, +1 danh tiếng)`, 'good');
      ui.sound.sfx('good');
      g.emit();
      g.persist();
      refresh();
    }));
    body.append(btn('⭐ Đi toa số 13', 'purple', () => {
      if (!g.spendCoins(13)) return;
      if (g.discoverSecret('toa13')) {
        reward(ui, 100, 0, 'Toa số 13 đưa bạn lên tận trời sao, thấy cả Phố Sao lấp lánh', '⭐');
        g.addItem('saoBang', 1);
        ui.sound.sfx('magic');
      } else {
        g.addRep(1);
        g.log('Toa số 13 vẫn lấp lánh. Bạn ngắm cả Phố Sao từ trên cao. (+1 danh tiếng)', 'good');
        ui.sound.sfx('good');
        g.emit();
        g.persist();
      }
      refresh();
    }));
  });
}

function haunted(ui: UI): void {
  timingGame(ui, 'Nhà ma', '👻', 'Bóng ma bay ra! Bấm khi vạch cam trong vùng xanh để bắt hồn ma (3 nhịp, trúng 2).', 3, 2, 26, 100, 'BẮT HỒN MA!', (_hits, ok) => {
    if (isDoneToday(ui, 'hauntedDay')) return 'Hôm nay chơi nhà ma xong rồi. Mai lại vào sợ tiếp nhé!';
    markToday(ui, 'hauntedDay');
    if (ok) {
      reward(ui, 45, 2, 'Bạn dũng cảm bắt được hồn ma trong nhà ma', '👻');
      ui.sound.sfx('good');
      return 'Bạn không sợ! Bắt được hồn ma: +45 xu, +2 danh tiếng.';
    }
    ui.sound.sfx('bad');
    return 'Hồn ma dọa cho chạy mất dép 😱 Mai thử lại nhé!';
  });
}

function wheel(ui: UI): void {
  const g = ui.game;
  ui.open('Vòng quay may mắn', '🎯', (body, refresh) => {
    body.append(h('p', 'muted', 'Mỗi lượt 12 xu. Chỉ dùng xu trong game, không nạp tiền thật. Phần thưởng có hạn (tổng thưởng trung bình luôn thấp hơn giá lượt).'));
    body.append(btn('🎯 Quay! (12 xu)', 'pink', () => {
      if (!g.spendCoins(12)) return;
      const prizes: [string, number][] = [
        ['😅 Chúc may mắn lần sau', 0], ['🪙 5 xu', 5], ['😅 Chúc may mắn lần sau', 0], ['🪙 10 xu', 10],
        ['🍬 Kẹo quả ×1', -1], ['🪙 5 xu', 5], ['😅 Chúc may mắn lần sau', 0], ['🪙 20 xu', 20],
        ['😅 Chúc may mắn lần sau', 0], ['🪙 5 xu', 5], ['🪙 50 xu', 50], ['😅 Chúc may mắn lần sau', 0],
      ];
      const p = prizes[Math.floor(Math.random() * prizes.length)];
      if (p[1] > 0) {
        g.addCoins(p[1]);
        g.state.stats.totalEarned += p[1];
        g.log(`Vòng quay dừng ở: ${p[0]}!`, 'good');
        ui.sound.sfx('coin');
      } else if (p[1] === -1) {
        g.addItem('keoQua', 1);
        g.log('Vòng quay dừng ở: Kẹo quả ×1!', 'good');
        ui.sound.sfx('coin');
      } else {
        g.log('Vòng quay dừng ở: Chúc may mắn lần sau!', 'info');
        ui.sound.sfx('bad');
      }
      g.emit();
      g.persist();
      refresh();
    }));
  });
}

function claw(ui: UI): void {
  timingGame(ui, 'Gắp thú bông', '🧸', '10 xu một lượt. Điều khiển móng gắp: bấm khi vạch cam nằm trong vùng xanh.', 1, 1, 22, 118, 'GẮP!', (_hits, ok) => {
    const g = ui.game;
    if (!ok) {
      ui.sound.sfx('bad');
      return 'Móng gắp trượt rồi 😅 Thử lại nhé!';
    }
    g.addItem('keoQua', 1);
    g.addRep(1);
    g.log('Gắp được 1 Kẹo quả bông! (+1 danh tiếng)', 'good');
    ui.sound.sfx('coin');
    g.emit();
    g.persist();
    return 'Gắp được 🍬 Kẹo quả bông xinh xắn! (+1 danh tiếng)';
  });
  // trừ xu sau khi người chơi bắt đầu? trừ ngay khi mở để đơn giản
  ui.game.spendCoins(10);
}

function cards(ui: UI): void {
  const g = ui.game;
  if (!g.spendCoins(10)) return;
  ui.open('Bài đoán số', '🃏', (body) => {
    body.append(h('p', 'muted', '10 xu một lượt. Đoán đúng được 22 xu.'));
    const host = h('div');
    body.append(host);
    void runHighLow(host).then(({ won }) => {
      if (won) {
        g.addCoins(22);
        g.state.stats.totalEarned += 22;
        g.log('Đoán bài đúng! +22 xu', 'good');
        ui.sound.sfx('coin');
      } else {
        g.log('Đoán bài sai rồi.', 'info');
        ui.sound.sfx('bad');
      }
      g.emit();
      g.persist();
      if (!body.isConnected) return;
      body.innerHTML = '';
      body.append(h('p', '', won ? '🎉 Đoán đúng! Bạn nhận 22 xu.' : '😅 Sai rồi! Lần sau may mắn hơn nhé.'));
      body.append(btn('Xong', 'green', () => ui.back()));
    });
  });
}

function chess(ui: UI): void {
  const g = ui.game;
  ui.open('Cờ caro', '⭕', (body) => {
    body.append(h('p', 'muted', 'Thắng được 30 xu, hòa 5 xu.'));
    const host = h('div');
    body.append(host);
    void runTicTacToe(host).then((r) => {
      const coins = r === 'win' ? 30 : r === 'draw' ? 5 : 0;
      if (coins > 0) {
        g.addCoins(coins);
        g.state.stats.totalEarned += coins;
        g.log(r === 'win' ? 'Thắng cờ caro! +30 xu' : 'Hòa cờ caro: +5 xu', 'good');
        ui.sound.sfx('coin');
      } else {
        g.addRep(1);
        g.log('Thua máy một ván cờ caro, nhưng học thêm được chiến thuật. (+1 danh tiếng)', 'info');
      }
      g.emit();
      g.persist();
      if (!body.isConnected) return;
      body.innerHTML = '';
      body.append(h('p', '', r === 'win' ? '🏆 Bạn thắng! +30 xu.' : r === 'draw' ? '🤝 Hòa! +5 xu.' : '🤖 Máy thắng! +1 danh tiếng an ủi.'));
      body.append(btn('Xong', 'green', () => ui.back()));
    });
  });
}

function hide(ui: UI): void {
  const g = ui.game;
  ui.open('Trốn tìm', '🙈', (body, refresh) => {
    let state = (g.state.flags['hideState_' + g.clock().day] as string | undefined) ?? '';
    const names = ['Bụi hoa hồng', 'Bụi cây lớn', 'Sau thùng vé', 'Bụi trúc', 'Góc tối cạnh nhà ma'];
    if (state === '') {
      body.append(h('p', 'muted', 'Cậu Tèo trốn đâu đó quanh 5 chỗ này. Bạn có 2 lần đoán. Thắng được 25 xu!'));
      names.forEach((n, i) => {
        body.append(btn(`🔍 ${n}`, 'blue', () => {
          const secret = 1 + Math.floor(Math.random() * 5);
          const triesKey = 'hideTries_' + g.clock().day;
          const tries = (Number(g.state.flags[triesKey] ?? 0)) + 1;
          g.state.flags[triesKey] = tries;
          if (i === secret) {
            g.state.flags['hideState_' + g.clock().day] = 'won';
            reward(ui, 25, 1, 'Tìm thấy Cậu Tèo rồi!', '🙈');
            ui.sound.sfx('good');
          } else if (tries >= 2) {
            g.state.flags['hideState_' + g.clock().day] = 'lost';
            g.log('Hết 2 lượt rồi. Cậu Tèo cười khúc khích chạy ra. Mai chơi lại nhé!', 'info');
            ui.sound.sfx('bad');
          } else {
            g.state.flags['hideState_' + g.clock().day] = 'tries' + tries;
            ui.toast('Không có ai ở đó! Còn 1 lượt đoán.', 'info');
            ui.sound.sfx('pop');
          }
          g.emit();
          g.persist();
          refresh();
        }));
      });
      if (state.startsWith('tries')) body.append(h('p', 'muted', 'Bạn còn 1 lượt đoán.'));
    } else {
      body.append(h('p', '', state === 'won' ? '🎉 Hôm nay bạn đã tìm thấy Cậu Tèo! Mai chơi lại nhé.' : 'Hôm nay hết lượt trốn tìm rồi. Mai chơi lại nhé!'));
    }
    void state;
  });
}

function raceReward(ui: UI, title: string, emoji: string, hint: string, ms: number, baseCoins: number, baseRep: number, dayKey: string): void {
  ui.open(title, emoji, (body) => {
    body.append(h('p', 'muted', hint));
    const host = h('div');
    body.append(host);
    void runLanes(host, ms, 'Kéo ngón tay trong khung để lái né vật cản, về đích an toàn nhé!').then((r) => {
      const g = ui.game;
      if (!body.isConnected) return;
      const done = isDoneToday(ui, dayKey);
      let coins = 0;
      let rep = 0;
      let msg: string;
      if (r.survived) {
        coins = baseCoins + r.dodged * 2;
        rep = baseRep;
        if (done) {
          coins = Math.floor(coins / 2);
          rep = 0;
          msg = `Về đích an toàn! Né ${r.dodged} vật cản (hôm nay đã nhận thưởng đầy đủ, lần này nhận một nửa).`;
        } else {
          msg = `Về đích an toàn! Né ${r.dodged} vật cản.`;
        }
        markToday(ui, dayKey);
        reward(ui, coins, rep, `${title}: về đích`, emoji);
        ui.sound.sfx('good');
      } else {
        msg = `Va vào vật cản ở giây thứ ${(r.ms / 1000).toFixed(1)} 😅 Thử lại nhé!`;
        ui.sound.sfx('bad');
      }
      body.innerHTML = '';
      body.append(h('p', '', msg));
      body.append(btn('Xong', 'green', () => ui.back()));
    });
  });
}
function carRace(ui: UI): void {
  raceReward(ui, 'Đua xe', '🏎️', 'Đua xe vượt chướng ngại trong khu vui chơi!', 14000, 45, 2, 'carRaceDay');
}
function obstacle(ui: UI): void {
  raceReward(ui, 'Vượt chướng ngại', '🏃', 'Vượt qua các rào chắn đang lao tới!', 10000, 30, 1, 'obstacleDay');
}
function beastRace(ui: UI): void {
  raceReward(ui, 'Đua xe thú', '🐷', 'Cưỡi heo, gà, vịt đua qua chướng ngại!', 10000, 35, 2, 'beastRaceDay');
}

// ---------- Cà phê & sàn nhảy ----------
const DRINKS: { name: string; seq: string[] }[] = [
  { name: 'Cà phê sữa đá', seq: ['☕ Cà phê', '🥛 Sữa', '🧊 Đá'] },
  { name: 'Cà phê đá đường', seq: ['☕ Cà phê', '🧊 Đá', '🍬 Đường'] },
  { name: 'Bạc xỉu', seq: ['🥛 Sữa', '☕ Cà phê', '🍬 Đường'] },
  { name: 'Cà phê sữa nóng', seq: ['☕ Cà phê', '🥛 Sữa', '🍬 Đường'] },
];
function mixDrink(ui: UI): void {
  const g = ui.game;
  ui.open('Quán cà phê cô Mận', '☕', (body, refresh) => {
    const order = DRINKS[(g.clock().day + g.state.stats.dishesCooked) % DRINKS.length];
    let picked: string[] = [];
    const stage = card();
    body.append(h('p', 'muted', 'Khách gọi món — pha chế theo đúng thứ tự nguyên liệu. Mỗi lần pha tốn 1 năng lượng, thành công được 30 xu và +2 danh tiếng.'));
    const draw = () => {
      stage.innerHTML = '';
      stage.append(h('h4', '', `🧋 Khách gọi: ${order.name}`));
      stage.append(h('div', 'sub', `Công thức: ${order.seq.join(' → ')}`));
      stage.append(h('div', '', `Đã chọn: ${picked.length > 0 ? picked.join(' → ') : '(chưa có)'}`));
    };
    draw();
    body.append(stage);
    const ings = ['☕ Cà phê', '🥛 Sữa', '🧊 Đá', '🍬 Đường'];
    for (const ing of ings) {
      body.append(btn(ing, 'purple small', () => {
        if (picked.length >= 3) return;
        picked.push(ing);
        ui.sound.sfx('pop');
        draw();
        if (picked.length === 3) {
          if (!g.spendEnergy(1)) {
            picked = [];
            draw();
            return;
          }
          const ok = picked.every((x, i) => x === order.seq[i]);
          if (ok) {
            reward(ui, 30, 2, `Pha chế thành công ${order.name} đúng công thức`, '☕');
            ui.sound.sfx('good');
            picked = [];
            g.persist();
            ui.closeAll();
          } else {
            g.log(`Khách lắc đầu: "${order.name} pha chưa đúng công thức rồi!" (−1 năng lượng)`, 'bad');
            g.emit();
            ui.sound.sfx('bad');
            picked = [];
            g.persist();
            refresh();
          }
        }
      }));
    }
  });
}

function dance(ui: UI): void {
  const g = ui.game;
  ui.open('Sàn nhảy Tí Nị', '🕺', (body) => {
    body.append(h('p', 'muted', 'Sàn nhảy ca-rô rực rỡ, cầu disco xoay lung linh. Vừa bấm theo nhịp có chấm điểm, vừa xem biểu diễn. Bất kỳ cư dân nào cũng đăng ký được!'));
    body.append(btn('🎵 Nhảy theo nhạc (tập)', 'pink', () => {
      ui.rhythm('Nhảy theo nhạc', '🎵', 'Bấm nút đúng nhịp để giữ chuỗi nhảy đẹp!', 116, 12, (r) => {
        if (r.percent > g.state.stats.danceBest) g.state.stats.danceBest = r.percent;
        const dayKey = 'danceDay';
        if (r.percent >= 55) {
          if (!isDoneToday(ui, dayKey)) {
            markToday(ui, dayKey);
            reward(ui, 20, 2, `Nhảy đẹp mắt (${r.percent}%), chuỗi dài nhất ${r.best}`, '🕺');
          } else {
            g.addRep(1);
            g.log(`Nhảy tiếp cho vui (${r.percent}%). +1 danh tiếng.`, 'good');
            g.emit();
            g.persist();
          }
          ui.sound.sfx('good');
          return `Tuyệt vời! Nhịp điệu ${r.percent}%, chuỗi dài nhất ${r.best}.`;
        }
        ui.sound.sfx('bad');
        return `Nhịp điệu ${r.percent}%. Luyện thêm nhé, cần từ 55% mới tính là nhảy đẹp!`;
      });
    }));
    body.append(btn('⚔️ Đấu nhảy với Tí Nị', 'purple', () => {
      ui.rhythm('Đấu nhảy với Tí Nị', '⚔️', 'Tí Nị nhảy cực sung! Cố lên, đạt từ 65% là bạn thắng!', 126, 14, (r) => {
        if (r.percent > g.state.stats.danceBest) g.state.stats.danceBest = r.percent;
        if (r.percent >= 65) {
          reward(ui, 60, 3, `Thắng Tí Nị trong màn đấu nhảy (${r.percent}%)`, '🏆');
          g.queueNews('🕺', 'Tí Nị thua sát nút trên sàn nhảy', `${g.state.player.name} đã thắng Tí Nị trong màn đấu nhảy tối nay tại quán cà phê.`);
          ui.sound.sfx('good');
          return `Bạn thắng Tí Nị! ${r.percent}% — +60 xu, +3 danh tiếng.`;
        }
        g.addRep(1);
        g.log(`Tí Nị thắng màn đấu nhảy (${r.percent}% so với 65%). +1 danh tiếng vì tinh thần thể thao.`, 'info');
        g.emit();
        g.persist();
        ui.sound.sfx('bad');
        return `Tí Nị thắng lần này (${r.percent}%). +1 danh tiếng an ủi, mai phục thù nhé!`;
      });
    }));
    body.append(btn('👀 Xem Tí Nị biểu diễn', 'blue', () => {
      g.addRep(1);
      g.log('Tí Nị xoay cầu disco, cả sàn nhảy bùng nổ. Bạn vỗ tay nhiệt liệt! (+1 danh tiếng)', 'good');
      g.emit();
      g.persist();
      ui.sound.sfx('pop');
      ui.back();
    }));
  });
}

const NOTES = ['🎵 Đô', '🎵 Rê', '🎵 Mi', '🎵 Fa', '🎵 Son', '🎵 La'];
function musicRoom(ui: UI): void {
  const g = ui.game;
  ui.open('Phòng nhạc ẩn', '🎼', (body, refresh) => {
    const first = g.discoverSecret('phongNhacAn');
    body.append(h('p', '', first ? 'Sau rèm nhung là một phòng nhạc nhỏ đầy nhạc cụ tự chế! Bạn đã khám phá ra bí mật của quán cà phê.' : 'Phòng nhạc ẩn sau rèm nhung. Ở đây nhạc được tạo hoàn toàn bằng mã — hãy thử soạn một giai điệu!'));
    if (first) ui.sound.sfx('magic');
    let melody: number[] = [];
    const show = card(h('div', 'sub', 'Giai điệu của bạn: (chưa có nốt nào)'));
    const draw = () => {
      show.innerHTML = '';
      show.append(h('div', 'sub', `Giai điệu của bạn: ${melody.length > 0 ? melody.map((n) => NOTES[n]).join(' ') : '(chưa có nốt nào)'}`));
    };
    draw();
    body.append(show);
    const grid = h('div', 'grid3');
    NOTES.forEach((n, i) => {
      const b = btn(n, 'purple small', () => {
        if (melody.length >= 6) melody = [];
        melody.push(i);
        ui.sound.sfx('pop');
        draw();
      });
      grid.append(b);
    });
    body.append(grid);
    body.append(btn('▶️ Phát & lưu bản nhạc', 'green', () => {
      if (melody.length < 3) {
        ui.toast('Cần ít nhất 3 nốt nhé!', 'info');
        return;
      }
      g.state.flags.melody = melody.join(',');
      const key = 'musicDay';
      if (!isDoneToday(ui, key)) {
        markToday(ui, key);
        reward(ui, 25, 1, 'Giai điệu tự soạn vang lên trong phòng nhạc ẩn', '🎼');
      } else {
        g.log('Giai điệu vang lên. Hôm nay đã nhận thưởng rồi, mai sáng tác tiếp nhé!', 'info');
        g.emit();
        g.persist();
      }
      ui.sound.sfx('magic');
      refresh();
    }));
  });
}

// ---------- Sân vận động ----------
function football(ui: UI): void {
  const g = ui.game;
  ui.open('Đá bóng 5 đấu 5', '⚽', (body) => {
    body.append(h('p', 'muted', 'Trận đấu 5 người mỗi đội (rút gọn thành 3 quả sút luân lưu có thủ môn). Tốn 2 năng lượng. Thắng được 80 xu và +4 danh tiếng.'));
    const host = h('div');
    body.append(host);
    const start = btn('⚽ Bắt đầu trận đấu (2 NL)', 'green', () => {
      if (!g.spendEnergy(2)) return;
      start.remove();
      void runFootball(host).then((r) => {
        if (!body.isConnected) return;
        if (r.win) {
          g.state.stats.footballWins += 1;
          reward(ui, 80, 4, `Thắng trận bóng 5v5 với tỷ số ${r.goals}-${r.shots - r.goals}`, '⚽');
          g.queueNews('⚽', `${g.state.player.name} ghi bàn thắng trận 5v5`, `Đội của ${g.state.player.name} vừa thắng sân vận động với ${r.goals} bàn. Hùng Còi hứa sẽ mời đá chính!`);
          ui.sound.sfx('good');
        } else {
          g.addRep(1);
          g.log(`Thua sát nút ${r.goals}-${r.shots - r.goals}, nhưng tinh thần tuyệt vời. (+1 danh tiếng)`, 'info');
          ui.sound.sfx('bad');
          g.emit();
          g.persist();
        }
        body.append(h('p', '', r.win ? `🏆 Thắng rồi! ${r.goals}/${r.shots} quả vào lưới. +80 xu, +4 danh tiếng.` : `😅 Thua rồi (${r.goals}/${r.shots}). +1 danh tiếng an ủi.`));
        body.append(btn('Xong', 'green', () => ui.back()));
      });
    });
    body.append(start);
  });
}

function cheer(ui: UI): void {
  const g = ui.game;
  ui.open('Thi cổ vũ', '📣', (body) => {
    body.append(h('p', 'muted', 'Cầm bông tua và hô "Cố lên!" theo nhịp trống của khán đài. Đạt từ 55% được 25 xu và +2 danh tiếng.'));
    const host = h('div');
    body.append(host);
    void (() => {
      ui.rhythm('Thi cổ vũ', '📣', 'Bấm đúng nhịp để cả khán đài cùng hô vang!', 112, 12, (r) => {
        if (r.percent >= 55) {
          if (!isDoneToday(ui, 'cheerDay')) {
            markToday(ui, 'cheerDay');
            reward(ui, 25, 2, `Cổ vũ cực sung (${r.percent}%), khán đài vang dội`, '📣');
          } else {
            g.addRep(1);
            g.log(`Cổ vũ tiếp cho vui (${r.percent}%). +1 danh tiếng.`, 'good');
            g.emit();
            g.persist();
          }
          ui.sound.sfx('good');
          return `Tuyệt! ${r.percent}% — cả khán đài hò reo!`;
        }
        ui.sound.sfx('bad');
        return `${r.percent}% — chưa đủ 55%, thử lại nhé!`;
      });
    })();
    void body;
    void host;
  });
}

function stage(ui: UI): void {
  const g = ui.game;
  const c = g.clock();
  ui.open('Sân khấu ca nhạc', '🎤', (body) => {
    if (c.isMusicNight) {
      body.append(card(h('h4', '', '🎉 Đêm ca nhạc tối nay!'), h('div', 'sub', 'Sân khấu rực rỡ đèn màu. Bạn có thể lên biểu diễn theo nhịp (từ 55% nhận 70 xu, +4 danh tiếng và lên Báo Phố Sao).')));
      body.append(btn('🎤 Lên sân khấu biểu diễn!', 'pink', () => {
        ui.rhythm('Đêm ca nhạc', '🎤', 'Hát và nhảy theo nhịp nhạc!', 120, 14, (r) => {
          if (r.percent >= 55) {
            reward(ui, 70, 4, `Biểu diễn thành công đêm ca nhạc (${r.percent}%)`, '🎤');
            g.queueNews('🎤', `Đêm ca nhạc bùng nổ với tiết mục của ${g.state.player.name}`, `Sân khấu sân vận động vỡ òa khi ${g.state.player.name} biểu diễn. Khán giả hát theo đến hết bài!`);
            ui.sound.sfx('good');
            return `Cháy hết mình! ${r.percent}% — +70 xu, +4 danh tiếng.`;
          }
          g.addRep(1);
          g.log(`Tiết mục còn hồi hộp (${r.percent}%). +1 danh tiếng.`, 'info');
          g.emit();
          g.persist();
          ui.sound.sfx('bad');
          return `${r.percent}% — khán giả cổ vũ, lần sau cố hơn nhé!`;
        });
      }));
      body.append(btn('👀 Xem người khác biểu diễn', 'blue', () => {
        g.addRep(1);
        g.log('Đêm ca nhạc rộn ràng, Tí Nị và Hùng Còi song ca cực sung! (+1 danh tiếng)', 'good');
        g.emit();
        g.persist();
        ui.sound.sfx('pop');
        ui.back();
      }));
    } else {
      body.append(h('p', 'muted', 'Đêm ca nhạc diễn ra mỗi 3 ngày game một lần (ngày chia hết cho 3), từ 20:00 đến 23:00. Cư dân nào cũng đăng ký biểu diễn được.'));
      body.append(btn('📝 Đăng ký tiết mục cho đêm ca nhạc tới', 'purple', () => {
        g.state.flags.registeredStage = true;
        g.addRep(1);
        g.log('Đã đăng ký tiết mục cho đêm ca nhạc tới! Nhớ quay lại sân khấu lúc 20:00 ngày chia hết cho 3.', 'good');
        ui.sound.sfx('pop');
        g.emit();
        g.persist();
        ui.back();
      }));
      body.append(btn('🎵 Tập nhép theo nhạc', 'pink', () => {
        ui.rhythm('Tập nhép', '🎵', 'Tập cho quen nhịp trước đêm diễn!', 104, 10, (r) => `Tập xong: ${r.percent}%. Tự tin hơn hẳn!`);
      }));
    }
  });
}

function locker(ui: UI): void {
  const g = ui.game;
  ui.open('Tủ đồ phòng thay đồ', '🏆', (body) => {
    if (g.discoverSecret('cupHuyenThoai')) {
      g.addItem('cupHuyenThoai', 1);
      g.log('Trong tủ đồ có Cúp huyền thoại của sân vận động!', 'good');
      ui.sound.sfx('magic');
      body.append(h('p', '', 'Bạn mở tủ đồ và choáng ngợp: 🏆 Cúp huyền thoại của sân vận động nằm đó, phủ một lớp bụi mỏng.'));
      body.append(h('p', 'muted', 'Kỷ vật này đã được ghi vào sổ sưu tầm.'));
    } else {
      body.append(h('p', 'muted', 'Tủ đồ chỉ còn vài đôi giày cũ và chiếc khăn của Hùng Còi.'));
    }
  });
}

function fishContest(ui: UI): void {
  const g = ui.game;
  ui.open('Thi câu cá lễ hội', '🎣', (body) => {
    if (!g.clock().isWeekendFestival) {
      body.append(h('p', 'muted', 'Lễ hội thể thao chỉ mở trong cả ngày thứ Bảy ngoài đời thật. Hôm nay chưa phải thứ Bảy — hẹn cuối tuần nhé!'));
      return;
    }
    body.append(card(h('h4', '', '🏅 Lễ hội thể thao hôm nay!'), h('div', 'sub', 'Phần thi câu cá: giật cần thật nhanh 4 lượt, trúng 3 lượt là thắng giải 300 xu, +5 danh tiếng và lên Báo Phố Sao. Tốn 2 năng lượng.')));
    const host = h('div');
    body.append(host);
    const go = btn('🎣 Vào thi (2 NL)', 'green', () => {
      if (!g.spendEnergy(2)) return;
      go.remove();
      void runTiming(host, { rounds: 4, need: 3, zoneSize: 24, speed: 100, buttonLabel: 'GIẬT CẦN!', hint: 'Bấm khi vạch cam trong vùng xanh. Cần trúng 3/4 lượt!' }).then((hits) => {
        if (!body.isConnected) return;
        if (hits >= 3) {
          g.state.stats.festivalWins += 1;
          reward(ui, 300, 5, `Vô địch thi câu cá lễ hội (${hits}/4 lượt)`, '🏆');
          g.queueNews('🏆', `${g.state.player.name} vô địch thi câu cá lễ hội`, `Tại Lễ hội thể thao hôm nay, ${g.state.player.name} giật cần điêu luyện, giành cúp vàng và giải thưởng 300 xu.`);
          ui.sound.sfx('good');
        } else {
          reward(ui, 20, 1, `Thi câu cá lễ hội: ${hits}/4 lượt, nhận thưởng động viên`, '🎣');
          ui.sound.sfx('bad');
        }
        body.append(h('p', '', hits >= 3 ? '🏆 Vô địch! Bạn nhận cúp vàng và 300 xu.' : `😅 ${hits}/4 lượt, chưa đủ 3. Nhận 20 xu động viên.`));
        body.append(btn('Xong', 'green', () => ui.back()));
      });
    });
    body.append(go);
  });
}

// ---------- Rừng & mỏ đá ----------
const ORE_NAMES: Record<string, string> = { quang: 'Quặng', go: 'Gỗ', nam: 'Nấm rừng', saoBang: 'Mảnh sao băng' };
function mine(ui: UI, depth: number): void {
  const g = ui.game;
  ui.open(`Hang mỏ — tầng ${depth}`, '⛏️', (body) => {
    body.append(h('p', 'muted', `Càng xuống sâu càng nhiều quặng quý, nhưng mỗi tầng tốn 3 năng lượng và đá có thể đổ. Tầng sâu nhất: 4.`));
    const host = h('div');
    body.append(host);
    let busy = false;
    const digBtn = btn(`⛏️ Cuốc tầng ${depth} (3 NL)`, 'green', () => {
      if (busy) return;
      if (!g.spendEnergy(3)) return;
      busy = true;
      digBtn.disabled = true;
      void runTiming(host, { rounds: 2, need: 1, zoneSize: 30, speed: 105, buttonLabel: 'CUỐC!', hint: 'Bấm khi vạch cam trong vùng xanh để cuốc trúng mạch quặng!' }).then((hits) => {
        if (!body.isConnected) return;
        const ok = hits >= 1;
        if (ok) {
          const qty = depth;
          g.addItem('quang', qty);
          g.addItem('go', 1);
          let extra = '';
          if (Math.random() < 0.2 + depth * 0.05) {
            g.addItem('nam', 1);
            extra += ', 1 Nấm rừng';
          }
          if (depth >= 3 && Math.random() < 0.18) {
            g.addItem('saoBang', 1);
            extra += ', 1 Mảnh sao băng';
          }
          g.addRep(1);
          g.log(`Đào tầng ${depth}: ${qty} Quặng, 1 Gỗ${extra}.`, 'good');
          ui.sound.sfx('coin');
          body.append(h('p', '', `Đào được: ${qty} ⛏️ Quặng, 1 🪵 Gỗ${extra}.`));
          if (depth < 4) {
            const next = btn(`⬇️ Xuống tầng ${depth + 1}`, 'purple', () => mine(ui, depth + 1));
            body.append(next);
          } else {
            body.append(h('p', '', 'Bạn đã chạm tầng sâu nhất của hang mỏ! Tìm thấy lối lên phía sau.'));
          }
        } else {
          g.addItem('go', 1);
          g.log('Cuốc trượt, đá đổ ào ào. Bạn kịp chạy lên với 1 Gỗ.', 'bad');
          ui.sound.sfx('bad');
          body.append(h('p', '', 'Đá đổ! Bạn chỉ kịp vớt 1 🪵 Gỗ rồi chạy lên.'));
        }
        g.emit();
        g.persist();
        digBtn.remove();
        body.append(btn('Ra khỏi hang', 'gray', () => ui.closeAll()));
      });
    });
    body.append(digBtn);
    body.append(h('p', 'muted', `Trong hang có ${g.countItem('quang')} Quặng trong balo.`));
    void ORE_NAMES;
  }, { backLabel: 'Quay lại' });
}

function camp(ui: UI): void {
  const g = ui.game;
  ui.open('Khu cắm trại', '⛺', (body, refresh) => {
    body.append(h('p', 'muted', 'Dựng lều bên đống lửa, nghỉ ngơi lấy lại sức giữa rừng thông.'));
    if (isDoneToday(ui, 'campDay')) {
      body.append(h('p', '', 'Hôm nay bạn đã nghỉ ở lều rồi. Lửa trại vẫn cháy ấm, ngồi thêm chút cũng thích!'));
      return;
    }
    body.append(btn('⛺ Dựng lều & nghỉ (đầy năng lượng)', 'green', () => {
      markToday(ui, 'campDay');
      g.state.energy = 100;
      reward(ui, 0, 1, 'Nghỉ ở lều giữa rừng: năng lượng đầy lại', '⛺');
      ui.sound.sfx('good');
      refresh();
    }));
  });
}

function quarry(ui: UI): void {
  timingGame(ui, 'Mỏ đá quặng', '💎', 'Đập đá tìm quặng lấp lánh (1 nhịp, tốn 3 năng lượng).', 1, 1, 28, 108, 'ĐẬP ĐÁ!', (_hits, ok) => {
    const g = ui.game;
    if (g.state.energy < 3) return 'Không đủ năng lượng.';
    g.state.energy -= 3;
    if (ok) {
      const q = 1 + (Math.random() < 0.35 ? 1 : 0);
      g.addItem('quang', q);
      if (Math.random() < 0.25) g.addItem('saoBang', 1);
      reward(ui, 0, 1, `Đập được ${q} Quặng`, '💎');
      ui.sound.sfx('coin');
      return `Đập được ${q} ⛏️ Quặng${g.countItem('saoBang') > 0 ? ' và có tia sáng lạ...' : ''}! +1 danh tiếng.`;
    }
    g.addItem('go', 0);
    ui.sound.sfx('bad');
    g.emit();
    g.persist();
    return 'Đá cứng quá, chỉ nứt ra mấy mảnh vụn. Thử lại nhé!';
  });
}

function mushroomVillage(ui: UI): void {
  const g = ui.game;
  ui.open('Làng nấm tí hon', '🍄', (body, refresh) => {
    const first = g.discoverSecret('langNam');
    if (first) {
      g.addItem('nam', 3);
      g.log('Bạn lạc vào làng nấm tí hon: những ngôi nhà nấm có cửa sổ phát sáng và cư dân nấm tí xíu. Họ tặng bạn 3 Nấm rừng!', 'good');
      g.queueNews('🍄', 'Phát hiện làng nấm tí hon trong rừng', `${g.state.player.name} tình cờ tìm thấy một ngôi làng nấm phát sáng giữa rừng già. Cư dân nấm tí hon vô cùng thân thiện.`);
      ui.sound.sfx('magic');
    }
    body.append(h('p', '', first ? 'Bạn khám phá ra 🍄 Làng nấm tí hon! Những cây nấm to bằng ngôi nhà, cửa sổ vàng ấm áp. Cư dân nấm tặng bạn 3 Nấm rừng.' : 'Làng nấm vẫn rộn ràng. Cư dân nấm vẫy tay chào bạn.'));
    if (!first) {
      if (!isDoneToday(ui, 'mushVillageDay')) {
        body.append(btn('🍄 Nhận quà của dân làng (1 Nấm rừng)', 'green', () => {
          markToday(ui, 'mushVillageDay');
          g.addItem('nam', 1);
          g.addRep(1);
          g.log('Dân làng nấm tặng 1 Nấm rừng. (+1 danh tiếng)', 'good');
          ui.sound.sfx('pop');
          g.emit();
          g.persist();
          refresh();
        }));
      } else {
        body.append(h('p', 'muted', 'Hôm nay dân làng đã tặng quà rồi. Mai quay lại nhé!'));
      }
    }
  });
}

// ---------- Đảo Sao Đêm ----------
function lighthouse(ui: UI): void {
  const g = ui.game;
  ui.open('Ngọn hải đăng', '🗼', (body, refresh) => {
    const first = g.discoverSecret('haiDang');
    if (first) {
      g.addItem('saoBang', 2);
      reward(ui, 120, 0, 'Bạn leo lên đỉnh hải đăng, thấy toàn bộ Đảo Sao Đêm và biển sao', '🗼');
      ui.sound.sfx('magic');
    }
    body.append(h('p', '', first ? 'Bạn leo 88 bậc đá lên đỉnh hải đăng. Từ đây nhìn thấy cả Phố Sao lung linh trong đêm. Trong góc phòng có 2 Mảnh sao băng và một rương xu cũ!' : 'Từ đỉnh hải đăng, luồng sáng quét qua mặt biển đêm. Đẹp đến nao lòng.'));
    if (first) {
      body.append(btn('Xong', 'green', () => ui.back()));
    } else {
      body.append(btn('🔭 Ngắm biển đêm (+1 danh tiếng)', 'blue', () => {
        g.addRep(1);
        g.log('Ngắm biển đêm từ hải đăng. (+1 danh tiếng)', 'good');
        ui.sound.sfx('pop');
        g.emit();
        g.persist();
        refresh();
      }));
    }
  });
}

function starfall(ui: UI): void {
  timingGame(ui, 'Hứng sao băng', '🌠', 'Sao băng lao qua bầu trời! Bấm thật nhanh khi vạch cam trong vùng xanh (3 nhịp, trúng 2 để có sao băng).', 3, 2, 18, 132, 'CHỤP SAO!', (hits, ok) => {
    const g = ui.game;
    const got = ok ? Math.max(1, hits) : 0;
    if (got > 0) {
      g.addItem('saoBang', got);
      g.addRep(1);
      g.log(`Hứng được ${got} Mảnh sao băng! (+1 danh tiếng)`, 'good');
      ui.sound.sfx('magic');
    } else {
      ui.sound.sfx('bad');
      g.log('Sao băng vụt mất. Thử lại nhé!', 'info');
      g.emit();
      g.persist();
    }
    g.emit();
    g.persist();
    return got > 0 ? `Bạn hứng được ${got} 🌠 Mảnh sao băng! (+1 danh tiếng)` : 'Sao băng vụt mất rồi 😅 Thử lại nhé!';
  });
}

function magic(ui: UI): void {
  const g = ui.game;
  ui.open('Bàn chế đồ phép', '✨', (body, refresh) => {
    body.append(h('p', 'muted', 'Chế Bột phép từ 2 Mảnh sao băng (2 NL), rồi dùng Bột phép để gọi mưa, hồi đầy năng lượng hoặc cầu may mắn ngày mai.'));
    body.append(card(h('div', '', `Trong balo: 🌠 Mảnh sao băng ×${g.countItem('saoBang')} · ✨ Bột phép ×${g.countItem('botPhep')}`)));
    body.append(btn('⚗️ Chế 2 Mảnh sao băng → 1 Bột phép', 'purple', () => {
      const res = g.craftMagic();
      ui.toast(res.ok ? 'Chế được 1 Bột phép!' : res.message ?? '', res.ok ? 'good' : 'bad');
      if (res.ok) ui.sound.sfx('magic');
      g.persist();
      refresh();
    }));
    body.append(btn('🌧️ Dùng Bột phép: gọi mưa tưới ruộng', 'blue', () => {
      const res = g.useMagic('mua');
      ui.toast(res.ok ? 'Mưa phép tưới mát cả ruộng!' : res.message ?? '', res.ok ? 'good' : 'bad');
      if (res.ok) ui.sound.sfx('magic');
      g.persist();
      refresh();
    }));
    body.append(btn('⚡ Dùng Bột phép: đầy năng lượng', 'green', () => {
      const res = g.useMagic('nangLuong');
      ui.toast(res.ok ? 'Năng lượng đầy tràn!' : res.message ?? '', res.ok ? 'good' : 'bad');
      if (res.ok) ui.sound.sfx('magic');
      g.persist();
      refresh();
    }));
    body.append(btn('🍀 Dùng Bột phép: cầu may ngày mai', 'pink', () => {
      const res = g.useMagic('may');
      ui.toast(res.ok ? 'Ngày mai sẽ gặp nhiều may mắn!' : res.message ?? '', res.ok ? 'good' : 'bad');
      if (res.ok) ui.sound.sfx('magic');
      g.persist();
      refresh();
    }));
  });
}

function catchCao(ui: UI): void {
  const g = ui.game;
  const res = g.catchCao();
  ui.toast(res.ok ? 'Bạn thuần được Cáo Trộm! Từ nay nó đi theo bạn.' : res.message ?? 'Cáo Trộm chạy thoát!', res.ok ? 'good' : 'bad');
  ui.sound.sfx(res.ok ? 'magic' : 'bad');
  g.persist();
}

function treasure(ui: UI): void {
  const g = ui.game;
  ui.open('Kho báu (Bản đồ cũ)', '🗺️', (body, refresh) => {
    if (isDoneToday(ui, 'treasureDay')) {
      body.append(h('p', '', 'Hôm nay bạn đã đào kho báu theo bản đồ rồi. Mai nhé!'));
      return;
    }
    body.append(h('p', '', 'Bản đồ cũ đánh dấu chính xác chỗ này. Bạn đào xuống và chạm phải một chiếc rương gỗ!'));
    body.append(btn('⛏️ Mở rương kho báu', 'purple', () => {
      markToday(ui, 'treasureDay');
      g.addItem('saoBang', 1);
      reward(ui, 150, 2, 'Mở rương kho báu theo Bản đồ cũ: 150 xu và 1 Mảnh sao băng', '🗺️');
      ui.sound.sfx('magic');
      refresh();
    }));
  });
}

export { FISH, ITEMS };
