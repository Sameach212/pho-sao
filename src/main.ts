import './style.css';
import { Sound, type MusicTheme } from './audio';
import { Game } from './game/game';
import { deserializeState, loadRaw, saveRaw, serializeState } from './game/save';
import { World } from './three/world';
import { UI } from './ui/ui';

async function boot(): Promise<void> {
  const raw = await loadRaw();
  const { state, fresh } = deserializeState(raw, Date.now());
  const game = new Game(state);
  const sound = new Sound();
  const stage = document.getElementById('stage')!;
  let ui: UI | null = null;

  const world = new World(stage, game, {
    onNearby: (inter) => ui?.setNearby(inter),
    onInteract: (inter) => ui?.interact(inter),
  });
  ui = new UI(game, world, sound);
  const uiRef = ui;

  // mở khoá âm thanh ở lần chạm đầu tiên
  const unlock = () => uiRef.gesture();
  window.addEventListener('pointerdown', unlock, { once: true });

  // nhạc nền theo khu và thời gian
  const updateMusic = () => {
    const c = game.clock();
    const z = world.zoneId;
    let theme: MusicTheme = c.isNight ? 'night' : 'calm';
    if (z === 'cafe') theme = c.hour >= 19 ? 'dance' : 'cafe';
    if (z === 'island' || z === 'forest' || z === 'amuse' && c.isNight) theme = 'night';
    if (z === 'stadium' && c.isWeekendFestival) theme = 'festival';
    sound.setMusic(theme);
    sound.setEnabled(game.state.settings.sound, game.state.settings.music);
  };
  window.setInterval(updateMusic, 900);
  updateMusic();

  // tự lưu định kỳ và khi rời đi
  window.setInterval(() => game.persist(), 6000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') game.persist();
  });
  window.addEventListener('pagehide', () => game.persist());
  window.addEventListener('resize', () => world.resize());
  window.addEventListener('orientationchange', () => window.setTimeout(() => world.resize(), 250));

  // chạy bù thời gian khi mở lại game (cây lớn, vật nuôi sinh sản theo giờ thật)
  game.tick(Date.now());

  if (fresh) {
    game.log('Chào mừng đến Phố Sao! Giữ joystick bên trái để đi, vuốt màn hình để xoay camera.', 'good');
    game.log('Mẹo: bấm ☰ Menu để xem Bản đồ, Balo, Nông trại, Chợ và Hướng dẫn.', 'info');
    await saveRaw(serializeState(game.state));
  }

  world.start();

  // dùng cho kiểm thử tự động
  (window as unknown as { __phosao?: unknown }).__phosao = { game, world, ui: uiRef, sound };
}

void boot().catch((e) => {
  console.error('Không khởi động được Phố Sao', e);
  const app = document.getElementById('app');
  if (app) {
    const msg = document.createElement('div');
    msg.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;padding:24px;text-align:center;font-weight:700;z-index:999;';
    msg.textContent = 'Không khởi động được Phố Sao. Hãy tải lại trang.';
    app.append(msg);
  }
});
