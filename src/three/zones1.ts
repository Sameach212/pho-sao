import * as THREE from 'three';
import { RESIDENTS } from '../game/data';
import {
  beachUmbrella, bench, bush, cloud, fenceLine, flowerClump, glowMat, goodsCrate, group, lampPost, makeCritter,
  makeHouse, makeIslandBase, makeStall, mat, palmTree, rbox, rock, seededRngLocal, sphere, treeCherry, treeRound, cylinder, cone,
} from './zoneParts';
import { addFloaters, addSmoke, sway, ZoneBuilder, type ZoneBuild } from './zoneBuilder';

// ============================================================
// 1. NÔNG TRẠI (100×100; lúc đầu chỉ 40×40 quanh gốc)
// ============================================================
export function buildFarm(): ZoneBuild {
  const b = new ZoneBuilder();
  b.add(makeIslandBase(100, 100, '#84d258', '#b5794a'));
  const rng = seededRngLocal(11);

  // Nhà gỗ mái đỏ ở ô (3,3) → tâm (-15, -15)
  const house = makeHouse({ w: 6.2, d: 5, h: 2.7, wall: '#ecc084', roof: '#c9482f', door: '#7a4a2a', trim: '#fff1d6', chimney: true });
  b.add(house, -15, 0, -15.2, 0.12);
  b.collide(-15, -15.2, 3.9);
  addSmoke(b, -13.3, 5.6, -16.4, '#f7f2ea', 4);
  // đường đất trước nhà
  const path = rbox(2.2, 0.08, 7.5, 0.3, '#d9b078', { rough: 0.95 });
  b.add(path, -12.5, 0.05, -9.5);
  // hàng rào cũ trang trí
  b.add(fenceLine(-20.5, -20, -20.5, -11, 1.7, '#f2e6cf'));
  b.add(fenceLine(-20.5, -20, -10, -20, 1.7, '#f2e6cf'));
  b.add(fenceLine(-9.5, -20, -7, -20, 1.7, '#f2e6cf'));

  // cây ăn quả trong khu ban đầu
  const t1 = b.add(treeRound(0.95, '#3fa64a'), 5, 0, -15.5);
  for (const [x, y, z] of [[0.5, 2.2, 0.5], [-0.6, 2.0, 0.3], [0.2, 1.9, 0.9]]) {
    b.add(sphere(0.2, '#ff8a2e'), x, y, z).position.x += 5;
    b.group.children[b.group.children.length - 1].position.z += -15.5;
  }
  sway(b, t1, 0.3);
  b.collide(5, -15.5, 0.9);
  const t2 = b.add(treeRound(0.9, '#4bb85a'), -17.5, 0, 7.5);
  sway(b, t2, 1.7);
  b.collide(-17.5, 7.5, 0.9);

  // giếng ước
  const well = group(14, 0, -14.5);
  const ring = cylinder(1.15, 1.25, 0.95, '#b8bcc6', 20, { rough: 0.9 });
  ring.position.y = 0.47;
  well.add(ring);
  const water = cylinder(0.92, 0.92, 0.1, '#3f8fd6', 20, { rough: 0.15 });
  water.position.y = 0.92;
  well.add(water);
  for (const sx of [-0.95, 0.95]) {
    const post = rbox(0.16, 2.0, 0.16, 0.05, '#8a5a34');
    post.position.set(sx, 1.9, 0);
    well.add(post);
  }
  const roofW = rbox(2.8, 0.18, 1.2, 0.08, '#c9482f');
  roofW.position.set(0, 3.1, 0.42);
  roofW.rotation.x = 0.62;
  well.add(roofW);
  const roofW2 = rbox(2.8, 0.18, 1.2, 0.08, '#c9482f');
  roofW2.position.set(0, 3.1, -0.42);
  roofW2.rotation.x = -0.62;
  well.add(roofW2);
  const roofTip = rbox(3.0, 0.2, 0.3, 0.1, '#a83a26');
  roofTip.position.set(0, 3.48, 0);
  well.add(roofTip);
  const bucket = cylinder(0.22, 0.18, 0.3, '#c98a4a', 12);
  bucket.position.set(0, 1.4, 0.5);
  well.add(bucket);
  b.add(well);
  b.collide(14, -14.5, 1.5);
  b.interact('farm-well', 14, -12.2, 2.8, 'well', 'Giếng ước');

  // chuồng thú nuôi (ôi cỏ (6,6) → (15,15))
  const pen = group(12.5, 0, 15);
  pen.add(fenceLine(-4.4, -4.4, 4.4, -4.4, 1.5, '#f2e6cf'));
  pen.add(fenceLine(-4.4, 4.4, -1.2, 4.4, 1.5, '#f2e6cf'));
  pen.add(fenceLine(1.2, 4.4, 4.4, 4.4, 1.5, '#f2e6cf'));
  pen.add(fenceLine(-4.4, -4.4, -4.4, 4.4, 1.5, '#f2e6cf'));
  pen.add(fenceLine(4.4, -4.4, 4.4, 4.4, 1.5, '#f2e6cf'));
  const trough = rbox(1.8, 0.4, 0.7, 0.12, '#c98a4a');
  trough.position.set(2.4, 0.25, -2.8);
  pen.add(trough);
  const hay = cylinder(0.6, 0.6, 0.5, '#ffe066', 14);
  hay.position.set(-2.6, 0.3, -2.8);
  pen.add(hay);
  b.add(pen);
  b.interact('farm-pen', 12.5, 20, 2.8, 'pen', 'Chuồng thú nuôi');

  // bù nhìn biết nói
  const scare = group(-8.5, 0, 19);
  const bodyC = rbox(0.95, 0.9, 0.42, 0.18, '#e84a4a');
  bodyC.position.y = 1.55;
  scare.add(bodyC);
  const pole = cylinder(0.09, 0.11, 2.4, '#8a5a34', 8);
  pole.position.y = 1.2;
  scare.add(pole);
  const cross = cylinder(0.07, 0.07, 2.0, '#8a5a34', 8);
  cross.rotation.z = Math.PI / 2;
  cross.position.y = 1.65;
  scare.add(cross);
  const sHead = sphere(0.34, '#f2d27a', 1, 1, 0.95);
  sHead.position.y = 2.3;
  scare.add(sHead);
  for (const sx of [-1, 1]) {
    const e = sphere(0.055, '#2b1a2e');
    e.position.set(0.12 * sx, 2.36, 0.3);
    scare.add(e);
  }
  const hat = cone(0.46, 0.42, '#c98a4a', 16);
  hat.position.y = 2.74;
  scare.add(hat);
  const brim = cylinder(0.6, 0.62, 0.07, '#c98a4a', 18);
  brim.position.y = 2.56;
  scare.add(brim);
  b.add(scare);
  b.collide(-8.5, 19, 0.7);
  b.interact('farm-scarecrow', -8.5, 17.4, 2.6, 'scarecrow', 'Bù nhìn biết nói');

  // trạm xe buýt ở rìa đông khu ban đầu
  const busG = group(24, 0, -2);
  busG.add(rbox(3.4, 0.12, 2.6, 0.08, '#cfc8bd').translateX(0) as THREE.Object3D);
  const bpost = cylinder(0.08, 0.09, 2.9, '#4a6fb5', 8);
  bpost.position.set(-1.2, 1.45, -1.0);
  busG.add(bpost);
  const sign = rbox(1.3, 0.9, 0.14, 0.12, '#3f8fe0');
  sign.position.set(-1.2, 2.9, -1.0);
  busG.add(sign);
  const sb = bench('#c98a4a');
  sb.position.set(0.2, 0, -0.85);
  busG.add(sb);
  b.add(busG);
  b.collide(24, -2, 1.6);
  b.interact('bus', 24, 0.2, 3.2, 'bus', 'Trạm xe buýt');

  // hồ cá ban đầu (4 ô tại (5,4),(6,4),(5,5),(6,5))
  b.collide(5, -5, 4.7);
  b.collide(15, -5, 4.7);
  b.collide(5, 5, 4.7);
  b.collide(15, 5, 4.7);
  b.interact('farm-pond', 10, 0.5, 8.5, 'pond', 'Hồ cá');

  // cây cối, hoa, đá bên ngoài khu ban đầu
  const decorations: [number, number][] = [];
  for (let i = 0; i < 26; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 27 + rng() * 18;
    decorations.push([Math.cos(ang) * rad, Math.sin(ang) * rad]);
  }
  // thêm cây dọc rìa bản đồ
  for (let i = 0; i < 16; i++) {
    decorations.push([-47 + i * 6.2 + (rng() - 0.5) * 2, rng() < 0.5 ? -46.5 : 46.5]);
    decorations.push([rng() < 0.5 ? -46.5 : 46.5, -42 + i * 5.5]);
  }
  let k = 0;
  for (const [x, z] of decorations) {
    if (Math.abs(x) < 23 && Math.abs(z) < 23) continue;
    if (z < -19 && z > -22 && x > 20 && x < 28) continue;
    const t = treeRound(0.85 + rng() * 0.45, k % 3 === 0 ? '#4ab557' : k % 3 === 1 ? '#3da04c' : '#59c262');
    b.add(t, x, 0, z, rng() * 6);
    if (k % 2 === 0) sway(b, t, rng() * 6, 0.025);
    b.collide(x, z, 0.8);
    if (k % 4 === 0) b.add(rock(0.5 + rng() * 0.4, '#a3adb8'), x + 1.3, 0, z + 0.7);
    if (k % 3 === 0) b.add(flowerClump(['#ff8fb3', '#ffe066', '#ffffff'], 4, rng), x - 1.4, 0, z - 1, rng() * 6);
    k++;
  }

  // bướm bay
  for (let i = 0; i < 4; i++) {
    const bf = makeCritter('buom');
    b.add(bf.group, -14 + i * 8 + rng() * 3, 0, -8 + (i % 2) * 14 + rng() * 3);
    b.update((t, dt) => bf.update(t + i * 1.7, dt));
  }

  b.spot(-3, -7);
  b.spot(4, 9);
  b.spot(19, -8);
  b.spot(-19, 9);
  b.spot(1, -18);
  // hoa quanh nhà
  b.add(flowerClump(['#ff8fb3', '#ffe066', '#ffffff', '#ffb347'], 7, rng), -19, 0, -10);
  b.add(flowerClump(['#ff8fb3', '#ffe066', '#ffffff'], 6, rng), -8, 0, -18);
  return b.build({ x: -1.5, z: 4 }, { minX: -48, maxX: 48, minZ: -48, maxZ: 48 });
}

// ============================================================
// 2. KHU NHÀ Ở (100×80)
// ============================================================
export const HOUSE_RESIDENTS: string[][] = [
  ['baHoa', 'chiLua'], ['ongBay', 'chuHai'], ['chiSen', 'coNgoc'], ['anhMinh'],
  ['coTham', 'baTam'], ['chuDat'], ['cauTeo', 'beNa'], ['anhKhoa'],
  ['hungCoi'], ['ongChin'], ['thayLam', 'bacTu'], ['coMan', 'tiNi'],
];
const HOUSE_WALLS = ['#ffe0b8', '#ffd6e0', '#d9ecff', '#e6ffd9', '#fff3bf', '#e9dcff', '#ffe6cc', '#ffd9d0', '#d6f5f0', '#f5e0ff', '#fff0c2', '#dbe8ff'];
const HOUSE_ROOFS = ['#e2573f', '#3f7fd6', '#8a5ad6', '#2fa37a', '#f29a2e', '#e2573f', '#d65a8a', '#3f7fd6', '#2fa37a', '#c9482f', '#6a5ad6', '#e2573f'];

export function buildHome(): ZoneBuild {
  const b = new ZoneBuilder();
  b.add(makeIslandBase(100, 80, '#86d35c', '#b5794a'));
  const rng = seededRngLocal(22);

  // đường chính (đông-tây) và vỉa hè
  b.add(rbox(96, 0.1, 6, 0.4, '#8f8f9c', { rough: 0.9 }), 0, 0.05, 0);
  b.add(rbox(96, 0.12, 0.9, 0.3, '#e9e2d6'), 0, 0.04, 3.4);
  b.add(rbox(96, 0.12, 0.9, 0.3, '#e9e2d6'), 0, 0.04, -3.4);
  for (let x = -44; x <= 44; x += 6) {
    b.add(rbox(2.6, 0.04, 0.28, 0.1, '#ffe066'), x, 0.12, 0);
  }
  // đường nhánh lên nhà mình
  b.add(rbox(5, 0.1, 8, 0.3, '#b9b3a8'), 0, 0.06, -7.5);

  // nhà của người chơi
  const myHouse = makeHouse({ w: 6.6, d: 5.2, h: 2.7, wall: '#ffe3bd', roof: '#e2573f', door: '#8a5a34', chimney: true, twoStory: true });
  b.add(myHouse, 0, 0, -14, 0);
  b.collide(0, -14, 4.8);
  addSmoke(b, 1.9, 6.2, -15.3, '#f7f2ea', 4);
  b.add(fenceLine(-6, -9.5, -2.6, -9.5, 1.6, '#ffffff'));
  b.add(fenceLine(2.6, -9.5, 6, -9.5, 1.6, '#ffffff'));
  b.add(flowerClump(['#ff8fb3', '#ffe066', '#ffffff'], 8, rng), -4.6, 0, -8.2);
  b.add(flowerClump(['#ff8fb3', '#ffe066', '#c9a8ff'], 8, rng), 4.6, 0, -8.2);
  b.interact('myhouse', 0, -8.2, 3.4, 'myhouse', 'Nhà của bạn');

  // 12 nhà cư dân: 6 phía bắc (z=-25), 6 phía nam (z=25)
  const xs = [-40, -28, -16, 16, 28, 40];
  const slots: { x: number; z: number; ry: number }[] = [];
  for (const x of xs) slots.push({ x, z: -25, ry: 0 });
  for (const x of xs) slots.push({ x, z: 25, ry: Math.PI });
  slots.forEach((s, i) => {
    const h = makeHouse({
      w: 5 + (i % 3) * 0.4, d: 4.4, h: 2.5 + (i % 2) * 0.25,
      wall: HOUSE_WALLS[i], roof: HOUSE_ROOFS[i], door: i % 3 === 0 ? '#3f7fd6' : '#8a5a34',
      chimney: i % 2 === 0,
    });
    b.add(h, s.x, 0, s.z, s.ry);
    b.collide(s.x, s.z, 3.8);
    if (i % 2 === 0) addSmoke(b, s.x + 1.4, 5.4, s.z - 0.8, '#f7f2ea', 3);
    // sân vườn nhỏ trước nhà
    const front = s.z + (s.ry === 0 ? 5 : -5);
    b.add(rbox(4.6, 0.14, 2.6, 0.2, '#b5835a', { rough: 0.95 }), s.x, 0.06, front);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 5; c++) {
        const col = ['#5cc45a', '#ff8f3c', '#ffd23c', '#ff6f9c', '#8fe05e'][(r + c + i) % 5];
        const veg = sphere(0.24, col, 1, 0.9, 1, { rough: 0.5 });
        veg.position.set(s.x - 1.6 + c * 0.8, 0.34, front - 0.8 + r * 0.8);
        b.add(veg);
      }
    }
    b.interact('neighbor-' + i, s.x, front + (s.ry === 0 ? 2.2 : -2.2), 3.2, 'neighbor', `Nhà ${RESIDENTS.find((r) => r.id === HOUSE_RESIDENTS[i][0])?.name ?? 'hàng xóm'}`, { house: i });
  });

  // đèn đường, cây, ghế
  for (const x of [-42, -28, -14, 14, 28, 42]) {
    b.add(lampPost('#ffe9a0', 3.0), x, 0, 3.9);
    b.add(lampPost('#ffe9a0', 3.0), x + 7, 0, -3.9);
    b.collide(x, 3.9, 0.35);
  }
  for (const [x, z] of [[-34, -10], [-22, -9], [22, -9], [34, -10], [-22, 10], [22, 10], [-46, 0], [-8, 8], [8, -10]]) {
    const t = treeRound(0.85 + rng() * 0.3, rng() < 0.4 ? '#4bb85a' : '#3fa64a');
    b.add(t, x, 0, z, rng() * 6);
    sway(b, t, rng() * 6, 0.03);
    b.collide(x, z, 0.8);
  }
  for (const [x, z] of [[-8, 10], [8, 9], [30, 8], [-30, -8]]) {
    b.add(bush(rng() < 0.5 ? '#46b357' : '#5cc766', 0.9), x, 0, z);
  }
  for (const [x, z] of [[-10, 4.3], [10, -4.3]]) {
    const bn = bench('#c98a4a');
    b.add(bn, x, 0, z, z > 0 ? Math.PI : 0);
  }
  b.add(flowerClump(['#ff8fb3', '#ffe066', '#ffffff', '#c9a8ff'], 10, rng), -12, 0, -6.5);
  b.add(flowerClump(['#ff8fb3', '#ffe066', '#ffffff', '#c9a8ff'], 10, rng), 12, 0, 6.5);
  b.add(flowerClump(['#ff8fb3', '#ffe066', '#ffffff'], 8, rng), -36, 0, 8);

  // chó mèo đi lại trong khu
  const critters: { c: ReturnType<typeof makeCritter>; x: number; z: number; r: number; s: number; ph: number }[] = [];
  for (const [kind, x, z, r, s, ph] of [
    ['cho', -14, -10, 4, 0.5, 0], ['meo', 8, 10, 3, 0.6, 2], ['cho', 26, -12, 5, 0.45, 4], ['meo', -30, 9, 3.5, 0.5, 1],
  ] as [string, number, number, number, number, number][]) {
    const c = makeCritter(kind);
    b.add(c.group, x, 0, z);
    critters.push({ c, x, z, r, s, ph });
  }
  b.update((t, dt) => {
    for (const cr of critters) {
      const a = t * cr.s * 0.3 + cr.ph;
      cr.c.group.position.set(cr.x + Math.cos(a) * cr.r, 0, cr.z + Math.sin(a) * cr.r);
      cr.c.group.rotation.y = -a;
      cr.c.update(t + cr.ph, dt);
    }
  });

  // trạm xe buýt
  const busG = group(-46, 0, 5.5);
  busG.add(cylinder(0.08, 0.09, 2.9, '#4a6fb5', 8).translateY(1.45) as THREE.Object3D);
  const sign = rbox(1.3, 0.9, 0.14, 0.12, '#3f8fe0');
  sign.position.set(0, 2.9, 0);
  busG.add(sign);
  const sb = bench('#c98a4a');
  sb.position.set(1.6, 0, 0);
  busG.add(sb);
  b.add(busG);
  b.collide(-46, 5.5, 1.2);
  b.interact('bus', -44.5, 6, 3, 'bus', 'Trạm xe buýt');

  // bồ câu / bướm
  addFloaters(b, { count: 8, colors: ['#ffffff', '#ffd0e4', '#ffe9a8'], area: { x: 0, z: 0, w: 80, d: 50 }, yMin: 1.5, yMax: 7, size: 0.14, drift: 1.5 });

  for (const [x, z] of [[-20, 4.5], [22, 4.5], [0, 5], [-34, 4.5], [36, 4.5], [-10, -5.5], [10, 5.5], [-28, 5], [30, 5], [-42, -4.5], [42, -4.5], [-6, 20], [24, 20], [-24, 20]]) b.spot(x, z);
  return b.build({ x: 2.6, z: 0.4 }, { minX: -48, maxX: 48, minZ: -38, maxZ: 38 });
}

// ============================================================
// 3. KHU PHỐ (90×70)
// ============================================================
export function buildTown(): ZoneBuild {
  const b = new ZoneBuilder();
  b.add(makeIslandBase(90, 70, '#dcd6cc', '#b5794a'));
  const rng = seededRngLocal(33);

  // đường nhựa
  b.add(rbox(86, 0.1, 8, 0.4, '#757582', { rough: 0.9 }), 0, 0.05, 6);
  b.add(rbox(6.5, 0.1, 46, 0.4, '#757582', { rough: 0.9 }), 0, 0.05, -14);
  for (let x = -38; x <= 38; x += 7) b.add(rbox(3, 0.04, 0.3, 0.1, '#ffe066'), x, 0.12, 6);
  for (let z = -32; z <= 2; z += 7) b.add(rbox(0.3, 0.04, 3, 0.1, '#ffe066'), 0, 0.12, z);
  // vỉa hè
  b.add(rbox(86, 0.14, 1.6, 0.3, '#efe8db'), 0, 0.05, 1.2);
  b.add(rbox(86, 0.14, 1.6, 0.3, '#efe8db'), 0, 0.05, 10.8);
  b.add(rbox(1.4, 0.14, 46, 0.3, '#efe8db'), -4.2, 0.05, -14);
  b.add(rbox(1.4, 0.14, 46, 0.3, '#efe8db'), 4.2, 0.05, -14);

  // dãy sạp chợ mái sọc (mặt tiền hướng nam)
  const stalls: [string, string, string[], string][] = [
    ['#e84a4a', '#fff4e2', ['#ff6f9c', '#ffe066', '#ff9a3c'], 'Bà Hoa'],
    ['#8a5ad6', '#fff4e2', ['#ff8f3c', '#5cc45a', '#ffd23c'], 'Chị Sen'],
    ['#2fa39a', '#fff4e2', ['#ff5f6d', '#ffd23c', '#8fe05e'], 'Chú Đạt'],
    ['#f29a2e', '#fff4e2', ['#ffd23c', '#ff9a3c', '#5cc45a'], 'Cô Ngọc'],
    ['#3f8fe0', '#fff4e2', ['#ff8fb3', '#c9a8ff', '#ffffff'], 'Chị Lụa'],
  ];
  stalls.forEach((s, i) => {
    const x = -24 + i * 12;
    const st = makeStall(s[0], s[1], '#d9a066', () => [
      goodsCrate(s[2], -0.95, 1.18, 0.05, rng),
      goodsCrate(s[2].slice().reverse(), 0.15, 1.18, 0.05, rng),
      goodsCrate(s[2], 1.2, 1.18, 0.05, rng),
    ]);
    b.add(st, x, 0, -6.5, 0);
    b.collide(x, -6.5, 2.2);
    // bảng tên sạp
    const board = rbox(2.6, 0.7, 0.14, 0.12, '#fff7e6');
    board.position.set(x, 3.5, -6.2);
    b.add(board);
    const stripe = rbox(2.4, 0.2, 0.16, 0.08, s[0]);
    stripe.position.set(x, 3.5, -6.1);
    b.add(stripe);
  });
  b.interact('market', 0, -1.5, 6, 'market', 'Chợ Phố Sao', { stalls: stalls.map((s) => s[3]) });

  // cửa hàng góc tây bắc
  const shop = makeHouse({ w: 8, d: 6, h: 3.2, wall: '#ffd9a8', roof: '#3f8fe0', door: '#8a5a34', trim: '#fff6e6' });
  b.add(shop, -28, 0, -23, 0);
  b.collide(-28, -23, 4.6);
  const shopSign = rbox(4.2, 1.0, 0.2, 0.2, '#fff6e6');
  b.add(shopSign, -28, 3.9, -19.7);
  b.add(rbox(3.6, 0.3, 0.24, 0.1, '#3f8fe0'), -28, 3.9, -19.6);
  // mái hiên sọc
  for (let i = 0; i < 6; i++) {
    b.add(rbox(1.5, 0.14, 2.2, 0.06, i % 2 ? '#3f8fe0' : '#fff4e2'), -31.25 + i * 1.5, 3.0, -19.4).rotation.x = 0.16;
  }
  b.interact('shop', -28, -17.2, 3.2, 'shop', 'Cửa hàng');

  // quán ăn riêng
  const rest = makeHouse({ w: 8.6, d: 6, h: 3.0, wall: '#ffd0b0', roof: '#e2573f', door: '#7a4a2a', trim: '#fff1d6', chimney: true });
  b.add(rest, 28, 0, -23, 0);
  b.collide(28, -23, 4.8);
  addSmoke(b, 30.2, 5.2, -24.4, '#f7f2ea', 3);
  b.add(rbox(4.6, 1.0, 0.2, 0.2, '#fff6e6'), 28, 3.8, -19.7);
  b.add(rbox(4.0, 0.3, 0.24, 0.1, '#e2573f'), 28, 3.8, -19.6);
  // bàn ghế trước quán
  for (const [x, z] of [[23.5, -16.5], [32.5, -16.5]]) {
    const table = cylinder(0.7, 0.7, 0.12, '#f0c48a', 16);
    table.position.set(x, 0.9, z);
    b.add(table);
    const leg = cylinder(0.1, 0.14, 0.85, '#8a5a34', 10);
    leg.position.set(x, 0.42, z);
    b.add(leg);
    b.collide(x, z, 0.8);
  }
  b.interact('restaurant', 28, -17.2, 3.2, 'restaurant', 'Quán ăn của bạn');

  // đài phát thanh + cột phát sóng
  const studio = makeHouse({ w: 6.4, d: 5, h: 2.8, wall: '#e9f1ff', roof: '#6a5ad6', door: '#4a6fb5', trim: '#ffffff' });
  b.add(studio, 12, 0, -25, 0);
  b.collide(12, -25, 4);
  const tower = group(0, 0, -29);
  const tLeg = cylinder(1.5, 2.4, 15, '#9aa3b5', 8, { rough: 0.5, metal: 0.3 });
  tLeg.position.y = 7.5;
  tower.add(tLeg);
  for (const y of [4, 8, 12]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4 - y * 0.1, 0.14, 8, 24), mat('#ff6f6f', { emissive: '#ff6f6f', emissiveIntensity: 0.7 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    tower.add(ring);
  }
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), glowMat('#ff5f5f', 1.1));
  tip.position.y = 15.6;
  tower.add(tip);
  const tc = cylinder(0.25, 0.25, 1.6, '#9aa3b5', 8);
  tc.position.y = 15.0;
  tower.add(tc);
  b.add(tower);
  b.collide(0, -29, 2.6);
  b.update((t) => {
    tip.scale.setScalar(1 + Math.sin(t * 4) * 0.18);
    tower.rotation.y = Math.sin(t * 0.4) * 0.06;
  });
  b.interact('radio', 6, -21.5, 3.4, 'radio', 'Đài phát thanh');

  // phiên chợ đấu giá
  const auc = group(22, 0, 13.5);
  const aucBase = rbox(6, 0.3, 3.6, 0.15, '#b5835a');
  aucBase.position.set(0, 0.15, 0);
  auc.add(aucBase);
  const aucDesk = rbox(1.3, 1.1, 1.0, 0.14, '#8a5a34');
  aucDesk.position.set(-1.6, 0.85, -0.5);
  auc.add(aucDesk);
  const gavel = rbox(0.5, 0.25, 0.25, 0.08, '#d9a066');
  gavel.position.set(-1.6, 1.6, -0.5);
  auc.add(gavel);
  const lampA = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), glowMat('#ffe066', 0.9));
  lampA.position.set(2.4, 2.6, -1.3);
  auc.add(lampA);
  auc.add(cylinder(0.07, 0.07, 2.6, '#4a4550', 8).translateX(2.4).translateY(1.3) as THREE.Object3D);
  b.add(auc);
  b.update((t) => {
    gavel.rotation.z = Math.sin(t * 3) * 0.25;
  });
  b.collide(22, 13.5, 2.6);
  b.interact('auction', 22, 17, 3, 'auction', 'Phiên chợ đấu giá');

  // tiệm chỉ mở khi mưa
  const rain = group(-36, 0, 15.5);
  rain.add(rbox(4, 2.6, 3, 0.25, '#c9a8ff', { rough: 0.6 }).translateY(1.3) as THREE.Object3D);
  const rRoof = cone(2.9, 1.5, '#6a5ad6', 10);
  rRoof.position.y = 3.3;
  rain.add(rRoof);
  const rDoor = rbox(1.2, 1.7, 0.16, 0.2, '#4a3f86');
  rDoor.position.set(0, 0.9, 1.52);
  rain.add(rDoor);
  for (const sx of [-1.2, 1.2]) {
    const drop = sphere(0.22, '#bfe6ff', 0.8, 1.2, 0.8, { transparent: true, opacity: 0.85, emissive: '#8fd0ff', emissiveIntensity: 0.5, rough: 0.2 });
    drop.position.set(sx, 2.1, 1.55);
    rain.add(drop);
  }
  b.add(rain);
  b.collide(-36, 15.5, 2.6);
  b.interact('rainshop', -36, 18.6, 2.6, 'rainshop', 'Tiệm chỉ mở khi mưa');

  // trạm xe buýt
  const busG = group(38, 0, 13);
  busG.add(cylinder(0.08, 0.09, 2.9, '#4a6fb5', 8).translateY(1.45) as THREE.Object3D);
  const sign = rbox(1.3, 0.9, 0.14, 0.12, '#3f8fe0');
  sign.position.set(0, 2.9, 0);
  busG.add(sign);
  const sb = bench('#c98a4a');
  sb.position.set(1.4, 0, 0.2);
  sb.rotation.y = Math.PI / 2;
  busG.add(sb);
  b.add(busG);
  b.collide(38, 13, 1.2);
  b.interact('bus', 36, 13, 3, 'bus', 'Trạm xe buýt');

  // đèn, cây, trang trí
  for (const x of [-38, -26, -14, -2, 10, 22, 34]) {
    b.add(lampPost('#ffe9a0', 3.2), x, 0, 11.6);
    b.collide(x, 11.6, 0.35);
  }
  for (const [x, z] of [[-40, -10], [-16, -8], [40, -10], [-8, 18], [8, 20], [30, 20], [-24, 22]]) {
    const t = treeRound(0.85 + rng() * 0.3, rng() < 0.5 ? '#4bb85a' : '#3fa64a');
    b.add(t, x, 0, z, rng() * 6);
    sway(b, t, rng() * 6, 0.03);
    b.collide(x, z, 0.8);
  }
  for (const [x, z] of [[-34, 2.3], [-10, 9.7], [14, 2.3], [34, 9.7]]) {
    b.add(bush(rng() < 0.5 ? '#46b357' : '#5cc766', 0.85), x, 0, z);
  }
  // cờ / băng rôn nhiều màu
  for (const [x, z, c] of [[-6, -3, '#ffe066'], [6, -3, '#ff8fb3'], [24, -3, '#8fd0ff'], [-18, -3, '#c9a8ff'], [36, -3, '#8fe05e']] as [number, number, string][]) {
    b.add(rbox(0.9, 0.6, 0.08, 0.16, c), x, 3.0, z);
  }
  // khách đi chợ (vài con thú cho sinh động)
  const c1 = makeCritter('meo');
  b.add(c1.group, -32, 0, 2.4);
  b.update((t, dt) => {
    c1.group.position.x = -32 + Math.sin(t * 0.35) * 5;
    c1.group.rotation.y = Math.cos(t * 0.35) > 0 ? Math.PI / 2 : -Math.PI / 2;
    c1.update(t, dt);
  });
  // bảng giá treo cạnh chợ
  const priceBoard = group(-33, 0, -2.2);
  priceBoard.add(rbox(0.2, 2.4, 0.2, 0.06, '#8a5a34').translateY(1.2) as THREE.Object3D);
  const pb = rbox(2.6, 1.7, 0.16, 0.14, '#2f4a3a');
  pb.position.y = 2.6;
  priceBoard.add(pb);
  for (let r = 0; r < 4; r++) {
    priceBoard.add(rbox(2.0, 0.1, 0.18, 0.04, r % 2 ? '#ffe066' : '#8fe05e').translateY(3.1 - r * 0.34) as THREE.Object3D);
  }
  b.add(priceBoard);
  b.collide(-33, -2.2, 0.6);

  addFloaters(b, { count: 10, colors: ['#ffe066', '#ff8fb3', '#8fd0ff', '#c9a8ff'], area: { x: 0, z: 2, w: 80, d: 30 }, yMin: 2.5, yMax: 8, size: 0.13, drift: 1.2 });

  for (const [x, z] of [[-30, 4], [-18, 4], [-8, 3.6], [10, 4.2], [18, 4], [30, 4], [6, -2.6], [-10, 8.4], [16, 8.4], [36, 8.4], [-36, 3], [-22, 16], [2, 16]]) b.spot(x, z);
  return b.build({ x: 0, z: 2.2 }, { minX: -43, maxX: 43, minZ: -33, maxZ: 33 });
}

// ============================================================
// 4. CÔNG VIÊN (90×90)
// ============================================================
export function buildPark(): ZoneBuild {
  const b = new ZoneBuilder();
  b.add(makeIslandBase(90, 90, '#7fd45a', '#b5794a'));
  const rng = seededRngLocal(44);

  // hồ lớn hình bầu dục ở (6,-6), rx 17, rz 12
  b.add(rbox(37, 0.1, 27.5, 12, '#efdca4', { rough: 0.9 }), 6, 0.04, -6);
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 0.12, 40),
    new THREE.MeshStandardMaterial({ color: '#46b4ea', roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.95 }),
  );
  water.scale.set(16.2, 1, 11.4);
  water.position.set(6, 0.09, -6);
  water.receiveShadow = true;
  b.add(water);
  // đá quanh hồ
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const r = 0.45 + (i % 3) * 0.14;
    b.add(rock(r, i % 2 ? '#c9cfd8' : '#dfe4ea'), 6 + Math.cos(a) * 17.2, 0, -6 + Math.sin(a) * 12.2);
  }
  b.collide(-6, -6, 8.6);
  b.collide(6, -6, 9.6);
  b.collide(17, -6, 6.8);
  // vịt bơi
  const ducks: { c: ReturnType<typeof makeCritter>; ph: number; r: number }[] = [];
  for (let i = 0; i < 3; i++) {
    const d = makeCritter('vit');
    b.add(d.group, 6, 0.1, -4);
    ducks.push({ c: d, ph: i * 2.1, r: 4.5 + i * 1.8 });
  }
  b.update((t, dt) => {
    for (const dk of ducks) {
      const a = t * 0.25 + dk.ph;
      dk.c.group.position.set(4 + Math.cos(a) * dk.r * 1.6, 0.12, -6 + Math.sin(a) * dk.r * 0.7);
      dk.c.group.rotation.y = -a + Math.PI / 2;
      dk.c.update(t + dk.ph, dt);
    }
  });
  // nước lăn tăn
  const ripple = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.05, 6, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45 }));
  ripple.rotation.x = Math.PI / 2;
  ripple.position.set(10, 0.17, -8);
  b.add(ripple);
  b.update((t) => {
    const s = 1 + ((t * 0.4) % 1) * 2.2;
    ripple.scale.set(s, s, 1);
    (ripple.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - ((t * 0.4) % 1));
  });

  // cây anh đào quanh hồ
  const cherryPos: [number, number, number][] = [
    [-18, -20, 1.5], [-11, -26, 1.25], [-28, -6, 1.35], [-20, 12, 1.15], [26, -24, 1.4], [34, -8, 1.2],
    [30, 8, 1.25], [22, 16, 1.0], [-4, 22, 1.15], [34, -26, 0.95],
  ];
  cherryPos.forEach(([x, z, s], i) => {
    const t = treeCherry(s);
    b.add(t, x, 0, z, i * 0.9);
    sway(b, t, i * 1.1, 0.03);
    b.collide(x, z, 0.8);
  });
  // cây xanh khác
  for (const [x, z, s] of [[-34, 26, 1.1], [-42, 10, 1.2], [38, 30, 1.15], [42, -24, 1.0], [-38, -32, 1.2], [8, 34, 1.0], [-24, 34, 1.05]]) {
    const t = treeRound(s, rng() < 0.5 ? '#3fa64a' : '#4bb85a');
    b.add(t, x, 0, z, rng() * 6);
    sway(b, t, rng() * 6, 0.03);
    b.collide(x, z, 0.85);
  }
  // bụi và hoa
  for (let i = 0; i < 14; i++) {
    const x = -40 + rng() * 80;
    const z = -36 + rng() * 76;
    if (Math.abs(x - 6) < 21 && Math.abs(z + 6) < 16) continue;
    if (Math.abs(x) < 7 && z > 18) continue;
    b.add(bush(['#46b357', '#5cc766', '#3a9d4a'][i % 3], 0.7 + rng() * 0.4), x, 0, z);
  }
  for (const [x, z] of [[-14, 16], [18, 20], [-30, 8], [14, -24], [-8, -22], [36, 18], [-36, 32]]) {
    b.add(flowerClump(['#ff8fb3', '#ffe066', '#ffffff', '#c9a8ff', '#ffb347'], 8, rng), x, 0, z);
  }

  // cây cổ thụ biết kể chuyện
  const big = group(-30, 0, -26);
  const trunk = cylinder(1.7, 2.5, 5.4, '#7a5238', 16, { rough: 0.9 });
  trunk.position.y = 2.7;
  big.add(trunk);
  for (const [x, y, z, r] of [[0, 8.6, 0, 4.2], [-3.8, 7, 0.6, 2.9], [3.8, 7.2, -0.4, 3.0], [0.6, 9.6, 2.4, 2.6], [-1, 7.4, -3.4, 2.8]]) {
    const c = sphere(r, '#2f9a52', 1, 0.82, 1);
    c.position.set(x, y, z);
    big.add(c);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const lant = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), glowMat('#ffe066', 1));
    lant.position.set(0 + Math.cos(a) * 4.2, 5.2 - (i % 2) * 0.6, 0 + Math.sin(a) * 4.2);
    big.add(lant);
  }
  b.add(big);
  b.collide(-30, -26, 3.2);
  b.interact('storytree', -30, -20.6, 3.6, 'storytree', 'Cây cổ thụ');

  // câu cá hồ công cộng
  const dockG = group(0, 0, 7.2);
  for (let i = 0; i < 4; i++) {
    const plank = rbox(2.4, 0.16, 0.9, 0.08, '#b5835a');
    plank.position.set(0, 0.16, i * 0.9);
    dockG.add(plank);
  }
  b.add(dockG, -2, 0, 2);
  b.add(bench('#c98a4a'), 8, 0, 8.6, 0.1);
  b.interact('lake', -2, 6.6, 3.4, 'fishing', 'Câu cá hồ công viên', { spot: 'hoCongVien' });

  // thả diều
  const kiteArea = group(28, 0, 20);
  const kite = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), mat('#ff6f9c', { rough: 0.5 }));
  kite.scale.set(1, 1.25, 0.25);
  kite.position.set(0, 9, 0);
  b.add(kite);
  const kiteTail = cylinder(0.03, 0.03, 3, '#ffe066', 6);
  kiteTail.position.set(0, 6.8, 0);
  b.add(kiteTail);
  b.update((t) => {
    kite.position.x = 28 + Math.sin(t * 0.9) * 1.6;
    kite.position.y = 9 + Math.sin(t * 1.7) * 0.7;
    kite.rotation.z = Math.sin(t * 0.9) * 0.25;
    kiteTail.position.x = kite.position.x;
    kiteTail.rotation.z = Math.sin(t * 0.9) * 0.35;
  });
  b.interact('kite', 27, 22, 3.2, 'kite', 'Thả diều');
  // picnic
  const picnic = group(19, 0, 22);
  const blanket = rbox(4.2, 0.08, 3.0, 0.3, '#ff9ec7');
  blanket.position.set(0, 0.06, 0);
  picnic.add(blanket);
  for (let i = 0; i < 4; i++) {
    const stripe = rbox(0.7, 0.1, 3.0, 0.08, '#fff4e2');
    stripe.position.set(-1.4 + i * 0.95, 0.09, 0);
    picnic.add(stripe);
  }
  const basket = cylinder(0.45, 0.38, 0.5, '#c98a4a', 14);
  basket.position.set(1.2, 0.35, 0.6);
  picnic.add(basket);
  b.add(picnic);
  b.interact('picnic', 19, 25, 3, 'picnic', 'Picnic');

  // trạm xe buýt
  const busG = group(0, 0, 38);
  busG.add(cylinder(0.08, 0.09, 2.9, '#4a6fb5', 8).translateY(1.45) as THREE.Object3D);
  const sign = rbox(1.3, 0.9, 0.14, 0.12, '#3f8fe0');
  sign.position.set(0, 2.9, 0);
  busG.add(sign);
  const sb = bench('#c98a4a');
  sb.position.set(1.5, 0, 0);
  busG.add(sb);
  b.add(busG);
  b.collide(0, 38, 1.2);
  b.interact('bus', 0, 35.5, 3, 'bus', 'Trạm xe buýt');

  // đèn, ghế, đá
  for (const [x, z] of [[-16, 4], [22, -2], [-10, -24], [24, 12], [10, 26], [-34, 4]]) {
    b.add(lampPost('#ffe9a0', 3.0), x, 0, z);
    b.collide(x, z, 0.35);
  }
  for (const [x, z, ry] of [[-12, -6, 0.9], [24, -8, -0.9], [-4, 14, 0]] as [number, number, number][]) {
    b.add(bench('#c98a4a'), x, 0, z, ry);
  }
  for (const [x, z, s] of [[2, 14, 0.9], [-14, 8, 0.7], [28, -14, 0.8], [-2, -24, 0.6]]) b.add(rock(s, '#b8c0ca'), x, 0, z);

  // cánh hoa anh đào rơi
  addFloaters(b, { count: 46, colors: ['#ffc0dc', '#ffd9ea', '#ff9ec7'], area: { x: 0, z: 0, w: 84, d: 84 }, yMin: 0.4, yMax: 9, size: 0.16, drift: 2.2 });
  // bướm
  for (let i = 0; i < 3; i++) {
    const bf = makeCritter('buom');
    b.add(bf.group, -14 + i * 16, 0, 10 - i * 6);
    b.update((t, dt) => bf.update(t + i * 2.1, dt));
  }

  for (const [x, z] of [[-12, 12], [14, 12], [26, 4], [-24, 6], [2, 20], [-20, -12], [18, -20], [20, 28], [-8, -14]]) b.spot(x, z);
  return b.build({ x: 2, z: 15 }, { minX: -43, maxX: 43, minZ: -43, maxZ: 43 });
}

// ============================================================
// 5. BÃI BIỂN (120×60)
// ============================================================
export function buildBeach(): ZoneBuild {
  const b = new ZoneBuilder();
  b.add(makeIslandBase(120, 60, '#f2d98f', '#c9a35a'));
  const rng = seededRngLocal(55);

  // mặt biển ở nửa bắc (z < 2)
  const seaMat = new THREE.MeshStandardMaterial({ color: '#37b0e8', roughness: 0.12, metalness: 0.08, transparent: true, opacity: 0.96 });
  const sea = new THREE.Mesh(new THREE.BoxGeometry(119, 0.3, 29), seaMat);
  sea.position.set(0, 0.0, -13.2);
  sea.receiveShadow = true;
  b.add(sea);
  const shallow = new THREE.Mesh(new THREE.BoxGeometry(119, 0.12, 3.4), new THREE.MeshStandardMaterial({ color: '#7fd8f5', roughness: 0.15, transparent: true, opacity: 0.85 }));
  shallow.position.set(0, 0.13, 0.2);
  b.add(shallow);
  // mép cát ướt
  b.add(rbox(119.6, 0.08, 2.2, 0.4, '#e6c987', { rough: 0.6 }), 0, 0.08, 1.6);
  // sóng lăn tăn
  const waves: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const w = rbox(16 + i * 3, 0.1, 0.55, 0.25, '#ffffff', { transparent: true, opacity: 0.7, rough: 0.4 });
    b.add(w, -50 + i * 22, 0.2, -2 - i * 4.5);
    waves.push(w);
  }
  b.update((t) => {
    waves.forEach((w, i) => {
      w.position.x = -50 + i * 22 + Math.sin(t * 0.35 + i * 1.4) * 6;
      w.position.z = -1.8 - i * 4.5 + Math.sin(t * 0.6 + i) * 0.7;
      (w.material as THREE.MeshStandardMaterial).opacity = 0.45 + 0.35 * Math.abs(Math.sin(t * 0.8 + i));
    });
  });

  // cầu gỗ + thuyền
  const pier = group(10, 0, -12);
  for (let i = 0; i < 15; i++) {
    const plank = rbox(3.2, 0.18, 1.3, 0.08, i % 2 ? '#b5835a' : '#c99262');
    plank.position.set(0, 0.5, i * 1.0);
    pier.add(plank);
  }
  for (const [sx, sz] of [[-1.4, 0.5], [1.4, 0.5], [-1.4, 7], [1.4, 7], [-1.4, 13.5], [1.4, 13.5]]) {
    const pp = cylinder(0.16, 0.18, 2.2, '#8a5a34', 8);
    pp.position.set(sx, 0.7, sz);
    pier.add(pp);
  }
  b.add(pier);
  const boat = group(10, 0.3, -15.5);
  const hull = sphere(0.9, '#e2573f', 0.75, 0.55, 1.6, { rough: 0.6 });
  boat.add(hull);
  const sail = cylinder(0.06, 0.06, 2.0, '#8a5a34', 8);
  sail.position.y = 1.2;
  boat.add(sail);
  const sailCloth = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.5, 3), mat('#fff4e2', { rough: 0.7 }));
  sailCloth.scale.set(1, 1, 0.12);
  sailCloth.position.set(0.3, 1.4, 0);
  sailCloth.rotation.z = -0.5;
  boat.add(sailCloth);
  b.add(boat);
  b.update((t) => {
    boat.position.y = 0.32 + Math.sin(t * 1.4) * 0.1;
    boat.rotation.z = Math.sin(t * 1.1) * 0.06;
  });

  // dừa
  for (const [x, z, s] of [[-30, 6, 1.2], [-42, 12, 1.0], [22, 7, 1.25], [38, 5, 1.1], [48, 14, 1.15], [-18, 18, 1.0], [16, 20, 1.05]]) {
    const t = palmTree(s);
    b.add(t, x, 0, z, rng() * 6);
    sway(b, t, rng() * 6, 0.045);
    b.collide(x, z, 0.6);
  }
  // dù che nắng + khăn
  const umbrellas: [number, number, string][] = [[-8, 10, '#e84a4a'], [2, 12, '#8a5ad6'], [-20, 10, '#3f8fe0'], [30, 14, '#f29a2e']];
  umbrellas.forEach(([x, z, c], i) => {
    b.add(beachUmbrella(c), x, 0, z, i * 0.7);
    b.collide(x, z, 0.4);
    b.add(rbox(2.6, 0.06, 1.3, 0.2, ['#8fd0ff', '#ffc0dc', '#ffe066', '#b9f2c8'][i % 4]), x + 1.3, 0.1, z + 0.4, 0.2);
  });
  // lâu đài cát
  const castle = group(-12, 0, 15);
  castle.add(cylinder(1.6, 2.0, 1.0, '#e6c987', 18, { rough: 0.95 }).translateY(0.5) as THREE.Object3D);
  for (const [x, z, h] of [[-1.1, 0.6, 2.0], [1.1, 0.6, 1.8], [0, -0.8, 2.5]] as [number, number, number][]) {
    const t = cylinder(0.5, 0.62, h, '#edcf8f', 14, { rough: 0.95 });
    t.position.set(x, 0.9 + h / 2, z);
    castle.add(t);
    const c = cone(0.66, 0.8, '#e2573f', 14);
    c.position.set(x, 0.9 + h + 0.35, z);
    castle.add(c);
  }
  b.add(castle);
  b.collide(-12, 15, 2.2);
  b.interact('sandcastle', -12, 18.2, 2.8, 'sandcastle', 'Lâu đài cát');

  // bảng đua ván
  const surf = group(26, 0, 5.5);
  for (let i = 0; i < 3; i++) {
    const boardM = rbox(0.7, 2.2, 0.12, 0.3, ['#ff8f3c', '#3fbfe8', '#c9a8ff'][i]);
    boardM.position.set(-0.9 + i * 0.9, 1.1, 0);
    boardM.rotation.z = (i - 1) * 0.08;
    surf.add(boardM);
  }
  b.add(surf);
  b.interact('surf', 26, 8.2, 2.8, 'surf', 'Đua ván');

  // chỗ đào báu vật
  const digs: [number, number][] = [[42, 10], [50, 18], [-36, 20]];
  digs.forEach(([x, z], i) => {
    b.add(sphere(0.8, '#e8c47e', 1.4, 0.45, 1.1, { rough: 0.95 }), x, 0.15, z);
    b.add(sphere(0.2, '#c9a35a', 1, 0.6, 1), x + 0.4, 0.5, z + 0.2);
    b.interact('dig-' + i, x, z + 1.8, 2.6, 'dig', 'Đào báu vật', { spot: i });
  });

  // chai thư
  const bottle = group(-26, 0, 4.2);
  const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.62, 12), new THREE.MeshStandardMaterial({ color: '#8fd8c8', transparent: true, opacity: 0.75, roughness: 0.1 }));
  bm.rotation.z = Math.PI / 2 - 0.2;
  bm.position.y = 0.22;
  bottle.add(bm);
  const note = cylinder(0.07, 0.07, 0.4, '#fff0c2', 8);
  note.rotation.z = Math.PI / 2 - 0.2;
  note.position.set(0, 0.22, 0);
  bottle.add(note);
  b.add(bottle);
  b.update((t) => {
    bottle.position.y = Math.sin(t * 1.6) * 0.06;
    bottle.rotation.y = t * 0.2;
  });
  b.interact('bottle', -26, 6, 2.6, 'bottle', 'Chai thư trôi dạt');

  // câu cá biển (đầu cầu)
  b.add(bench('#c98a4a'), 13.2, 0, 2.4, 0.4);
  b.interact('sea', 9, 3.4, 3.2, 'fishing', 'Câu cá biển', { spot: 'bien' });

  // câu cáo / hải âu
  for (let i = 0; i < 4; i++) {
    const bird = makeCritter('haiAu');
    b.add(bird.group, -40 + i * 22, 0, -12 - (i % 2) * 6);
    b.update((t, dt) => {
      bird.group.position.x = -50 + ((t * 3 + i * 24) % 100);
      bird.group.position.z = -10 - i * 3 + Math.sin(t * 0.5 + i) * 3;
      bird.group.rotation.y = Math.PI / 2;
      bird.update(t + i, dt);
    });
  }
  // cỏ biển & vỏ sò
  for (let i = 0; i < 10; i++) {
    b.add(sphere(0.2, ['#ffd0e4', '#fff4e2', '#ffb347'][i % 3], 1.2, 0.5, 1, { rough: 0.5 }), -44 + rng() * 88, 0.1, 4 + rng() * 24);
  }

  // Cá Voi Mây (hiện vào ngày đầu mỗi mùa)
  const whale = group(20, 13, -22);
  const wBody = sphere(3.2, '#8fb8f2', 1.5, 0.95, 2.6, { rough: 0.6 });
  whale.add(wBody);
  const wBelly = sphere(2.5, '#e6f0ff', 1.35, 0.8, 2.2, { rough: 0.6 });
  wBelly.position.set(0, -0.7, 0.1);
  whale.add(wBelly);
  for (const sx of [-1, 1]) {
    const fin = sphere(1.3, '#7aa8ea', 1.4, 0.3, 0.9, { rough: 0.6 });
    fin.position.set(4.6 * sx, -0.2, 0);
    fin.rotation.z = 0.3 * sx;
    whale.add(fin);
    const eye = sphere(0.24, '#2b1a2e');
    eye.position.set(2.6 * sx, 0.4, 4.0);
    whale.add(eye);
  }
  const tail = cone(2.2, 2.8, '#7aa8ea', 10);
  tail.rotation.x = -Math.PI / 2;
  tail.scale.set(1, 1, 0.5);
  tail.position.set(0, 0.6, -8);
  whale.add(tail);
  for (const [x, y, z, r] of [[-2, 2.8, 3, 1.2], [1.5, 3.1, 1, 1.4], [4, 2.4, -3, 1.1]]) {
    const puff = sphere(r, '#ffffff', 1.2, 0.9, 1, { rough: 1 });
    puff.position.set(x, y, z);
    whale.add(puff);
  }
  b.add(whale);
  b.update((t, _dt, now, game) => {
    whale.visible = game.whaleIsHere(now);
    whale.position.x = 20 + Math.sin(t * 0.15) * 16;
    whale.position.y = 13 + Math.sin(t * 0.5) * 1.2;
    whale.rotation.y = Math.cos(t * 0.15) * 0.25;
  });
  b.interact('whale', 20, 6, 4, 'whale', 'Cá Voi Mây');

  // trạm xe buýt
  const busG = group(-46, 0, 24);
  busG.add(cylinder(0.08, 0.09, 2.9, '#4a6fb5', 8).translateY(1.45) as THREE.Object3D);
  const sign = rbox(1.3, 0.9, 0.14, 0.12, '#3f8fe0');
  sign.position.set(0, 2.9, 0);
  busG.add(sign);
  const sb = bench('#c98a4a');
  sb.position.set(1.5, 0, 0);
  busG.add(sb);
  b.add(busG);
  b.collide(-46, 24, 1.2);
  b.interact('bus', -44, 23.5, 3, 'bus', 'Trạm xe buýt');

  for (const [x, z] of [[-32, 14], [-10, 22], [8, 18], [34, 22], [44, 22], [-20, 14]]) {
    const t = treeRound(0.8, '#4bb85a');
    b.add(t, x, 0, z, rng() * 6);
    b.collide(x, z, 0.7);
  }
  addFloaters(b, { count: 10, colors: ['#ffffff', '#ffe9a8'], area: { x: 0, z: 8, w: 100, d: 20 }, yMin: 2, yMax: 9, size: 0.14, drift: 2.5 });

  for (const [x, z] of [[-22, 16], [4, 16], [26, 16], [36, 24], [-4, 8], [48, 24], [-38, 12]]) b.spot(x, z);
  return b.build({ x: -15, z: 17.5 }, { minX: -58, maxX: 58, minZ: 2.2, maxZ: 28 });
}
