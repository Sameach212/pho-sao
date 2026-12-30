import * as THREE from 'three';
import { CROP_BY_ID, ZONE_BY_ID } from '../game/data';
import { cropStatus, parseTileKey, plotWorldPos, tileCenter } from '../game/farming';
import type { AnimalState } from '../game/types';
import type { Game } from '../game/game';
import { createChibi, type AnimName, type Chibi } from './character';
import { addAll, clamp, lerp, mat, rbox, sphere } from './util';
import { makeCritter, type Critter } from './props';
import { buildFarm, buildHome, buildTown, buildPark, buildBeach, HOUSE_RESIDENTS } from './zones1';
import { buildAmuse, buildCafe, buildStadium, buildForest, buildIsland } from './zones2';
import type { Interactable, ZoneBuild } from './zoneBuilder';

const BUILDERS: Record<string, () => ZoneBuild> = {
  farm: buildFarm, home: buildHome, town: buildTown, park: buildPark, beach: buildBeach,
  amuse: buildAmuse, cafe: buildCafe, stadium: buildStadium, forest: buildForest, island: buildIsland,
};

interface NpcEntity {
  id: string;
  chibi: Chibi;
  x: number;
  z: number;
  baseX: number;
  baseZ: number;
  ph: number;
  talking: boolean;
}

interface PetEntity {
  id: string;
  critter: Critter;
  x: number;
  z: number;
}

interface AnimalEntity {
  id: string;
  critter: Critter;
  x: number;
  z: number;
  tx: number;
  tz: number;
  ph: number;
  timer: number;
  y: number;
}

interface PlotView {
  holder: THREE.Group;
  key: string;
}

export interface WorldCallbacks {
  onNearby: (inter: Interactable | null) => void;
  onInteract: (inter: Interactable) => void;
}

export class World {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private readonly game: Game;
  private readonly cb: WorldCallbacks;
  private readonly container: HTMLElement;

  private zones = new Map<string, ZoneBuild>();
  private current: ZoneBuild | null = null;
  currentZone = '';
  private zoneGroup = new THREE.Group();
  private dynGroup = new THREE.Group();
  private npcGroup = new THREE.Group();
  private weatherGroup = new THREE.Group();

  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private fill: THREE.DirectionalLight;
  private fog: THREE.Fog;
  private rain: THREE.Points | null = null;
  private fireflies?: THREE.Points;
  private clouds: THREE.Group[] = [];
  private stars: THREE.Points | null = null;

  private chibi: Chibi;
  private playerPos = new THREE.Vector3(0, 0, 3);
  private facing = 0;
  private camYaw = 0.35;
  private camPitch = 0.68;
  private camDist = 13.5;
  private camTarget = new THREE.Vector3(0, 1, 3);
  private camPos = new THREE.Vector3(0, 8, 12);

  private npcs = new Map<string, NpcEntity>();
  private pets: PetEntity[] = [];
  private animals: AnimalEntity[] = [];
  private plots = new Map<string, PlotView>();
  private pondMeshes: THREE.Mesh[] = [];
  private pondCritters: { c: Critter; ph: number; r: number; cx: number; cz: number }[] = [];
  private foxy: Critter | null = null;
  private foxyPos = new THREE.Vector2();

  private keys = new Set<string>();
  private joy = { x: 0, y: 0 };
  private t = 0;
  private last = 0;
  private time = 0;
  private syncTimer = 0;
  private npcTimer = 0;
  private nearby: Interactable | null = null;
  private nearbyKey = '';
  public actionLocked = false;
  private raf = 0;
  private running = false;
  private baseFogNear = 45;
  private baseFogFar = 110;
  private lookJson = '';

  constructor(container: HTMLElement, game: Game, cb: WorldCallbacks) {
    this.container = container;
    this.game = game;
    this.cb = cb;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.touchAction = 'none';

    this.camera = new THREE.PerspectiveCamera(46, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 260);
    this.fog = new THREE.Fog('#a8d8ff', this.baseFogNear, this.baseFogFar);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color('#9fd8ff');

    this.hemi = new THREE.HemisphereLight('#ffffff', '#7a8a66', 0.95);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff2d8', 2.1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 90;
    this.sun.shadow.camera.left = -24;
    this.sun.shadow.camera.right = 24;
    this.sun.shadow.camera.top = 24;
    this.sun.shadow.camera.bottom = -24;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.fill = new THREE.DirectionalLight('#ffd9b0', 0.45);
    this.fill.position.set(-12, 9, -8);
    this.scene.add(this.fill);

    this.scene.add(this.zoneGroup, this.dynGroup, this.npcGroup, this.weatherGroup);

    this.chibi = createChibi(this.lookFromState());
    this.scene.add(this.chibi.group);

    this.buildSky();
    this.loadZone(game.state.zone, true);
    this.syncPlayerLook();

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.attachPointer();
  }

  private lookFromState() {
    const p = this.game.state.player;
    return {
      skin: p.skin, hair: p.hair, hairStyle: p.hairStyle, shirt: p.shirt, pants: p.pants,
      accessory: p.accessory, wings: p.wings, expression: p.expression, vehicle: p.vehicle,
    };
  }

  syncPlayerLook(): void {
    const p = this.game.state.player;
    const json = JSON.stringify([p.skin, p.hair, p.hairStyle, p.shirt, p.pants, p.accessory, p.wings, p.expression, p.vehicle]);
    if (json === this.lookJson) return;
    this.lookJson = json;
    this.chibi.setLook(this.lookFromState());
  }

  // ---------- ánh sáng, trời ----------
  private buildSky(): void {
    // mây trôi
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group();
      const white = i % 3 === 0 ? '#fff6ea' : '#ffffff';
      for (const [x, y, z, r] of [[0, 0, 0, 2.2], [2.2, -0.3, 0.3, 1.7], [-2.1, -0.4, 0, 1.6], [0.8, 0.8, 0.2, 1.5], [-0.9, 0.6, -0.2, 1.3]]) {
        const m = sphere(r, white, 1.25, 0.8, 1, { rough: 1 });
        m.castShadow = false;
        m.receiveShadow = false;
        m.position.set(x, y, z);
        g.add(m);
      }
      g.position.set(-70 + i * 22, 22 + (i % 3) * 3, -58 + (i % 4) * 24);
      this.weatherGroup.add(g);
      this.clouds.push(g);
    }
    // sao trời
    const starGeo = new THREE.BufferGeometry();
    const pts: number[] = [];
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * Math.PI * 2;
      const el = 0.18 + Math.random() * 1.2;
      const r = 110;
      pts.push(Math.cos(a) * Math.cos(el) * r, Math.sin(el) * r + 4, Math.sin(a) * Math.cos(el) * r);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#fff6c2', size: 1.5, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false, fog: false }));
    this.scene.add(this.stars);
  }

  private ensureRain(active: boolean): void {
    if (active && !this.rain) {
      const geo = new THREE.BufferGeometry();
      const arr = new Float32Array(360 * 3);
      for (let i = 0; i < 360; i++) {
        arr[i * 3] = (Math.random() - 0.5) * 46;
        arr[i * 3 + 1] = Math.random() * 22;
        arr[i * 3 + 2] = (Math.random() - 0.5) * 46;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      this.rain = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#bfe4ff', size: 0.22, transparent: true, opacity: 0.75, depthWrite: false }));
      this.scene.add(this.rain);
    }
    if (this.rain) this.rain.visible = active;
  }

  private updateSky(now: number): void {
    const c = this.game.clock(now);
    const zoneId = this.currentZone;
    const forcedNight = zoneId === 'island';
    const h = (this.game.state.timeMinutes % 1440) / 60;
    // hệ số ngày/đêm
    let dayF = 0;
    if (h >= 6 && h < 8) dayF = (h - 6) / 2;
    else if (h >= 8 && h < 16) dayF = 1;
    else if (h >= 16 && h < 19) dayF = 1 - (h - 16) / 3;
    if (forcedNight) dayF = 0;
    if (zoneId === 'cafe') dayF = Math.min(dayF, 0.25);
    const night = 1 - dayF;

    const dayBg: Record<string, string> = {
      farm: '#9fd8ff', home: '#a6dcff', town: '#b4ddf7', park: '#a4dcff', beach: '#8fd6ff',
      amuse: '#a0d8ff', cafe: '#4a3a6e', stadium: '#a8d8f2', forest: '#9fc9b8', island: '#232c66',
    };
    const nightBg = zoneId === 'island' ? '#141a48' : '#141c3e';
    const bg = new THREE.Color(dayBg[zoneId] ?? '#9fd8ff').lerp(new THREE.Color(nightBg), night);
    const rainy = c.isRain && !forcedNight;
    if (rainy) bg.lerp(new THREE.Color('#5f7790'), 0.55);
    this.scene.background = bg;

    const fogNear: Record<string, number> = { island: 40, forest: 22, cafe: 26 };
    const fogFar: Record<string, number> = { island: 110, forest: 70, cafe: 75 };
    this.fog.near = fogNear[zoneId] ?? 42;
    this.fog.far = fogFar[zoneId] ?? 120;
    if (c.weather === 'suong' && !forcedNight) {
      this.fog.near = 10;
      this.fog.far = 52;
    }
    if (rainy) {
      this.fog.near = 18;
      this.fog.far = 85;
    }
    this.fog.color.copy(bg);

    // màu nắng
    let sunColor = new THREE.Color('#fff2d8');
    let sunI = 2.1;
    let hemiI = 0.95;
    let sunAngle = 0.9; // cao độ mặt trời
    if (h < 5 || h >= 19) {
      sunColor = new THREE.Color('#9fb0ff'); sunI = 0.42; hemiI = 0.62; sunAngle = 0.75;
    } else if (h < 8) {
      const k = (h - 5) / 3;
      sunColor = new THREE.Color('#ffb37a').lerp(new THREE.Color('#fff2d8'), k); sunI = 0.8 + k * 1.3; hemiI = 0.75 + k * 0.2; sunAngle = 0.5 + k * 0.4;
    } else if (h < 16) {
      sunAngle = 1.0;
    } else if (h < 19) {
      const k = (h - 16) / 3;
      sunColor = new THREE.Color('#fff2d8').lerp(new THREE.Color('#ff9a5e'), k); sunI = 1.5 - k * 0.5; hemiI = 0.95 - k * 0.2; sunAngle = 0.9 - k * 0.25;
    }
    if (forcedNight) {
      sunColor = new THREE.Color('#c4ccff'); sunI = 1.0; hemiI = 1.05; sunAngle = 0.85;
      this.hemi.color.set('#cfd6ff');
      this.hemi.groundColor.set('#4a4f9a');
    } else if (zoneId === 'cafe') {
      this.hemi.color.set(dayF > 0.2 ? '#ffe6f2' : '#c9b4ff');
      this.hemi.groundColor.set('#4a3a6e');
      sunI *= 0.55; hemiI = Math.max(hemiI, 0.8);
    } else {
      this.hemi.color.set('#ffffff');
      this.hemi.groundColor.set(rainy ? '#5a6658' : '#7a8a66');
    }
    if (rainy) sunI *= 0.5;
    if (c.weather === 'suong' && !forcedNight) sunI *= 0.75;
    this.sun.color.copy(sunColor);
    this.sun.intensity = sunI;
    this.hemi.intensity = hemiI;
    this.fill.intensity = forcedNight ? 0.35 : 0.45 * (0.4 + dayF * 0.6);
    this.fill.color.copy(sunColor);

    const sunDir = new THREE.Vector3(Math.cos(sunAngle) * 0.55, Math.max(0.25, Math.sin(sunAngle)), 0.42).normalize();
    this.sun.position.set(this.playerPos.x + sunDir.x * 42, sunDir.y * 42, this.playerPos.z + sunDir.z * 42);
    this.sun.target.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.sun.target.updateMatrixWorld();

    // mây: hiện ban ngày, trôi chậm
    const showClouds = !forcedNight && zoneId !== 'cafe' && zoneId !== 'forest';
    for (const cl of this.clouds) {
      cl.visible = showClouds;
      cl.position.x += 0.012;
      if (cl.position.x > 80) cl.position.x = -80;
    }
    if (this.stars) this.stars.visible = night > 0.55 || forcedNight || zoneId === 'cafe';
    if (this.stars) (this.stars.material as THREE.PointsMaterial).opacity = forcedNight ? 1 : Math.max(0, night - 0.4) * 1.6;

    this.ensureRain(c.isRain && !forcedNight && zoneId !== 'cafe' && zoneId !== 'forest');
    if (this.rain && this.rain.visible) {
      const pos = this.rain.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= 0.32;
        if (arr[i + 1] < 0) {
          arr[i + 1] = 20;
          arr[i] = (Math.random() - 0.5) * 46;
          arr[i + 2] = (Math.random() - 0.5) * 46;
        }
      }
      pos.needsUpdate = true;
      this.rain.position.set(this.playerPos.x, 0, this.playerPos.z);
    }
  }

  // ---------- nạp khu ----------
  private getZone(id: string): ZoneBuild {
    let z = this.zones.get(id);
    if (!z) {
      const builder = BUILDERS[id] ?? BUILDERS.farm;
      z = builder();
      this.zones.set(id, z);
    }
    return z;
  }

  loadZone(id: string, initial = false): void {
    if (!BUILDERS[id]) id = 'farm';
    this.currentZone = id;
    this.game.state.zone = id;
    // gỡ khu cũ
    this.zoneGroup.clear();
    const z = this.getZone(id);
    this.zoneGroup.add(z.group);
    this.current = z;
    const spawn = z.spawn;
    if (!initial) this.playerPos.set(spawn.x, 0, spawn.z);
    else this.playerPos.set(spawn.x, 0, spawn.z);
    this.camTarget.set(spawn.x, 1, spawn.z);
    this.camYaw = id === 'island' ? 0.3 : 0.35;
    this.facing = Math.PI + this.camYaw;

    this.buildDynamic();
    this.syncNpcs(true);
    this.nearby = null;
    this.nearbyKey = '';
    this.cb.onNearby(null);
  }

  private buildDynamic(): void {
    this.dynGroup.clear();
    this.plots.clear();
    this.pondMeshes = [];
    this.pondCritters = [];
    this.animals = [];
    this.foxy = null;
    for (const p of this.pets) this.scene.remove(p.critter.group);
    this.pets = [];
    if (this.currentZone === 'farm') this.buildFarmDynamic();
    this.syncPets();
  }

  // ---------- ruộng, hồ cá, vật nuôi (động) ----------
  private buildFarmDynamic(): void {
    const farm = this.game.state.farm;
    for (const [key, tile] of Object.entries(farm.tiles)) {
      const { tx, ty } = parseTileKey(key);
      const c = tileCenter(tx, ty);
      if (tile.type === 'field') {
        const soil = rbox(9.0, 0.16, 9.0, 0.35, '#9c6a3f', { rough: 0.95 });
        soil.position.set(c.x, 0.07, c.z);
        soil.castShadow = false;
        this.dynGroup.add(soil);
        // rãnh luống
        for (let r = 0; r < 2; r++) {
          const ridge = rbox(7.6, 0.1, 0.5, 0.2, '#8a5a33', { rough: 0.95 });
          ridge.position.set(c.x, 0.16, c.z - 2.4 + r * 4.8);
          ridge.castShadow = false;
          this.dynGroup.add(ridge);
        }
        for (let i = 0; i < 4; i++) {
          const p = plotWorldPos(tx, ty, i);
          const holder = new THREE.Group();
          holder.position.set(p.x, 0.14, p.z);
          this.dynGroup.add(holder);
          this.plots.set(`${key}#${i}`, { holder, key: `${key}#${i}` });
        }
      } else if (tile.type === 'pond') {
        const rim = rbox(9.7, 0.24, 9.7, 0.7, '#d9d2c2', { rough: 0.8 });
        rim.position.set(c.x, 0.08, c.z);
        rim.castShadow = false;
        this.dynGroup.add(rim);
        const wMat = new THREE.MeshStandardMaterial({ color: '#46b4ea', roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.94, emissive: '#1f6fb0', emissiveIntensity: 0.15 });
        const water = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16, 32), wMat);
        water.scale.set(4.4, 1, 4.4);
        water.position.set(c.x, 0.18, c.z);
        water.receiveShadow = true;
        this.dynGroup.add(water);
        this.pondMeshes.push(water);
        // đá trang trí quanh hồ
        for (const [ox, oz] of [[-4.6, 0], [4.6, 0], [0, -4.6], [0, 4.6]]) {
          const rk = sphere(0.5, '#c9cfd6', 1.2, 0.7, 1, { rough: 0.9 });
          rk.position.set(c.x + ox, 0.3, c.z + oz);
          this.dynGroup.add(rk);
        }
      }
    }
    // cá bơi trong hồ
    const fishList = farm.pondFish.slice(0, 10);
    const pondCenters: { x: number; z: number }[] = [];
    for (const [key, tile] of Object.entries(farm.tiles)) {
      if (tile.type !== 'pond') continue;
      const { tx, ty } = parseTileKey(key);
      pondCenters.push(tileCenter(tx, ty));
    }
    if (pondCenters.length > 0) {
      const cx = pondCenters.reduce((s, p) => s + p.x, 0) / pondCenters.length;
      const cz = pondCenters.reduce((s, p) => s + p.z, 0) / pondCenters.length;
      fishList.forEach((f, i) => {
        const cr = makeCritter('ca');
        const col = f.rareColor ? '#ff6fd8' : f.species === 'caDenLong' ? '#ffe066' : f.species === 'caVang' ? '#ffc93c' : f.species === 'caChep' ? '#ff8a3c' : '#7ad0ff';
        cr.group.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) {
            if (f.species === 'caDenLong' || f.rareColor) {
              m.material = mat(col, { emissive: col, emissiveIntensity: 0.9, rough: 0.3 });
            } else if (m.material === mat('#ff9a3c', { rough: 0.4 }) || m.material === mat('#ff7a2e', { rough: 0.62 }) || m.material === mat('#ffb35e', { rough: 0.62 })) {
              m.material = mat(col, { rough: 0.4 });
            }
          }
        });
        cr.group.scale.setScalar(0.7);
        this.dynGroup.add(cr.group);
        this.pondCritters.push({ c: cr, ph: i * 1.3, r: 2.2 + (i % 3) * 1.1, cx, cz });
      });
    }
    // bóng đèn hồ phát sáng khi có Cá Đèn Lồng
    if (this.game.pondGlows()) {
      for (const w of this.pondMeshes) {
        const m = w.material as THREE.MeshStandardMaterial;
        m.emissive.set('#ffe066');
        m.emissiveIntensity = 0.85;
        m.color.set('#8fd8ff');
      }
    }
    // vật nuôi
    for (const a of this.game.state.farm.animals) {
      if (a.kind === 'meoBuuTa') continue;
      if (a.kind === 'cho' && this.currentZone !== 'farm') continue;
      this.addAnimalEntity(a);
    }
  }

  private addAnimalEntity(a: AnimalState): void {
    const cr = makeCritter(a.kind === 'cao' ? 'cao' : a.kind === 'meoBuuTa' ? 'meo' : a.kind);
    const ang = Math.random() * Math.PI * 2;
    const x = 12.5 + (Math.random() - 0.5) * 5;
    const z = 15 + (Math.random() - 0.5) * 4.5;
    cr.group.position.set(x, 0, z);
    cr.group.rotation.y = ang;
    this.dynGroup.add(cr.group);
    this.animals.push({ id: a.id, critter: cr, x, z, tx: x, tz: z, ph: Math.random() * 6, timer: Math.random() * 3, y: 0 });
  }

  private syncFarmView(now: number, dt: number): void {
    const farm = this.game.state.farm;
    const clock = this.game.clock(now);
    for (const [key, tile] of Object.entries(farm.tiles)) {
      if (tile.type !== 'field' || !tile.plots) continue;
      for (let i = 0; i < tile.plots.length; i++) {
        const p = tile.plots[i];
        const view = this.plots.get(`${key}#${i}`);
        if (!view) continue;
        if (!p) {
          if (view.holder.children.length !== 0) view.holder.clear();
          view.key = '';
          continue;
        }
        const st = cropStatus(p, now, clock.isRain);
        const stage = st.ripe ? 2 : st.ratio >= 0.45 ? 1 : 0;
        const vk = `${p.crop}|${stage}|${st.watered ? 1 : 0}|${p.graft ? 1 : 0}`;
        if (view.key === vk) continue;
        view.holder.clear();
        view.key = vk;
        const def = CROP_BY_ID[p.crop];
        if (!def) continue;
        if (st.watered) {
          const wet = rbox(2.0, 0.06, 2.0, 0.3, '#6b4526', { rough: 0.95 });
          wet.position.y = 0.02;
          wet.castShadow = false;
          view.holder.add(wet);
        }
        const isTree = !!def.regrowMin;
        const units = isTree ? 1 : 4;
        for (let u = 0; u < units; u++) {
          const ux = isTree ? 0 : [-0.45, 0.45, -0.45, 0.45][u];
          const uz = isTree ? 0 : [-0.45, -0.45, 0.45, 0.45][u];
          const g = new THREE.Group();
          g.position.set(ux, 0, uz);
          if (isTree || def.kind === 'keo') {
            const h = stage === 0 ? 0.7 : 1.5;
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, h, 10), mat(def.kind === 'keo' ? '#ff9ecb' : '#8a5a34', { rough: 0.8 }));
            trunk.position.y = h / 2;
            trunk.castShadow = true;
            g.add(trunk);
            const crown = sphere(stage === 0 ? 0.55 : 0.95, def.color, 1, 0.85, 1, { rough: 0.65 });
            crown.position.y = h + 0.35;
            g.add(crown);
            if (stage === 2) {
              for (let f = 0; f < 4; f++) {
                const a = (f / 4) * Math.PI * 2 + 0.5;
                const fruit = sphere(0.2, def.fruitColor, 1, 1, 1, { rough: 0.4, emissive: def.fruitColor, emissiveIntensity: def.kind === 'keo' ? 0.35 : 0 });
                fruit.position.set(Math.cos(a) * 0.72, h + 0.25 + (f % 2) * 0.38, Math.sin(a) * 0.72);
                g.add(fruit);
              }
            }
          } else {
            const stemH = stage === 0 ? 0.28 : stage === 1 ? 0.55 : 0.62;
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, stemH, 8), mat(def.color, { rough: 0.7 }));
            stem.position.y = stemH / 2;
            stem.castShadow = true;
            g.add(stem);
            const leaf = sphere(0.26, def.color, 1.3, 0.55, 1.3, { rough: 0.65 });
            leaf.position.y = stemH;
            g.add(leaf);
            if (def.kind === 'hoa' && stage >= 1) {
              const bud = sphere(stage === 2 ? 0.24 : 0.15, stage === 2 ? def.fruitColor : def.color, 1, 0.85, 1, { rough: 0.45 });
              bud.position.set(0, stemH + 0.26, 0);
              g.add(bud);
            } else if (stage === 2) {
              for (let f = 0; f < 3; f++) {
                const a = (f / 3) * Math.PI * 2;
                const fruit = sphere(def.kind === 'lua' ? 0.17 : 0.2, def.fruitColor, 1, 1.15, 1, { rough: 0.4 });
                fruit.position.set(Math.cos(a) * 0.24, stemH - 0.18 + (f % 2) * 0.22, Math.sin(a) * 0.24);
                g.add(fruit);
              }
            }
          }
          view.holder.add(g);
          view.holder.userData.bob = stage;
          view.holder.userData.crop = p.crop;
          view.holder.userData.stage = stage;
        }
        // to dần theo giai đoạn
        view.holder.scale.setScalar(stage === 0 ? 0.75 : stage === 1 ? 0.92 : 1);
      }
    }
    // cây đung đưa nhẹ
    for (const v of this.plots.values()) {
      if (v.holder.children.length === 0) continue;
      if (v.holder.userData.crop && CROP_BY_ID[v.holder.userData.crop]?.kind !== 'keo' && !CROP_BY_ID[v.holder.userData.crop]?.regrowMin) {
        v.holder.rotation.z = Math.sin(this.t * 1.8 + v.holder.position.x * 0.4 + v.holder.position.z * 0.3) * 0.045;
      }
    }
    // nước hồ gợn sóng + cá bơi + phát sáng
    const glow = this.game.pondGlows();
    for (const w of this.pondMeshes) {
      const m = w.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = glow ? 0.7 + Math.sin(this.t * 2.2) * 0.25 : 0.15 + Math.sin(this.t * 1.2) * 0.06;
    }
    for (const pc of this.pondCritters) {
      const a = this.t * 0.5 + pc.ph;
      pc.c.group.position.set(pc.cx + Math.cos(a) * pc.r, 0.02 + Math.sin(this.t * 2 + pc.ph) * 0.06, pc.cz + Math.sin(a) * pc.r * 0.9);
      pc.c.group.rotation.y = -a;
      pc.c.update(this.t + pc.ph, dt);
    }
    // vật nuôi đi lang thang trong chuồng
    const px = 12.5, pz = 15;
    for (const an of this.animals) {
      an.timer -= dt;
      if (an.timer <= 0) {
        an.timer = 2 + Math.random() * 4;
        an.tx = px + (Math.random() - 0.5) * 6;
        an.tz = pz + (Math.random() - 0.5) * 5.5;
      }
      const dx = an.tx - an.x;
      const dz = an.tz - an.z;
      const d = Math.hypot(dx, dz);
      const a = farm.animals.find((f) => f.id === an.id);
      let speed = d > 0.15 ? 0.55 : 0;
      let targetY = 0;
      if (a && a.kind === 'heoMay' && a.flewAt > 0 && now - a.flewAt < 20_000) {
        targetY = 6 + Math.sin(this.t * 2) * 0.6;
        speed = 1.2;
        if (Math.random() < 0.01) an.tx = px + (Math.random() - 0.5) * 10;
        if (Math.random() < 0.01) an.tz = pz + (Math.random() - 0.5) * 10;
      }
      if (speed > 0) {
        an.x += (dx / d) * speed * dt;
        an.z += (dz / d) * speed * dt;
        an.critter.group.rotation.y = Math.atan2(dx, dz);
      }
      an.y = lerp(an.y, targetY, Math.min(1, dt * 2));
      an.critter.group.position.set(an.x, an.y, an.z);
      an.critter.update(this.t * (speed > 0 ? 1.6 : 0.7) + an.ph, dt);
    }
    // Cáo Trộm ban đêm
    const showFox = (this.currentZone === 'farm' || this.currentZone === 'home') && this.game.caoAppears(now);
    if (showFox && !this.foxy) {
      this.foxy = makeCritter('cao');
      this.foxy.group.scale.setScalar(0.85);
      this.foxyPos.set(this.playerPos.x + 6, this.playerPos.z - 6);
      this.dynGroup.add(this.foxy.group);
    }
    if (this.foxy) {
      this.foxy.group.visible = showFox;
      if (showFox) {
        // chạy vòng quanh khu, tránh người chơi
        const a = this.t * 0.35;
        const tx = this.currentZone === 'farm' ? -10 + Math.cos(a) * 16 : 10 + Math.cos(a) * 26;
        const tz = this.currentZone === 'farm' ? 8 + Math.sin(a * 1.3) * 10 : -10 + Math.sin(a) * 12;
        const dx = tx - this.foxyPos.x;
        const dz = tz - this.foxyPos.y;
        this.foxyPos.x += dx * Math.min(1, dt * 1.2);
        this.foxyPos.y += dz * Math.min(1, dt * 1.2);
        this.foxy.group.position.set(this.foxyPos.x, 0, this.foxyPos.y);
        this.foxy.group.rotation.y = Math.atan2(dx, dz);
        this.foxy.update(this.t * 2, dt);
      }
    }
  }

  // ---------- người chơi ----------
  setJoystick(x: number, y: number): void {
    this.joy.x = x;
    this.joy.y = y;
  }

  rotateCamera(dx: number, dy: number): void {
    this.camYaw -= dx * 0.006;
    this.camPitch = clamp(this.camPitch + dy * 0.004, 0.25, 1.15);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
    this.keys.add(e.key.toLowerCase());
    if (e.key === ' ' || e.key === 'e' || e.key === 'E') {
      if (!this.actionLocked) this.triggerAction();
      e.preventDefault();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  private attachPointer(): void {
    const el = this.renderer.domElement;
    let dragging = false;
    let lx = 0;
    let ly = 0;
    let moved = 0;
    el.addEventListener('pointerdown', (e) => {
      dragging = true;
      lx = e.clientX;
      ly = e.clientY;
      moved = 0;
      el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      this.rotateCamera(dx, dy);
    });
    const up = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      el.releasePointerCapture?.(e.pointerId);
      if (moved < 6 && e.pointerType === 'mouse') {
        if (!this.actionLocked) this.triggerAction();
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  triggerAction(): void {
    if (this.modalBlocking()) return;
    if (this.nearby) this.cb.onInteract(this.nearby);
  }

  /** Trong lúc mở bảng/modal thì nút Dùng không kích hoạt tương tác thế giới. */
  private modalBlocking(): boolean {
    const root = document.getElementById('modal-root');
    return !!root && root.childElementCount > 0;
  }

  /** Dựng lại phần động của nông trại (sau khi mở ô, mua/bán con giống, thả cá). */
  refreshDynamic(): void {
    if (this.currentZone === 'farm') this.buildDynamic();
  }

  private movePlayer(dt: number): void {
    const b = this.current;
    if (!b) return;
    let ix = this.joy.x;
    let iy = this.joy.y;
    const k = this.keys;
    if (k.has('w') || k.has('arrowup')) iy += 1;
    if (k.has('s') || k.has('arrowdown')) iy -= 1;
    if (k.has('a') || k.has('arrowleft')) ix -= 1;
    if (k.has('d') || k.has('arrowright')) ix += 1;
    if (k.has('q')) this.camYaw += dt * 1.8;
    if (k.has('r')) this.camYaw -= dt * 1.8;
    const mag = Math.hypot(ix, iy);
    if (this.actionLocked || mag < 0.08) {
      this.chibi.play('idle');
      return;
    }
    const nx = ix / Math.max(1, mag);
    const ny = iy / Math.max(1, mag);
    const fwd = { x: -Math.sin(this.camYaw), z: -Math.cos(this.camYaw) };
    const right = { x: -fwd.z, z: fwd.x };
    let mx = fwd.x * ny + right.x * nx;
    let mz = fwd.z * ny + right.z * nx;
    const ml = Math.hypot(mx, mz) || 1;
    mx /= ml;
    mz /= ml;
    const speed = mag > 0.88 ? 4.0 : 2.7;
    let px = this.playerPos.x + mx * speed * dt;
    let pz = this.playerPos.z + mz * speed * dt;
    // biên khu
    px = clamp(px, b.bounds.minX, b.bounds.maxX);
    pz = clamp(pz, b.bounds.minZ, b.bounds.maxZ);
    // va chạm
    for (const c of b.colliders) {
      const dx = px - c.x;
      const dz = pz - c.z;
      const d = Math.hypot(dx, dz);
      const rr = c.r + 0.45;
      if (d < rr) {
        if (d < 0.001) {
          px = c.x + rr;
        } else {
          px = c.x + (dx / d) * rr;
          pz = c.z + (dz / d) * rr;
        }
      }
    }
    this.playerPos.x = clamp(px, b.bounds.minX, b.bounds.maxX);
    this.playerPos.z = clamp(pz, b.bounds.minZ, b.bounds.maxZ);
    this.facing = Math.atan2(mx, mz);
    this.chibi.play(mag > 0.88 ? 'run' : 'walk');
    this.game.tutorial('move');
  }

  // ---------- NPC ----------
  private syncNpcs(force = false): void {
    if (!force && this.npcTimer > 0) return;
    this.npcTimer = 1.0;
    const list = this.game.residentsInZone(this.currentZone);
    const ids = new Set(list.map((n) => n.def.id));
    for (const [id, ent] of this.npcs) {
      if (!ids.has(id)) {
        this.npcGroup.remove(ent.chibi.group);
        this.npcs.delete(id);
      }
    }
    const spots = this.current?.npcSpots ?? [];
    list.forEach((n, i) => {
      let ent = this.npcs.get(n.def.id);
      if (!ent) {
        const look = n.def.look;
        const chibi = createChibi({
          skin: look.skin, hair: look.hair, hairStyle: look.hairStyle, shirt: look.shirt, pants: look.pants,
          accessory: look.accessory, wings: look.wings, cheeks: look.cheeks, height: look.height ?? 1,
          expression: 'cuoi',
        });
        const spot = spots.length > 0 ? spots[n.index % spots.length] : { x: 0, z: 0 };
        ent = { id: n.def.id, chibi, x: spot.x, z: spot.z, baseX: spot.x, baseZ: spot.z, ph: n.index * 1.7, talking: false };
        chibi.group.position.set(spot.x, 0, spot.z);
        chibi.group.rotation.y = n.index * 1.3;
        this.npcGroup.add(chibi.group);
        this.npcs.set(n.def.id, ent);
      } else {
        // nếu số người trong khu đổi, cập nhật chỗ đứng
        const spot = spots.length > 0 ? spots[n.index % spots.length] : { x: ent.baseX, z: ent.baseZ };
        if (Math.hypot(spot.x - ent.baseX, spot.z - ent.baseZ) > 0.5) {
          ent.baseX = spot.x;
          ent.baseZ = spot.z;
          ent.x = spot.x;
          ent.z = spot.z;
        }
      }
    });
  }

  // ---------- thú cưng ----------
  private syncPets(): void {
    this.pets = [];
    for (const p of this.game.state.pets) {
      const cr = makeCritter(p.kind === 'cao' ? 'cao' : p.kind === 'meo' ? 'meo' : 'cho');
      cr.group.scale.setScalar(0.62);
      cr.group.position.set(this.playerPos.x - 1.5, 0, this.playerPos.z + 1.5);
      this.scene.add(cr.group);
      this.pets.push({ id: p.id, critter: cr, x: this.playerPos.x - 1.5, z: this.playerPos.z + 1.5 });
    }
  }

  // ---------- vòng lặp chính ----------
  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (nowMs: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const now = Date.now();
      const dt = Math.min(0.05, (nowMs - this.last) / 1000);
      this.last = nowMs;
      this.t += dt;
      try {
        this.frame(now, dt);
      } catch (e) {
        console.error('frame error', e);
      }
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private frame(now: number, dt: number): void {
    this.game.tick(now);
    this.syncPlayerLook();
    this.syncPets();
    if (this.currentZone !== this.game.state.zone) {
      this.loadZone(this.game.state.zone);
    }
    this.movePlayer(dt);

    // cập nhật người chơi + camera
    this.chibi.group.position.set(this.playerPos.x, 0, this.playerPos.z);
    const targetRot = this.facing;
    let diff = targetRot - this.chibi.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.chibi.group.rotation.y += diff * Math.min(1, dt * 12);
    this.chibi.update(dt, this.t);

    const cp = Math.cos(this.camPitch) * this.camDist;
    const desired = new THREE.Vector3(
      this.playerPos.x + Math.sin(this.camYaw) * cp,
      Math.sin(this.camPitch) * this.camDist + 0.9,
      this.playerPos.z + Math.cos(this.camYaw) * cp,
    );
    this.camPos.lerp(desired, Math.min(1, dt * 6));
    this.camTarget.lerp(new THREE.Vector3(this.playerPos.x, 1.05, this.playerPos.z), Math.min(1, dt * 8));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);

    // khu hiện tại
    const zone = this.current;
    if (zone) zone.update(this.t, dt, now, this.game);

    // NPC đi lại nhẹ
    this.npcTimer -= dt;
    this.syncNpcs();
    for (const ent of this.npcs.values()) {
      ent.x = ent.baseX + Math.sin(this.t * 0.35 + ent.ph) * 1.1;
      ent.z = ent.baseZ + Math.cos(this.t * 0.28 + ent.ph * 1.3) * 1.1;
      ent.chibi.group.position.set(ent.x, 0, ent.z);
      // quay về phía người chơi khi ở gần
      const ddx = this.playerPos.x - ent.x;
      const ddz = this.playerPos.z - ent.z;
      const near = Math.hypot(ddx, ddz) < 4.5;
      if (near) {
        const target = Math.atan2(ddx, ddz);
        let df = target - ent.chibi.group.rotation.y;
        while (df > Math.PI) df -= Math.PI * 2;
        while (df < -Math.PI) df += Math.PI * 2;
        ent.chibi.group.rotation.y += df * Math.min(1, dt * 5);
        ent.chibi.play('idle');
      } else {
        const target = Math.atan2(Math.cos(this.t * 0.35 + ent.ph), -Math.sin(this.t * 0.28 + ent.ph * 1.3)) * 0.4 + ent.ph;
        ent.chibi.group.rotation.y = target;
        ent.chibi.play('idle');
      }
      ent.chibi.update(dt, this.t + ent.ph);
    }

    // thú cưng đi theo
    for (const pet of this.pets) {
      const fwd = { x: -Math.sin(this.camYaw), z: -Math.cos(this.camYaw) };
      const tx = this.playerPos.x - fwd.x * 1.8 - fwd.z * 1.1;
      const tz = this.playerPos.z - fwd.z * 1.8 + fwd.x * 1.1;
      const dx = tx - pet.x;
      const dz = tz - pet.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.3) {
        const sp = Math.min(d, 5 * dt);
        pet.x += (dx / d) * sp;
        pet.z += (dz / d) * sp;
        pet.critter.group.rotation.y = Math.atan2(dx, dz);
      }
      pet.critter.group.position.set(pet.x, 0, pet.z);
      pet.critter.update(this.t * (d > 0.4 ? 2 : 0.8), dt);
    }

    // ruộng động
    this.syncTimer -= dt;
    if (this.currentZone === 'farm' && this.syncTimer <= 0) {
      this.syncTimer = 0.35;
      this.syncFarmView(now, 0.35);
    } else if (this.currentZone === 'farm') {
      for (const pc of this.pondCritters) pc.c.update(this.t + pc.ph, dt);
      for (const an of this.animals) an.critter.update(this.t + an.ph, dt);
    }

    this.updateSky(now);
    this.updateNearby();
    this.renderer.render(this.scene, this.camera);
  }

  private updateNearby(): void {
    if (!this.current) return;
    let best: Interactable | null = null;
    let bestScore = Infinity;
    const consider = (it: Interactable) => {
      const d = Math.hypot(it.x - this.playerPos.x, it.z - this.playerPos.z);
      if (d <= it.r && d / it.r < bestScore) {
        bestScore = d / it.r;
        best = it;
      }
    };
    for (const it of this.current.interactables) consider(it);
    // cư dân
    for (const ent of this.npcs.values()) {
      const d = Math.hypot(ent.x - this.playerPos.x, ent.z - this.playerPos.z);
      if (d < 2.6) {
        const it: Interactable = { id: 'npc-' + ent.id, x: ent.x, z: ent.z, r: 2.6, kind: 'npc', label: ent.chibi ? 'Nói chuyện' : '', data: { resident: ent.id } };
        consider(it);
      }
    }
    // Cáo Trộm
    if (this.foxy && this.foxy.group.visible) {
      const d = Math.hypot(this.foxyPos.x - this.playerPos.x, this.foxyPos.y - this.playerPos.z);
      if (d < 3.2) {
        consider({ id: 'cao-now', x: this.foxyPos.x, z: this.foxyPos.y, r: 3.2, kind: 'catchcao', label: 'Bắt Cáo Trộm' });
      }
    }
    // chỗ đào báu vật chỉ hiện khi có bản đồ cũ
    if (this.currentZone === 'home' && this.game.countItem('banDoCo') > 0) {
      for (const [x, z] of [[-30, 14], [30, -14]] as [number, number][]) {
        consider({ id: 'treasure-home', x, z, r: 2.8, kind: 'treasure', label: 'Đào kho báu (Bản đồ cũ)' });
      }
    }
    const key = best ? (best as Interactable).id : '';
    if (key !== this.nearbyKey) {
      this.nearbyKey = key;
      this.nearby = best;
      this.cb.onNearby(this.nearby);
    }
  }

  // tiện ích cho UI
  get nearbyInteraction(): Interactable | null {
    return this.nearby;
  }

  get playerPosition(): THREE.Vector3 {
    return this.playerPos;
  }

  setPlayerAnimation(name: AnimName, lock: boolean): void {
    this.chibi.play(name);
    this.actionLocked = lock;
  }

  releaseAnimation(): void {
    this.actionLocked = false;
    this.chibi.play('idle');
  }

  facePoint(x: number, z: number): void {
    this.facing = Math.atan2(x - this.playerPos.x, z - this.playerPos.z);
  }

  resize(): void {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Dùng cho ảnh chụp thử: đặt camera ngắm toàn khu. */
  overview(zoom = 1.5): void {
    if (!this.current) return;
    this.camDist = 12.5 * zoom;
    this.camPitch = 0.82;
  }

  get zoneId(): string {
    return this.currentZone;
  }

  zoneName(): string {
    return ZONE_BY_ID[this.currentZone]?.name ?? this.currentZone;
  }
}

export { HOUSE_RESIDENTS, addAll };
