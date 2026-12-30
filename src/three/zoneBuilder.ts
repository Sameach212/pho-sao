import * as THREE from 'three';
import type { Game } from '../game/game';

export interface Interactable {
  id: string;
  x: number;
  z: number;
  r: number;
  kind: string;
  label: string;
  data?: Record<string, unknown>;
}

export interface Collider {
  x: number;
  z: number;
  r: number;
}

export interface ZoneBuild {
  group: THREE.Group;
  spawn: { x: number; z: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  interactables: Interactable[];
  colliders: Collider[];
  npcSpots: { x: number; z: number }[];
  update: (t: number, dt: number, now: number, game: Game) => void;
}

export class ZoneBuilder {
  group = new THREE.Group();
  interactables: Interactable[] = [];
  colliders: Collider[] = [];
  npcSpots: { x: number; z: number }[] = [];
  updaters: ((t: number, dt: number, now: number, game: Game) => void)[] = [];

  /**
   * Thêm vật vào khu. Chỉ đặt toạ độ khi có truyền vào — nhóm đã tự đặt vị trí
   * bằng group(x, 0, z) rồi thì gọi b.add(nhom) không được kéo về gốc toạ độ.
   */
  add<T extends THREE.Object3D>(o: T, x?: number, y?: number, z?: number, ry?: number): T {
    if (x !== undefined) o.position.x = x;
    if (y !== undefined) o.position.y = y;
    if (z !== undefined) o.position.z = z;
    if (ry !== undefined) o.rotation.y = ry;
    this.group.add(o);
    return o;
  }

  collide(x: number, z: number, r: number): void {
    this.colliders.push({ x, z, r });
  }

  interact(id: string, x: number, z: number, r: number, kind: string, label: string, data?: Record<string, unknown>): void {
    this.interactables.push({ id, x, z, r, kind, label, data });
  }

  spot(x: number, z: number): void {
    this.npcSpots.push({ x, z });
  }

  update(fn: (t: number, dt: number, now: number, game: Game) => void): void {
    this.updaters.push(fn);
  }

  build(spawn: { x: number; z: number }, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }): ZoneBuild {
    return {
      group: this.group,
      spawn,
      bounds,
      interactables: this.interactables,
      colliders: this.colliders,
      npcSpots: this.npcSpots,
      update: (t, dt, now, game) => {
        for (const u of this.updaters) u(t, dt, now, game);
      },
    };
  }
}

/** Bụi / khói bay lên rồi tan. */
export function addSmoke(b: ZoneBuilder, x: number, y: number, z: number, color = '#f5f5f5', count = 4): void {
  const puffs: THREE.Mesh[] = [];
  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.28 - i * 0.03, 10, 8),
      new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.6, roughness: 1 }),
    );
    p.position.set(x, y, z);
    p.castShadow = false;
    b.add(p);
    puffs.push(p);
  }
  b.update((t) => {
    for (let i = 0; i < puffs.length; i++) {
      const k = ((t * 0.22 + i / puffs.length) % 1);
      puffs[i].position.y = y + k * 3.2;
      puffs[i].position.x = x + Math.sin(t * 0.8 + i) * 0.35 * k;
      puffs[i].scale.setScalar(0.5 + k * 1.3);
      (puffs[i].material as THREE.MeshStandardMaterial).opacity = 0.62 * (1 - k);
    }
  });
}

/** Cánh hoa / lá / đom đóm bay lơ lửng. */
export function addFloaters(
  b: ZoneBuilder,
  opts: { count: number; colors: string[]; area: { x: number; z: number; w: number; d: number }; yMin?: number; yMax?: number; size?: number; glow?: boolean; drift?: number },
): void {
  const items: { m: THREE.Mesh; ph: number; sp: number; bx: number; bz: number }[] = [];
  const size = opts.size ?? 0.12;
  for (let i = 0; i < opts.count; i++) {
    const color = opts.colors[i % opts.colors.length];
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(size * (0.7 + (i % 3) * 0.2), 8, 6),
      opts.glow
        ? new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2, roughness: 0.3 })
        : new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide }),
    );
    const bx = opts.area.x + (Math.random() - 0.5) * opts.area.w;
    const bz = opts.area.z + (Math.random() - 0.5) * opts.area.d;
    m.position.set(bx, 1 + Math.random() * 2, bz);
    m.castShadow = false;
    b.add(m);
    items.push({ m, ph: Math.random() * 10, sp: 0.4 + Math.random() * 0.8, bx, bz });
  }
  const yMin = opts.yMin ?? 0.6;
  const yMax = opts.yMax ?? 4;
  const drift = opts.drift ?? 1.2;
  b.update((t) => {
    for (const it of items) {
      const k = (t * 0.12 * it.sp + it.ph) % 1;
      if (opts.glow) {
        // đom đóm bay lòng vòng
        it.m.position.x = it.bx + Math.sin(t * 0.5 * it.sp + it.ph) * 2.2;
        it.m.position.z = it.bz + Math.cos(t * 0.4 * it.sp + it.ph * 1.3) * 2.2;
        it.m.position.y = yMin + ((t * 0.15 + it.ph) % 1) * (yMax - yMin);
      } else {
        // cánh hoa rơi / bụi bay
        it.m.position.x = it.bx + Math.sin(t * 0.7 * it.sp + it.ph) * drift;
        it.m.position.z = it.bz + Math.cos(t * 0.5 * it.sp + it.ph) * drift * 0.6;
        it.m.position.y = yMax - k * (yMax - yMin);
        it.m.rotation.set(t * 1.5 * it.sp + it.ph, t * 1.1 * it.sp, 0);
      }
    }
  });
}

export function sway(b: ZoneBuilder, obj: THREE.Object3D, phase = 0, amp = 0.035): void {
  const base = obj.rotation.z;
  b.update((t) => {
    obj.rotation.z = base + Math.sin(t * 1.3 + phase) * amp;
  });
}

export function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
