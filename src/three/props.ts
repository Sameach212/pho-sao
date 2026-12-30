import * as THREE from 'three';
import { box, capsule, cone, cylinder, glowMat, group, mat, rbox, shade, sphere, torus } from './util';

export interface Critter {
  group: THREE.Group;
  update(t: number, dt: number): void;
  setMoving?(m: boolean): void;
}

// ---------- Nền khu ----------
export function makeIslandBase(w: number, d: number, top = '#7fcf55', side = '#b5794a', thick = 1.4): THREE.Group {
  const g = new THREE.Group();
  const slab = rbox(w, thick, d, 0.9, side, { rough: 0.8 });
  slab.position.y = -thick / 2 - 0.02;
  g.add(slab);
  const topSlab = rbox(w - 0.5, 0.5, d - 0.5, 0.8, top, { rough: 0.85 });
  topSlab.position.y = -0.25;
  g.add(topSlab);
  return g;
}

export function groundPatch(w: number, d: number, color: string, x = 0, z = 0, y = 0.03, r = 0.3): THREE.Mesh {
  const m = rbox(w, 0.08, d, r, color, { rough: 0.85 });
  m.position.set(x, y, z);
  m.castShadow = false;
  return m;
}

export function dirtPatch(r: number, color = '#9c6a3f', x = 0, z = 0, y = 0.04): THREE.Mesh {
  const m = cylinder(r, r * 1.03, 0.08, color, 22, { rough: 0.9 });
  m.position.set(x, y, z);
  m.castShadow = false;
  return m;
}

// ---------- Cây cối ----------
export function treeRound(scale = 1, leaf = '#3fa64a', trunk = '#8a5a34'): THREE.Group {
  const g = new THREE.Group();
  const t = capsule(0.22 * scale, 0.9 * scale, trunk, { rough: 0.8 });
  t.position.y = 0.65 * scale;
  g.add(t);
  const crown = sphere(1.05 * scale, leaf, 1, 0.92, 1);
  crown.position.y = 2.0 * scale;
  g.add(crown);
  const c2 = sphere(0.72 * scale, '#4dbb57', 1, 0.9, 1);
  c2.position.set(0.55 * scale, 1.75 * scale, 0.3 * scale);
  g.add(c2);
  const c3 = sphere(0.66 * scale, '#379a44', 1, 0.9, 1);
  c3.position.set(-0.5 * scale, 1.7 * scale, -0.25 * scale);
  g.add(c3);
  return shade(g);
}

export function treePine(scale = 1, color = '#2f8f52'): THREE.Group {
  const g = new THREE.Group();
  const t = capsule(0.2 * scale, 0.7 * scale, '#7a5230', { rough: 0.85 });
  t.position.y = 0.5 * scale;
  g.add(t);
  for (let i = 0; i < 3; i++) {
    const c = cone((1.05 - i * 0.24) * scale, (1.25 - i * 0.15) * scale, i === 1 ? '#37a05c' : color, 14);
    c.position.y = (1.35 + i * 0.72) * scale;
    g.add(c);
  }
  return shade(g);
}

export function treeCherry(scale = 1): THREE.Group {
  const g = treeRound(scale, '#ff9ec7', '#8a5a48');
  const flo = sphere(0.45 * scale, '#ffd0e4', 1, 0.9, 1);
  flo.position.set(-0.35 * scale, 2.2 * scale, 0.45 * scale);
  g.add(flo);
  return g;
}

export function treeGlow(scale = 1, color = '#8f6bff', leaf = '#6fe0d2'): THREE.Group {
  const g = new THREE.Group();
  const t = capsule(0.2 * scale, 0.85 * scale, '#4a3a8a', { rough: 0.8 });
  t.position.y = 0.6 * scale;
  g.add(t);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.0 * scale, 20, 14), glowMat(color, 0.75));
  crown.scale.set(1, 0.95, 1);
  crown.position.y = 1.95 * scale;
  g.add(crown);
  const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.62 * scale, 18, 12), glowMat(leaf, 0.7));
  c2.position.set(0.55 * scale, 1.7 * scale, 0.2 * scale);
  g.add(c2);
  return g;
}

export function palmTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = cylinder(0.16 * scale, 0.24 * scale, 2.4 * scale, '#b98a55', 10, { rough: 0.85 });
  trunk.position.y = 1.2 * scale;
  trunk.rotation.z = 0.08;
  g.add(trunk);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = sphere(0.95 * scale, i % 2 ? '#3fb85a' : '#34a652', 1.0, 0.16, 0.42);
    leaf.position.set(Math.cos(a) * 0.85 * scale, 2.45 * scale, Math.sin(a) * 0.85 * scale);
    leaf.rotation.y = -a;
    leaf.rotation.z = 0.35;
    g.add(leaf);
  }
  const nut = sphere(0.17 * scale, '#8a5a34');
  nut.position.set(0.12 * scale, 2.28 * scale, 0.1 * scale);
  g.add(nut);
  return shade(g);
}

export function bush(color = '#46b357', scale = 1): THREE.Group {
  const g = new THREE.Group();
  const a = sphere(0.5 * scale, color, 1.15, 0.85, 1);
  a.position.y = 0.38 * scale;
  g.add(a);
  const b = sphere(0.36 * scale, '#5cc766', 1, 0.85, 1);
  b.position.set(0.4 * scale, 0.3 * scale, 0.15 * scale);
  g.add(b);
  const c = sphere(0.3 * scale, '#3a9d4a', 1, 0.85, 1);
  c.position.set(-0.38 * scale, 0.28 * scale, -0.1 * scale);
  g.add(c);
  return shade(g);
}

export function flowerClump(colors: string[] = ['#ff8fb3', '#ffe066', '#ffffff', '#c9a8ff'], count = 5, rng: () => number = Math.random): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const x = (rng() - 0.5) * 1.6;
    const z = (rng() - 0.5) * 1.6;
    const stem = cylinder(0.025, 0.03, 0.28, '#4a9c4a', 6);
    stem.position.set(x, 0.14, z);
    g.add(stem);
    const head = sphere(0.11, colors[Math.floor(rng() * colors.length)], 1, 0.75, 1, { rough: 0.5 });
    head.position.set(x, 0.32, z);
    g.add(head);
    const core = sphere(0.045, '#ffe066');
    core.position.set(x, 0.37, z);
    g.add(core);
  }
  return shade(g, false, true);
}

export function rock(scale = 1, color = '#9aa3ad'): THREE.Group {
  const g = new THREE.Group();
  const a = sphere(0.6 * scale, color, 1.2, 0.8, 1, { rough: 0.9 });
  a.position.y = 0.35 * scale;
  g.add(a);
  const b = sphere(0.4 * scale, '#b3bcc6', 1, 0.85, 1, { rough: 0.9 });
  b.position.set(0.45 * scale, 0.28 * scale, 0.2 * scale);
  g.add(b);
  return shade(g);
}

export function mushroom(scale = 1, cap = '#e84a4a', stemColor = '#fff1dc'): THREE.Group {
  const g = new THREE.Group();
  const s = cylinder(0.16 * scale, 0.22 * scale, 0.5 * scale, stemColor, 12, { rough: 0.7 });
  s.position.y = 0.25 * scale;
  g.add(s);
  const c = new THREE.Mesh(
    new THREE.SphereGeometry(0.5 * scale, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    mat(cap, { rough: 0.5 }),
  );
  c.castShadow = true;
  c.position.y = 0.48 * scale;
  g.add(c);
  for (let i = 0; i < 4; i++) {
    const dot = sphere(0.07 * scale, '#ffffff', 1, 0.4, 1);
    const a = (i / 4) * Math.PI * 2 + 0.4;
    dot.position.set(Math.cos(a) * 0.3 * scale, 0.66 * scale, Math.sin(a) * 0.3 * scale);
    g.add(dot);
  }
  return shade(g);
}

export function lampPost(color = '#ffe9a0', height = 3.2): THREE.Group {
  const g = new THREE.Group();
  const pole = cylinder(0.07, 0.1, height, '#4a4550', 10);
  pole.position.y = height / 2;
  g.add(pole);
  const base = cylinder(0.22, 0.26, 0.22, '#3c3844', 12);
  base.position.y = 0.11;
  g.add(base);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), glowMat(color, 1.1));
  bulb.position.y = height + 0.12;
  g.add(bulb);
  const cap = cone(0.3, 0.2, '#4a4550', 12);
  cap.position.y = height + 0.38;
  g.add(cap);
  return shade(g);
}

export function bench(color = '#c98a4a'): THREE.Group {
  const g = new THREE.Group();
  const seat = rbox(1.7, 0.14, 0.55, 0.06, color);
  seat.position.y = 0.55;
  g.add(seat);
  const back = rbox(1.7, 0.5, 0.12, 0.06, color);
  back.position.set(0, 0.9, -0.24);
  g.add(back);
  for (const sx of [-0.7, 0.7]) {
    const leg = rbox(0.12, 0.55, 0.5, 0.04, '#6b5a4a');
    leg.position.set(sx, 0.275, 0);
    g.add(leg);
  }
  return shade(g);
}

export function fencePost(x: number, z: number, h = 0.9, color = '#f5efe2'): THREE.Group {
  const g = new THREE.Group();
  const post = rbox(0.18, h, 0.18, 0.05, color);
  post.position.y = h / 2;
  g.add(post);
  const cap = sphere(0.12, color, 1, 1, 1);
  cap.position.y = h;
  g.add(cap);
  g.position.set(x, 0, z);
  return g;
}

/** Hàng rào từ A đến B (thẳng). */
export function fenceLine(x1: number, z1: number, x2: number, z2: number, step = 1.6, color = '#f5efe2'): THREE.Group {
  const g = new THREE.Group();
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const n = Math.max(1, Math.round(len / step));
  const ang = Math.atan2(dx, dz);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    g.add(fencePost(x1 + dx * t, z1 + dz * t, 0.8, color));
  }
  for (const y of [0.32, 0.6]) {
    const rail = rbox(0.1, 0.11, len, 0.04, color);
    rail.position.set(x1 + dx / 2, y, z1 + dz / 2);
    rail.rotation.y = ang;
    g.add(rail);
  }
  return shade(g);
}

export function cloud(scale = 1, color = '#ffffff'): THREE.Group {
  const g = new THREE.Group();
  const parts: [number, number, number, number][] = [
    [0, 0, 0, 1.0], [0.9, -0.1, 0.1, 0.75], [-0.9, -0.15, 0, 0.7], [0.35, 0.35, 0.1, 0.7], [-0.4, 0.25, -0.1, 0.6],
  ];
  for (const [x, y, z, r] of parts) {
    const m = sphere(r * scale, color, 1.2, 0.85, 1, { rough: 0.95 });
    m.position.set(x * scale, y * scale, z * scale);
    m.castShadow = false;
    g.add(m);
  }
  return g;
}

// ---------- Nhà ----------
export interface HouseOpts {
  w?: number;
  d?: number;
  h?: number;
  wall?: string;
  roof?: string;
  door?: string;
  trim?: string;
  chimney?: boolean;
  twoStory?: boolean;
}
export function makeHouse(o: HouseOpts = {}): THREE.Group {
  const w = o.w ?? 5.2;
  const d = o.d ?? 4.4;
  const h = (o.h ?? 2.6) * (o.twoStory ? 1.7 : 1);
  const wall = o.wall ?? '#ffe3bd';
  const roofC = o.roof ?? '#e2573f';
  const door = o.door ?? '#8a5a34';
  const g = new THREE.Group();
  const walls = rbox(w, h, d, 0.28, wall, { rough: 0.72 });
  walls.position.y = h / 2;
  g.add(walls);
  // mái dốc hai phía
  const pitch = 0.62;
  const rw = w + 0.9;
  const slabLen = (d + 1.0) / 2 / Math.cos(pitch);
  for (const s of [-1, 1]) {
    const slab = rbox(rw, 0.26, slabLen, 0.12, roofC, { rough: 0.7 });
    slab.position.set(0, h + 0.42 + Math.sin(pitch) * 0.02, (s * (d + 1.0)) / 4 + s * 0.02);
    slab.rotation.x = s * pitch;
    g.add(slab);
  }
  // đầu hồi
  const gableShape = new THREE.Shape();
  const gw = w - 0.1;
  const gh = Math.tan(pitch) * (d / 2);
  gableShape.moveTo(-gw / 2, 0);
  gableShape.lineTo(gw / 2, 0);
  gableShape.lineTo(0, gh);
  gableShape.lineTo(-gw / 2, 0);
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
  for (const s of [-1, 1]) {
    const gable = new THREE.Mesh(gableGeo, mat(wall, { rough: 0.72 }));
    gable.position.set(0, h, s * (d / 2 - 0.1) - 0.1);
    gable.castShadow = true;
    g.add(gable);
  }
  const ridge = rbox(rw, 0.3, 0.35, 0.14, roofC);
  ridge.position.set(0, h + 0.44 + gh - 0.02, 0);
  g.add(ridge);

  // cửa
  const doorMesh = rbox(0.95, 1.6, 0.16, 0.2, door, { rough: 0.6 });
  doorMesh.position.set(0, 0.82, d / 2 + 0.02);
  g.add(doorMesh);
  const knob = sphere(0.07, '#ffe066', 1, 1, 1, { metal: 0.4, rough: 0.3 });
  knob.position.set(0.28, 0.82, d / 2 + 0.12);
  g.add(knob);
  // bậc thềm
  const step = rbox(1.5, 0.16, 0.6, 0.06, '#d9c7ad');
  step.position.set(0, 0.08, d / 2 + 0.35);
  g.add(step);
  // cửa sổ phát sáng ấm
  const winY = h * 0.62;
  for (const sx of [-1, 1]) {
    const frame = rbox(1.0, 0.95, 0.12, 0.16, o.trim ?? '#fff1d6');
    frame.position.set(sx * (w / 4 + 0.35), winY, d / 2 + 0.03);
    g.add(frame);
    const glass = rbox(0.78, 0.72, 0.08, 0.12, '#ffe29a', { emissive: '#ffcf66', emissiveIntensity: 0.55, rough: 0.3 });
    glass.position.set(sx * (w / 4 + 0.35), winY, d / 2 + 0.08);
    g.add(glass);
  }
  if (o.twoStory) {
    for (const sx of [-1, 1]) {
      const glass = rbox(0.8, 0.75, 0.08, 0.12, '#ffe29a', { emissive: '#ffcf66', emissiveIntensity: 0.55, rough: 0.3 });
      glass.position.set(sx * (w / 4 + 0.2), h * 0.84, d / 2 + 0.03);
      g.add(glass);
    }
  }
  // cửa sổ bên hông
  for (const s of [-1, 1]) {
    const glass = rbox(0.1, 0.8, 0.9, 0.12, '#ffe29a', { emissive: '#ffcf66', emissiveIntensity: 0.5, rough: 0.3 });
    glass.position.set(s * (w / 2 + 0.02), winY, 0);
    g.add(glass);
  }
  if (o.chimney) {
    const ch = rbox(0.6, 1.3, 0.6, 0.1, '#c9765a', { rough: 0.8 });
    ch.position.set(w * 0.28, h + gh * 0.75, -d * 0.2);
    g.add(ch);
    const cap = rbox(0.74, 0.16, 0.74, 0.06, '#9c5a44');
    cap.position.set(w * 0.28, h + gh * 0.75 + 0.7, -d * 0.2);
    g.add(cap);
  }
  return shade(g);
}

// ---------- Sạp chợ mái sọc ----------
export function makeStall(roofA = '#e84a4a', roofB = '#fff4e2', counter = '#d9a066', goods?: () => THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  const counterMesh = rbox(3.2, 1.0, 1.4, 0.16, counter, { rough: 0.7 });
  counterMesh.position.y = 0.5;
  g.add(counterMesh);
  const top = rbox(3.4, 0.16, 1.6, 0.08, '#f0c48a');
  top.position.y = 1.06;
  g.add(top);
  for (const sx of [-1.45, 1.45]) {
    for (const sz of [-0.6, 0.6]) {
      const pole = cylinder(0.07, 0.08, 2.9, '#fff4e2', 8);
      pole.position.set(sx, 1.45, sz);
      g.add(pole);
    }
  }
  const stripes = 7;
  for (let i = 0; i < stripes; i++) {
    const sw = 3.5 / stripes;
    const s = rbox(sw + 0.01, 0.16, 2.1, 0.08, i % 2 ? roofA : roofB, { rough: 0.65 });
    s.position.set(-1.75 + sw * (i + 0.5), 2.95, 0.1);
    s.rotation.x = 0.18;
    g.add(s);
  }
  const valance = rbox(3.5, 0.32, 0.1, 0.06, roofA);
  valance.position.set(0, 2.78, 1.08);
  g.add(valance);
  if (goods) for (const item of goods()) g.add(item);
  return shade(g);
}

/** Giỏ / thùng hàng với vài quả màu. */
export function goodsCrate(colors: string[], x = 0, y = 1.14, z = 0, rng: () => number = Math.random): THREE.Group {
  const g = new THREE.Group();
  const crate = rbox(0.9, 0.3, 0.7, 0.1, '#c98a4a');
  g.add(crate);
  for (let i = 0; i < 5; i++) {
    const c = colors[Math.floor(rng() * colors.length)];
    const b = sphere(0.15, c, 1, 0.95, 1, { rough: 0.45 });
    b.position.set((i % 3 - 1) * 0.26, 0.2, i < 3 ? -0.15 : 0.16);
    g.add(b);
  }
  g.position.set(x, y, z);
  return g;
}

// ---------- Con vật ----------
export function makeCritter(kind: string): Critter {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const parts: { leg?: THREE.Mesh[]; head?: THREE.Group; tail?: THREE.Mesh; wingL?: THREE.Mesh; wingR?: THREE.Mesh } = {};
  let bob = 0.05;

  const quadruped = (color: string, bodyColor = color, scale = 1, opts: { spots?: string; ears?: 'pointy' | 'flop' | 'round'; tail?: string; horn?: boolean } = {}) => {
    const b = sphere(0.48 * scale, bodyColor, 1.25, 0.95, 1.55, { rough: 0.7 });
    b.position.y = 0.72 * scale;
    body.add(b);
    const hd = new THREE.Group();
    hd.position.set(0, 0.95 * scale, 0.72 * scale);
    const h = sphere(0.33 * scale, color, 1, 0.95, 1, { rough: 0.7 });
    hd.add(h);
    const snout = sphere(0.17 * scale, opts.spots ?? '#ffc6d1', 1.1, 0.8, 0.9, { rough: 0.6 });
    snout.position.set(0, -0.06 * scale, 0.28 * scale);
    hd.add(snout);
    for (const sx of [-1, 1]) {
      const eye = sphere(0.055 * scale, '#2b1a2e');
      eye.position.set(0.15 * sx * scale, 0.08 * scale, 0.27 * scale);
      hd.add(eye);
      const shine = sphere(0.02 * scale, '#ffffff', 1, 1, 1, { emissive: '#ffffff', emissiveIntensity: 1 });
      shine.position.set(0.165 * sx * scale, 0.1 * scale, 0.31 * scale);
      hd.add(shine);
      if (opts.ears === 'pointy') {
        const ear = cone(0.12 * scale, 0.26 * scale, color, 8);
        ear.position.set(0.2 * sx * scale, 0.3 * scale, 0);
        ear.rotation.z = -0.3 * sx;
        hd.add(ear);
      } else if (opts.ears === 'flop') {
        const ear = sphere(0.12 * scale, color, 0.6, 1.3, 0.8);
        ear.position.set(0.32 * sx * scale, 0.08 * scale, -0.02);
        ear.rotation.z = 0.5 * sx;
        hd.add(ear);
      } else {
        const ear = sphere(0.11 * scale, color, 1, 1, 0.6);
        ear.position.set(0.26 * sx * scale, 0.24 * scale, -0.05);
        hd.add(ear);
      }
    }
    if (opts.horn) {
      for (const sx of [-1, 1]) {
        const horn = cone(0.05 * scale, 0.2 * scale, '#fff4dc', 8);
        horn.position.set(0.16 * sx * scale, 0.32 * scale, 0.05);
        hd.add(horn);
      }
    }
    body.add(hd);
    parts.head = hd;
    const legColor = opts.spots && kind === 'bo' ? '#5b4636' : color;
    parts.leg = [];
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const leg = capsule(0.1 * scale, 0.24 * scale, legColor, { rough: 0.7 });
      leg.position.set(0.26 * sx * scale, 0.25 * scale, 0.42 * sz * scale);
      body.add(leg);
      parts.leg.push(leg);
    }
    if (opts.tail) {
      const tail = capsule(0.05 * scale, 0.3 * scale, opts.tail, { rough: 0.7 });
      tail.position.set(0, 0.92 * scale, -0.72 * scale);
      tail.rotation.x = -0.5;
      body.add(tail);
      parts.tail = tail;
    }
    if (opts.spots && kind === 'bo') {
      for (const [x, y, z, r] of [[0.35, 0.9, 0.1, 0.2], [-0.4, 0.8, -0.25, 0.17], [0.1, 0.98, -0.42, 0.15]]) {
        const sp = sphere(r * scale, opts.spots, 1, 0.9, 1);
        sp.position.set(x * scale, y * scale, z * scale);
        body.add(sp);
      }
    }
    bob = 0.03;
  };

  switch (kind) {
    case 'ga': {
      const b = sphere(0.3, '#fff6e2', 1, 0.95, 1.15, { rough: 0.75 });
      b.position.y = 0.42;
      body.add(b);
      const hd = new THREE.Group();
      hd.position.set(0, 0.74, 0.2);
      hd.add(sphere(0.2, '#fff6e2', 1, 1, 1, { rough: 0.75 }));
      const comb = sphere(0.1, '#e84a4a', 1.3, 0.8, 0.8);
      comb.position.set(0, 0.19, 0.02);
      hd.add(comb);
      const beak = cone(0.07, 0.16, '#ffb02e', 8);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, -0.02, 0.24);
      hd.add(beak);
      const wattle = sphere(0.05, '#e84a4a', 1, 1.2, 1);
      wattle.position.set(0, -0.12, 0.18);
      hd.add(wattle);
      for (const sx of [-1, 1]) {
        const eye = sphere(0.035, '#2b1a2e');
        eye.position.set(0.1 * sx, 0.04, 0.17);
        hd.add(eye);
      }
      body.add(hd);
      parts.head = hd;
      parts.leg = [];
      for (const sx of [-0.12, 0.12]) {
        const leg = capsule(0.03, 0.16, '#ffb02e');
        leg.position.set(sx, 0.12, 0);
        body.add(leg);
        parts.leg.push(leg);
      }
      for (const sx of [-1, 1]) {
        const wing = sphere(0.2, '#fff0d4', 0.35, 0.8, 1.05);
        wing.position.set(0.3 * sx, 0.45, 0);
        body.add(wing);
      }
      const tailF = sphere(0.18, '#ffe8c2', 0.7, 1.1, 0.6);
      tailF.position.set(0, 0.62, -0.33);
      tailF.rotation.x = 0.5;
      body.add(tailF);
      bob = 0.04;
      break;
    }
    case 'bo': quadruped('#fff3e4', '#fff3e4', 1.25, { spots: '#6b4a3a', ears: 'round', horn: true, tail: '#6b4a3a' }); break;
    case 'heo': quadruped('#ffb3c7', '#ffb3c7', 0.95, { spots: '#ff8fb0', ears: 'pointy', tail: '#ff8fb0' }); break;
    case 'heoMay': {
      quadruped('#ffd0e6', '#ffd0e6', 1.0, { spots: '#ff9ecb', ears: 'pointy' });
      for (const sx of [-1, 1]) {
        const wing = sphere(0.42, '#ffffff', 0.9, 0.8, 0.18, { rough: 0.8 });
        wing.position.set(0.5 * sx, 1.05, -0.1);
        wing.rotation.z = 0.6 * sx;
        body.add(wing);
        if (sx < 0) parts.wingL = wing; else parts.wingR = wing;
      }
      bob = 0.1;
      break;
    }
    case 'cho': quadruped('#d9a066', '#d9a066', 1.0, { spots: '#fff0d4', ears: 'flop', tail: '#d9a066' }); break;
    case 'cao': quadruped('#f08a3c', '#f08a3c', 0.9, { spots: '#fff1dc', ears: 'pointy', tail: '#f08a3c' }); break;
    case 'meo': {
      quadruped('#b9c6e0', '#b9c6e0', 0.75, { spots: '#ffffff', ears: 'pointy', tail: '#b9c6e0' });
      const hat = cylinder(0.2, 0.2, 0.07, '#3f55b8', 14);
      hat.position.set(0, 1.3, 0.68);
      body.add(hat);
      const top = cylinder(0.13, 0.15, 0.16, '#3f55b8', 14);
      top.position.set(0, 1.42, 0.68);
      body.add(top);
      break;
    }
    case 'vit': {
      const b = sphere(0.3, '#ffffff', 1.15, 0.85, 1.35, { rough: 0.7 });
      b.position.y = 0.2;
      body.add(b);
      const hd = new THREE.Group();
      hd.position.set(0, 0.52, 0.24);
      hd.add(sphere(0.19, '#ffffff', 1, 1, 1, { rough: 0.7 }));
      const beak = cone(0.08, 0.2, '#ff9a2e', 8);
      beak.rotation.x = Math.PI / 2;
      beak.scale.set(1.2, 1, 0.5);
      beak.position.set(0, -0.03, 0.22);
      hd.add(beak);
      for (const sx of [-1, 1]) {
        const eye = sphere(0.035, '#2b1a2e');
        eye.position.set(0.1 * sx, 0.04, 0.16);
        hd.add(eye);
      }
      body.add(hd);
      parts.head = hd;
      bob = 0.02;
      break;
    }
    case 'buom': {
      const c = ['#ff8fb3', '#ffe066', '#8fd0ff', '#c9a8ff'][Math.floor(Math.random() * 4)];
      const wl = sphere(0.22, c, 1, 0.8, 0.16, { emissive: c, emissiveIntensity: 0.25, rough: 0.5 });
      wl.position.set(-0.18, 0.5, 0);
      body.add(wl);
      const wr = sphere(0.22, c, 1, 0.8, 0.16, { emissive: c, emissiveIntensity: 0.25, rough: 0.5 });
      wr.position.set(0.18, 0.5, 0);
      body.add(wr);
      const mid = capsule(0.04, 0.18, '#4a3a5a');
      mid.position.y = 0.5;
      body.add(mid);
      parts.wingL = wl;
      parts.wingR = wr;
      bob = 0.1;
      break;
    }
    case 'haiAu': {
      const b = sphere(0.3, '#ffffff', 1.4, 0.8, 0.8, { rough: 0.8 });
      body.add(b);
      const beak = cone(0.06, 0.2, '#ffb02e', 8);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.02, 0.3);
      body.add(beak);
      for (const sx of [-1, 1]) {
        const wing = sphere(0.46, '#f2f6ff', 1.25, 0.14, 0.5, { rough: 0.8 });
        wing.position.set(0.62 * sx, 0.1, 0);
        body.add(wing);
        if (sx < 0) parts.wingL = wing; else parts.wingR = wing;
      }
      bob = 0.0;
      break;
    }
    case 'ca': {
      const b = sphere(0.34, '#ff9a3c', 0.8, 0.8, 1.45, { rough: 0.4 });
      body.add(b);
      const tailF = cone(0.26, 0.4, '#ff7a2e', 10);
      tailF.rotation.x = -Math.PI / 2;
      tailF.scale.set(1, 1, 0.4);
      tailF.position.set(0, 0, -0.6);
      body.add(tailF);
      for (const sx of [-1, 1]) {
        const eye = sphere(0.06, '#ffffff');
        eye.position.set(0.14 * sx, 0.08, 0.32);
        body.add(eye);
        const p = sphere(0.03, '#2b1a2e');
        p.position.set(0.17 * sx, 0.08, 0.36);
        body.add(p);
      }
      const fin = sphere(0.18, '#ffb35e', 0.2, 0.7, 0.9);
      fin.position.set(0, 0.3, 0);
      body.add(fin);
      bob = 0.05;
      break;
    }
    case 'ghe': {
      const seat = rbox(1.0, 0.14, 0.9, 0.06, kind === 'ghe' ? '#c98a4a' : '#c98a4a');
      seat.position.y = 0.5;
      body.add(seat);
      const back = rbox(1.0, 0.9, 0.14, 0.06, '#c98a4a');
      back.position.set(0, 0.95, -0.42);
      body.add(back);
      for (const [sx, sz] of [[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]]) {
        const leg = rbox(0.12, 0.5, 0.12, 0.04, '#8a5a34');
        leg.position.set(sx, 0.25, sz);
        body.add(leg);
      }
      bob = 0;
      break;
    }
    default: {
      const b = sphere(0.3, '#ffffff', 1, 1, 1);
      b.position.y = 0.4;
      body.add(b);
    }
  }

  shade(g);
  return {
    group: g,
    update(t: number, dt: number) {
      void dt;
      if (parts.leg && parts.leg.length === 4) {
        const s = Math.sin(t * 6) * 0.25;
        parts.leg[0].rotation.x = s;
        parts.leg[3].rotation.x = s;
        parts.leg[1].rotation.x = -s;
        parts.leg[2].rotation.x = -s;
      }
      if (parts.wingL && parts.wingR) {
        const f = Math.sin(t * (kind === 'haiAu' ? 5 : 14)) * 0.9;
        parts.wingL.rotation.z = f;
        parts.wingR.rotation.z = -f;
      }
      if (kind === 'buom' || kind === 'haiAu') {
        body.position.y = Math.sin(t * 2.2) * 0.3 + 1.4;
      } else {
        if (parts.head) parts.head.rotation.x = Math.sin(t * 1.7) * 0.08;
        body.position.y = Math.abs(Math.sin(t * 3)) * bob;
        if (parts.tail) parts.tail.rotation.z = Math.sin(t * 5) * 0.4;
      }
    },
  };
}

/** Bù nhìn biết nói ở nông trại. */
export function makeScarecrow(): THREE.Group {
  const g = new THREE.Group();
  const pole = cylinder(0.09, 0.11, 2.3, '#8a5a34', 8);
  pole.position.y = 1.15;
  g.add(pole);
  const cross = cylinder(0.07, 0.07, 2.0, '#8a5a34', 8);
  cross.rotation.z = Math.PI / 2;
  cross.position.y = 1.65;
  g.add(cross);
  const shirt = rbox(0.95, 0.9, 0.4, 0.18, '#e84a4a');
  shirt.position.y = 1.55;
  g.add(shirt);
  const patch = rbox(0.28, 0.28, 0.06, 0.05, '#ffe066');
  patch.position.set(0.18, 1.55, 0.2);
  g.add(patch);
  const head = sphere(0.34, '#f2d27a', 1, 1, 0.95, { rough: 0.8 });
  head.position.y = 2.3;
  g.add(head);
  for (const sx of [-1, 1]) {
    const eye = sphere(0.055, '#2b1a2e');
    eye.position.set(0.12 * sx, 2.36, 0.3);
    g.add(eye);
  }
  const smile = torus(0.1, 0.025, '#8a3a2a', Math.PI);
  smile.rotation.z = Math.PI;
  smile.position.set(0, 2.22, 0.31);
  g.add(smile);
  const hat = cone(0.46, 0.42, '#c98a4a', 16);
  hat.position.y = 2.74;
  g.add(hat);
  const brim = cylinder(0.6, 0.62, 0.07, '#c98a4a', 18);
  brim.position.y = 2.56;
  g.add(brim);
  for (const sx of [-1, 1]) {
    const straw = cone(0.12, 0.3, '#ffe066', 8);
    straw.rotation.z = Math.PI / 2 * sx;
    straw.position.set(1.02 * sx, 1.65, 0);
    g.add(straw);
  }
  return shade(g);
}
