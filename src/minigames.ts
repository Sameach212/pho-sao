// Các trò chơi nhỏ dùng DOM, không cần thư viện ngoài.

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function button(label: string, cls = 'btn'): HTMLButtonElement {
  const b = el('button', cls, label);
  b.type = 'button';
  return b;
}

export interface TimingOpts {
  hint: string;
  rounds: number;
  need: number;
  zoneSize: number; // % bề ngang vùng xanh (10..60)
  speed: number; // % mỗi giây
  buttonLabel?: string;
}

/** Trò bấm đúng lúc: vạch cam chạy qua lại, bấm khi nằm trong vùng xanh. */
export function runTiming(host: HTMLElement, opts: TimingOpts): Promise<number> {
  return new Promise((resolve) => {
    host.innerHTML = '';
    const hint = el('p', 'muted', opts.hint);
    const status = el('div', 'row between');
    const roundLabel = el('b', '', `Vòng 1/${opts.rounds}`);
    const hitLabel = el('span', 'pill good', `Trúng: 0/${opts.need}`);
    status.append(roundLabel, hitLabel);
    const track = el('div', 'mg-track');
    const zone = el('div', 'mg-zone');
    const marker = el('div', 'mg-marker');
    track.append(zone, marker);
    const btn = button(opts.buttonLabel ?? 'DỪNG!');
    btn.style.width = '100%';
    btn.classList.add('green');
    const stage = el('div', 'mg-stage');
    stage.append(hint, status, track, btn);
    host.append(stage);

    let round = 0;
    let hits = 0;
    let pos = 0;
    let dir = 1;
    let zoneCenter = 50;
    let running = true;
    let last = performance.now();
    let raf = 0;

    const placeZone = () => {
      zoneCenter = 25 + Math.random() * 50;
      zone.style.left = `${zoneCenter - opts.zoneSize / 2}%`;
      zone.style.width = `${opts.zoneSize}%`;
    };
    const loop = (now: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pos += dir * opts.speed * dt;
      if (pos > 100) {
        pos = 100;
        dir = -1;
      }
      if (pos < 0) {
        pos = 0;
        dir = 1;
      }
      marker.style.left = `${pos}%`;
      raf = requestAnimationFrame(loop);
    };
    placeZone();
    raf = requestAnimationFrame(loop);

    btn.addEventListener('click', () => {
      const ok = Math.abs(pos - zoneCenter) <= opts.zoneSize / 2;
      if (ok) hits++;
      round++;
      if (round >= opts.rounds) {
        running = false;
        cancelAnimationFrame(raf);
        hitLabel.textContent = `Trúng: ${hits}/${opts.need}`;
        roundLabel.textContent = 'Kết thúc!';
        btn.disabled = true;
        btn.textContent = hits >= opts.need ? 'Thành công! 🎉' : 'Chưa đủ, lần sau nhé!';
        setTimeout(() => resolve(hits), 650);
        return;
      }
      roundLabel.textContent = `Vòng ${round + 1}/${opts.rounds}`;
      hitLabel.textContent = `Trúng: ${hits}/${opts.need}`;
      placeZone();
      pos = 0;
      dir = 1;
    });
  });
}

export interface RhythmResult {
  percent: number;
  hits: number;
  total: number;
  best: number;
}

/** Trò theo nhịp: các nốt rơi xuống vòng vàng, bấm đúng lúc. */
export function runRhythm(host: HTMLElement, bpm: number, beats = 12): Promise<RhythmResult> {
  return new Promise((resolve) => {
    host.innerHTML = '';
    const hint = el('p', 'muted', 'Bấm nút đúng lúc nốt vàng chạm vòng sáng. Càng đúng nhịp càng nhiều điểm!');
    const status = el('div', 'row between');
    const scoreLabel = el('b', '', 'Điểm: 0');
    const comboLabel = el('span', 'pill purple', 'Chuỗi: 0');
    status.append(scoreLabel, comboLabel);
    const lane = el('div', 'mg-lane');
    const target = el('div', 'mg-target');
    lane.append(target);
    const btn = button('THEO NHỊP! 🎵');
    btn.style.width = '100%';
    btn.classList.add('pink');
    const stage = el('div', 'mg-stage');
    stage.append(hint, status, lane, btn);
    host.append(stage);

    const interval = (60 / bpm) * 1000;
    const approach = 1200;
    const start = performance.now() + 700;
    const notes: { time: number; el: HTMLElement; judged: boolean }[] = [];
    for (let i = 0; i < beats; i++) {
      const n = el('div', 'mg-note');
      // cho đỡ nhàm: bỏ vài nhịp cố định
      if (i % 4 === 3) {
        n.style.background = 'linear-gradient(180deg,#8fd0ff,#3f8fe0)';
      }
      lane.append(n);
      notes.push({ time: start + i * interval + approach, el: n, judged: false });
    }
    let score = 0;
    let hits = 0;
    let combo = 0;
    let best = 0;
    let lastHitTime = 0;
    let running = true;
    let raf = 0;

    const loop = (now: number) => {
      if (!running) return;
      const H = lane.clientHeight || 150;
      for (const n of notes) {
        if (n.judged) continue;
        const remain = n.time - now;
        const y = (remain / approach) * H;
        if (y < -30) {
          n.judged = true;
          n.el.style.display = 'none';
          combo = 0;
          comboLabel.textContent = 'Chuỗi: 0';
          continue;
        }
        n.el.style.top = `${y}px`;
        n.el.style.left = '50%';
      }
      if (now > start + (beats - 1) * interval + approach + 900) {
        running = false;
        cancelAnimationFrame(raf);
        const total = notes.length;
        const percent = Math.round(Math.max(0, Math.min(100, (score / (total * 2)) * 100)));
        btn.disabled = true;
        btn.textContent = `Xong! ${percent}%`;
        setTimeout(() => resolve({ percent, hits, total, best }), 600);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const tap = () => {
      if (!running) return;
      const now = performance.now();
      target.classList.add('hit');
      setTimeout(() => target.classList.remove('hit'), 90);
      let bestNote: { time: number; el: HTMLElement; judged: boolean } | null = null;
      let bestDiff = Infinity;
      for (const n of notes) {
        if (n.judged) continue;
        const diff = Math.abs(n.time - now);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestNote = n;
        }
      }
      if (bestNote && bestDiff <= 190) {
        bestNote.judged = true;
        bestNote.el.style.display = 'none';
        const perfect = bestDiff <= 85;
        score += perfect ? 2 : 1;
        hits += 1;
        combo += 1;
        best = Math.max(best, combo);
        lastHitTime = now;
        scoreLabel.textContent = `Điểm: ${score}${perfect ? ' ✨' : ''}`;
        comboLabel.textContent = `Chuỗi: ${combo}`;
      } else if (now - lastHitTime > 120) {
        combo = 0;
        comboLabel.textContent = 'Chuỗi: 0';
      }
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      tap();
    });
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        tap();
      }
    };
    window.addEventListener('keydown', keyHandler);
    const cleanup = () => window.removeEventListener('keydown', keyHandler);
    const origResolve = resolve;
    void origResolve;
    // bỏ listener khi stage bị gỡ
    const observer = new MutationObserver(() => {
      if (!stage.isConnected) {
        cleanup();
        observer.disconnect();
      }
    });
    observer.observe(host, { childList: true });
  });
}

export interface RaceResult {
  survived: boolean;
  dodged: number;
  ms: number;
}

/** Trò né chướng ngại: kéo ngón tay để lái qua các vật cản đang lao tới. */
export function runLanes(host: HTMLElement, durationMs = 14000, hintText = 'Kéo ngón tay trong khung để lái xe né vật cản!'): Promise<RaceResult> {
  return new Promise((resolve) => {
    host.innerHTML = '';
    const hint = el('p', 'muted', hintText);
    const status = el('div', 'row between');
    const timeLabel = el('b', '', '0.0 giây');
    const dodgeLabel = el('span', 'pill good', 'Né được: 0');
    status.append(timeLabel, dodgeLabel);
    const area = el('div', 'mg-lanes');
    for (let i = 1; i < 3; i++) {
      const line = el('div', 'mg-lane-line');
      line.style.left = `${(i / 3) * 100}%`;
      area.append(line);
    }
    const player = el('div', 'mg-player');
    area.append(player);
    const stage = el('div', 'mg-stage');
    stage.append(hint, status, area);
    host.append(stage);

    const W = () => area.clientWidth || 320;
    const H = () => area.clientHeight || 190;
    let px = 0.5;
    let elapsed = 0;
    let dodged = 0;
    let last = performance.now();
    let spawnTimer = 0.35;
    let running = true;
    let raf = 0;
    const obstacles: { x: number; y: number; el: HTMLElement; passed: boolean }[] = [];

    const setPlayer = () => {
      player.style.left = `${px * 100}%`;
      player.style.top = `${H() - 36}px`;
    };
    setPlayer();

    const move = (clientX: number) => {
      const rect = area.getBoundingClientRect();
      px = Math.max(0.1, Math.min(0.9, (clientX - rect.left) / rect.width));
      setPlayer();
    };
    area.addEventListener('pointerdown', (e) => {
      area.setPointerCapture?.(e.pointerId);
      move(e.clientX);
    });
    area.addEventListener('pointermove', (e) => {
      if (e.buttons > 0 || e.pointerType === 'touch') move(e.clientX);
    });
    const keyH = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') {
        px = Math.max(0.1, px - 0.18);
        setPlayer();
      }
      if (e.key === 'ArrowRight' || e.key === 'd') {
        px = Math.min(0.9, px + 0.18);
        setPlayer();
      }
    };
    window.addEventListener('keydown', keyH);

    const finish = (survived: boolean) => {
      if (!running) return;
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', keyH);
      timeLabel.textContent = survived ? 'Về đích! 🏁' : 'Va rồi! 💥';
      dodgeLabel.textContent = `Né được: ${dodged}`;
      setTimeout(() => resolve({ survived, dodged, ms: elapsed }), 650);
    };

    const loop = (now: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt * 1000;
      timeLabel.textContent = `${(elapsed / 1000).toFixed(1)} / ${(durationMs / 1000).toFixed(0)} giây`;
      const speed = 0.36 + (elapsed / durationMs) * 0.3;
      spawnTimer -= dt;
      if (spawnTimer <= 0 && elapsed < durationMs - 500) {
        spawnTimer = 0.55 + Math.random() * 0.35;
        const lanes = [0.2, 0.5, 0.8];
        const x = lanes[Math.floor(Math.random() * 3)];
        const o = el('div', 'mg-obstacle');
        o.style.left = `${x * 100}%`;
        o.style.top = '-40px';
        area.append(o);
        obstacles.push({ x, y: -40, el: o, passed: false });
      }
      const h = H();
      const py = h - 36;
      for (const o of obstacles) {
        o.y += speed * h * dt;
        o.el.style.top = `${o.y}px`;
        if (!o.passed && o.y > py + 26) {
          o.passed = true;
          dodged++;
          dodgeLabel.textContent = `Né được: ${dodged}`;
        }
        if (Math.abs(o.y - py) < 34 && Math.abs(o.x - px) < 0.13) {
          o.el.style.background = '#ffd23c';
          finish(false);
          return;
        }
      }
      for (let i = obstacles.length - 1; i >= 0; i--) {
        if (obstacles[i].y > h + 50) {
          obstacles[i].el.remove();
          obstacles.splice(i, 1);
        }
      }
      if (elapsed >= durationMs) {
        finish(true);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  });
}

/** Cờ caro 3x3 với máy. */
export function runTicTacToe(host: HTMLElement): Promise<'win' | 'lose' | 'draw'> {
  return new Promise((resolve) => {
    host.innerHTML = '';
    const hint = el('p', 'muted', 'Bạn là ❌, máy là ⭕. Ai có 3 ô liền nhau thì thắng!');
    const grid = el('div', 'mg-cells');
    const cells: HTMLButtonElement[] = [];
    const board: ('' | 'X' | 'O')[] = ['', '', '', '', '', '', '', '', ''];
    let over = false;
    const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    const winner = (): '' | 'X' | 'O' | 'draw' => {
      for (const [a, b, c] of lines) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a] as 'X' | 'O';
      }
      return board.every((v) => v) ? 'draw' : '';
    };
    const render = () => {
      cells.forEach((c, i) => {
        c.textContent = board[i] === 'X' ? '❌' : board[i] === 'O' ? '⭕' : '';
      });
    };
    const finish = (r: 'win' | 'lose' | 'draw') => {
      over = true;
      hint.textContent = r === 'win' ? 'Bạn thắng! 🎉' : r === 'lose' ? 'Máy thắng rồi! 🤖' : 'Hòa! 🤝';
      setTimeout(() => resolve(r), 700);
    };
    const aiMove = () => {
      const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      if (empty.length === 0) return;
      const findLine = (mark: 'X' | 'O'): number => {
        for (const [a, b, c] of lines) {
          const vals = [board[a], board[b], board[c]];
          if (vals.filter((v) => v === mark).length === 2 && vals.includes('')) {
            return [a, b, c][vals.indexOf('')];
          }
        }
        return -1;
      };
      let pick = findLine('O');
      if (pick < 0) pick = findLine('X');
      if (pick < 0 && board[4] === '') pick = 4;
      if (pick < 0) {
        const corners = [0, 2, 6, 8].filter((i) => board[i] === '');
        if (corners.length > 0) pick = corners[Math.floor(Math.random() * corners.length)];
      }
      if (pick < 0) pick = empty[Math.floor(Math.random() * empty.length)];
      board[pick] = 'O';
    };
    for (let i = 0; i < 9; i++) {
      const c = el('button', 'mg-cell');
      c.type = 'button';
      c.addEventListener('click', () => {
        if (over || board[i]) return;
        board[i] = 'X';
        render();
        let w = winner();
        if (w) {
          finish(w === 'X' ? 'win' : w === 'O' ? 'lose' : 'draw');
          return;
        }
        aiMove();
        render();
        w = winner();
        if (w) finish(w === 'X' ? 'win' : w === 'O' ? 'lose' : 'draw');
      });
      cells.push(c);
      grid.append(c);
    }
    const stage = el('div', 'mg-stage');
    stage.append(hint, grid);
    host.append(stage);
  });
}

/** Bài đoán số: đoán lá sau lớn hơn hay nhỏ hơn. */
export function runHighLow(host: HTMLElement): Promise<{ won: boolean }> {
  return new Promise((resolve) => {
    host.innerHTML = '';
    const cardLabel = (n: number) => `${n} ${['🂡', '🂢', '🂣', '🂤', '🂥', '🂦', '🂧', '🂨', '🂩', '🂪', '🂫', '🂭', '🂮'][n - 1] ?? ''}`;
    const hint = el('p', 'muted', 'Rút một lá bài. Đoán lá tiếp theo lớn hơn hay nhỏ hơn (bằng nhau thì bạn thua).');
    const show = el('div', 'row', `Lá hiện tại: ${cardLabel(1)}`);
    show.style.fontSize = '22px';
    show.style.fontWeight = '900';
    show.style.justifyContent = 'center';
    show.style.margin = '10px 0';
    let current = 1 + Math.floor(Math.random() * 13);
    show.textContent = `Lá hiện tại: ${cardLabel(current)}`;
    const row = el('div', 'grid2');
    const higher = button('Lớn hơn ⬆️', 'btn green');
    const lower = button('Nhỏ hơn ⬇️', 'btn blue');
    row.append(higher, lower);
    const stage = el('div', 'mg-stage');
    stage.append(hint, show, row);
    host.append(stage);
    let done = false;
    const guess = (g: 'higher' | 'lower') => {
      if (done) return;
      done = true;
      const next = 1 + Math.floor(Math.random() * 13);
      const won = next !== current && ((g === 'higher' && next > current) || (g === 'lower' && next < current));
      show.textContent = `Lá tiếp theo: ${cardLabel(next)} — ${won ? 'Bạn đoán đúng! 🎉' : 'Sai rồi 😅'}`;
      higher.disabled = true;
      lower.disabled = true;
      setTimeout(() => resolve({ won }), 800);
    };
    higher.addEventListener('click', () => guess('higher'));
    lower.addEventListener('click', () => guess('lower'));
  });
}

export interface FootballResult {
  goals: number;
  shots: number;
  win: boolean;
}

/** Đá bóng 5 đấu 5 (rút gọn): 3 quả sút, chọn góc sút tránh thủ môn. */
export function runFootball(host: HTMLElement): Promise<FootballResult> {
  return new Promise((resolve) => {
    host.innerHTML = '';
    const hint = el('p', 'muted', 'Chạm vào sân để sút bóng về phía khung thành. Tránh thủ môn đang chạy qua lại! Cần 2/3 bàn để thắng.');
    const status = el('div', 'row between');
    const shotLabel = el('b', '', 'Lượt 1/3');
    const goalLabel = el('span', 'pill good', 'Bàn: 0');
    status.append(shotLabel, goalLabel);
    const pitch = el('div', 'mg-pitch');
    const goalEl = el('div', 'goal');
    goalEl.style.left = '0';
    const goalEl2 = el('div', 'goal');
    goalEl2.style.right = '0';
    const keeper = el('div', 'keeper');
    const ball = el('div', 'ball');
    pitch.append(goalEl, goalEl2, keeper, ball);
    const stage = el('div', 'mg-stage');
    stage.append(hint, status, pitch);
    host.append(stage);

    let shot = 0;
    let goals = 0;
    let keeperX = 0.5;
    let dir = 1;
    let phase: 'aim' | 'fly' | 'done' = 'aim';
    let ballFrom = { x: 0.5, y: 0.86 };
    let ballTo = { x: 0.5, y: 0.1 };
    let flyT = 0;
    let last = performance.now();
    let raf = 0;
    let shooterName = ['Bạn', 'Hùng Còi', 'Anh Khoa', 'Bạn', 'Tí Nị'][0];

    const placeKeeper = () => {
      keeper.style.left = `calc(${keeperX * 100}% - 16px)`;
    };
    const resetBall = () => {
      ballFrom = { x: 0.5, y: 0.86 };
      ball.style.left = '50%';
      ball.style.top = '86%';
    };
    resetBall();
    placeKeeper();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (phase === 'aim' || phase === 'fly') {
        keeperX += dir * 0.62 * dt;
        if (keeperX > 0.86) {
          keeperX = 0.86;
          dir = -1;
        }
        if (keeperX < 0.14) {
          keeperX = 0.14;
          dir = 1;
        }
        placeKeeper();
      }
      if (phase === 'fly') {
        flyT += dt / 0.42;
        const k = Math.min(1, flyT);
        const x = ballFrom.x + (ballTo.x - ballFrom.x) * k;
        const y = ballFrom.y + (ballTo.y - ballFrom.y) * k;
        ball.style.left = `${x * 100}%`;
        ball.style.top = `${y * 100}%`;
        const sc = 1 - k * 0.55;
        ball.style.transform = `scale(${sc})`;
        if (k >= 1) {
          const saved = Math.abs(ballTo.x - keeperX) < 0.13;
          if (!saved) goals++;
          shot++;
          goalLabel.textContent = `Bàn: ${goals}`;
          hint.textContent = saved ? 'Thủ môn cản phá! 🧤' : 'VÀO! ⚽🎉';
          phase = 'aim';
          ball.style.transform = 'scale(1)';
          if (shot >= 3) {
            phase = 'done';
            const win = goals >= 2;
            shotLabel.textContent = win ? 'Thắng rồi! 🏆' : 'Tiếp tục cố gắng nhé!';
            setTimeout(() => {
              cancelAnimationFrame(raf);
              resolve({ goals, shots: 3, win });
            }, 900);
          } else {
            shotLabel.textContent = `Lượt ${shot + 1}/3`;
            resetBall();
          }
        }
      }
      raf = requestAnimationFrame(loop);
    };
    pitch.addEventListener('pointerdown', (e) => {
      if (phase !== 'aim' || shot >= 3) return;
      const rect = pitch.getBoundingClientRect();
      const x = Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / rect.width));
      ballTo = { x, y: 0.12 };
      ballFrom = { x: 0.5, y: 0.86 };
      flyT = 0;
      phase = 'fly';
    });
    raf = requestAnimationFrame(loop);
    void shooterName;
  });
}

export { button, el };
