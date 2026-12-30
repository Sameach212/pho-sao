import { FISH, RESIDENTS, SAVE_VERSION, START_MINUTES } from './data';
import { createInitialFarm } from './farming';
import type { GameState, ResidentState } from './types';

export function defaultPlayer(): GameState['player'] {
  return {
    name: 'Bạn',
    gender: 'nam',
    skin: '#f7c9a3',
    hair: '#5a3a2a',
    hairStyle: 'spiky',
    shirt: '#3f9ed6',
    pants: '#3d4f86',
    accessory: 'none',
    wings: false,
    expression: 'cuoi',
    dance: 'Vẫy tay',
    vehicle: 'none',
  };
}

export function defaultResidentState(): ResidentState {
  return {
    affinity: 0,
    relation: 'nguoiLa',
    met: false,
    memories: [],
    lastGiftDay: 0,
    lastTalkDay: 0,
    gardenRipe: 0,
    gardenAt: 0,
    hasDog: false,
  };
}

export function createInitialState(now: number): GameState {
  const residents: Record<string, ResidentState> = {};
  const dogOwners = new Set(['bacTu', 'ongChin', 'baTam', 'ongBay', 'coNgoc', 'chuDat']);
  for (const r of RESIDENTS) {
    const st = defaultResidentState();
    st.hasDog = dogOwners.has(r.id);
    st.gardenRipe = 3 + Math.floor((r.id.length * 7) % 4);
    st.gardenAt = now;
    residents[r.id] = st;
  }
  const seenFish: string[] = [];
  return {
    version: SAVE_VERSION,
    createdAt: now,
    lastTick: now,
    timeMinutes: START_MINUTES,
    coins: 300,
    energy: 100,
    energyAt: now,
    reputation: 0,
    player: defaultPlayer(),
    zone: 'farm',
    unlocked: ['farm', 'home', 'town'],
    tutorialStep: 0,
    farm: createInitialFarm(now),
    inventory: { hat_cai: 8, hat_rauMuong: 4, hat_caRot: 2, hat_lua: 1 },
    residents,
    protection: { shieldUntil: 0, dogsUntil: 0, dogs: 0 },
    pets: [],
    home: { decor: [], partyBest: 0, lastPartyDay: 0 },
    restaurant: { stock: {}, menu: [], salesAt: now, totalSold: 0 },
    radio: { lastBroadcastDay: 0 },
    newspaper: [],
    pendingNews: [],
    secrets: [],
    collection: { fish: seenFish, crops: [], dishes: [], treasures: [] },
    flags: {},
    stats: {
      totalEarned: 0, totalSold: 0, stealsDone: 0, timesRobbed: 0, fishCaught: 0,
      dishesCooked: 0, festivalWins: 0, danceBest: 0, footballWins: 0, secretsFound: 0, itemsCrafted: 0,
    },
    settings: { sound: true, music: true },
  };
}

export const ALL_FISH_SPECIES = FISH.map((f) => f.id);
