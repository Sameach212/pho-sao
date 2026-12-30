import * as THREE from 'three';
import { capsule, cylinder, glowMat, mat, rbox, sphere, torus } from './util';

export type AnimName =
  | 'idle' | 'walk' | 'run' | 'hoe' | 'water' | 'fish' | 'eat' | 'wave'
  | 'laugh' | 'sad' | 'dance' | 'mine' | 'hold';

export interface ChibiLook {
  skin: string;
  hair: string;
  hairStyle: 'short' | 'bob' | 'bun' | 'spiky' | 'long' | 'curly';
  shirt: string;
  pants: string;
  accessory: 'none' | 'strawhat' | 'glasses' | 'headphones' | 'cap' | 'flower' | 'scarf';
  wings?: boolean;
  vehicle?: 'none' | 'xeDap' | 'xeMay' | 'vanTruot';
  cheeks?: string;
  expression?: 'cuoi' | 'binhThuong' | 'buon' | 'ngacNhien';
  height?: number;
}

export interface Chibi {
  group: THREE.Group;
  head: THREE.Group;
  play(name: AnimName): void;
  current(): AnimName;
  update(dt: number, t: number, speed?: number): void;
  setLook(look: ChibiLook): void;
}

const SHOE = '#6b4226';
const EYE = '#2b1a2e';

function buildHead(look: ChibiLook): { head: THREE.Group; eyes: THREE.Group[]; mouth: THREE.Mesh; } {
  const head = new THREE.Group();
  head.position.y = 0.86;
  const skin = look.skin;
  const face = sphere(0.4, skin, 1, 0.97, 0.96);
  head.add(face);

  // tai
  for (const sx of [-1, 1]) {
    const ear = sphere(0.075, skin, 0.7, 1, 0.7);
    ear.position.set(0.39 * sx, -0.02, -0.02);
    head.add(ear);
  }

  const eyes: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(0.15 * sx, 0.015, 0.335);
    const white = sphere(0.1, '#ffffff', 0.78, 1.05, 0.5, { rough: 0.35 });
    eye.add(white);
    const iris = sphere(0.072, EYE, 0.78, 1.0, 0.55, { rough: 0.25 });
    iris.position.set(0.004 * sx, -0.005, 0.03);
    eye.add(iris);
    const irisLow = sphere(0.04, '#7b4a6b', 0.8, 0.7, 0.5, { rough: 0.3 });
    irisLow.position.set(0.004 * sx, -0.04, 0.055);
    eye.add(irisLow);
    const shine = sphere(0.026, '#ffffff', 1, 1, 1, { emissive: '#ffffff', emissiveIntensity: 0.8, rough: 0.1 });
    shine.position.set(0.028 * sx, 0.04, 0.072);
    eye.add(shine);
    const shine2 = sphere(0.014, '#ffffff', 1, 1, 1, { emissive: '#ffffff', emissiveIntensity: 0.8, rough: 0.1 });
    shine2.position.set(-0.022 * sx, -0.03, 0.075);
    eye.add(shine2);
    // lông mi / chân mày
    const brow = capsule(0.014, 0.055, look.hair === '#e2e2ea' ? '#9a9aa6' : look.hair, { rough: 0.5 });
    brow.rotation.z = Math.PI / 2 + 0.18 * sx;
    brow.position.set(0.155 * sx, 0.145, 0.32);
    head.add(brow);
    head.add(eye);
    eyes.push(eye);
    // má hồng
    const cheek = sphere(0.068, look.cheeks ?? '#ff8fa0', 1, 0.8, 0.45, { rough: 0.8 });
    cheek.position.set(0.245 * sx, -0.085, 0.275);
    head.add(cheek);
  }
  // mũi
  const nose = sphere(0.022, skin, 1, 0.8, 1, { rough: 0.5 });
  nose.position.set(0, -0.045, 0.385);
  head.add(nose);
  // miệng cười
  const mouth = torus(0.055, 0.017, '#b3394a', Math.PI * 0.9, { rough: 0.5 });
  mouth.rotation.z = Math.PI + Math.PI * 0.05;
  mouth.position.set(0, -0.105, 0.352);
  head.add(mouth);

  // tóc
  const hair = look.hair;
  const hairRough = { rough: 0.5 };
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.425, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
    mat(hair, hairRough),
  );
  cap.castShadow = true;
  cap.position.set(0, 0.02, -0.02);
  cap.rotation.x = -0.22;
  head.add(cap);

  const fringeCount = 4;
  for (let i = 0; i < fringeCount; i++) {
    const f = sphere(0.115, hair, 1.15, 0.72, 0.6, hairRough);
    const fx = -0.22 + (i / (fringeCount - 1)) * 0.44;
    f.position.set(fx, 0.245 - Math.abs(fx) * 0.32, 0.285 - Math.abs(fx) * 0.12);
    head.add(f);
  }
  // tóc mai hai bên
  for (const sx of [-1, 1]) {
    const side = sphere(0.11, hair, 0.6, 1.25, 0.85, hairRough);
    side.position.set(0.355 * sx, 0.07, 0.03);
    head.add(side);
  }

  switch (look.hairStyle) {
    case 'short': {
      const back = sphere(0.3, hair, 1.08, 0.75, 0.7, hairRough);
      back.position.set(0, 0.06, -0.2);
      head.add(back);
      break;
    }
    case 'bob': {
      for (const sx of [-1, 1]) {
        const lobe = sphere(0.19, hair, 0.85, 1.55, 0.95, hairRough);
        lobe.position.set(0.36 * sx, -0.16, -0.03);
        lobe.rotation.z = 0.12 * sx;
        head.add(lobe);
      }
      const back = sphere(0.32, hair, 1.1, 1.0, 0.65, hairRough);
      back.position.set(0, -0.06, -0.2);
      head.add(back);
      break;
    }
    case 'bun': {
      const back = sphere(0.3, hair, 1.05, 0.8, 0.7, hairRough);
      back.position.set(0, 0.06, -0.2);
      head.add(back);
      const bun = sphere(0.175, hair, 1, 1, 1, hairRough);
      bun.position.set(0, 0.47, -0.08);
      head.add(bun);
      const tie = torus(0.12, 0.03, '#f2b632', Math.PI * 2);
      tie.rotation.x = Math.PI / 2;
      tie.position.set(0, 0.37, -0.08);
      head.add(tie);
      break;
    }
    case 'spiky': {
      const spikes: [number, number, number, number, number][] = [
        [0, 0.46, -0.02, 0.14, 0.34],
        [-0.2, 0.39, 0.02, 0.12, 0.3],
        [0.2, 0.39, 0.02, 0.12, 0.3],
        [-0.12, 0.42, -0.2, 0.13, 0.3],
        [0.12, 0.42, -0.2, 0.13, 0.3],
        [0, 0.36, -0.3, 0.12, 0.28],
      ];
      for (const [x, y, z, r, h] of spikes) {
        const s = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), mat(hair, hairRough));
        s.castShadow = true;
        s.position.set(x, y, z);
        s.rotation.x = z * -0.9;
        s.rotation.z = -x * 1.1;
        head.add(s);
      }
      break;
    }
    case 'long': {
      const back = sphere(0.34, hair, 1.08, 1.5, 0.62, hairRough);
      back.position.set(0, -0.3, -0.2);
      head.add(back);
      for (const sx of [-1, 1]) {
        const strand = capsule(0.1, 0.36, hair, hairRough);
        strand.position.set(0.37 * sx, -0.3, 0.0);
        strand.rotation.z = 0.06 * sx;
        head.add(strand);
      }
      break;
    }
    case 'curly': {
      const curls: [number, number, number, number][] = [
        [0, 0.42, 0.0, 0.16], [-0.24, 0.34, 0.06, 0.14], [0.24, 0.34, 0.06, 0.14],
        [-0.34, 0.16, -0.04, 0.14], [0.34, 0.16, -0.04, 0.14], [-0.16, 0.3, -0.26, 0.15],
        [0.16, 0.3, -0.26, 0.15], [0, 0.36, -0.3, 0.16],
      ];
      for (const [x, y, z, r] of curls) {
        const c = sphere(r, hair, 1, 0.95, 1, hairRough);
        c.position.set(x, y, z);
        head.add(c);
      }
      break;
    }
  }

  // phụ kiện
  switch (look.accessory) {
    case 'strawhat': {
      const brim = cylinder(0.62, 0.66, 0.06, '#f2d27a', 28, { rough: 0.75 });
      brim.position.set(0, 0.36, 0.0);
      head.add(brim);
      const top = cylinder(0.24, 0.34, 0.2, '#f6dc8e', 24, { rough: 0.75 });
      top.position.set(0, 0.48, 0);
      head.add(top);
      const band = cylinder(0.345, 0.35, 0.05, '#c96a3a', 24);
      band.position.set(0, 0.41, 0);
      head.add(band);
      break;
    }
    case 'glasses': {
      for (const sx of [-1, 1]) {
        const ring = torus(0.125, 0.022, '#2c2320');
        ring.position.set(0.15 * sx, 0.015, 0.39);
        head.add(ring);
        const lens = sphere(0.1, '#bfe6ff', 1, 1, 0.15, { transparent: true, opacity: 0.35, rough: 0.1 });
        lens.position.set(0.15 * sx, 0.015, 0.385);
        head.add(lens);
      }
      const bridge = capsule(0.018, 0.05, '#2c2320');
      bridge.rotation.z = Math.PI / 2;
      bridge.position.set(0, 0.02, 0.39);
      head.add(bridge);
      break;
    }
    case 'headphones': {
      const band = torus(0.42, 0.05, '#ff6fae', Math.PI, { rough: 0.4 });
      band.position.set(0, 0.12, -0.02);
      band.rotation.x = 0.05;
      head.add(band);
      for (const sx of [-1, 1]) {
        const cup = sphere(0.14, '#ff6fae', 0.75, 1.05, 1, { rough: 0.4 });
        cup.position.set(0.43 * sx, 0.0, 0.0);
        head.add(cup);
        const pad = sphere(0.075, '#ffffff', 0.6, 1.05, 0.9, { rough: 0.6 });
        pad.position.set(0.38 * sx, 0.0, 0.0);
        head.add(pad);
      }
      break;
    }
    case 'cap': {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.43, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
        mat(undoCapColor(look) || '#e0362c', { rough: 0.6 }),
      );
      dome.castShadow = true;
      dome.position.set(0, 0.05, 0);
      head.add(dome);
      const visor = sphere(0.26, undoCapColor(look) || '#e0362c', 1.25, 0.14, 1.0, { rough: 0.6 });
      visor.position.set(0, 0.14, 0.38);
      head.add(visor);
      break;
    }
    case 'flower': {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const petal = sphere(0.07, '#ff8fb3', 1, 0.5, 1, { rough: 0.6 });
        petal.position.set(0.38 + Math.cos(a) * 0.075, 0.2 + Math.sin(a) * 0.075, 0.16);
        head.add(petal);
      }
      const core = sphere(0.05, '#ffe066', 1, 1, 1, { emissive: '#ffe066', emissiveIntensity: 0.4 });
      core.position.set(0.38, 0.2, 0.2);
      head.add(core);
      break;
    }
    case 'scarf': {
      const ring = torus(0.2, 0.065, '#ff8fb3', Math.PI * 2, { rough: 0.8 });
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, -0.36, 0.02);
      head.add(ring);
      break;
    }
    case 'none':
    default:
      break;
  }

  // cánh (Bé Sương)
  if (look.wings) {
    for (const sx of [-1, 1]) {
      const wing = sphere(0.3, '#cdeeff', 0.5, 1.05, 0.08, {
        transparent: true, opacity: 0.72, emissive: '#bfe9ff', emissiveIntensity: 0.9, rough: 0.2,
      });
      wing.position.set(0.42 * sx, -0.05, -0.3);
      wing.rotation.z = 0.45 * sx;
      wing.rotation.y = 0.35 * sx;
      head.add(wing);
      const wing2 = sphere(0.2, '#e6c8ff', 0.5, 0.9, 0.08, {
        transparent: true, opacity: 0.65, emissive: '#d9b8ff', emissiveIntensity: 0.8, rough: 0.2,
      });
      wing2.position.set(0.36 * sx, -0.26, -0.3);
      wing2.rotation.z = 0.8 * sx;
      head.add(wing2);
    }
  }

  if (look.expression === 'buon') {
    mouth.rotation.z = 0;
    mouth.position.y = -0.135;
  } else if (look.expression === 'binhThuong') {
    mouth.scale.set(0.8, 0.5, 1);
  }

  return { head, eyes, mouth };
}

// Màu mũ lưỡi trai lấy theo màu áo cho hài hoà.
function undoCapColor(look: ChibiLook): string {
  return look.shirt;
}

// Xe cộ / ván trượt đi kèm nhân vật (trang trí, đứng cạnh nhân vật).
function buildVehicle(kind: string): THREE.Group | null {
  if (kind === 'none' || !kind) return null;
  const g = new THREE.Group();
  g.position.set(0.62, 0, 0.05);
  const wheel = (r: number, z: number, color = '#2f2f38') => {
    const w = torus(r, r * 0.28, color, Math.PI * 2, { rough: 0.7 });
    w.rotation.y = Math.PI / 2;
    w.position.set(0, r + r * 0.28, z);
    g.add(w);
    const hub = sphere(r * 0.45, '#d9d9e6', 1, 1, 1, { rough: 0.4 });
    hub.scale.set(0.5, 1, 1);
    hub.position.set(0, r + r * 0.28, z);
    g.add(hub);
  };
  if (kind === 'xeDap') {
    wheel(0.21, 0.36); wheel(0.21, -0.36);
    const frame = rbox(0.07, 0.07, 0.74, 0.03, '#3fa66a');
    frame.position.set(0, 0.44, 0);
    g.add(frame);
    const seatPost = cylinder(0.03, 0.03, 0.3, '#3fa66a', 8);
    seatPost.position.set(0, 0.6, -0.22);
    g.add(seatPost);
    const seat = rbox(0.16, 0.05, 0.24, 0.04, '#5a3a2a');
    seat.position.set(0, 0.77, -0.22);
    g.add(seat);
    const bar = cylinder(0.03, 0.03, 0.44, '#8a8a96', 8);
    bar.position.set(0, 0.68, 0.3);
    g.add(bar);
    const barH = cylinder(0.025, 0.025, 0.42, '#4a4a55', 8);
    barH.rotation.z = Math.PI / 2;
    barH.position.set(0, 0.9, 0.3);
    g.add(barH);
  } else if (kind === 'xeMay') {
    wheel(0.17, 0.38); wheel(0.17, -0.36);
    const body = rbox(0.3, 0.3, 0.72, 0.14, '#ff7fa8');
    body.position.set(0, 0.46, -0.02);
    g.add(body);
    const seat = rbox(0.26, 0.08, 0.42, 0.08, '#5a3a4a');
    seat.position.set(0, 0.66, -0.16);
    g.add(seat);
    const front = rbox(0.26, 0.5, 0.12, 0.1, '#ff5f92');
    front.position.set(0, 0.62, 0.34);
    front.rotation.x = -0.22;
    g.add(front);
    const bar = cylinder(0.025, 0.025, 0.5, '#4a4a55', 8);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.92, 0.3);
    g.add(bar);
    const lamp = sphere(0.075, '#fff2b0', 1, 1, 1, { emissive: '#ffe066', emissiveIntensity: 0.9 });
    lamp.position.set(0, 0.74, 0.44);
    g.add(lamp);
  } else if (kind === 'vanTruot') {
    const deck = rbox(0.34, 0.05, 0.92, 0.1, '#ffd23c');
    deck.position.set(0, 0.13, 0);
    g.add(deck);
    const stripe = rbox(0.2, 0.055, 0.6, 0.06, '#ff6f6f');
    stripe.position.set(0, 0.14, 0);
    g.add(stripe);
    for (const z of [0.3, -0.3]) {
      const w = cylinder(0.065, 0.065, 0.06, '#2f2f38', 10);
      w.rotation.z = Math.PI / 2;
      w.position.set(0, 0.07, z);
      g.add(w);
    }
  }
  return g;
}

/** Dựng nhân vật chibi: đầu to, mắt to có đốm sáng, má hồng, tay chân ngắn mập. Cao ~1,2 m. */
export function createChibi(look: ChibiLook): Chibi {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);

  const vehicleHolder = new THREE.Group();
  group.add(vehicleHolder);
  let vehicleKind = '';
  const applyVehicle = (k: string) => {
    if (k === vehicleKind) return;
    vehicleKind = k;
    while (vehicleHolder.children.length) vehicleHolder.remove(vehicleHolder.children[0]);
    const v = buildVehicle(k);
    if (v) vehicleHolder.add(v);
  };
  applyVehicle(look.vehicle ?? 'none');

  let headParts = buildHead(look);
  let currentLook = look;
  const head = headParts.head;
  rig.add(head);

  // thân
  const torso = new THREE.Group();
  torso.position.y = 0.3;
  rig.add(torso);
  const belly = capsule(0.215, 0.14, look.shirt, { rough: 0.66 });
  belly.position.y = 0.16;
  belly.scale.set(1, 1, 0.9);
  torso.add(belly);
  const collar = torus(0.14, 0.03, look.shirt, Math.PI * 2, { rough: 0.66 });
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.335;
  torso.add(collar);
  const hip = cylinder(0.2, 0.19, 0.12, look.pants, 18);
  hip.position.y = 0.0;
  hip.scale.set(1, 1, 0.88);
  torso.add(hip);

  // tay
  const arms: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(0.245 * sx, 0.22, 0);
    const upper = capsule(0.072, 0.15, look.shirt, { rough: 0.66 });
    upper.position.y = -0.09;
    arm.add(upper);
    const hand = sphere(0.078, look.skin, 1, 1, 1, { rough: 0.6 });
    hand.position.y = -0.2;
    arm.add(hand);
    arm.rotation.z = 0.22 * sx;
    torso.add(arm);
    arms.push(arm);
  }

  // chân
  const legs: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(0.105 * sx, 0.3, 0);
    const lower = capsule(0.075, 0.11, look.pants, { rough: 0.66 });
    lower.position.y = -0.11;
    leg.add(lower);
    const shoe = rbox(0.165, 0.1, 0.24, 0.045, SHOE, { rough: 0.6 });
    shoe.position.set(0, -0.25, 0.035);
    leg.add(shoe);
    rig.add(leg);
    legs.push(leg);
  }

  let anim: AnimName = 'idle';
  let animTime = 0;
  const scale = look.height ?? 1;
  group.scale.setScalar(scale);

  const applyLook = (l: ChibiLook) => {
    currentLook = l;
  };
  void currentLook;

  const chibi: Chibi = {
    group,
    head,
    current: () => anim,
    play(name: AnimName) {
      if (anim !== name) {
        anim = name;
        animTime = 0;
      }
    },
    setLook(l: ChibiLook) {
      rig.remove(headParts.head);
      headParts = buildHead(l);
      rig.add(headParts.head);
      chibi.head = headParts.head;
      applyVehicle(l.vehicle ?? 'none');
      applyLook(l);
    },
    update(dt: number, t: number, speed = 0) {
      animTime += dt;
      const a = animTime;
      // đặt lại tư thế
      rig.position.set(0, 0, 0);
      rig.rotation.set(0, 0, 0);
      head.rotation.set(0, 0, 0);
      head.position.y = 0.86;
      arms[0].rotation.set(0, 0, -0.22);
      arms[1].rotation.set(0, 0, 0.22);
      legs[0].rotation.set(0, 0, 0);
      legs[1].rotation.set(0, 0, 0);
      torso.scale.set(1, 1, 1);
      torso.rotation.set(0, 0, 0);

      switch (anim) {
        case 'idle': {
          const b = Math.sin(t * 2.2) * 0.012;
          rig.position.y = b;
          torso.scale.set(1 + b * 0.6, 1 - b * 0.5, 1 + b * 0.6);
          head.rotation.z = Math.sin(t * 1.1) * 0.035;
          arms[0].rotation.z = -0.22 + Math.sin(t * 2.2) * 0.04;
          arms[1].rotation.z = 0.22 - Math.sin(t * 2.2) * 0.04;
          break;
        }
        case 'walk':
        case 'run': {
          const sp = anim === 'run' ? 13 : 9;
          const amp = anim === 'run' ? 0.85 : 0.55;
          const sw = Math.sin(t * sp) * amp;
          legs[0].rotation.x = sw;
          legs[1].rotation.x = -sw;
          arms[0].rotation.x = -sw * 0.9;
          arms[1].rotation.x = sw * 0.9;
          rig.position.y = Math.abs(Math.sin(t * sp)) * (anim === 'run' ? 0.06 : 0.03);
          rig.rotation.x = anim === 'run' ? 0.12 : 0.04;
          head.rotation.x = anim === 'run' ? -0.08 : 0.0;
          void speed;
          break;
        }
        case 'hoe':
        case 'mine': {
          const sw = Math.sin(a * 9);
          arms[1].rotation.x = -1.4 + sw * 1.1;
          arms[0].rotation.x = -0.9 - sw * 0.5;
          rig.rotation.x = 0.12 + sw * 0.1;
          head.rotation.x = 0.1;
          break;
        }
        case 'water': {
          arms[1].rotation.x = -1.15 + Math.sin(a * 7) * 0.12;
          arms[0].rotation.x = -0.7 + Math.sin(a * 7 + 1) * 0.1;
          rig.rotation.x = 0.1;
          head.rotation.x = 0.14;
          break;
        }
        case 'fish': {
          arms[0].rotation.x = -1.05 + Math.sin(a * 2.5) * 0.06;
          arms[1].rotation.x = -1.05 + Math.sin(a * 2.5 + 0.6) * 0.06;
          rig.rotation.x = -0.06;
          head.rotation.x = 0.05;
          break;
        }
        case 'eat': {
          const cyc = (a * 2) % 1;
          arms[1].rotation.x = -1.2 - Math.sin(cyc * Math.PI) * 0.7;
          arms[1].rotation.z = 0.5;
          head.rotation.x = Math.sin(cyc * Math.PI) * 0.12;
          rig.position.y = Math.abs(Math.sin(cyc * Math.PI)) * 0.02;
          break;
        }
        case 'wave': {
          arms[1].rotation.z = -2.35 + Math.sin(t * 9) * 0.35;
          arms[1].rotation.x = -0.2;
          head.rotation.z = Math.sin(t * 3) * 0.06;
          rig.position.y = Math.abs(Math.sin(t * 4)) * 0.02;
          break;
        }
        case 'laugh': {
          rig.position.y = Math.abs(Math.sin(t * 10)) * 0.055;
          rig.rotation.x = -0.1;
          head.rotation.x = -0.16;
          arms[0].rotation.z = -1.2 + Math.sin(t * 10) * 0.2;
          arms[1].rotation.z = 1.2 - Math.sin(t * 10) * 0.2;
          break;
        }
        case 'sad': {
          rig.position.y = -0.02;
          rig.rotation.x = 0.16;
          head.rotation.x = 0.26;
          arms[0].rotation.z = 0.1;
          arms[1].rotation.z = -0.1;
          break;
        }
        case 'dance': {
          const b = Math.sin(t * 7);
          rig.position.y = Math.abs(b) * 0.07;
          rig.rotation.y = Math.sin(t * 3.5) * 0.45;
          rig.rotation.z = Math.sin(t * 7) * 0.1;
          arms[0].rotation.z = -2.1 + b * 0.5;
          arms[1].rotation.z = 2.1 + b * 0.5;
          arms[0].rotation.x = -0.4;
          arms[1].rotation.x = -0.4;
          legs[0].rotation.x = b * 0.35;
          legs[1].rotation.x = -b * 0.35;
          head.rotation.z = -Math.sin(t * 7) * 0.16;
          torso.rotation.y = Math.sin(t * 7) * 0.2;
          break;
        }
        case 'hold': {
          arms[0].rotation.x = -0.9;
          arms[1].rotation.x = -0.9;
          break;
        }
      }
    },
  };
  return chibi;
}

/** Cánh cửa ánh sáng nhỏ đánh dấu chỗ tương tác. */
export function makeMarker(color = '#ffe066'): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 4), glowMat(color, 0.9));
  m.rotation.x = Math.PI;
  m.position.y = 2.2;
  return m;
}
