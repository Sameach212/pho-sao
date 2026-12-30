import * as THREE from 'three';
import { cone, cylinder, group, mat, sphere } from './util';
import { seededRng } from './zoneBuilder';

export * from './util';
export * from './props';
export const seededRngLocal = seededRng;

/** Dù che nắng bãi biển có sọc màu. */
export function beachUmbrella(color: string): THREE.Group {
  const g = new THREE.Group();
  const pole = cylinder(0.06, 0.07, 2.6, '#f5efe2', 8);
  pole.position.y = 1.3;
  g.add(pole);
  const top = new THREE.Mesh(
    new THREE.SphereGeometry(1.7, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
    mat(color, { rough: 0.65 }),
  );
  top.position.y = 2.35;
  top.castShadow = true;
  g.add(top);
  const knob = sphere(0.14, '#fff4e2');
  knob.position.y = 3.12;
  g.add(knob);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const seg = sphere(0.34, '#ffffff', 0.4, 0.12, 1.0, { rough: 0.65 });
    seg.position.set(Math.cos(a) * 1.15, 2.72, Math.sin(a) * 1.15);
    seg.rotation.y = -a;
    seg.rotation.z = 0.62;
    g.add(seg);
  }
  return g;
}

export { cone, group, mat, cylinder, sphere };
