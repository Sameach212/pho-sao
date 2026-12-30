import * as THREE from 'three';

const matCache = new Map<string, THREE.MeshStandardMaterial>();
export interface MatOpts {
  rough?: number;
  metal?: number;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
}

/** Vật liệu đất sét mềm: nhám vừa, ít bóng, màu tươi. */
export function mat(color: string, opts: MatOpts = {}): THREE.MeshStandardMaterial {
  const key = `${color}|${opts.rough ?? 0.62}|${opts.metal ?? 0}|${opts.emissive ?? ''}|${opts.emissiveIntensity ?? 0}|${opts.transparent ? 1 : 0}|${opts.opacity ?? 1}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      roughness: opts.rough ?? 0.62,
      metalness: opts.metal ?? 0,
      emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color('#000000'),
      emissiveIntensity: opts.emissiveIntensity ?? (opts.emissive ? 0.6 : 0),
      transparent: !!opts.transparent,
      opacity: opts.opacity ?? 1,
    });
    matCache.set(key, m);
  }
  return m;
}

export function glowMat(color: string, intensity = 1): THREE.MeshStandardMaterial {
  return mat(color, { emissive: color, emissiveIntensity: intensity, rough: 0.4 });
}

export function shade<T extends THREE.Object3D>(obj: T, cast = true, receive = true): T {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
    }
  });
  return obj;
}

export function setShadows(obj: THREE.Object3D, cast: boolean, receive: boolean): void {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
    }
  });
}

// ---------- Hình khối cơ bản bo tròn ----------
const geoCache = new Map<string, THREE.BufferGeometry>();

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Hộp bo tròn bốn cạnh mềm. */
export function rboxGeo(w: number, h: number, d: number, r = 0.08): THREE.BufferGeometry {
  const rr = Math.max(0.01, Math.min(r, w / 2 - 0.005, h / 2 - 0.005, d / 2 - 0.005));
  const key = `rb|${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${rr.toFixed(3)}`;
  let geo = geoCache.get(key);
  if (!geo) {
    const bevel = Math.min(rr * 0.85, (d - 2 * rr) * 0.45 > 0 ? (d - 2 * rr) * 0.45 : rr * 0.6);
    const shape = roundedRectShape(Math.max(0.01, w - 2 * bevel), Math.max(0.01, h - 2 * bevel), Math.max(0.01, rr - bevel * 0.4));
    const depth = Math.max(0.01, d - 2 * bevel);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 5,
    });
    g.translate(0, 0, -depth / 2);
    g.computeVertexNormals();
    geo = g;
    geoCache.set(key, geo);
  }
  return geo;
}

export function rbox(w: number, h: number, d: number, r: number, color: string, opts?: MatOpts): THREE.Mesh {
  const m = new THREE.Mesh(rboxGeo(w, h, d, r), mat(color, opts));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

const sphCache = new Map<string, THREE.SphereGeometry>();
export function sphereGeo(r: number, ws = 20, hs = 14): THREE.SphereGeometry {
  const key = `${r.toFixed(3)}|${ws}|${hs}`;
  let g = sphCache.get(key);
  if (!g) {
    g = new THREE.SphereGeometry(r, ws, hs);
    sphCache.set(key, g);
  }
  return g;
}

export function sphere(r: number, color: string, sx = 1, sy = 1, sz = 1, opts?: MatOpts): THREE.Mesh {
  const m = new THREE.Mesh(sphereGeo(r), mat(color, opts));
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function capsule(r: number, len: number, color: string, opts?: MatOpts): THREE.Mesh {
  const key = `cap|${r.toFixed(3)}|${len.toFixed(3)}`;
  let g = geoCache.get(key);
  if (!g) {
    g = new THREE.CapsuleGeometry(r, len, 6, 14);
    geoCache.set(key, g);
  }
  const m = new THREE.Mesh(g, mat(color, opts));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function cylinder(rt: number, rb: number, h: number, color: string, seg = 18, opts?: MatOpts): THREE.Mesh {
  const key = `cyl|${rt.toFixed(3)}|${rb.toFixed(3)}|${h.toFixed(3)}|${seg}`;
  let g = geoCache.get(key);
  if (!g) {
    g = new THREE.CylinderGeometry(rt, rb, h, seg);
    geoCache.set(key, g);
  }
  const m = new THREE.Mesh(g, mat(color, opts));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function cone(r: number, h: number, color: string, seg = 16, opts?: MatOpts): THREE.Mesh {
  const key = `cone|${r.toFixed(3)}|${h.toFixed(3)}|${seg}`;
  let g = geoCache.get(key);
  if (!g) {
    g = new THREE.ConeGeometry(r, h, seg);
    geoCache.set(key, g);
  }
  const m = new THREE.Mesh(g, mat(color, opts));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function torus(R: number, tube: number, color: string, arc = Math.PI * 2, opts?: MatOpts): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 8, 20, arc), mat(color, opts));
  m.castShadow = true;
  return m;
}

export function box(w: number, h: number, d: number, color: string, opts?: MatOpts): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Tạo nhóm với toạ độ và góc xoay. */
export function group(x = 0, y = 0, z = 0, ry = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  return g;
}

export function addAll(parent: THREE.Object3D, ...children: THREE.Object3D[]): void {
  for (const c of children) parent.add(c);
}

export function disposeTree(obj: THREE.Object3D): void {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.geometry) {
      // Hình học dùng chung trong cache nên không xoá ở đây.
    }
  });
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const smooth = (t: number) => t * t * (3 - 2 * t);
