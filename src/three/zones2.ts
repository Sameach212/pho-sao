import * as THREE from 'three';
import {
  bench, bush, cone, cylinder, fenceLine, flowerClump, glowMat, goodsCrate, group, lampPost, makeCritter,
  makeHouse, makeIslandBase, makeStall, mat, mushroom, rbox, rock, seededRngLocal, sphere, treeGlow, treePine,
  treeRound, torus,
} from './zoneParts';
import { addFloaters, addSmoke, sway, ZoneBuilder, type ZoneBuild } from './zoneBuilder';

// ============================================================
// 6. KHU VUI CHƠI (80×80)
// ============================================================
export function buildAmuse(): ZoneBuild {
  const b = new ZoneBuilder();
  b.add(makeIslandBase(80, 80, '#7ad04f', '#b5794a'));
  const rng = seededRngLocal(66);

  // đường đi chính
  b.add(rbox(6, 0.08, 46, 0.4, '#efe2c4', { rough: 0.9 }), 0, 0.05, 4);
  b.add(rbox(52, 0.08, 4.5, 0.4, '#efe2c4', { rough: 0.9 }), 0, 0.05, 16);

  // ----- Đu quay -----
  const wheelRoot = group(-14, 0, -10);
  for (const sx of [-2.6, 2.6]) {
    for (const sz of [-2.2, 2.2]) {
      const leg = rbox(0.42, 11.6, 0.42, 0.14, '#8a7ad6', { rough: 0.5 });
      leg.position.set(sx, 5.6, sz * 0.82);
      leg.rotation.x = sz > 0 ? 0.2 : -0.2;
      wheelRoot.add(leg);
    }
  }
  const hub = cylinder(0.7, 0.7, 3.4, '#ffd23c', 18, { rough: 0.4, metal: 0.2 });
  hub.rotation.z = Math.PI / 2;
  hub.position.y = 11;
  wheelRoot.add(hub);
  const wheel = new THREE.Group();
  wheel.position.y = 11;
  wheelRoot.add(wheel);
  const R = 8.4;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.32, 10, 48), mat('#e8484f', { rough: 0.45 }));
  rim.castShadow = true;
  wheel.add(rim);
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(R - 1.0, 0.16, 8, 48), mat('#ffd23c', { rough: 0.45 }));
  wheel.add(rim2);
  const cabinColors = ['#3f8fe0', '#ff8f3c', '#8fe05e', '#ff6f9c', '#8a5ad6', '#3fc8d6', '#ffd23c', '#e84a4a', '#5cc766'];
  const cabins: THREE.Group[] = [];
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2;
    const spoke = cylinder(0.09, 0.09, R - 0.3, '#ffd23c', 6);
    spoke.position.set(Math.cos(a) * (R - 0.3) / 2, Math.sin(a) * (R - 0.3) / 2, 0);
    spoke.rotation.z = a - Math.PI / 2;
    wheel.add(spoke);
    const cab = new THREE.Group();
    cab.position.set(Math.cos(a) * (R + 1.0), Math.sin(a) * (R + 1.0), 0);
    const is13 = i === 12;
    const col = is13 ? '#ffd23c' : cabinColors[i % cabinColors.length];
    const roofC = sphere(0.95, col, 1, 0.55, 1, is13 ? { emissive: '#ffd23c', emissiveIntensity: 0.6 } : { rough: 0.5 });
    roofC.position.y = 0.7;
    cab.add(roofC);
    const body = rbox(1.45, 1.0, 1.3, 0.45, is13 ? '#fff1a8' : '#fff8ea', { rough: 0.6 });
    body.position.y = 0.05;
    cab.add(body);
    const win = sphere(0.34, '#8fd8f5', 1, 0.9, 0.5, { rough: 0.15 });
    win.position.set(0, 0.12, 0.62);
    cab.add(win);
    if (is13) {
      const star = sphere(0.24, '#fff7c2', 1, 1, 0.6, { emissive: '#ffe066', emissiveIntensity: 1.2 });
      star.position.set(0, 0.86, 0);
      cab.add(star);
    }
    wheel.add(cab);
    cabins.push(cab);
  }
  b.add(wheelRoot);
  b.collide(-14, -10, 3.2);
  b.update((t) => {
    wheel.rotation.z = t * 0.12;
    for (const c of cabins) c.rotation.z = -wheel.rotation.z;
  });
  b.interact('ferris', -14, 0.4, 6, 'ferris', 'Đu quay');

  // ----- Nhà ma -----
  const hh = makeHouse({ w: 7.6, d: 6, h: 3.1, wall: '#5b4a86', roof: '#33284f', door: '#2a2038', trim: '#9d8fd6' });
  b.add(hh, 20, 0, -16, 0);
  b.collide(20, -16, 4.8);
  for (const sx of [-1, 1]) {
    const w = rbox(1.1, 1.0, 0.12, 0.16, '#9dffb0', { emissive: '#6dff8a', emissiveIntensity: 0.9, rough: 0.3 });
    w.position.set(20 + sx * 2.2, 2.1, -13.02);
    b.add(w);
  }
  const ghost = new THREE.Group();
  ghost.add(sphere(0.5, '#ffffff', 1, 1.1, 1, { emissive: '#ffffff', emissiveIntensity: 0.35, transparent: true, opacity: 0.85, rough: 0.4 }));
  for (const sx of [-0.17, 0.17]) {
    const e = sphere(0.07, '#2b1a2e');
    e.position.set(sx, 0.08, 0.44);
    ghost.add(e);
  }
  const mouthG = sphere(0.09, '#2b1a2e', 1, 1.3, 0.5);
  mouthG.position.set(0, -0.14, 0.45);
  ghost.add(mouthG);
  b.add(ghost, 20, 5.6, -14.5);
  const ghost2 = ghost.clone();
  b.add(ghost2, 16.5, 4.4, -12.5);
  b.update((t) => {
    ghost.position.y = 5.9 + Math.sin(t * 1.6) * 0.4;
    ghost.position.x = 20 + Math.sin(t * 0.7) * 1.6;
    ghost2.position.y = 4.2 + Math.cos(t * 1.3) * 0.4;
    ghost2.position.x = 16.5 + Math.cos(t * 0.6) * 1.4;
    ghost2.rotation.y = Math.sin(t * 0.8) * 0.5;
  });
  b.add(fenceLine(15, -11.5, 17.4, -11.5, 1.2, '#6a5a8a'));
  b.add(fenceLine(22.6, -11.5, 25, -11.5, 1.2, '#6a5a8a'));
  b.interact('haunted', 20, -9.2, 3.2, 'haunted', 'Nhà ma');

  // ----- 5 sạp mini game -----
  const booths: [number, string, string, string, string][] = [
    [-30, '#e84a4a', '#fff4e2', 'wheel', 'Vòng quay may mắn'],
    [-22, '#3f8fe0', '#fff4e2', 'claw', 'Gắp thú bông'],
    [-14, '#8a5ad6', '#fff4e2', 'cards', 'Bài đoán số'],
    [-6, '#2fa39a', '#fff4e2', 'chess', 'Cờ caro'],
    [2, '#f29a2e', '#fff4e2', 'hide', 'Trốn tìm'],
  ];
  for (const [x, c1, c2, kind, label] of booths) {
    const st = makeStall(c1, c2, '#d9a066', () => [goodsCrate([c1, '#ffe066', '#ff6f9c'], 0, 1.18, 0.05, rng)]);
    b.add(st, x, 0, 16, 0);
    b.collide(x, 16, 2.1);
    const sign = rbox(2.4, 0.7, 0.16, 0.14, '#fff7e6');
    sign.position.set(x, 3.7, 16.2);
    b.add(sign);
    b.add(rbox(2.0, 0.22, 0.18, 0.08, c1), x, 3.7, 16.3);
    b.interact(kind, x, 19.4, 2.4, kind, label);
  }

  // ----- đường đua xe -----
  const track = group(26, 0, 2);
  track.add(rbox(16, 0.1, 10, 5, '#6f6f7c', { rough: 0.9 }).translateY(0.06) as THREE.Object3D);
  track.add(rbox(11, 0.12, 5.2, 2.4, '#6fca4f', { rough: 0.9 }).translateY(0.08) as THREE.Object3D);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const dash = rbox(0.9, 0.05, 0.2, 0.08, '#ffe066');
    dash.position.set(Math.cos(a) * 6.9, 0.13, Math.sin(a) * 3.8);
    dash.rotation.y = -a;
    track.add(dash);
  }
  const karts: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const k = group(0, 0.25, 0);
    const body = rbox(1.2, 0.5, 1.9, 0.22, ['#e84a4a', '#3f8fe0', '#ffd23c'][i], { rough: 0.45 });
    k.add(body);
    const seat = sphere(0.34, '#3a3346', 1, 0.9, 1);
    seat.position.set(0, 0.34, -0.15);
    k.add(seat);
    for (const [sx, sz] of [[-0.62, 0.6], [0.62, 0.6], [-0.62, -0.6], [0.62, -0.6]]) {
      const wheelM = cylinder(0.24, 0.24, 0.2, '#2b2630', 12);
      wheelM.rotation.z = Math.PI / 2;
      wheelM.position.set(sx, -0.05, sz);
      k.add(wheelM);
    }
    track.add(k);
    karts.push(k);
  }
  b.add(track);
  b.update((t) => {
    karts.forEach((k, i) => {
      const a = t * (0.55 + i * 0.07) + i * 2.1;
      k.position.set(Math.cos(a) * 6.9, 0.25, Math.sin(a) * 3.8);
      k.rotation.y = -a;
    });
  });
  b.interact('carrace', 26, 9.2, 3, 'carrace', 'Đua xe');

  // ----- vượt chướng ngại -----
  const obG = group(26, 0, -10);
  for (let i = 0; i < 4; i++) {
    const h = rbox(3.2, 0.2, 0.2, 0.08, i % 2 ? '#3f8fe0' : '#e84a4a');
    h.position.set(0, 0.8 + i * 0.1, 2 - i * 1.6);
    obG.add(h);
    for (const sx of [-1.5, 1.5]) obG.add(cylinder(0.07, 0.07, 1.6, '#f5efe2', 8).translateX(sx).translateY(0.8).translateZ(2 - i * 1.6) as THREE.Object3D);
  }
  b.add(obG);
  b.interact('obstacle', 26, -4.4, 2.8, 'obstacle', 'Vượt chướng ngại');

  // ----- đua xe thú -----
  const penG = group(4, 0, -8);
  penG.add(fenceLine(-5, -3.4, 5, -3.4, 1.6, '#ffe066'));
  penG.add(fenceLine(-5, 3.4, 5, 3.4, 1.6, '#ffe066'));
  penG.add(fenceLine(-5, -3.4, -5, 3.4, 1.6, '#ffe066'));
  penG.add(fenceLine(5, -3.4, 5, 3.4, 1.6, '#ffe066'));
  b.add(penG);
  const racers: { c: ReturnType<typeof makeCritter>; r: number; s: number; ph: number; off: number }[] = [];
  for (const [kind, r, s, ph, off] of [['heo', 3.6, 0.8, 0, 0], ['ga', 4.0, 0.9, 2, 0.3], ['vit', 3.3, 0.75, 4, -0.25]] as [string, number, number, number, number][]) {
    const c = makeCritter(kind);
    b.add(c.group, 4, 0, -8);
    c.group.scale.setScalar(0.75);
    racers.push({ c, r, s, ph, off });
  }
  b.update((t, dt) => {
    for (const rc of racers) {
      const a = t * rc.s * 0.5 + rc.ph;
      rc.c.group.position.set(4 + Math.cos(a) * rc.r * 1.25, 0, -8 + Math.sin(a) * rc.r * 0.6 + rc.off);
      rc.c.group.rotation.y = -a;
      rc.c.update(t * 2 + rc.ph, dt);
    }
  });
  b.interact('beastrace', 4, -3.2, 2.8, 'beastrace', 'Đua xe thú');

  // quầy vé + bóng bay + đèn
  const ticket = group(0, 0, 25);
  ticket.add(rbox(2.8, 2.4, 2.2, 0.3, '#fff4e2').translateY(1.2) as THREE.Object3D);
  const tRoof = cone(2.4, 1.3, '#e84a4a', 6);
  tRoof.position.y = 3.05;
  ticket.add(tRoof);
  const tWin = rbox(1.4, 0.8, 0.14, 0.14, '#8fd8f5', { rough: 0.2 });
  tWin.position.set(0, 1.5, 1.1);
  ticket.add(tWin);
  b.add(ticket);
  b.collide(0, 25, 1.9);

  const balloons: { m: THREE.Mesh; ph: number; x: number; z: number; y: number }[] = [];
  const bColors = ['#ff6f9c', '#ffd23c', '#3fc8d6', '#8a5ad6', '#8fe05e', '#ff8f3c'];
  for (const [cx, cz] of [[6, 26], [-6, 26], [-22, -1], [10, -8], [32, 20]]) {
    for (let i = 0; i < 4; i++) {
      const col = bColors[Math.floor(rng() * bColors.length)];
      const m = sphere(0.42, col, 1, 1.15, 1, { rough: 0.35 });
      const x = cx + (rng() - 0.5) * 1.6;
      const z = cz + (rng() - 0.5) * 1.6;
      const y = 3.2 + rng() * 2.2;
      b.add(m, x, y, z);
      const string = cylinder(0.015, 0.015, y, '#ffffff', 4);
      string.position.set(x, y / 2, z);
      b.add(string);
      balloons.push({ m, ph: rng() * 6, x, z, y });
    }
  }
  b.update((t) => {
    for (const bl of balloons) {
      bl.m.position.y = bl.y + Math.sin(t * 1.2 + bl.ph) * 0.35;
      bl.m.position.x = bl.x + Math.sin(t * 0.6 + bl.ph) * 0.25;
    }
  });

  for (const [x, z, c] of [[-6, 8, '#ff6f9c'], [6, 8, '#3fc8d6'], [-6, -2, '#ffd23c'], [14, 12, '#8fe05e'], [-26, 8, '#8a5ad6'], [-34, 8, '#ff8f3c'], [10, 24, '#ff6f9c']] as [number, number, string][]) {
    b.add(lampPost(c, 3.2), x, 0, z);
    b.collide(x, z, 0.35);
  }
  for (const [x, z, c] of [[-22, 8, '#46b357'], [14, 22, '#5cc766'], [-8, -18, '#3a9d4a'], [-30, -4, '#46b357'], [36, -14, '#5cc766']] as [number, number, string][]) {
    const t = treeRound(0.95, c);
    b.add(t, x, 0, z, rng() * 6);
    b.collide(x, z, 0.8);
  }
  for (const [x, z] of [[-16, 24], [-10, 30], [12, 30], [34, 24]]) b.add(flowerClump(['#ff8fb3', '#ffe066', '#ffffff', '#c9a8ff'], 7, rng), x, 0, z);

  // trạm xe buýt
  const busG = group(0, 0, 34);
  busG.add(cylinder(0.08, 0.09, 2.9, '#4a6fb5', 8).translateY(1.45) as THREE.Object3D);
  const sign = rbox(1.3, 0.9, 0.14, 0.12, '#3f8fe0');
  sign.position.set(0, 2.9, 0);
  busG.add(sign);
  const sb = bench('#c98a4a');
  sb.position.set(1.5, 0, 0);
  busG.add(sb);
  b.add(busG);
  b.collide(0, 34, 1.2);
  b.interact('bus', 0, 31.5, 3, 'bus', 'Trạm xe buýt');

  addFloaters(b, { count: 14, colors: ['#ffe066', '#ff8fb3', '#8fd0ff', '#8fe05e'], area: { x: 0, z: 8, w: 70, d: 44 }, yMin: 3, yMax: 9, size: 0.14, drift: 1.5 });

  for (const [x, z] of [[-4, 22], [8, 21], [-20, 4], [14, -2], [30, 20], [-28, 22], [-10, 12], [12, 12]]) b.spot(x, z);
  return b.build({ x: 5.5, z: 21.5 }, { minX: -38, maxX: 38, minZ: -38, maxZ: 38 });
}

// ============================================================
// 7. QUÁN CÀ PHÊ & SÀN NHẢY (40×40, có vào trong nhà)
// ============================================================
export function buildCafe(): ZoneBuild {
  const b = new ZoneBuilder();
  b.add(makeIslandBase(40, 40, '#6a5b86', '#4a3f66'));
  const rng = seededRngLocal(77);

  // sàn nhảy ca-rô
  const floorColors = ['#ff7fb8', '#3fc8e8', '#ffd23c', '#8a5ad6', '#8fe05e', '#ff8f3c'];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 7; c++) {
      const tile = rbox(1.5, 0.14, 1.5, 0.14, floorColors[(r * 2 + c + (r % 2)) % floorColors.length], { rough: 0.5 });
      b.add(tile, 5 + c * 1.56, 0.1 + (r + c) * 0.001, -1.5 + r * 1.56);
    }
  }

  // quán cà phê có ly cà phê khổng lồ trên mái
  const cafe = makeHouse({ w: 8.4, d: 6.6, h: 3.3, wall: '#c98a4a', roof: '#8a5a34', door: '#6b4226', trim: '#ffe9c4' });
  b.add(cafe, -8, 0, -6.5, 0);
  b.collide(-8, -6.5, 5.3);
  const cupG = group(-8, 0, -6.8);
  const saucer = cylinder(2.1, 2.2, 0.22, '#fff8ee', 24, { rough: 0.45 });
  saucer.position.y = 4.9;
  cupG.add(saucer);
  const cup = cylinder(1.45, 1.05, 1.7, '#fff8ee', 24, { rough: 0.45 });
  cup.position.y = 5.85;
  cupG.add(cup);
  const coffee = cylinder(1.3, 1.3, 0.1, '#6b4226', 24, { rough: 0.4 });
  coffee.position.y = 6.66;
  cupG.add(coffee);
  const foam = sphere(0.5, '#f2d7b0', 1, 0.35, 1, { rough: 0.6 });
  foam.position.set(0.3, 6.72, 0.1);
  cupG.add(foam);
  const handle = torus(0.62, 0.17, '#fff8ee', Math.PI * 1.2, { rough: 0.45 });
  handle.position.set(1.5, 5.85, 0);
  handle.rotation.z = -Math.PI * 0.6;
  cupG.add(handle);
  b.add(cupG);
  const steam: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const s = sphere(0.32, '#ffffff', 1, 1, 1, { transparent: true, opacity: 0.55, rough: 1 });
    b.add(s, -8 + (i - 1) * 0.4, 7.3, -6.8);
    steam.push(s);
  }
  b.update((t) => {
    steam.forEach((s, i) => {
      const k = (t * 0.3 + i / 3) % 1;
      s.position.y = 7.2 + k * 1.8;
      s.position.x = -8 + Math.sin(t + i) * 0.3;
      s.scale.setScalar(0.6 + k);
      (s.material as THREE.MeshStandardMaterial).opacity = 0.55 * (1 - k);
    });
  });
  b.interact('cafe', -8, -0.6, 3.2, 'cafe', 'Quán cà phê cô Mận');

  // DJ booth + loa + cầu disco
  const dj = group(8, 0, -6.5);
  dj.add(rbox(4.6, 1.2, 1.4, 0.25, '#3a2f5e').translateY(0.6) as THREE.Object3D);
  dj.add(rbox(2.4, 0.2, 1.0, 0.08, '#ff6fb5', { emissive: '#ff6fb5', emissiveIntensity: 0.5 }).translateY(1.28) as THREE.Object3D);
  for (const sx of [-1.2, 1.2]) {
    const platter = cylinder(0.42, 0.42, 0.1, '#1f1a2e', 18);
    platter.position.set(sx, 1.42, 0.05);
    dj.add(platter);
  }
  b.add(dj);
  b.collide(8, -6.5, 2.4);
  const speakers: THREE.Mesh[] = [];
  const speakerGlow: THREE.Mesh[] = [];
  for (const x of [2.2, 13.8]) {
    const sp = group(x, 0, -6.5);
    sp.add(rbox(1.5, 3.0, 1.3, 0.25, '#241f36').translateY(1.5) as THREE.Object3D);
    for (const y of [1.1, 2.1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42 - (y > 1.5 ? 0.08 : 0), 0.12, 8, 20), glowMat(x < 8 ? '#ff6fb5' : '#3fc8e8', 1));
      ring.position.set(0, y, 0.68);
      sp.add(ring);
      speakerGlow.push(ring);
    }
    b.add(sp);
    b.collide(x, -6.5, 1.1);
    speakers.push(...[]);
  }
  void speakers;
  // khung + cầu disco
  for (const x of [3.6, 12.4]) {
    b.add(cylinder(0.14, 0.16, 8.2, '#3a2f5e', 10), x, 4.1, 4.5);
    b.collide(x, 4.5, 0.35);
  }
  b.add(rbox(9.6, 0.3, 0.3, 0.12, '#3a2f5e'), 8, 8.2, 4.5);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.0, 20, 14), glowMat('#ffffff', 0.9));
  ball.position.set(8, 6.9, 4.5);
  b.add(ball);
  const ballColors = ['#ff6fb5', '#3fc8e8', '#ffd23c', '#8fe05e', '#c9a8ff'];
  b.update((t) => {
    ball.rotation.y = t * 0.8;
    ball.rotation.x = t * 0.4;
    const c = ballColors[Math.floor(t * 2) % ballColors.length];
    (ball.material as THREE.MeshStandardMaterial).color.set(c);
    (ball.material as THREE.MeshStandardMaterial).emissive.set(c);
    speakerGlow.forEach((r, i) => {
      (r.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6 + 0.6 * Math.abs(Math.sin(t * 4 + i));
    });
  });
  // vòng neon
  for (const [x, z, c] of [[-17.5, -12, '#ff6fb5'], [17.5, -11, '#3fc8e8'], [-17.5, 14, '#ffd23c']] as [number, number, string][]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.16, 10, 30), glowMat(c, 1.1));
    ring.position.set(x, 4.6, z);
    ring.rotation.y = Math.PI / 2;
    b.add(ring);
    const pole = cylinder(0.08, 0.1, 4.6, '#2b2440', 8);
    pole.position.set(x, 2.3, z);
    b.add(pole);
  }
  b.interact('dance', 8, 7.8, 4.2, 'dance', 'Sàn nhảy');

  // rèm nhung → phòng nhạc ẩn
  const curtain = group(-17.6, 0, 4.5);
  for (let i = 0; i < 4; i++) {
    const fold = capsuleC(-0.95 + i * 0.62, 1.8, 3.6, 0.26, '#7a3fa8');
    curtain.add(fold);
  }
  const cRod = cylinder(0.07, 0.07, 3.4, '#ffd23c', 8);
  cRod.rotation.x = Math.PI / 2;
  cRod.position.set(0, 3.68, 0);
  curtain.add(cRod);
  b.add(curtain, 0, 0, 0);
  b.collide(-17.6, 4.5, 1.2);
  b.interact('musicroom', -15.4, 4.5, 2.4, 'musicroom', 'Rèm nhung');

  // bàn + dù che
  for (const [x, z, c] of [[-14, 11, '#ff6fb5'], [-4, 12, '#ffd23c'], [16, 12, '#3fc8e8']] as [number, number, string][]) {
    const tb = group(x, 0, z);
    const top = cylinder(0.95, 0.95, 0.14, '#fff4e2', 20);
    top.position.y = 1.05;
    tb.add(top);
    tb.add(cylinder(0.1, 0.16, 1.0, '#3a2f5e', 10).translateY(0.5) as THREE.Object3D);
    tb.add(cylinder(0.05, 0.05, 2.6, '#fff4e2', 8).translateY(2.2) as THREE.Object3D);
    const um = cone(1.75, 0.75, c, 18);
    um.position.y = 3.45;
    tb.add(um);
    b.add(tb);
    b.collide(x, z, 0.95);
  }
  // chậu cây trang trí
  for (const [x, z] of [[-17, -2], [17.5, -2], [17.5, 15], [-17, 16]]) {
    const pot = cylinder(0.55, 0.42, 0.8, '#c96a8a', 14);
    pot.position.set(x, 0.4, z);
    b.add(pot);
    b.add(bush('#46b357', 0.8), x, 0.7, z);
    b.collide(x, z, 0.6);
  }
  // trạm xe buýt
  const busG = group(0, 0, 18.6);
  busG.add(cylinder(0.08, 0.09, 2.9, '#4a6fb5', 8).translateY(1.45) as THREE.Object3D);
  const sign = rbox(1.3, 0.9, 0.14, 0.12, '#3f8fe0');
  sign.position.set(0, 2.9, 0);
  busG.add(sign);
  b.add(busG);
  b.collide(0, 18.6, 1.0);
  b.interact('bus', 0, 16.6, 2.8, 'bus', 'Trạm xe buýt');

  addFloaters(b, { count: 16, colors: ['#ff6fb5', '#3fc8e8', '#ffd23c'], area: { x: 0, z: 2, w: 34, d: 30 }, yMin: 2.5, yMax: 7.5, size: 0.1, drift: 1.4 });

  for (const [x, z] of [[-4, 2], [10, 9.5], [3, 7], [12, -1], [-12, 2], [15, 6]]) b.spot(x, z);
  return b.build({ x: 0, z: 14.5 }, { minX: -18.5, maxX: 18.5, minZ: -17.5, maxZ: 17.5 });
}

// helper cục bộ: nếp gấp rèm
function capsuleC(x: number, y: number, len: number, r: number, color: string): THREE.Mesh {
  const geo = new THREE.CapsuleGeometry(r, len, 6, 12);
  const m = new THREE.Mesh(geo, mat(color, { rough: 0.8 }));
  m.position.set(x, y, 0);
  m.castShadow = true;
  return m;
}

// ============================================================
// 8. SÂN VẬN ĐỘNG (70×60)
// ============================================================
export function buildStadium(): ZoneBuild {
  const b = new ZoneBuilder();
  b.add(makeIslandBase(70, 60, '#dcd6cc', '#b5794a'));
  const rng = seededRngLocal(88);

  // sân bóng 40×25 tại (0,-2)
  b.add(rbox(41.5, 0.12, 26.5, 0.5, '#f2f2f2'), 0, 0.05, -2);
  for (let i = 0; i < 8; i++) {
    b.add(rbox(40 / 8, 0.14, 25, 0.06, i % 2 ? '#5cc24a' : '#52b342', { rough: 0.9 }), -20 + 2.5 + i * 5, 0.09, -2);
  }
  // vạch kẻ
  const lineY = 0.18;
  b.add(rbox(40, 0.04, 0.24, 0.08, '#ffffff'), 0, lineY, -14.5);
  b.add(rbox(40, 0.04, 0.24, 0.08, '#ffffff'), 0, lineY, 10.5);
  b.add(rbox(0.24, 0.04, 25, 0.08, '#ffffff'), -20, lineY, -2);
  b.add(rbox(0.24, 0.04, 25, 0.08, '#ffffff'), 20, lineY, -2);
  b.add(rbox(0.24, 0.04, 25, 0.08, '#ffffff'), 0, lineY, -2);
  const centerCircle = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.12, 6, 36), mat('#ffffff'));
  centerCircle.rotation.x = Math.PI / 2;
  centerCircle.scale.set(1, 1, 1);
  centerCircle.position.set(0, lineY, -2);
  centerCircle.scale.set(1, 1.25, 1);
  b.add(centerCircle);
  for (const sx of [-1, 1]) {
    b.add(rbox(6, 0.04, 0.2, 0.08, '#ffffff'), sx * 17, lineY, -6.5);
    b.add(rbox(6, 0.04, 0.2, 0.08, '#ffffff'), sx * 17, lineY, 2.5);
    b.add(rbox(0.2, 0.04, 9, 0.08, '#ffffff'), sx * 14, lineY, -2);
  }
  // cầu môn
  for (const sx of [-1, 1]) {
    const gx = sx * 20.2;
    for (const sz of [-3.4, 3.4]) {
      const post = cylinder(0.13, 0.13, 2.6, '#ffffff', 10);
      post.position.set(gx, 1.3, -2 + sz);
      b.add(post);
    }
    const bar = cylinder(0.13, 0.13, 7.2, '#ffffff', 10);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(gx, 2.6, -2);
    b.add(bar);
    const net = rbox(0.08, 2.4, 6.8, 0.06, '#ffffff', { transparent: true, opacity: 0.25, rough: 0.9 });
    net.position.set(gx + sx * 0.9, 1.25, -2);
    b.add(net);
    const netTop = rbox(1.8, 0.08, 6.8, 0.06, '#ffffff', { transparent: true, opacity: 0.25, rough: 0.9 });
    netTop.position.set(gx + sx * 0.45, 2.5, -2);
    netTop.rotation.z = sx * 0.45;
    b.add(netTop);
  }
  // quả bóng
  const ballG = sphere(0.45, '#ffffff', 1, 1, 1, { rough: 0.5 });
  for (let i = 0; i < 5; i++) {
    const spot = sphere(0.16, '#2b2b33', 1, 1, 0.5);
    const a = (i / 5) * Math.PI * 2;
    spot.position.set(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.3);
    ballG.add(spot);
  }
  b.add(ballG, 6, 0.55, -2);
  b.update((t) => {
    ballG.position.x = 6 + Math.sin(t * 0.8) * 5;
    ballG.position.z = -2 + Math.cos(t * 0.6) * 3;
    ballG.rotation.y = t * 2;
  });
  b.interact('football', 0, 5.5, 5, 'football', 'Đá bóng 5 đấu 5');

  // khán đài (bắc) với khán giả nhiều màu
  const crowdColors = ['#ff6f9c', '#ffd23c', '#3fc8e8', '#8a5ad6', '#8fe05e', '#ff8f3c', '#ff5f5f', '#5c8fe8', '#f2f2f2', '#c9a8ff'];
  for (let step = 0; step < 4; step++) {
    const row = rbox(46, 0.7, 1.5, 0.2, step % 2 ? '#8a5ad6' : '#7a4fc6', { rough: 0.7 });
    b.add(row, 0, 0.35 + step * 0.62, -20.6 - step * 1.45);
    for (let i = 0; i < 27; i++) {
      const c = sphere(0.42, crowdColors[Math.floor(rng() * crowdColors.length)], 1, 1.12, 1, { rough: 0.5 });
      b.add(c, -22 + i * 1.68 + (rng() - 0.5) * 0.3, 1.25 + step * 0.62, -20.6 - step * 1.45);
    }
  }
  b.collide(-14, -23, 5.5);
  b.collide(0, -23, 5.5);
  b.collide(14, -23, 5.5);
  // khán giả nhảy theo nhịp
  b.update((t) => {
    // nhẹ nhàng: không xoay từng người để giữ khung hình mượt
    void t;
  });
  b.interact('cheer', -10, -16.5, 3.4, 'cheer', 'Thi cổ vũ');

  // sân khấu
  const stage = group(26, 0, -8);
  stage.add(rbox(7.4, 0.9, 5.6, 0.25, '#7a4fc6').translateY(0.45) as THREE.Object3D);
  stage.add(rbox(7.0, 0.2, 5.2, 0.15, '#9d6fe8').translateY(0.98) as THREE.Object3D);
  for (const sx of [-2.9, 2.9]) {
    const sp = rbox(1.3, 2.6, 1.2, 0.22, '#241f36');
    sp.position.set(sx, 2.2, -1.8);
    stage.add(sp);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.1, 8, 20), glowMat('#ff6fb5', 1));
    ring.position.set(sx, 2.2, -1.15);
    stage.add(ring);
  }
  const mic = cylinder(0.04, 0.05, 1.7, '#e8e8f0', 8);
  mic.position.set(0, 1.9, 0.6);
  stage.add(mic);
  const micTop = sphere(0.16, '#3a3346', 1, 1.2, 1);
  micTop.position.set(0, 2.8, 0.6);
  stage.add(micTop);
  b.add(stage);
  b.collide(26, -8, 4.0);
  b.interact('stage', 26, -2.8, 3.4, 'stage', 'Sân khấu ca nhạc');

  // tủ đồ (bí mật cúp huyền thoại)
  const locker = group(-27, 0, 9);
  locker.add(rbox(2.6, 2.8, 1.8, 0.2, '#8fb4d9').translateY(1.4) as THREE.Object3D);
  const lDoor = rbox(1.0, 2.0, 0.12, 0.12, '#5c8fe8');
  lDoor.position.set(0, 1.3, 0.92);
  locker.add(lDoor);
  const lRoof = rbox(3.0, 0.22, 2.2, 0.1, '#3f6fb5');
  lRoof.position.y = 2.9;
  locker.add(lRoof);
  const star = sphere(0.25, '#ffd23c', 1, 1, 0.6, { emissive: '#ffd23c', emissiveIntensity: 0.8 });
  star.position.set(0, 2.3, 0.98);
  locker.add(star);
  b.add(locker);
  b.collide(-27, 9, 1.9);
  b.interact('locker', -27, 11.6, 2.8, 'locker', 'Tủ đồ phòng thay đồ');

  // quầy thi câu cá lễ hội
  const fc = group(12, 0, 15);
  fc.add(rbox(4.2, 1.0, 1.5, 0.2, '#c98a4a').translateY(0.5) as THREE.Object3D);
  fc.add(rbox(4.4, 0.16, 1.7, 0.1, '#f0c48a').translateY(1.06) as THREE.Object3D);
  for (const sx of [-1.6, 1.6]) fc.add(cylinder(0.07, 0.08, 2.8, '#fff4e2', 8).translateX(sx).translateY(1.5).translateZ(-0.5) as THREE.Object3D);
  const fcSign = rbox(4.2, 0.8, 0.14, 0.14, '#3fc8e8');
  fcSign.position.set(0, 3.0, -0.5);
  fc.add(fcSign);
  const barrel = cylinder(0.55, 0.5, 1.0, '#3f7fd6', 16);
  barrel.position.set(-1.3, 1.6, 0.2);
  fc.add(barrel);
  b.add(fc);
  b.collide(12, 15, 2.3);
  b.interact('fishcontest', 12, 17.4, 2.8, 'fishcontest', 'Thi câu cá lễ hội');

  // đèn pha + cờ
  for (const [x, z] of [[-33, -18], [33, -18], [-33, 15], [33, 15]]) {
    b.add(cylinder(0.22, 0.32, 10, '#5a5a68', 10), x, 5, z);
    const lamp = rbox(2.4, 1.1, 0.5, 0.15, '#fff6c2', { emissive: '#fff0a0', emissiveIntensity: 0.9 });
    lamp.position.set(x + (x < 0 ? 0.9 : -0.9), 10.3, z + (z < 0 ? 0.5 : -0.5));
    lamp.rotation.y = x < 0 ? 0.5 : -0.5;
    b.add(lamp);
    b.collide(x, z, 0.6);
  }
  for (const [x, z, c] of [[-34, 0, '#e84a4a'], [34, 0, '#ffd23c'], [0, 23.5, '#3f8fe0']] as [number, number, string][]) {
    b.add(cylinder(0.08, 0.09, 5, '#d9d9e0', 8), x, 2.5, z);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.6 }));
    flag.position.set(x + 1.3, 4.4, z);
    b.add(flag);
    b.collide(x, z, 0.35);
  }
  // trạm xe buýt
  const busG = group(0, 0, 27);
  busG.add(cylinder(0.08, 0.09, 2.9, '#4a6fb5', 8).translateY(1.45) as THREE.Object3D);
  const sign = rbox(1.3, 0.9, 0.14, 0.12, '#3f8fe0');
  sign.position.set(0, 2.9, 0);
  busG.add(sign);
  const sb = bench('#c98a4a');
  sb.position.set(1.5, 0, 0);
  busG.add(sb);
  b.add(busG);
  b.collide(0, 27, 1.2);
  b.interact('bus', 0, 24.8, 3, 'bus', 'Trạm xe buýt');

  // tấm bảng thành tích
  b.add(rbox(3.2, 1.8, 0.2, 0.2, '#fff6e6'), -34, 2.6, -10);
  b.add(cylinder(0.12, 0.14, 3.4, '#5a5a68', 8), -34, 1.7, -10.15);
  b.collide(-34, -10, 0.6);

  addFloaters(b, { count: 16, colors: ['#ffd23c', '#ff6f9c', '#3fc8e8', '#8fe05e', '#ffffff'], area: { x: 0, z: 0, w: 64, d: 50 }, yMin: 2, yMax: 9, size: 0.15, drift: 2 });

  for (const [x, z] of [[-10, 8], [8, 8], [14, -11], [-14, 3], [22, 5], [-24, 5], [4, 16], [-6, 18]]) b.spot(x, z);
  return b.build({ x: 0, z: 16 }, { minX: -33, maxX: 33, minZ: -27, maxZ: 27 });
}

// ============================================================
// 9. RỪNG & MỎ ĐÁ (120×120)
// ============================================================
export function buildForest(): ZoneBuild {
  const b = new ZoneBuilder();
  b.add(makeIslandBase(120, 120, '#4fae5a', '#8a6a4a'));
  const rng = seededRngLocal(99);

  // đường mòn
  b.add(rbox(4, 0.07, 66, 0.6, '#9c7a52', { rough: 0.95 }), 0, 0.05, 14);
  b.add(rbox(40, 0.07, 3.6, 0.6, '#9c7a52', { rough: 0.95 }), 2, 0.05, -14);

  // ----- cửa hang / mỏ -----
  const cave = group(22, 0, -32);
  for (const [x, y, z, r, c] of [
    [0, 2.2, -1, 7.2, '#8e97a3'], [-8.5, 1.6, 0.5, 5.2, '#7f8895'], [8.8, 1.8, 0.2, 5.6, '#98a1ad'],
    [-1, 7.2, -2.2, 4.6, '#a3acb8'], [4.6, 5.2, 1.2, 3.2, '#868f9c'], [-4.6, 4.6, 1.8, 2.8, '#95a0ac'],
  ] as [number, number, number, number, string][]) {
    const rk = sphere(r, c, 1.1, 0.95, 0.9, { rough: 0.95 });
    rk.position.set(x, y, z);
    cave.add(rk);
  }
  const opening = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 1.2, 20, 1, false, 0, Math.PI), mat('#15121c', { rough: 1 }));
  opening.rotation.x = Math.PI / 2;
  opening.rotation.z = Math.PI;
  opening.position.set(0, 2.35, 4.6);
  opening.scale.set(1.15, 1, 1.15);
  cave.add(opening);
  const back = sphere(2.4, '#15121c', 1, 1, 0.2, { rough: 1 });
  back.position.set(0, 2.3, 5.2);
  cave.add(back);
  for (const sx of [-2.5, 2.5]) {
    const beam = rbox(0.5, 4.8, 0.5, 0.12, '#8a5a34');
    beam.position.set(sx, 2.4, 6.0);
    cave.add(beam);
  }
  const lintel = rbox(6.2, 0.55, 0.55, 0.14, '#8a5a34');
  lintel.position.set(0, 4.9, 6.0);
  cave.add(lintel);
  for (let i = 0; i < 5; i++) {
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), glowMat('#ffb347', 1.1));
    lantern.position.set(-2.2 + i * 1.1, 5.6 + (i % 2 ? 0 : 0.18), 6.2);
    cave.add(lantern);
  }
  // đường ray + xe goòng
  for (let i = 0; i < 12; i++) {
    for (const sx of [-0.65, 0.65]) {
      const rail = rbox(0.14, 0.12, 1.5, 0.05, '#5a5a66');
      rail.position.set(sx, 0.14, 7.4 + i * 1.5);
      cave.add(rail);
    }
    const sleeper = rbox(2.0, 0.1, 0.32, 0.06, '#6b4a30');
    sleeper.position.set(0, 0.08, 7.4 + i * 1.5);
    cave.add(sleeper);
  }
  const cart = group(0, 0.5, 9.5);
  cart.add(rbox(1.7, 0.9, 2.1, 0.2, '#8a6a4a').translateY(0.6) as THREE.Object3D);
  for (const [x, y, z, c] of [[-0.3, 0.5, 0.2, '#5c8fe8'], [0.3, 0.5, -0.3, '#ffd23c'], [0, 0.62, 0.4, '#c9a8ff']] as [number, number, number, string][]) {
    const ore = sphere(0.34, c, 1, 0.9, 1, { emissive: c, emissiveIntensity: 0.35, rough: 0.3 });
    ore.position.set(x, y, z);
    cart.add(ore);
  }
  for (const [x, z] of [[-0.75, 0.6], [0.75, 0.6], [-0.75, -0.6], [0.75, -0.6]]) {
    const wh = cylinder(0.3, 0.3, 0.16, '#3a3346', 12);
    wh.rotation.z = Math.PI / 2;
    wh.position.set(x, 0.25, z);
    cart.add(wh);
  }
  cave.add(cart);
  b.add(cave);
  b.collide(22, -32, 8.2);
  b.collide(13.5, -31.5, 4.4);
  b.collide(30.8, -31.8, 4.8);
  b.update((t) => {
    cart.position.z = 9.5 + Math.sin(t * 0.5) * 1.2;
  });
  b.interact('mine', 22, -22.5, 3.6, 'mine', 'Cửa hang mỏ');

  // quặng lấp lánh quanh mỏ
  for (const [x, z, c] of [[14, -22, '#6fe0d2'], [30, -21, '#c9a8ff'], [36, -26, '#ffd23c'], [8, -30, '#6fe0d2']] as [number, number, string][]) {
    for (let i = 0; i < 3; i++) {
      const cr = cone(0.3, 1.1 + i * 0.3, c, 6, { emissive: c, emissiveIntensity: 0.7, rough: 0.25 });
      cr.position.set(x + (i - 1) * 0.35, 0.55 + i * 0.12, z + (i % 2) * 0.2);
      cr.rotation.z = (i - 1) * 0.25;
      b.add(cr);
    }
  }

  // ----- khu cắm trại -----
  const camp = group(-6, 0, 10);
  const tent = cone(2.4, 2.7, '#f29a2e', 8);
  tent.position.y = 1.35;
  camp.add(tent);
  const tentIn = cone(1.8, 2.2, '#fff0c2', 8);
  tentIn.position.set(0, 1.1, 0.55);
  camp.add(tentIn);
  const tentPole = cylinder(0.06, 0.06, 3.0, '#8a5a34', 6);
  tentPole.position.y = 1.5;
  camp.add(tentPole);
  for (const [x, z] of [[3.4, 1.6], [-3.2, 2.2]]) {
    const log = cylinder(0.42, 0.42, 1.9, '#8a5a34', 12);
    log.rotation.z = Math.PI / 2;
    log.position.set(x, 0.42, z);
    log.rotation.y = 0.4;
    camp.add(log);
  }
  const fireBase = cylinder(1.0, 1.1, 0.16, '#9aa3ad', 14);
  fireBase.position.set(0, 0.08, 3.6);
  camp.add(fireBase);
  const flames: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const fl = cone(0.45 - i * 0.1, 0.9 - i * 0.15, i === 0 ? '#ff7a2e' : i === 1 ? '#ffb02e' : '#ffe066', 8, { emissive: i === 2 ? '#ffe066' : '#ff8a2e', emissiveIntensity: 1.1, rough: 0.4 });
    fl.position.set(0, 0.55 + i * 0.16, 3.6);
    camp.add(fl);
    flames.push(fl);
  }
  const fireLight = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), glowMat('#ffb347', 1.4));
  fireLight.position.set(0, 0.6, 3.6);
  camp.add(fireLight);
  b.add(camp);
  b.collide(-6, 10, 2.5);
  b.collide(-6, 13.6, 1.1);
  b.update((t) => {
    flames.forEach((f, i) => {
      f.scale.y = 0.85 + Math.abs(Math.sin(t * 8 + i * 1.3)) * 0.35;
      f.rotation.y = t * 2 + i;
    });
  });
  addSmoke(b, -6, 1.5, 13.6, '#e6e6e6', 4);
  b.interact('camp', -6, 16, 3, 'camp', 'Dựng lều & nghỉ');

  // ----- làng nấm tí hon -----
  const mColors = ['#e84a4a', '#8a5ad6', '#3f8fe0', '#f29a2e', '#e84a4a', '#ff6fb5', '#8fe05e', '#8a5ad6'];
  const mPos: [number, number, number][] = [[-4, -2, 1.9], [2.5, -3.5, 2.3], [5.5, 1.5, 1.7], [-2, 3.5, 1.6], [-6.5, 2, 2.0], [1, 5.5, 1.8], [-1, -6, 2.5], [6, -3, 1.5]];
  mPos.forEach(([dx, dz, s], i) => {
    const x = 38 + dx;
    const z = -38 + dz;
    const m = mushroom(s, mColors[i], '#fff1dc');
    b.add(m, x, 0, z, i * 0.8);
    b.collide(x, z, 0.6 * s);
    if (i % 2 === 0) {
      const door = rbox(0.55 * s * 0.7, 0.8 * s * 0.7, 0.16, 0.2, '#ffe066', { emissive: '#ffd23c', emissiveIntensity: 0.8 });
      door.position.set(x + Math.sin(i * 0.8) * 0.5 * s, 0.3 * s, z + Math.cos(i * 0.8) * 0.5 * s);
      door.rotation.y = i * 0.8;
      b.add(door);
    }
  });
  // đường nấm nhỏ dẫn vào làng
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    b.add(mushroom(0.35, '#ffd23c', '#fff1dc'), 38 + Math.cos(a) * (7.5 - i * 0.5), 0, -38 + Math.sin(a) * (7.5 - i * 0.5));
  }
  b.interact('mushroomvillage', 37, -30.5, 3.6, 'mushroomvillage', 'Làng nấm tí hon');
  addFloaters(b, { count: 12, colors: ['#ffe066', '#8fe05e', '#ff9ec7'], area: { x: 38, z: -38, w: 16, d: 14 }, yMin: 0.8, yMax: 4, size: 0.12, glow: true });

  // ----- mỏ đá quặng -----
  const quarry = group(-34, 0, -18);
  quarry.add(cylinder(7.5, 8.2, 0.5, '#8e97a3', 22, { rough: 0.95 }).translateY(0.2) as THREE.Object3D);
  quarry.add(cylinder(5.2, 5.8, 0.4, '#737c88', 22, { rough: 0.95 }).translateY(0.42) as THREE.Object3D);
  for (const [x, z, s, c] of [[-4.5, 2, 1.3, '#9aa3ad'], [4.8, -1, 1.1, '#868f9c'], [2, 4.5, 0.9, '#a3acb8'], [-2, -4.6, 1.2, '#8e97a3']] as [number, number, number, string][]) {
    quarry.add(rock(s, c)).position.set(x, 0.5, z);
  }
  for (const [x, z, c] of [[0.5, 0.6, '#6fe0d2'], [-1.4, -1.2, '#c9a8ff'], [2.4, -2.2, '#ffd23c']] as [number, number, string][]) {
    for (let i = 0; i < 3; i++) {
      const cr = cone(0.32, 1.2 + i * 0.35, c, 6, { emissive: c, emissiveIntensity: 0.75, rough: 0.25 });
      cr.position.set(x + (i - 1) * 0.36, 0.9 + i * 0.14, z + (i % 2) * 0.25);
      cr.rotation.z = (i - 1) * 0.28;
      quarry.add(cr);
    }
  }
  b.add(quarry);
  b.interact('quarry', -34, -9.4, 3.4, 'quarry', 'Mỏ đá quặng');

  // ----- rừng thông -----
  const avoid: [number, number, number][] = [[22, -32, 13], [38, -38, 11], [-34, -18, 9], [-6, 10, 7], [0, 14, 5], [-6, -14, 4], [42, -14, 5], [0, 46, 5], [-22, 28, 4], [24, 22, 4]];
  let planted = 0;
  let tries = 0;
  while (planted < 46 && tries < 500) {
    tries++;
    const x = -54 + rng() * 108;
    const z = -54 + rng() * 108;
    if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    if (Math.abs(x) < 7 && z > -20 && z < 42) continue;
    if (Math.abs(x - 4) < 24 && Math.abs(z + 14) < 6) continue;
    const t = treePine(1.1 + rng() * 0.9, rng() < 0.5 ? '#2f8f52' : '#2a8249');
    b.add(t, x, 0, z, rng() * 6);
    if (planted % 3 === 0) sway(b, t, rng() * 6, 0.02);
    b.collide(x, z, 0.85);
    planted++;
  }
  // hai hàng thông ven lối đi chính (để lối đi không trống trải)
  for (let z = -16; z <= 42; z += 5.5) {
    for (const side of [-1, 1]) {
      if (rng() < 0.22) continue;
      const x = side * (6.4 + rng() * 4.2);
      const zz = z + (rng() - 0.5) * 3;
      if (Math.hypot(x - 3, zz - 24) < 4.2) continue;
      if (Math.abs(zz - 10) < 3 && x > 0) continue;
      const t = treePine(0.9 + rng() * 0.8, rng() < 0.5 ? '#2f8f52' : '#2a8249');
      b.add(t, x, 0, zz, rng() * 6);
      if (rng() < 0.5) sway(b, t, rng() * 6, 0.02);
      b.collide(x, zz, 0.8);
    }
    // bụi và nấm nhỏ sát mép đường
    const bx = (rng() < 0.5 ? -1 : 1) * (4.2 + rng() * 1.4);
    if (rng() < 0.6) b.add(mushroom(0.4 + rng() * 0.3, rng() < 0.5 ? '#e84a4a' : '#f29a2e'), bx, 0, z + rng() * 3);
    else b.add(flowerClump(['#ffffff', '#ffe066', '#c9a8ff'], 5, rng), bx, 0, z + rng() * 3);
  }
  for (const z of [18, 27, 36]) {
    for (const side of [-1, 1]) {
      const lp = lampPost('#5a4a3f');
      b.add(lp, side * 3.8, 0, z);
      b.collide(side * 3.8, z, 0.4);
    }
  }
  // cây tán tròn gần lối đi
  for (const [x, z] of [[-14, -18], [14, -4], [-18, 22], [12, 26], [-26, 2], [30, 6]]) {
    const t = treeRound(1.0 + rng() * 0.3, rng() < 0.5 ? '#3a9d4a' : '#46b357');
    b.add(t, x, 0, z, rng() * 6);
    sway(b, t, rng() * 6, 0.025);
    b.collide(x, z, 0.9);
  }
  // bụi, nấm nhỏ, đá, hoa rừng
  for (let i = 0; i < 26; i++) {
    const x = -50 + rng() * 100;
    const z = -50 + rng() * 100;
    if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar - 2)) continue;
    const k = i % 5;
    if (k === 0) b.add(bush(rng() < 0.5 ? '#2f8f52' : '#3a9a50', 0.9 + rng() * 0.5), x, 0, z);
    else if (k === 1) b.add(mushroom(0.55 + rng() * 0.4, rng() < 0.5 ? '#e84a4a' : '#f29a2e'), x, 0, z);
    else if (k === 2) b.add(rock(0.6 + rng() * 0.7, rng() < 0.5 ? '#8e97a3' : '#a6afba'), x, 0, z);
    else if (k === 3) b.add(flowerClump(['#ffffff', '#ffe066', '#c9a8ff'], 5, rng), x, 0, z);
    else b.add(treePine(0.8 + rng() * 0.5), x, 0, z);
  }
  // sương mờ
  addFloaters(b, { count: 12, colors: ['#e6eef2'], area: { x: 0, z: 0, w: 104, d: 104 }, yMin: 0.8, yMax: 2.4, size: 0.75, drift: 2.5 });
  // chim rừng
  for (let i = 0; i < 3; i++) {
    const bf = makeCritter('buom');
    bf.group.scale.setScalar(1.3);
    b.add(bf.group, -20 + i * 18, 0, 0);
    b.update((t, dt) => bf.update(t + i * 2.3, dt));
  }

  // trạm xe buýt
  const busG = group(0, 0, 48);
  busG.add(cylinder(0.08, 0.09, 2.9, '#4a6fb5', 8).translateY(1.45) as THREE.Object3D);
  const sign = rbox(1.3, 0.9, 0.14, 0.12, '#3f8fe0');
  sign.position.set(0, 2.9, 0);
  busG.add(sign);
  const sb = bench('#c98a4a');
  sb.position.set(1.5, 0, 0);
  busG.add(sb);
  b.add(busG);
  b.collide(0, 48, 1.2);
  b.interact('bus', 0, 45.5, 3, 'bus', 'Trạm xe buýt');

  for (const [x, z] of [[-10, 24], [9, 19], [-20, -8], [12, -10], [30, -24], [34, -28], [-3, 3], [-16, 6], [8, 30]]) b.spot(x, z);
  return b.build({ x: 0.6, z: 24 }, { minX: -56, maxX: 56, minZ: -56, maxZ: 56 });
}

// ============================================================
// 10. ĐẢO SAO ĐÊM (80×80)
// ============================================================
export function buildIsland(): ZoneBuild {
  const b = new ZoneBuilder();
  b.add(makeIslandBase(80, 80, '#7c86db', '#3f4aa8'));
  const rng = seededRngLocal(101);

  // mặt đất lấp lánh như cỏ đêm
  for (let i = 0; i < 30; i++) {
    const x = -36 + rng() * 72;
    const z = -36 + rng() * 72;
    if (Math.abs(x - 8) < 12 && Math.abs(z - 2) < 9) continue;
    const patch = cylinder(1.2 + rng() * 2.2, 1.2 + rng() * 2.2, 0.06, i % 2 ? '#8a93e2' : '#6c77d2', 16, { rough: 0.9 });
    patch.position.set(x, 0.06, z);
    patch.castShadow = false;
    b.add(patch);
  }

  // trăng lớn
  const moon = new THREE.Mesh(new THREE.SphereGeometry(4.6, 28, 20), glowMat('#fff3b8', 1.0));
  b.add(moon, 14, 21, -36);
  for (const [x, y, z, r] of [[-1.2, 1.0, 4.3, 0.9], [1.4, -0.6, 4.4, 0.6], [0.2, -1.5, 4.5, 0.5]]) {
    const crater = sphere(r, '#f2e2a0', 1, 1, 0.25, { rough: 0.9 });
    crater.position.set(14 + x, 21 + y, -36 + z);
    b.add(crater);
  }

  // hồ sao
  b.add(rbox(23, 0.1, 16, 7, '#b3a6ee', { rough: 0.8 }), 8, 0.05, 2);
  const pondMat = new THREE.MeshStandardMaterial({ color: '#2f6fe0', emissive: '#2f5fd0', emissiveIntensity: 0.45, roughness: 0.15, transparent: true, opacity: 0.95 });
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.14, 40), pondMat);
  pond.scale.set(9.6, 1, 6.4);
  pond.position.set(8, 0.12, 2);
  b.add(pond);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    b.add(rock(0.42 + (i % 3) * 0.12, i % 2 ? '#9a8fe0' : '#b0a8ee'), 8 + Math.cos(a) * 10.4, 0, 2 + Math.sin(a) * 7.2);
  }
  b.collide(-0.6, 2, 5.6);
  b.collide(8, 2, 6.8);
  b.collide(16.6, 2, 5.6);
  b.interact('islandpond', 8, 10.2, 3.4, 'fishing', 'Câu cá Hồ Sao', { spot: 'dao' });

  // đường đá phát sáng từ bến thuyền về hồ
  for (let i = 0; i < 13; i++) {
    const z = 31.5 - i * 1.55;
    const x = Math.sin(i * 0.9) * 1.4 + 1.2;
    const stone = cylinder(0.95, 1.05, 0.08, i % 2 ? '#8f9be6' : '#a6aff0', 12, { rough: 0.7 });
    stone.position.set(x, 0.08, z);
    stone.castShadow = false;
    b.add(stone);
  }
  for (const [x, z, c] of [[-3.2, 27, '#6fe0d2'], [4.6, 24, '#ff9ecb'], [-3, 19.5, '#ffe066'], [5, 16.5, '#c9a8ff'], [-3.4, 13, '#ff9ecb']] as [number, number, string][]) {
    const cr = cone(0.3, 1.1, c, 6, { emissive: c, emissiveIntensity: 0.9, rough: 0.25 });
    b.add(cr, x, 0.55, z);
    b.add(rock(0.45, '#9a8fe0'), x + 0.35, 0, z + 0.2);
  }

  // cây phát sáng
  const glowTrees: [number, number, string, string, number][] = [
    [-18, -8, '#8f6bff', '#6fe0d2', 1.5], [-28, 5, '#ff8fd0', '#ffb3e6', 1.35], [25, 11, '#6fe0d2', '#8f6bff', 1.3],
    [-7, -25, '#ff9ecb', '#c9a8ff', 1.4], [33, -5, '#8f6bff', '#6fe0d2', 1.25], [-26, 24, '#6fe0d2', '#ffd0e4', 1.45],
    [-2, 27, '#8f6bff', '#6fe0d2', 1.2], [18, -14, '#ff9ecb', '#8f6bff', 1.3],
  ];
  glowTrees.forEach(([x, z, c1, c2, s], i) => {
    const t = treeGlow(s, c1, c2);
    b.add(t, x, 0, z, i * 0.9);
    sway(b, t, i * 1.2, 0.035);
    b.collide(x, z, 0.85);
  });

  // ngọn hải đăng
  const lh = group(24, 0, -22);
  const base = cylinder(3.0, 3.3, 2.4, '#d9d4e8', 20, { rough: 0.8 });
  base.position.y = 1.2;
  lh.add(base);
  const stripes = ['#e84a4a', '#f5f0ff', '#e84a4a', '#f5f0ff', '#e84a4a'];
  stripes.forEach((c, i) => {
    const seg = cylinder(1.55 - i * 0.06, 1.7 - i * 0.06, 2.7, c, 20, { rough: 0.7 });
    seg.position.y = 3.7 + i * 2.65;
    lh.add(seg);
  });
  const gallery = cylinder(2.2, 2.0, 0.45, '#3a3352', 20);
  gallery.position.y = 17.05;
  lh.add(gallery);
  const lampRoom = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.2, 16), glowMat('#fff0a0', 1.3));
  lampRoom.position.y = 18.35;
  lh.add(lampRoom);
  const lhRoof = cone(1.9, 1.8, '#e84a4a', 16);
  lhRoof.position.y = 20.3;
  lh.add(lhRoof);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(3.2, 30, 18, 1, true),
    new THREE.MeshBasicMaterial({ color: '#fff2a8', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
  );
  beam.rotation.z = Math.PI / 2;
  beam.position.set(15, 18.35, 0);
  const beamPivot = group(24, 0, -22);
  beamPivot.add(beam);
  b.add(lh);
  b.add(beamPivot);
  b.collide(24, -22, 3.3);
  b.update((t) => {
    beamPivot.rotation.y = t * 0.7;
    (lampRoom.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.0 + Math.abs(Math.sin(t * 1.4)) * 0.5;
  });
  b.interact('lighthouse', 24, -16.4, 3.4, 'lighthouse', 'Ngọn hải đăng');

  // đồi hứng sao băng
  const hill = sphere(7.5, '#4a66d6', 1, 0.32, 1, { rough: 0.9 });
  b.add(hill, -16, 0, -8);
  const rug = cylinder(2.6, 2.6, 0.1, '#c9a8ff', 20, { rough: 0.7 });
  rug.position.set(-16, 2.45, -8);
  b.add(rug);
  const rug2 = cylinder(1.6, 1.6, 0.12, '#ff9ecb', 20, { rough: 0.7 });
  rug2.position.set(-16, 2.5, -8);
  b.add(rug2);
  const telescope = group(-13.5, 2.4, -6.5);
  telescope.add(cylinder(0.07, 0.07, 1.3, '#ffd23c', 8).translateY(0.65) as THREE.Object3D);
  const tube = cylinder(0.2, 0.28, 1.8, '#8a5ad6', 12);
  tube.rotation.x = -0.9;
  tube.position.set(0, 1.75, 0.3);
  telescope.add(tube);
  b.add(telescope);
  b.collide(-16, -8, 6.4);
  b.interact('starfall', -16, 1.8, 3.8, 'starfall', 'Đồi hứng sao băng');

  // bàn chế đồ phép
  const altar = group(-24, 0, 12);
  const slab = rbox(3.2, 0.9, 1.8, 0.25, '#8a8fd0', { rough: 0.6 });
  slab.position.y = 0.95;
  altar.add(slab);
  for (const sx of [-1.2, 1.2]) altar.add(rbox(0.5, 0.6, 1.2, 0.12, '#6a6fb0').translateX(sx).translateY(0.3) as THREE.Object3D);
  const cauldron = cylinder(0.75, 0.55, 0.7, '#2b2f52', 18, { rough: 0.4, metal: 0.3 });
  cauldron.position.y = 1.75;
  altar.add(cauldron);
  const brew = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 10), glowMat('#6fe0d2', 1.2));
  brew.scale.set(1, 0.35, 1);
  brew.position.y = 2.12;
  altar.add(brew);
  for (const [x, z, c] of [[-1.2, 0.4, '#ffd23c'], [1.2, 0.4, '#ff9ecb'], [0, -0.55, '#c9a8ff']] as [number, number, string][]) {
    const crystal = cone(0.16, 0.5, c, 6, { emissive: c, emissiveIntensity: 0.9 });
    crystal.position.set(x, 1.65, z);
    altar.add(crystal);
  }
  b.add(altar);
  b.collide(-24, 12, 1.9);
  const bubbles: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const bb = sphere(0.14, '#b9ffef', 1, 1, 1, { emissive: '#6fe0d2', emissiveIntensity: 1.1 });
    b.add(bb, -24, 2.3, 12);
    bubbles.push(bb);
  }
  b.update((t) => {
    bubbles.forEach((bb, i) => {
      const k = (t * 0.5 + i / 4) % 1;
      bb.position.y = 2.2 + k * 1.6;
      bb.position.x = -24 + Math.sin(t * 2 + i * 2) * 0.3;
      bb.scale.setScalar(1 - k * 0.6);
      (bb.material as THREE.MeshStandardMaterial).opacity = 1 - k;
    });
    (brew.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.0 + Math.sin(t * 2.5) * 0.3;
  });
  b.interact('magic', -24, 14.8, 2.8, 'magic', 'Bàn chế đồ phép');

  // nhà nhỏ của Bé Sương
  const sh = makeHouse({ w: 5.0, d: 4.2, h: 2.5, wall: '#6a5ad6', roof: '#c9a8ff', door: '#3f3286', trim: '#e6dcff' });
  b.add(sh, -8, 0, -25, 0);
  b.collide(-8, -25, 3.6);
  addFloaters(b, { count: 8, colors: ['#ff9ecb', '#6fe0d2', '#ffe066'], area: { x: -8, z: -22, w: 8, d: 6 }, yMin: 1.5, yMax: 5, size: 0.1, glow: true });

  // cầu tàu + thuyền
  const dock = group(0, 0, 36.5);
  for (let i = 0; i < 6; i++) {
    const plank = rbox(3.4, 0.2, 1.3, 0.08, i % 2 ? '#b5835a' : '#a87a52');
    plank.position.set(0, 0.3, i * 1.2);
    dock.add(plank);
  }
  for (const [sx, sz] of [[-1.5, 0], [-1.5, 6], [1.5, 0], [1.5, 6]]) {
    const post = cylinder(0.16, 0.18, 1.4, '#8a5a34', 8);
    post.position.set(sx, 0.3, sz);
    dock.add(post);
  }
  b.add(dock);
  const boat = group(0, 0.35, 38.6);
  const hull = sphere(1.7, '#c9482f', 1.1, 0.55, 2.6, { rough: 0.6 });
  boat.add(hull);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.14, 8, 26), mat('#f2c94c', { rough: 0.5 }));
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.2, 2.2, 1);
  rim.position.y = 0.38;
  boat.add(rim);
  b.add(boat);
  b.collide(0, 39.4, 2.4);
  b.update((t) => {
    boat.position.y = 0.35 + Math.sin(t * 1.5) * 0.08;
    boat.rotation.z = Math.sin(t * 1.1) * 0.04;
  });
  b.interact('bus', 0, 32.4, 3, 'bus', 'Thuyền về bờ');

  // tinh thể phát sáng rải quanh đảo
  for (let i = 0; i < 16; i++) {
    const x = -34 + rng() * 68;
    const z = -34 + rng() * 68;
    if (Math.hypot(x - 8, z - 2) < 12 || Math.hypot(x - 24, z + 22) < 6 || Math.hypot(x + 16, z + 8) < 9) continue;
    const c = ['#6fe0d2', '#c9a8ff', '#ff9ecb', '#ffe066'][i % 4];
    const cr = cone(0.28, 0.9 + rng() * 0.8, c, 6, { emissive: c, emissiveIntensity: 0.85, rough: 0.25 });
    cr.position.set(x, 0.55, z);
    cr.rotation.z = (rng() - 0.5) * 0.3;
    b.add(cr);
  }

  // đom đóm
  addFloaters(b, { count: 46, colors: ['#ffe066', '#b9ffef', '#ffd0f0'], area: { x: 0, z: 0, w: 72, d: 72 }, yMin: 0.5, yMax: 5, size: 0.11, glow: true });

  // sao băng băng qua trời
  const stars: { m: THREE.Mesh; ph: number; sp: number; x0: number; z0: number }[] = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), glowMat('#fff6c2', 1.8));
    b.add(m, 0, 22, -20);
    stars.push({ m, ph: i * 2.4, sp: 0.5 + i * 0.15, x0: -30 + i * 14, z0: -20 - i * 4 });
  }
  b.update((t) => {
    for (const st of stars) {
      const k = (t * st.sp * 0.25 + st.ph) % 1;
      st.m.position.set(st.x0 + k * 30, 23 - k * 9, st.z0 + k * 14);
      st.m.visible = k < 0.7;
      st.m.scale.setScalar(k < 0.7 ? 1 - k * 0.5 : 0.01);
    }
  });

  // bụi cây phát sáng nhỏ
  for (const [x, z, c] of [[-30, 12, '#6fe0d2'], [30, 20, '#b9a2ff'], [-6, 14, '#ff9ecb'], [14, -6, '#8f6bff'], [-34, -4, '#6fe0d2']] as [number, number, string][]) {
    b.add(bush(c, 0.75), x, 0, z);
  }

  for (const [x, z] of [[2, 14], [-8, 6], [15, 14], [-20, 20], [6, -8], [-4, -16], [14, -10], [28, 6]]) b.spot(x, z);
  return b.build({ x: 2, z: 15 }, { minX: -37, maxX: 37, minZ: -37, maxZ: 37 });
}
