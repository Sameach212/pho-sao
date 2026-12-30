import { CROPS, FISH, ITEMS, RECIPES, SECRETS, TUTORIAL_STEPS, itemEmoji, itemName } from '../game/data';
import { backupFilename, backupText, clearRaw, isNative, parseBackup, saveRaw, serializeState, writeNativeBackup } from '../game/save';
import { btn, card, h, pill, row } from './dom';
import type { UI } from './ui';

// ---------- Balo ----------
export function openBag(ui: UI): void {
  const g = ui.game;
  ui.open('Balo', '🎒', (body, refresh) => {
    const inv = g.state.inventory;
    const ids = Object.keys(inv).filter((id) => inv[id] > 0);
    if (ids.length === 0) {
      body.append(h('p', 'muted', 'Balo trống. Trồng trọt, câu cá, nấu ăn để có đồ nhé!'));
      return;
    }
    const cats: [string, string][] = [['nong', '🌾 Nông sản'], ['thuySan', '🐟 Thủy sản'], ['mon', '🍲 Món ăn'], ['hat', '🌱 Hạt giống'], ['vatLieu', '⛏️ Vật liệu'], ['dacBiet', '✨ Đồ quý']];
    for (const [cat, label] of cats) {
      const list = ids.filter((id) => ITEMS[id]?.cat === cat);
      if (list.length === 0) continue;
      body.append(h('h4', '', label));
      for (const id of list) {
        const def = ITEMS[id];
        const c = card(row('between',
          h('span', '', `${def.emoji} ${def.name} ×${inv[id]}`),
          row('', h('span', 'sub', def.sell > 0 ? `giá gốc ${def.sell} xu` : (def.desc ?? 'kỷ vật')),
            def.cat === 'mon' ? btn('Ăn (+25 NL)', 'blue small', () => {
              const res = g.eatDish(id);
              ui.toast(res.ok ? `Ăn ${def.name}: hồi 25 năng lượng.` : res.message ?? '', res.ok ? 'good' : 'bad');
              if (res.ok) ui.sound.sfx('pop');
              g.persist();
              refresh();
            }) : null,
            id === 'trung' || id === 'sua' || id === 'cai' || id === 'cam' || id === 'xoai' || id === 'caChua' ? btn('Ăn (+15 NL)', 'green small', () => {
              const res = g.eatSimplet(id);
              ui.toast(res.ok ? `Ăn ${def.name}: hồi 15 năng lượng.` : res.message ?? '', res.ok ? 'good' : 'bad');
              if (res.ok) ui.sound.sfx('pop');
              g.persist();
              refresh();
            }) : null,
          ),
        ));
        if (def.desc) c.append(h('div', 'sub', def.desc));
        body.append(c);
      }
    }
  });
}

// ---------- Bí mật & sưu tầm ----------
export function openSecrets(ui: UI): void {
  const g = ui.game;
  ui.open('Bí mật & Sưu tầm', '🔍', (body) => {
    const col = g.state.collection;
    body.append(h('p', 'muted', `Đã tìm ${g.state.secrets.length}/${SECRETS.length} bí mật. Mỗi khu có một trò riêng và một bí mật.`));
    for (const s of SECRETS) {
      const found = g.state.secrets.includes(s.id);
      body.append(card(
        row('between', h('h4', '', `${found ? '🔓' : '🔒'} ${s.name}`), pill(found ? 'Đã khám phá' : 'Chưa tìm thấy', found ? 'good' : '')),
        h('div', 'sub', found ? `Khu: ${s.zone}. Đã có trong sổ.` : `Gợi ý: ${s.hint}`),
      ));
    }
    body.append(h('h4', '', 'Sổ sưu tầm cá'));
    body.append(h('div', 'sub', FISH.map((f) => (col.fish.includes(f.id) ? `${f.emoji} ${f.name}` : '❔')).join(' · ')));
    body.append(h('h4', '', 'Sổ sưu tầm nông sản'));
    body.append(h('div', 'sub', CROPS.map((c) => (col.crops.includes(c.fruit) ? `${c.emoji} ${c.name}` : '❔')).join(' · ')));
    body.append(h('h4', '', 'Sổ sưu tầm món ăn'));
    body.append(h('div', 'sub', RECIPES.map((r) => (col.dishes.includes(r.id) ? `${r.emoji} ${r.name}` : '❔')).join(' · ')));
    body.append(h('h4', '', 'Kỷ vật'));
    body.append(h('div', 'sub', ['banDoCo', 'chaiThu', 'cupHuyenThoai'].map((id) => (col.treasures.includes(id) ? `${itemEmoji(id)} ${itemName(id)}` : '❔')).join(' · ')));
  }, { backLabel: 'Quay lại' });
}

// ---------- Lưu & sao lưu ----------
export function openSave(ui: UI): void {
  const g = ui.game;
  ui.open('Lưu & Sao lưu', '💾', (body) => {
    body.append(h('p', 'muted', `Game tự lưu sau mỗi thay đổi quan trọng và khi rời màn hình. Dữ liệu có số phiên bản (v${g.state.version}) để cài đè bản mới không mất tiến độ. ${isNative() ? 'Bản app lưu vào bộ nhớ thiết bị.' : 'Bản web lưu vào localStorage.'}`));
    const acts = row('');
    acts.append(btn('💾 Lưu ngay', 'green small', () => {
      g.persist();
      ui.toast('Đã lưu game.', 'good');
      ui.sound.sfx('pop');
    }));
    acts.append(btn('📤 Xuất bản sao lưu', 'blue small', () => {
      void exportBackup(ui);
    }));
    body.append(acts);
    body.append(h('h4', '', '📥 Nhập bản sao lưu'));
    body.append(h('p', 'muted', 'Chọn tệp .json đã xuất (hoặc dán nội dung vào ô dưới). Nhập xong game sẽ tải lại với dữ liệu mới.'));
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.marginBottom = '6px';
    const ta = document.createElement('textarea');
    ta.placeholder = 'Dán nội dung bản sao lưu vào đây...';
    const importBtn = btn('📥 Nhập từ ô văn bản', 'purple small', () => {
      void doImport(ui, ta.value);
    });
    input.addEventListener('change', () => {
      const f = input.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        ta.value = String(reader.result ?? '');
        void doImport(ui, ta.value);
      };
      reader.readAsText(f);
    });
    body.append(card(input, ta, importBtn));
    body.append(h('h4', '', 'Chơi lại từ đầu'));
    body.append(btn('🗑️ Xoá dữ liệu và chơi lại', 'danger small', () => {
      ui.open('Xác nhận', '⚠️', (b2) => {
        b2.append(h('p', '', 'Toàn bộ tiến độ sẽ bị xoá và không thể khôi phục (trừ khi bạn đã xuất bản sao lưu). Chắc chắn chứ?'));
        b2.append(btn('Xoá hết và chơi lại', 'danger', () => {
          void clearRaw().then(() => location.reload());
        }));
      }, { backLabel: 'Quay lại', narrow: true });
    }));
  }, { backLabel: 'Quay lại' });
}

async function exportBackup(ui: UI): Promise<void> {
  const g = ui.game;
  const now = Date.now();
  const text = backupText(g.state, now);
  const filename = backupFilename(now);
  if (isNative()) {
    const ok = await writeNativeBackup(filename, text);
    ui.toast(ok ? `Đã lưu bản sao lưu vào thư mục Documents: ${filename}` : 'Không ghi được tệp sao lưu.', ok ? 'good' : 'bad');
    if (ok) ui.sound.sfx('good');
    return;
  }
  try {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
    ui.toast(`Đã tải xuống tệp sao lưu: ${filename}`, 'good');
    ui.sound.sfx('good');
  } catch {
    ui.toast('Trình duyệt không cho tải xuống. Hãy sao chép bản sao lưu ở Cài đặt.', 'bad');
  }
}

async function doImport(ui: UI, text: string): Promise<void> {
  const now = Date.now();
  const res = parseBackup(text, now);
  if (!res.ok) {
    ui.toast(`Nhập thất bại: ${res.error}`, 'bad');
    ui.sound.sfx('bad');
    return;
  }
  await saveRaw(serializeState(res.state));
  ui.toast('Nhập bản sao lưu thành công! Đang tải lại game...', 'good');
  window.setTimeout(() => location.reload(), 700);
}

// ---------- Cài đặt ----------
export function openSettings(ui: UI): void {
  const g = ui.game;
  ui.open('Cài đặt', '⚙️', (body, refresh) => {
    const s = g.state.settings;
    body.append(card(
      h('h4', '', 'Âm thanh'),
      row('',
        btn(s.sound ? '🔊 Hiệu ứng: BẬT' : '🔇 Hiệu ứng: TẮT', s.sound ? 'green small' : 'gray small', () => {
          g.state.settings.sound = !s.sound;
          ui.sound.setEnabled(g.state.settings.sound, g.state.settings.music);
          g.persist();
          refresh();
        }),
        btn(s.music ? '🎵 Nhạc nền: BẬT' : '🎵 Nhạc nền: TẮT', s.music ? 'green small' : 'gray small', () => {
          g.state.settings.music = !s.music;
          ui.sound.setEnabled(g.state.settings.sound, g.state.settings.music);
          g.persist();
          refresh();
        }),
      ),
    ));
    body.append(h('p', 'muted', 'Âm thanh và nhạc được tạo hoàn toàn bằng mã (WebAudio), không cần tệp ngoài, không cần mạng.'));
    body.append(h('h4', '', 'Mẹo điều khiển'));
    body.append(h('div', 'sub', 'Joystick trái để đi · vuốt màn hình để xoay camera · nút Dùng bên phải để tương tác. Bàn phím: WASD đi, Q/R xoay camera, Space/E dùng.'));
  }, { backLabel: 'Quay lại' });
}

// ---------- Hướng dẫn ----------
export function openHelp(ui: UI): void {
  ui.open('Hướng dẫn', '❓', (body) => {
    body.append(card(
      h('h4', '', 'Điều khiển'),
      h('div', 'sub', 'Joystick trái: đi lại (đẩy mạnh để chạy). Vuốt màn hình: xoay camera. Nút Dùng bên phải: tương tác với người, cây, công trình ở gần. Nút ☰ Menu: mọi bảng chức năng.'),
    ));
    body.append(card(
      h('h4', '', 'Vòng chơi'),
      h('div', 'sub', 'Trồng, nuôi, câu, khai thác → bán ở chợ hoặc nấu bán ở quán → mở đất, mua sắm, sưu tầm → tăng danh tiếng → mở khu mới. 1 giờ thật = 1 ngày game, cây và vật nuôi lớn theo giờ thật kể cả khi đóng game.'),
    ));
    const steps = card(h('h4', '', 'Các bước đầu tiên'));
    TUTORIAL_STEPS.forEach((s, i) => {
      steps.append(h('div', 'sub', `${i + 1}. ${s.text}`));
    });
    body.append(steps);
    body.append(card(
      h('h4', '', 'Năng lượng'),
      h('div', 'sub', 'Tối đa 100, hồi 1 điểm mỗi phút thật. Ăn món ăn (+25) hoặc ngủ ở nhà để hồi nhanh. Hết năng lượng vẫn đi lại, trò chuyện bình thường.'),
    ));
    body.append(card(
      h('h4', '', 'Mẹo'),
      h('div', 'sub', 'Mưa thì cây khỏi tưới và cá hiếm dễ cắn. Đêm (sau 19:00) mở Đảo Sao Đêm và đi trộm dễ hơn — nhớ bật khiên hoặc thuê chó giữ vườn. Thứ Bảy nào cũng có Lễ hội thể thao.'),
    ));
  }, { backLabel: 'Quay lại' });
}
