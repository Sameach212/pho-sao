import { ITEMS, TUTORIAL_STEPS, WEATHERS, ZONE_BY_ID, ZONES, itemEmoji, itemName } from '../game/data';
import { fishCandidates, pickFish, type FishingSpot } from '../game/fishing';
import type { Game } from '../game/game';
import { hoursLeft } from '../game/time';
import { runRhythm, runTiming, type RhythmResult } from '../minigames';
import type { Sound } from '../audio';
import type { World } from '../three/world';
import type { Interactable } from '../three/zoneBuilder';
import { h } from './dom';
import { openMainMenu } from './panelsEconomy';
import { handlePlace } from './panelsPlaces';
import { openNpc } from './panelsSocial';

export interface PanelOpts {
  backLabel?: string;
  wide?: boolean;
  narrow?: boolean;
  noClose?: boolean;
}

interface PanelDef {
  title: string;
  emoji: string;
  render: (body: HTMLElement, refresh: () => void) => void;
  opts: PanelOpts;
}

export class UI {
  readonly game: Game;
  readonly world: World;
  readonly sound: Sound;
  private readonly root: HTMLElement;
  private stack: PanelDef[] = [];
  private body: HTMLElement | null = null;
  private chips: Record<string, HTMLElement> = {};
  private questEl: HTMLElement;
  private toastsEl: HTMLElement;
  private buffsEl: HTMLElement;
  private nearbyEl: HTMLElement;
  private actionBtn: HTMLButtonElement;
  private modalOpen = false;

  constructor(game: Game, world: World, sound: Sound) {
    this.game = game;
    this.world = world;
    this.sound = sound;
    this.root = document.getElementById('modal-root')!;
    this.questEl = document.getElementById('quest')!;
    this.toastsEl = document.getElementById('toasts')!;
    this.buffsEl = document.getElementById('buffs')!;
    this.nearbyEl = document.getElementById('nearby-label')!;
    this.actionBtn = document.getElementById('btn-action') as HTMLButtonElement;
    for (const id of ['chip-time', 'chip-coins', 'chip-energy', 'chip-rep', 'chip-zone']) {
      this.chips[id] = document.getElementById(id)!;
    }
    this.actionBtn.addEventListener('click', () => {
      this.sound.unlock();
      this.world.triggerAction();
    });
    document.getElementById('btn-menu')!.addEventListener('click', () => {
      this.gesture();
      this.sound.sfx('click');
      openMainMenu(this);
    });
    game.onChange(() => this.updateHud());
    game.onLog((e) => this.toast(e.text, e.tone));
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeAll();
    });
    this.setupJoystick();
    window.setInterval(() => this.updateHud(), 500);
    this.updateHud();
  }

  /** Gọi ở mọi lần chạm đầu tiên để mở khoá âm thanh. */
  gesture(): void {
    this.sound.unlock();
    const s = this.game.state.settings;
    this.sound.setEnabled(s.sound, s.music);
  }

  // ---------- joystick ----------
  private setupJoystick(): void {
    const joy = document.getElementById('joystick')!;
    const knob = document.getElementById('joystick-knob')!;
    let active: number | null = null;
    const set = (e: PointerEvent) => {
      const rect = joy.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const max = rect.width * 0.36;
      const d = Math.hypot(dx, dy);
      if (d > max) {
        dx = (dx / d) * max;
        dy = (dy / d) * max;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.world.setJoystick(dx / max, -dy / max);
    };
    joy.addEventListener('pointerdown', (e) => {
      active = e.pointerId;
      joy.setPointerCapture?.(e.pointerId);
      set(e);
      e.preventDefault();
    });
    joy.addEventListener('pointermove', (e) => {
      if (active === e.pointerId) set(e);
    });
    const end = (e: PointerEvent) => {
      if (active !== e.pointerId) return;
      active = null;
      knob.style.transform = 'translate(0px, 0px)';
      this.world.setJoystick(0, 0);
    };
    joy.addEventListener('pointerup', end);
    joy.addEventListener('pointercancel', end);
  }

  // ---------- HUD ----------
  setNearby(inter: Interactable | null): void {
    if (inter) {
      this.nearbyEl.textContent = inter.label;
      this.nearbyEl.classList.add('show');
      this.actionBtn.classList.remove('dim');
      this.actionBtn.textContent = 'Dùng';
    } else {
      this.nearbyEl.classList.remove('show');
      this.actionBtn.classList.add('dim');
      this.actionBtn.textContent = 'Dùng';
    }
  }

  updateHud(): void {
    const g = this.game;
    const st = g.state;
    const c = g.clock();
    const w = WEATHERS.find((x) => x.id === c.weather);
    const phase = c.isNight ? '🌙' : c.hour < 11 ? '🌅' : c.hour < 16 ? '☀️' : '🌇';
    this.chips['chip-time'].textContent = `${phase} ${c.timeLabel} · Ngày ${c.day} ${c.seasonName} · ${w?.emoji ?? ''}`;
    this.chips['chip-coins'].textContent = `🪙 ${st.coins.toLocaleString('vi-VN')}`;
    this.chips['chip-energy'].textContent = `⚡ ${Math.round(st.energy)}/100`;
    this.chips['chip-energy'].classList.toggle('warn', st.energy < 15);
    this.chips['chip-rep'].textContent = `⭐ ${st.reputation}`;
    const z = ZONE_BY_ID[this.world.currentZone] ?? ZONE_BY_ID[st.zone];
    this.chips['chip-zone'].textContent = `${z?.emoji ?? ''} ${z?.name ?? ''}`;

    // mục tiêu hướng dẫn
    const step = TUTORIAL_STEPS[st.tutorialStep];
    if (step && st.tutorialStep < TUTORIAL_STEPS.length - 1) {
      this.questEl.classList.add('show');
      this.questEl.innerHTML = `<b>Hướng dẫn:</b> ${step.text}`;
    } else {
      this.questEl.classList.remove('show');
    }

    // buff đang chạy
    const now = Date.now();
    const buffs: string[] = [];
    const shieldH = hoursLeft(st.protection.shieldUntil, now);
    if (shieldH > 0) buffs.push(`🛡️ Khiên ${Math.ceil(shieldH)}h`);
    const dogsH = hoursLeft(st.protection.dogsUntil, now);
    if (dogsH > 0) buffs.push(`🐕 Đội chó ${st.protection.dogs} con · ${Math.ceil(dogsH)}h`);
    const hireH = hoursLeft(st.farm.hiredUntil, now);
    if (hireH > 0) buffs.push(`👷 Người làm ${Math.ceil(hireH)}h`);
    if (st.farm.sprinkler) buffs.push('💧 Máy tưới');
    buffs.push(c.isWeekendFestival ? '🏅 Lễ hội thể thao hôm nay!' : '');
    if (c.isMusicNight) buffs.push('🎤 Đêm ca nhạc tối nay!');
    const html = buffs.filter(Boolean).map((b) => `<div class="buff">${b}</div>`).join('');
    if (this.buffsEl.innerHTML !== html) this.buffsEl.innerHTML = html;
  }

  toast(text: string, tone: 'good' | 'bad' | 'info' = 'info'): void {
    const t = h('div', `toast ${tone}`, text);
    this.toastsEl.append(t);
    while (this.toastsEl.children.length > 3) this.toastsEl.firstElementChild?.remove();
    window.setTimeout(() => {
      t.classList.add('out');
      window.setTimeout(() => t.remove(), 420);
    }, 2600);
  }

  // ---------- modal ----------
  open(title: string, emoji: string, render: (body: HTMLElement, refresh: () => void) => void, opts: PanelOpts = {}): void {
    this.stack.push({ title, emoji, render, opts });
    this.renderTop();
  }

  /** Thay panel hiện tại (không thêm vào lịch sử). */
  replace(title: string, emoji: string, render: (body: HTMLElement, refresh: () => void) => void, opts: PanelOpts = {}): void {
    this.stack.pop();
    this.stack.push({ title, emoji, render, opts });
    this.renderTop();
  }

  back(): void {
    this.stack.pop();
    this.renderTop();
  }

  refresh(): void {
    this.renderTop(true);
  }

  closeAll(): void {
    this.stack = [];
    this.renderTop();
    this.world.actionLocked = false;
    this.world.releaseAnimation();
  }

  isOpen(): boolean {
    return this.stack.length > 0;
  }

  private renderTop(keepScroll = false): void {
    const prevBody = this.body;
    const scroll = keepScroll && prevBody ? prevBody.scrollTop : 0;
    this.root.innerHTML = '';
    this.body = null;
    const top = this.stack[this.stack.length - 1];
    this.modalOpen = !!top;
    if (!top) return;
    const overlay = h('div', 'overlay');
    const panel = h('div', `panel ${top.opts.wide ? 'wide' : top.opts.narrow ? 'narrow' : ''}`.trim());
    const head = h('div', 'panel-head');
    head.append(h('span', '', top.emoji), h('div', 'title', top.title));
    if (top.opts.backLabel) {
      const backBtn = h('button', 'panel-close', '‹');
      backBtn.setAttribute('aria-label', 'Quay lại');
      backBtn.addEventListener('click', () => {
        this.sound.sfx('click');
        this.back();
      });
      head.append(backBtn);
    }
    if (!top.opts.noClose) {
      const x = h('button', 'panel-close', '✕');
      x.setAttribute('aria-label', 'Đóng');
      x.addEventListener('click', () => {
        this.sound.sfx('click');
        this.closeAll();
      });
      head.append(x);
    }
    const body = h('div', 'panel-body');
    panel.append(head, body);
    overlay.append(panel);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay && !top.opts.noClose) this.closeAll();
    });
    this.root.append(overlay);
    this.body = body;
    top.render(body, () => this.refresh());
    if (keepScroll) body.scrollTop = scroll;
    this.modalOpen = true;
  }

  // ---------- chọn quà / vật phẩm ----------
  pickItem(title: string, filter: (id: string) => boolean, onPick: (id: string) => void): void {
    this.open(title, '🎁', (body) => {
      const ids = Object.keys(this.game.state.inventory).filter((id) => this.game.countItem(id) > 0 && filter(id));
      if (ids.length === 0) {
        body.append(h('p', 'muted', 'Bạn không có món nào phù hợp.'));
        return;
      }
      const grid = h('div', 'grid3');
      for (const id of ids) {
        const b = h('button', 'btn blue small');
        b.type = 'button';
        b.innerHTML = `${itemEmoji(id)} ${itemName(id)} <span class="pill">×${this.game.countItem(id)}</span>`;
        b.addEventListener('click', () => {
          onPick(id);
          this.back();
          this.refresh();
        });
        grid.append(b);
      }
      body.append(grid);
    }, { backLabel: 'Quay lại' });
  }

  // ---------- câu cá ----------
  startFishing(spot: FishingSpot, title: string): void {
    const g = this.game;
    const c = g.clock();
    const cands = fishCandidates(spot, c.isNight, c.isRain);
    this.open(title, '🎣', (body) => {
      body.append(h('p', 'muted', `Nơi câu: ${title}. Thời tiết: ${WEATHERS.find((w) => w.id === c.weather)?.name}. ${c.isNight ? 'Trời tối — cá hiếm dễ cắn hơn.' : ''} ${c.isRain ? 'Trời mưa — cá hiếm dễ cắn hơn.' : ''}`));
      const list = h('div', 'row');
      for (const cd of cands) {
        list.append(h('span', `pill ${cd.fish.rarity === 'thuong' ? '' : cd.fish.rarity === 'hiem' ? 'blue' : 'purple'}`, `${cd.fish.emoji} ${cd.fish.name}${cd.fish.nightOnly ? ' 🌙' : ''}${cd.fish.rainOnly ? ' 🌧️' : ''}`));
      }
      body.append(list, h('p', 'muted', 'Thả cần tốn 1 năng lượng. Khi cá cắn, giữ lực kéo đúng lúc để không tuột mất.'));
      const go = h('button', 'btn green');
      go.type = 'button';
      go.style.width = '100%';
      go.textContent = 'Thả cần câu! 🎣';
      go.addEventListener('click', () => {
        if (!g.spendEnergy(1)) return;
        this.sound.sfx('water');
        this.world.setPlayerAnimation('fish', true);
        this.runFishing(body, spot);
      });
      body.append(go);
    });
  }

  private runFishing(body: HTMLElement, spot: FishingSpot): void {
    const g = this.game;
    g.removeItem('mash', 0);
    body.innerHTML = '';
    const stage = h('div', 'mg-stage');
    stage.append(h('p', '', 'Đang thả cần... chờ cá cắn nhé 🎣'));
    body.append(stage);
    const c = g.clock();
    const delay = c.isRain ? 1100 + Math.random() * 1500 : 1500 + Math.random() * 2200;
    window.setTimeout(() => {
      if (!this.world.actionLocked) return;
      const fish = pickFish(spot, c.isNight, c.isRain);
      stage.innerHTML = '';
      stage.append(h('p', '', 'CÁ CẮN RỒI! 🐟 Giữ lực kéo thật khéo!'));
      const host = h('div');
      stage.append(host);
      void runTiming(host, {
        hint: 'Bấm GIỮ LỰC KÉO khi vạch cam nằm trong vùng xanh. Cần trúng 2/3 nhịp.',
        rounds: 3, need: 2, zoneSize: 30, speed: 88, buttonLabel: 'GIỮ LỰC KÉO!',
      }).then((hits) => {
        this.world.releaseAnimation();
        if (hits >= 2 && fish) {
          g.finishCatch(spot, fish.id);
          this.sound.sfx('catch');
          stage.innerHTML = '';
          stage.append(h('p', '', `Câu được ${fish.emoji} ${fish.name}${fish.rarity !== 'thuong' ? ' — cá hiếm! ✨' : ''}!`));
        } else {
          this.sound.sfx('bad');
          stage.innerHTML = '';
          stage.append(h('p', '', 'Tuột mất rồi! Cá bơi đi mất 😅 Thử lại nhé.'));
        }
        if (body.isConnected) this.refresh();
      });
    }, delay);
  }

  // ---------- trò theo nhịp (nhảy, cổ vũ, ca nhạc) ----------
  rhythm(title: string, emoji: string, hint: string, bpm: number, beats: number, cb: (r: RhythmResult) => string): void {
    this.open(title, emoji, (body) => {
      body.append(h('p', 'muted', hint));
      const host = h('div');
      body.append(host);
      void runRhythm(host, bpm, beats).then((r) => {
        if (!body.isConnected) {
          cb(r);
          return;
        }
        const result = h('div', 'mg-stage');
        result.append(h('p', '', cb(r)));
        const ok = h('button', 'btn green');
        ok.type = 'button';
        ok.style.width = '100%';
        ok.textContent = 'Tuyệt vời!';
        ok.addEventListener('click', () => this.back());
        result.append(ok);
        body.innerHTML = '';
        body.append(result);
      });
    }, { noClose: false });
  }

  // ---------- định tuyến tương tác ----------
  interact(inter: Interactable): void {
    this.gesture();
    this.sound.sfx('click');
    if (inter.kind === 'npc') {
      openNpc(this, String(inter.data?.resident ?? ''));
      return;
    }
    if (inter.kind === 'fishing') {
      const spot = inter.data?.spot as FishingSpot;
      this.startFishing(spot, inter.label);
      return;
    }
    handlePlace(this, inter);
  }
}

export { ZONES, pickFish };
