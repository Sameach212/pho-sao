import type { RelationType } from './data';

export interface PlotState {
  crop: string;
  plantedAt: number; // real ms
  wateredAt: number; // real ms, 0 = chưa tưới
  lastHarvest: number; // real ms, cho cây ăn quả
  graft?: string; // giống ghép: tên hiển thị
  graftBonus?: number; // hệ số giá bán
}

export interface TileState {
  type: 'field' | 'pond' | 'grass';
  plots?: (PlotState | null)[];
}

export interface AnimalState {
  id: string;
  kind: string;
  name: string;
  bornAt: number;
  fedUntil: number;
  lastProduce: number;
  feedsToday: number;
  lastFeedDay: number;
  flewAt: number;
  sold?: boolean;
}

export interface FishState {
  id: string;
  species: string;
  bornAt: number;
  growMs: number;
  rareColor: boolean;
  lastBreed: number;
  name: string;
}

export interface ResidentState {
  affinity: number; // 0..100
  relation: RelationType;
  met: boolean;
  memories: { t: number; text: string }[];
  lastGiftDay: number;
  lastTalkDay: number;
  gardenRipe: number; // sản lượng chín trong vườn nhà (xuất hiện mỗi ngày)
  gardenAt: number;
  hasDog: boolean;
}

export interface PetState {
  id: string;
  kind: string; // 'cho' | 'meo' | 'cao'
  name: string;
  bornAt: number;
  level: number;
  lastSniffDay: number;
}

export interface NewsItem {
  emoji: string;
  title: string;
  body: string;
}

export interface PlayerLook {
  name: string;
  gender: 'nam' | 'nu';
  skin: string;
  hair: string;
  hairStyle: 'short' | 'bob' | 'bun' | 'spiky' | 'long' | 'curly';
  shirt: string;
  pants: string;
  accessory: 'none' | 'strawhat' | 'glasses' | 'headphones' | 'cap' | 'flower' | 'scarf';
  wings: boolean;
  expression: 'cuoi' | 'binhThuong' | 'buon' | 'ngacNhien';
  dance: string;
  vehicle: 'none' | 'xeDap' | 'xeMay' | 'vanTruot';
}

export interface GameState {
  version: number;
  createdAt: number;
  lastTick: number;
  timeMinutes: number;
  coins: number;
  energy: number;
  energyAt: number;
  reputation: number;
  player: PlayerLook;
  zone: string;
  unlocked: string[];
  tutorialStep: number;

  farm: {
    tiles: Record<string, TileState>;
    animals: AnimalState[];
    pondFish: FishState[];
    hiredUntil: number;
    sprinkler: boolean;
    wellWishDay: number;
    growBoostUntil: number;
  };

  inventory: Record<string, number>;
  residents: Record<string, ResidentState>;
  protection: { shieldUntil: number; dogsUntil: number; dogs: number };
  pets: PetState[];

  home: { decor: string[]; partyBest: number; lastPartyDay: number };
  restaurant: { stock: Record<string, number>; menu: string[]; salesAt: number; totalSold: number };
  radio: { lastBroadcastDay: number };
  newspaper: { day: number; items: NewsItem[] }[];
  pendingNews: NewsItem[];

  secrets: string[];
  collection: { fish: string[]; crops: string[]; dishes: string[]; treasures: string[] };
  flags: Record<string, number | string | boolean>;
  stats: {
    totalEarned: number;
    totalSold: number;
    stealsDone: number;
    timesRobbed: number;
    fishCaught: number;
    dishesCooked: number;
    festivalWins: number;
    danceBest: number;
    footballWins: number;
    secretsFound: number;
    itemsCrafted: number;
  };
  settings: { sound: boolean; music: boolean };
}
