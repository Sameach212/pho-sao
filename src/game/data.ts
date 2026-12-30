// Dữ liệu game: mọi con số dễ chỉnh nằm ở đây.
export type Season = 'xuan' | 'ha' | 'thu' | 'dong';
export type Weather = 'nang' | 'mua' | 'gio' | 'suong';
export type Personality = 'vui vẻ' | 'dịu dàng' | 'trầm tính' | 'nóng nảy' | 'mơ mộng' | 'nghiêm nghị' | 'hài hước' | 'năng động';
export type RelationType =
  | 'nguoiLa' | 'quen' | 'ban' | 'banThan' | 'doiThu' | 'nguoiYeu' | 'voChong'
  | 'anhChiEmKetNghia' | 'thayTro' | 'chuChau' | 'meCon';

export const SAVE_VERSION = 3;
export const DAY_MIN = 1440;
export const GAME_MIN_PER_MS = DAY_MIN / 3_600_000; // 1 giờ thật = 1 ngày game
export const MAX_ENERGY = 100;
export const ENERGY_REGEN_MIN = 1; // 1 điểm mỗi phút thật
export const START_MINUTES = 6 * 60; // bắt đầu 6:00 sáng ngày 1
export const MAX_ENERGY_COST = 5;

export const SEASONS: { id: Season; name: string; ground: string; accent: string }[] = [
  { id: 'xuan', name: 'Xuân', ground: '#8fd45a', accent: '#ffb7d5' },
  { id: 'ha', name: 'Hạ', ground: '#7ccf4f', accent: '#ffd84d' },
  { id: 'thu', name: 'Thu', ground: '#9ccb54', accent: '#ff9d4d' },
  { id: 'dong', name: 'Đông', ground: '#a8d8a0', accent: '#bfe4ff' },
];

export const WEATHERS: { id: Weather; name: string; emoji: string }[] = [
  { id: 'nang', name: 'Nắng', emoji: '☀️' },
  { id: 'mua', name: 'Mưa', emoji: '🌧️' },
  { id: 'gio', name: 'Gió', emoji: '🍃' },
  { id: 'suong', name: 'Sương', emoji: '🌫️' },
];

export interface CropDef {
  id: string;
  name: string;
  kind: 'rau' | 'lua' | 'hoa' | 'qua' | 'keo';
  growMin: number; // phút thật
  regrowMin?: number; // phút thật cho cây ăn quả
  seedCost: number;
  sell: number;
  fruit: string; // item id khi thu hoạch
  color: string;
  fruitColor: string;
  emoji: string;
}

export const CROPS: CropDef[] = [
  { id: 'cai', name: 'Cải ngọt', kind: 'rau', growMin: 5, seedCost: 4, sell: 11, fruit: 'cai', color: '#6fcf4a', fruitColor: '#8fe05e', emoji: '🥬' },
  { id: 'rauMuong', name: 'Rau muống', kind: 'rau', growMin: 10, seedCost: 6, sell: 17, fruit: 'rauMuong', color: '#4fbf6a', fruitColor: '#6fd47e', emoji: '🌿' },
  { id: 'caRot', name: 'Cà rốt', kind: 'rau', growMin: 20, seedCost: 10, sell: 29, fruit: 'caRot', color: '#5fc24a', fruitColor: '#ff9a3c', emoji: '🥕' },
  { id: 'caChua', name: 'Cà chua', kind: 'rau', growMin: 30, seedCost: 14, sell: 42, fruit: 'caChua', color: '#57b85a', fruitColor: '#f0503c', emoji: '🍅' },
  { id: 'lua', name: 'Lúa', kind: 'lua', growMin: 120, seedCost: 20, sell: 72, fruit: 'lua', color: '#8fce4e', fruitColor: '#ffd34d', emoji: '🌾' },
  { id: 'hoaHue', name: 'Hoa huệ', kind: 'hoa', growMin: 60, seedCost: 16, sell: 50, fruit: 'hoaHue', color: '#5cbf6a', fruitColor: '#fff6e8', emoji: '🌼' },
  { id: 'hoaHong', name: 'Hoa hồng', kind: 'hoa', growMin: 120, seedCost: 24, sell: 88, fruit: 'hoaHong', color: '#4fb364', fruitColor: '#ff6f9c', emoji: '🌹' },
  { id: 'hoaHuongDuong', name: 'Hướng dương', kind: 'hoa', growMin: 240, seedCost: 30, sell: 135, fruit: 'hoaHuongDuong', color: '#57b05a', fruitColor: '#ffd23c', emoji: '🌻' },
  { id: 'cam', name: 'Cam', kind: 'qua', growMin: 2880, regrowMin: 480, seedCost: 60, sell: 36, fruit: 'cam', color: '#3f9c58', fruitColor: '#ffa42e', emoji: '🍊' },
  { id: 'xoai', name: 'Xoài', kind: 'qua', growMin: 2880, regrowMin: 480, seedCost: 70, sell: 44, fruit: 'xoai', color: '#3d9455', fruitColor: '#ffcf3d', emoji: '🥭' },
  { id: 'keo', name: 'Cây Kẹo', kind: 'keo', growMin: 120, seedCost: 0, sell: 58, fruit: 'keoQua', color: '#ff9ecb', fruitColor: '#ff6fb5', emoji: '🍭' },
];
export const CROP_BY_ID: Record<string, CropDef> = Object.fromEntries(CROPS.map((c) => [c.id, c]));
export const seedId = (crop: string) => `hat_${crop}`;

export interface AnimalDef {
  id: string;
  name: string;
  price: number;
  emoji: string;
  produce?: string;
  intervalMin?: number;
  growMin?: number; // heo lớn sau 1 ngày
  sell?: number;
  feedTimesToFly?: number;
  desc: string;
  body: string;
}
export const ANIMALS: AnimalDef[] = [
  { id: 'ga', name: 'Gà', price: 120, emoji: '🐔', produce: 'trung', intervalMin: 60, sell: 80, desc: 'Đẻ trứng mỗi 1 giờ.', body: '#fff3d6' },
  { id: 'bo', name: 'Bò', price: 420, emoji: '🐄', produce: 'sua', intervalMin: 240, sell: 300, desc: 'Cho sữa mỗi 4 giờ.', body: '#f7f1e6' },
  { id: 'heo', name: 'Heo', price: 160, emoji: '🐷', growMin: 1440, sell: 340, desc: 'Lớn sau 1 ngày rồi bán.', body: '#ffb3c7' },
  { id: 'heoMay', name: 'Heo Mây', price: 900, emoji: '🐖', feedTimesToFly: 3, sell: 500, desc: 'Cho ăn đủ 3 lần thì bay lên rải mưa xuống ruộng.', body: '#ffc6e0' },
  { id: 'cho', name: 'Chó giữ vườn', price: 300, emoji: '🐕', sell: 150, desc: 'Canh trộm cho vườn nhà.', body: '#d9a066' },
  { id: 'meoBuuTa', name: 'Mèo Bưu Tá', price: 0, emoji: '🐈', sell: 0, desc: 'Đưa thư, quà mỗi sáng. Thỉnh thoảng đưa nhầm thư.', body: '#a9b8d8' },
  { id: 'cao', name: 'Cáo Trộm', price: 0, emoji: '🦊', sell: 0, desc: 'Bắt được thì thuần thành thú cưng.', body: '#f08a3c' },
];
export const ANIMAL_BY_ID: Record<string, AnimalDef> = Object.fromEntries(ANIMALS.map((a) => [a.id, a]));

export interface FishDef {
  id: string;
  name: string;
  emoji: string;
  price: number;
  rarity: 'thuong' | 'hiem' | 'cucHiem';
  where: ('hoCa' | 'hoCongVien' | 'bien' | 'dao')[];
  nightOnly?: boolean;
  rainOnly?: boolean;
  color: string;
}
export const FISH: FishDef[] = [
  { id: 'caChep', name: 'Cá chép', emoji: '🐟', price: 30, rarity: 'thuong', where: ['hoCa', 'hoCongVien'], color: '#ff8a3c' },
  { id: 'caVang', name: 'Cá vàng', emoji: '🐠', price: 38, rarity: 'thuong', where: ['hoCa', 'hoCongVien'], color: '#ffc93c' },
  { id: 'caBayMau', name: 'Cá bảy màu', emoji: '🐠', price: 48, rarity: 'thuong', where: ['hoCa', 'hoCongVien'], color: '#7ad0ff' },
  { id: 'caRong', name: 'Cá rồng', emoji: '🐉', price: 180, rarity: 'hiem', where: ['hoCa', 'hoCongVien'], color: '#ff5f6d' },
  { id: 'caDenLong', name: 'Cá Đèn Lồng', emoji: '🏮', price: 320, rarity: 'cucHiem', where: ['hoCongVien', 'bien', 'dao'], nightOnly: true, rainOnly: true, color: '#ffe066' },
  { id: 'caBien', name: 'Cá biển', emoji: '🐟', price: 40, rarity: 'thuong', where: ['bien', 'dao'], color: '#5fb6ff' },
  { id: 'caThu', name: 'Cá thu', emoji: '🐟', price: 70, rarity: 'thuong', where: ['bien', 'dao'], color: '#9fb4d8' },
  { id: 'caCam', name: 'Cá cam', emoji: '🐠', price: 120, rarity: 'hiem', where: ['bien', 'dao'], color: '#ff9a4d' },
  { id: 'caKiem', name: 'Cá kiếm', emoji: '🗡️', price: 150, rarity: 'hiem', where: ['bien'], color: '#7fe0e0' },
  { id: 'caSao', name: 'Cá sao', emoji: '⭐', price: 260, rarity: 'cucHiem', where: ['dao'], nightOnly: true, color: '#c9a8ff' },
];
export const FISH_BY_ID: Record<string, FishDef> = Object.fromEntries(FISH.map((f) => [f.id, f]));

export interface RecipeDef {
  id: string;
  name: string;
  emoji: string;
  inputs: [string, number][];
  sell: number;
  energy: number;
}
export const RECIPES: RecipeDef[] = [
  { id: 'mon_canhCai', name: 'Canh cải ngọt', emoji: '🥣', inputs: [['cai', 2]], sell: 34, energy: 2 },
  { id: 'mon_comCa', name: 'Cơm cá', emoji: '🍛', inputs: [['lua', 1], ['caChep', 1]], sell: 78, energy: 2 },
  { id: 'mon_trungChien', name: 'Trứng chiên', emoji: '🍳', inputs: [['trung', 2]], sell: 64, energy: 2 },
  { id: 'mon_banhFlan', name: 'Bánh flan', emoji: '🍮', inputs: [['trung', 1], ['sua', 1]], sell: 96, energy: 3 },
  { id: 'mon_lauCa', name: 'Lẩu cá rau củ', emoji: '🍲', inputs: [['caRot', 1], ['caChua', 1], ['caThu', 1]], sell: 150, energy: 3 },
  { id: 'mon_banhXeo', name: 'Bánh xèo', emoji: '🥞', inputs: [['lua', 1], ['trung', 1], ['rauMuong', 2]], sell: 92, energy: 3 },
];
export const RECIPE_BY_ID: Record<string, RecipeDef> = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

export type ItemCat = 'nong' | 'thuySan' | 'mon' | 'hat' | 'vatLieu' | 'dacBiet';
export interface ItemDef {
  id: string;
  name: string;
  emoji: string;
  cat: ItemCat;
  sell: number; // giá gốc
  desc?: string;
}
const itemList: ItemDef[] = [
  { id: 'cai', name: 'Cải ngọt', emoji: '🥬', cat: 'nong', sell: 11 },
  { id: 'rauMuong', name: 'Rau muống', emoji: '🌿', cat: 'nong', sell: 17 },
  { id: 'caRot', name: 'Cà rốt', emoji: '🥕', cat: 'nong', sell: 29 },
  { id: 'caChua', name: 'Cà chua', emoji: '🍅', cat: 'nong', sell: 42 },
  { id: 'lua', name: 'Lúa', emoji: '🌾', cat: 'nong', sell: 72 },
  { id: 'hoaHue', name: 'Hoa huệ', emoji: '🌼', cat: 'nong', sell: 50 },
  { id: 'hoaHong', name: 'Hoa hồng', emoji: '🌹', cat: 'nong', sell: 88 },
  { id: 'hoaHuongDuong', name: 'Hướng dương', emoji: '🌻', cat: 'nong', sell: 135 },
  { id: 'cam', name: 'Cam', emoji: '🍊', cat: 'nong', sell: 36 },
  { id: 'xoai', name: 'Xoài', emoji: '🥭', cat: 'nong', sell: 44 },
  { id: 'keoQua', name: 'Kẹo quả', emoji: '🍬', cat: 'nong', sell: 58, desc: 'Quả ngọt lạ từ Cây Kẹo.' },
  { id: 'trung', name: 'Trứng gà', emoji: '🥚', cat: 'nong', sell: 26 },
  { id: 'sua', name: 'Sữa bò', emoji: '🥛', cat: 'nong', sell: 62 },
  { id: 'go', name: 'Gỗ', emoji: '🪵', cat: 'vatLieu', sell: 18 },
  { id: 'quang', name: 'Quặng', emoji: '⛏️', cat: 'vatLieu', sell: 55 },
  { id: 'nam', name: 'Nấm rừng', emoji: '🍄', cat: 'vatLieu', sell: 34 },
  { id: 'saoBang', name: 'Mảnh sao băng', emoji: '🌠', cat: 'dacBiet', sell: 45, desc: 'Dùng chế đồ phép.' },
  { id: 'botPhep', name: 'Bột phép', emoji: '✨', cat: 'dacBiet', sell: 90 },
  { id: 'banDoCo', name: 'Bản đồ cũ', emoji: '🗺️', cat: 'dacBiet', sell: 0, desc: 'Bản đồ kho báu trong gác xép.' },
  { id: 'chaiThu', name: 'Chai thư', emoji: '💌', cat: 'dacBiet', sell: 0, desc: 'Lá thư trôi dạt vào bờ.' },
  { id: 'cupHuyenThoai', name: 'Cúp huyền thoại', emoji: '🏆', cat: 'dacBiet', sell: 0, desc: 'Cúp vàng của sân vận động.' },
  { id: 'hatKeo', name: 'Hạt lạ', emoji: '🌱', cat: 'hat', sell: 0, desc: 'Trồng ra Cây Kẹo.' },
];
for (const c of CROPS) {
  if (c.kind !== 'keo') itemList.push({ id: seedId(c.id), name: `Hạt ${c.name.toLowerCase()}`, emoji: '🌱', cat: 'hat', sell: Math.floor(c.seedCost * 0.3) });
}
for (const f of FISH) itemList.push({ id: f.id, name: f.name, emoji: f.emoji, cat: 'thuySan', sell: f.price });
for (const r of RECIPES) itemList.push({ id: r.id, name: r.name, emoji: r.emoji, cat: 'mon', sell: r.sell });
export const ITEMS: Record<string, ItemDef> = Object.fromEntries(itemList.map((i) => [i.id, i]));
export const itemName = (id: string) => ITEMS[id]?.name ?? id;
export const itemEmoji = (id: string) => ITEMS[id]?.emoji ?? '📦';

export const ENERGY_COST = {
  plant: 1, water: 1, harvest: 1, feed: 1, fish: 1, cook: 2, mine: 3, chop: 2,
  steal: 3, dig: 2, catchCao: 3, craft: 2, paintTile: 1, buildHome: 2,
} as const;

export const HIRES = [
  { id: 'h8', hours: 8, cost: 300 },
  { id: 'h24', hours: 24, cost: 800 },
  { id: 'h48', hours: 48, cost: 1400 },
];
export const SHIELDS = [
  { id: 's8', hours: 8, cost: 200 },
  { id: 's24', hours: 24, cost: 500 },
  { id: 's48', hours: 48, cost: 900 },
];
export const DOG_HIRE = { cost1: 300, cost3: 750, hours: 24 };
export const SPRINKLER_COST = 1500;
export const LAND_BASE_COST = 140;
export const LAND_COST_STEP = 35;
export const POND_TILE_COST = 180;
export const STEAL_MAX_RATIO = 0.2;

export const MARKET_MIN = 0.7;
export const MARKET_MAX = 1.4;

export interface ZoneDef {
  id: string;
  name: string;
  emoji: string;
  width: number;
  depth: number;
  repNeeded: number;
  unlockCost: number;
  nightOnly?: boolean;
  busCost: number;
  desc: string;
}
export const ZONES: ZoneDef[] = [
  { id: 'farm', name: 'Nông trại', emoji: '🚜', width: 100, depth: 100, repNeeded: 0, unlockCost: 0, busCost: 0, desc: 'Nhà gỗ mái đỏ, ruộng, hồ cá.' },
  { id: 'home', name: 'Khu nhà ở', emoji: '🏘️', width: 100, depth: 80, repNeeded: 0, unlockCost: 0, busCost: 5, desc: 'Nhà của bạn và hàng xóm.' },
  { id: 'town', name: 'Khu phố', emoji: '🏪', width: 90, depth: 70, repNeeded: 0, unlockCost: 0, busCost: 5, desc: 'Chợ, cửa hàng, quán riêng, đài phát thanh.' },
  { id: 'park', name: 'Công viên', emoji: '🌳', width: 90, depth: 90, repNeeded: 5, unlockCost: 150, busCost: 8, desc: 'Hồ lớn, hoa anh đào, cây cổ thụ.' },
  { id: 'cafe', name: 'Cà phê & Sàn nhảy', emoji: '☕', width: 40, depth: 40, repNeeded: 10, unlockCost: 250, busCost: 8, desc: 'Quán cô Mận và sàn nhảy Tí Nị.' },
  { id: 'stadium', name: 'Sân vận động', emoji: '⚽', width: 70, depth: 60, repNeeded: 15, unlockCost: 350, busCost: 8, desc: 'Sân cỏ, khán đài, sân khấu.' },
  { id: 'beach', name: 'Bãi biển', emoji: '🏖️', width: 120, depth: 60, repNeeded: 25, unlockCost: 450, busCost: 10, desc: 'Cầu gỗ, dừa, cát vàng, câu biển.' },
  { id: 'amuse', name: 'Khu vui chơi', emoji: '🎡', width: 80, depth: 80, repNeeded: 35, unlockCost: 600, busCost: 10, desc: 'Đu quay, nhà ma, mini game.' },
  { id: 'forest', name: 'Rừng & Mỏ đá', emoji: '🌲', width: 120, depth: 120, repNeeded: 50, unlockCost: 800, busCost: 10, desc: 'Rừng thông, cửa hang, mỏ quặng.' },
  { id: 'island', name: 'Đảo Sao Đêm', emoji: '🌙', width: 80, depth: 80, repNeeded: 70, unlockCost: 1000, nightOnly: true, busCost: 20, desc: 'Chỉ đi thuyền khi trời tối. Cây phát sáng, sao băng.' },
];
export const ZONE_BY_ID: Record<string, ZoneDef> = Object.fromEntries(ZONES.map((z) => [z.id, z]));

// ---------------- Cư dân ----------------
export interface ResidentDef {
  id: string;
  name: string;
  role: string;
  personality: Personality;
  likes: string[];
  dislikes: string[];
  adult: boolean;
  zone: string; // nơi làm việc chính
  hangouts: { sang: string; trua: string; chieu: string; toi: string };
  look: {
    skin: string; hair: string; hairStyle: 'short' | 'bob' | 'bun' | 'spiky' | 'long' | 'curly';
    shirt: string; pants: string; accessory: 'none' | 'strawhat' | 'glasses' | 'headphones' | 'cap' | 'flower' | 'scarf';
    wings?: boolean; cheeks: string; height?: number;
  };
}
export const RESIDENTS: ResidentDef[] = [
  { id: 'bacTu', name: 'Bác Tư', role: 'Chủ trại giống', personality: 'vui vẻ', likes: ['cam', 'lua', 'hat_cai'], dislikes: ['quang'], adult: true, zone: 'farm', hangouts: { sang: 'farm', trua: 'farm', chieu: 'town', toi: 'home' }, look: { skin: '#f3b98c', hair: '#d7d7de', hairStyle: 'short', shirt: '#3fa34d', pants: '#7a4a2a', accessory: 'strawhat', cheeks: '#ff8f9c' } },
  { id: 'coMan', name: 'Cô Mận', role: 'Chủ quán cà phê', personality: 'dịu dàng', likes: ['hoaHong', 'mon_banhFlan', 'sua'], dislikes: ['quang'], adult: true, zone: 'cafe', hangouts: { sang: 'cafe', trua: 'cafe', chieu: 'town', toi: 'cafe' }, look: { skin: '#f6c39a', hair: '#6d3c8f', hairStyle: 'bun', shirt: '#f59a2e', pants: '#6b4226', accessory: 'none', cheeks: '#ff8f9c' } },
  { id: 'tiNi', name: 'Tí Nị', role: 'DJ sàn nhảy', personality: 'năng động', likes: ['keoQua', 'caDenLong', 'mon_banhXeo'], dislikes: ['nam'], adult: true, zone: 'cafe', hangouts: { sang: 'home', trua: 'cafe', chieu: 'amuse', toi: 'cafe' }, look: { skin: '#f7c7a3', hair: '#21c7b7', hairStyle: 'bob', shirt: '#7b4fd6', pants: '#3d3d6b', accessory: 'headphones', cheeks: '#ff8f9c' } },
  { id: 'thayLam', name: 'Thầy Lâm', role: 'Đài phát thanh, báo Phố Sao', personality: 'nghiêm nghị', likes: ['lua', 'caThu', 'mon_canhCai'], dislikes: ['keoQua'], adult: true, zone: 'town', hangouts: { sang: 'town', trua: 'town', chieu: 'town', toi: 'home' }, look: { skin: '#f2bd93', hair: '#2b2422', hairStyle: 'short', shirt: '#f6efdf', pants: '#4c6482', accessory: 'glasses', cheeks: '#ff9aa2' } },
  { id: 'beSuong', name: 'Bé Sương', role: 'Cư dân Đảo Sao Đêm', personality: 'mơ mộng', likes: ['keoQua', 'saoBang', 'hoaHue'], dislikes: ['quang'], adult: false, zone: 'island', hangouts: { sang: 'home', trua: 'park', chieu: 'park', toi: 'island' }, look: { skin: '#f8cdb0', hair: '#b9a2f2', hairStyle: 'long', shirt: '#3f55b8', pants: '#2f3f7a', accessory: 'flower', wings: true, cheeks: '#ff9ab8', height: 0.92 } },
  { id: 'hungCoi', name: 'Hùng Còi', role: 'Đội trưởng bóng đá', personality: 'hài hước', likes: ['mon_comCa', 'trung', 'sua'], dislikes: ['hoaHong'], adult: true, zone: 'stadium', hangouts: { sang: 'park', trua: 'stadium', chieu: 'stadium', toi: 'cafe' }, look: { skin: '#f0b184', hair: '#f26a1b', hairStyle: 'spiky', shirt: '#e0362c', pants: '#cfd4dc', accessory: 'none', cheeks: '#ff8f7a' } },
  { id: 'baHoa', name: 'Bà Hoa', role: 'Bán hoa chợ phố', personality: 'dịu dàng', likes: ['hoaHong', 'hoaHuongDuong', 'hoaHue'], dislikes: ['caDenLong'], adult: true, zone: 'town', hangouts: { sang: 'town', trua: 'town', chieu: 'park', toi: 'home' }, look: { skin: '#f4c09b', hair: '#9a9aa6', hairStyle: 'bun', shirt: '#e873a4', pants: '#5b4a7a', accessory: 'flower', cheeks: '#ff8fa8' } },
  { id: 'ongBay', name: 'Ông Bảy', role: 'Ngư dân bãi biển', personality: 'trầm tính', likes: ['caThu', 'caBien', 'caKiem'], dislikes: ['keoQua'], adult: true, zone: 'beach', hangouts: { sang: 'beach', trua: 'beach', chieu: 'town', toi: 'home' }, look: { skin: '#e8a87a', hair: '#cfd2da', hairStyle: 'short', shirt: '#2f7fb8', pants: '#4a4a52', accessory: 'cap', cheeks: '#f0938a' } },
  { id: 'chiSen', name: 'Chị Sen', role: 'Đầu bếp quán phố', personality: 'nóng nảy', likes: ['caChua', 'caRot', 'mon_lauCa'], dislikes: ['caVang'], adult: true, zone: 'town', hangouts: { sang: 'town', trua: 'town', chieu: 'park', toi: 'home' }, look: { skin: '#f5bd92', hair: '#3a2620', hairStyle: 'bob', shirt: '#d94f4f', pants: '#3c3c46', accessory: 'scarf', cheeks: '#ff8a7a' } },
  { id: 'anhMinh', name: 'Anh Minh', role: 'Thợ sửa xe khu vui chơi', personality: 'vui vẻ', likes: ['quang', 'caRot', 'go'], dislikes: ['hoaHue'], adult: true, zone: 'amuse', hangouts: { sang: 'amuse', trua: 'amuse', chieu: 'town', toi: 'cafe' }, look: { skin: '#eeb086', hair: '#3b2c26', hairStyle: 'curly', shirt: '#f2b632', pants: '#3f5a86', accessory: 'cap', cheeks: '#ff9078' } },
  { id: 'coTham', name: 'Cô Thắm', role: 'Giáo viên', personality: 'nghiêm nghị', likes: ['hoaHue', 'lua', 'mon_canhCai'], dislikes: ['saoBang'], adult: true, zone: 'park', hangouts: { sang: 'park', trua: 'park', chieu: 'town', toi: 'home' }, look: { skin: '#f6c6a2', hair: '#5a3a2a', hairStyle: 'long', shirt: '#7cc6a4', pants: '#44506b', accessory: 'glasses', cheeks: '#ff9aa2' } },
  { id: 'chuDat', name: 'Chú Đạt', role: 'Thợ mộc rừng', personality: 'trầm tính', likes: ['go', 'cam', 'nam'], dislikes: ['caDenLong'], adult: true, zone: 'forest', hangouts: { sang: 'forest', trua: 'forest', chieu: 'forest', toi: 'home' }, look: { skin: '#e9ae80', hair: '#4a3a30', hairStyle: 'short', shirt: '#8a6a4a', pants: '#3f4a3a', accessory: 'cap', cheeks: '#f09a8a' } },
  { id: 'baTam', name: 'Bà Tám', role: 'Người kể chuyện công viên', personality: 'mơ mộng', likes: ['hoaHue', 'xoai', 'chaiThu'], dislikes: ['quang'], adult: true, zone: 'park', hangouts: { sang: 'park', trua: 'park', chieu: 'park', toi: 'home' }, look: { skin: '#f0bd98', hair: '#c9c9d4', hairStyle: 'bun', shirt: '#c98ad6', pants: '#5a4a6b', accessory: 'glasses', cheeks: '#ff9ab0' } },
  { id: 'cauTeo', name: 'Cậu Tèo', role: 'Học sinh tinh nghịch', personality: 'hài hước', likes: ['keoQua', 'caVang', 'mon_trungChien'], dislikes: ['mon_canhCai'], adult: false, zone: 'park', hangouts: { sang: 'park', trua: 'park', chieu: 'amuse', toi: 'home' }, look: { skin: '#f6c39c', hair: '#2f2622', hairStyle: 'spiky', shirt: '#4fb0e8', pants: '#3f4a6b', accessory: 'cap', cheeks: '#ff9088', height: 0.88 } },
  { id: 'beNa', name: 'Bé Na', role: 'Học sinh nhỏ', personality: 'vui vẻ', likes: ['hoaHong', 'keoQua', 'trung'], dislikes: ['caThu'], adult: false, zone: 'home', hangouts: { sang: 'home', trua: 'park', chieu: 'park', toi: 'home' }, look: { skin: '#f9cfb2', hair: '#f2a03c', hairStyle: 'bob', shirt: '#ff8fb3', pants: '#7a5ad6', accessory: 'flower', cheeks: '#ff8fa8', height: 0.84 } },
  { id: 'anhKhoa', name: 'Anh Khoa', role: 'Cầu thủ', personality: 'năng động', likes: ['mon_comCa', 'sua', 'cam'], dislikes: ['nam'], adult: true, zone: 'stadium', hangouts: { sang: 'stadium', trua: 'stadium', chieu: 'park', toi: 'cafe' }, look: { skin: '#e3a476', hair: '#1f1c1c', hairStyle: 'curly', shirt: '#2f9e5a', pants: '#e8e8ee', accessory: 'none', cheeks: '#f08a80' } },
  { id: 'chiLua', name: 'Chị Lụa', role: 'Thợ may khu phố', personality: 'dịu dàng', likes: ['hoaHong', 'hoaHuongDuong', 'sua'], dislikes: ['go'], adult: true, zone: 'town', hangouts: { sang: 'town', trua: 'town', chieu: 'town', toi: 'home' }, look: { skin: '#f7c8a6', hair: '#6b2f4a', hairStyle: 'long', shirt: '#e2a0c8', pants: '#51406b', accessory: 'scarf', cheeks: '#ff98b0' } },
  { id: 'ongChin', name: 'Ông Chín', role: 'Nông dân lão thành', personality: 'trầm tính', likes: ['lua', 'caChua', 'nam'], dislikes: ['keoQua'], adult: true, zone: 'farm', hangouts: { sang: 'farm', trua: 'farm', chieu: 'town', toi: 'home' }, look: { skin: '#e2a676', hair: '#b8b8c2', hairStyle: 'short', shirt: '#6d8f3f', pants: '#6b4a30', accessory: 'strawhat', cheeks: '#f09080' } },
  { id: 'coNgoc', name: 'Cô Ngọc', role: 'Bác sĩ', personality: 'dịu dàng', likes: ['sua', 'cam', 'mon_canhCai'], dislikes: ['quang'], adult: true, zone: 'home', hangouts: { sang: 'home', trua: 'town', chieu: 'park', toi: 'home' }, look: { skin: '#f8cdb0', hair: '#4a2f2a', hairStyle: 'bun', shirt: '#ffffff', pants: '#7aa7d6', accessory: 'glasses', cheeks: '#ff9aa8' } },
  { id: 'chuHai', name: 'Chú Hải', role: 'Thợ lặn bãi biển', personality: 'hài hước', likes: ['caBien', 'caKiem', 'mon_comCa'], dislikes: ['hoaHong'], adult: true, zone: 'beach', hangouts: { sang: 'beach', trua: 'beach', chieu: 'beach', toi: 'cafe' }, look: { skin: '#d99a6c', hair: '#2a2a2e', hairStyle: 'spiky', shirt: '#25b6c9', pants: '#f2c94c', accessory: 'none', cheeks: '#f08a7a' } },
];
export const RESIDENT_BY_ID: Record<string, ResidentDef> = Object.fromEntries(RESIDENTS.map((r) => [r.id, r]));

export const DIALOGUES: Record<Personality, { xaLa: string[]; quen: string[]; ban: string[]; than: string[] }> = {
  'vui vẻ': {
    xaLa: ['Chào bạn mới! Hôm nay trời đẹp nhỉ?', 'Ô, người mới à? Chào cậu!'],
    quen: ['Lại gặp cậu rồi, vui ghê!', 'Cậu đi đâu mà tươi thế?'],
    ban: ['Bạn thân ơi, kể tớ nghe hôm nay đi!', 'Có gì vui nhớ rủ tớ nha!'],
    than: ['Gặp cậu là tớ vui cả ngày!', 'Tụi mình là bạn thân nhất trần đời!'],
  },
  'dịu dàng': {
    xaLa: ['Chào cháu, đi dạo à?', 'Chào bạn, cẩn thận kẻo nắng nhé.'],
    quen: ['Chào bạn, hôm nay khỏe không?', 'Bạn đến chơi à, quý hóa quá.'],
    ban: ['Cảm ơn bạn luôn nhớ đến mình.', 'Bạn uống nước chưa? Nghỉ chút đi.'],
    than: ['Có bạn bên cạnh, mình thấy ấm lòng.', 'Bạn là người mình tin nhất đó.'],
  },
  'trầm tính': {
    xaLa: ['...Chào.', 'Ừ, chào cậu.'],
    quen: ['Cậu lại đến à. Ngồi đi.', 'Hôm nay yên ắng nhỉ.'],
    ban: ['Cậu cứ tự nhiên. Tớ quen rồi.', 'Có cậu nói chuyện cũng vui.'],
    than: ['Tớ không nói nhiều, nhưng cậu là bạn thật.', 'Có gì khó cứ gọi tớ.'],
  },
  'nóng nảy': {
    xaLa: ['Đi đâu đấy? Đừng có đụng đồ của tôi!', 'Hừ, chào.'],
    quen: ['Lại là cậu. Được, chào.', 'Nói nhanh lên, tôi bận.'],
    ban: ['Cậu cũng được đấy. Làm ly gì không?', 'Được rồi, cậu là bạn tôi.'],
    than: ['Chỉ cậu mới chịu được tính tôi!', 'Cần gì cứ bảo, tôi làm liền.'],
  },
  'mơ mộng': {
    xaLa: ['Bạn có thấy đám mây kia giống con cá không?', 'Chào bạn, nghe gió hát chưa?'],
    quen: ['Lại gặp bạn rồi, như duyên số.', 'Hôm nay có điều gì kỳ diệu chưa?'],
    ban: ['Tớ vừa mơ thấy chúng mình bay trên phố!', 'Bạn giữ giấc mơ của mình nhé.'],
    than: ['Cậu là ngôi sao sáng nhất của tớ.', 'Mình cùng nhau đi hái sao nhé!'],
  },
  'nghiêm nghị': {
    xaLa: ['Chào. Công việc tốt chứ?', 'Đúng giờ là đức tính tốt.'],
    quen: ['Chào bạn. Hôm nay có tiến bộ gì không?', 'Cần gì thì nói ngắn gọn nhé.'],
    ban: ['Tôi đánh giá cao sự chăm chỉ của bạn.', 'Bạn làm việc có trách nhiệm lắm.'],
    than: ['Bạn là người tôi kính trọng.', 'Tôi luôn tin tưởng bạn.'],
  },
  'hài hước': {
    xaLa: ['Ê, biết tin gì chưa? Heo nhà tôi biết bay! Đùa đấy.', 'Chào! Hôm nay cười chưa?'],
    quen: ['Lại gặp cậu, duyên ghê ta!', 'Cậu có thấy tôi giống ngôi sao không? Đừng trả lời.'],
    ban: ['Bạn ơi, tớ vừa nghĩ ra trò vui lắm!', 'Đi với cậu cười đau cả bụng.'],
    than: ['Cậu là bạn thân quốc dân của tớ!', 'Không có cậu, đời buồn năm phần.'],
  },
  'năng động': {
    xaLa: ['Chào! Sẵn sàng vận động chưa?', 'Yo! Đi đâu chơi thế?'],
    quen: ['Gặp lại rồi! Chạy vài vòng không?', 'Cậu trông tràn đầy năng lượng đấy!'],
    ban: ['Đội mình mà đi thi là nhất luôn!', 'Cùng nhau phá kỷ lục nào!'],
    than: ['Cậu là đồng đội số một của tớ!', 'Có cậu là tớ sung sức hẳn!'],
  },
};

export const RELATION_NAMES: Record<RelationType, string> = {
  nguoiLa: 'Người lạ', quen: 'Quen biết', ban: 'Bạn', banThan: 'Bạn thân', doiThu: 'Đối thủ',
  nguoiYeu: 'Người yêu', voChong: 'Vợ chồng', anhChiEmKetNghia: 'Anh chị em kết nghĩa',
  thayTro: 'Thầy trò', chuChau: 'Chú cháu', meCon: 'Mẹ con',
};
export const FAMILY_ROLES: RelationType[] = ['anhChiEmKetNghia', 'thayTro', 'chuChau', 'meCon'];

export const TALENT_DANCES = ['Vẫy tay', 'Lắc hông', 'Nhảy sao', 'Múa quạt'] as const;
export const ACCESSORIES = [
  { id: 'none', name: 'Không có' },
  { id: 'strawhat', name: 'Nón lá' },
  { id: 'glasses', name: 'Kính tròn' },
  { id: 'headphones', name: 'Tai nghe' },
  { id: 'cap', name: 'Mũ lưỡi trai' },
  { id: 'flower', name: 'Hoa cài' },
  { id: 'scarf', name: 'Khăn quàng' },
] as const;
export const HAIR_STYLES = ['short', 'bob', 'bun', 'spiky', 'long', 'curly'] as const;
export const COLORS = {
  skin: ['#f9d3b4', '#f3bd94', '#e3a476', '#c98a5e', '#a06a44', '#f7c7b2'],
  hair: ['#2b2422', '#5a3a2a', '#8a5a2f', '#d7a44a', '#e2e2ea', '#6d3c8f', '#21c7b7', '#f26a1b', '#ff8fb3', '#b9a2f2', '#3f55b8'],
  cloth: ['#3fa34d', '#e0362c', '#2f7fb8', '#7b4fd6', '#f59a2e', '#ff8fb3', '#4fb0e8', '#f2b632', '#e873a4', '#2f9e5a', '#f6efdf', '#44506b'],
  pants: ['#4c6482', '#3d3d6b', '#6b4226', '#cfd4dc', '#2f3f7a', '#3c3c46', '#7a5ad6', '#5b4a7a'],
};

export const SECRETS: { id: string; zone: string; name: string; hint: string }[] = [
  { id: 'giengUoc', zone: 'farm', name: 'Giếng ước lúc nửa đêm', hint: 'Ra giếng cũ ở nông trại lúc 23–1 giờ.' },
  { id: 'gacXep', zone: 'home', name: 'Gác xếp có bản đồ cũ', hint: 'Ngôi nhà của bạn ở khu nhà có gác xếp.' },
  { id: 'tiemMua', zone: 'town', name: 'Tiệm chỉ mở khi mưa', hint: 'Góc phố nhỏ mở cửa khi trời mưa.' },
  { id: 'cayCoThu', zone: 'park', name: 'Cây cổ thụ biết kể chuyện', hint: 'Cây cổ thụ lớn nhất công viên.' },
  { id: 'chaiThu', zone: 'beach', name: 'Chai thư trôi dạt', hint: 'Đi dọc mép nước bãi biển tìm chai thư.' },
  { id: 'toa13', zone: 'amuse', name: 'Toa đu quay số 13', hint: 'Chọn toa số 13 trên đu quay.' },
  { id: 'phongNhacAn', zone: 'cafe', name: 'Phòng nhạc ẩn', hint: 'Sau rèm nhung trong quán cà phê.' },
  { id: 'cupHuyenThoai', zone: 'stadium', name: 'Cúp huyền thoại', hint: 'Tủ đồ ở phòng thay đồ sân vận động.' },
  { id: 'langNam', zone: 'forest', name: 'Làng nấm tí hon', hint: 'Đi sâu vào rừng về phía đông bắc.' },
  { id: 'haiDang', zone: 'island', name: 'Ngọn hải đăng', hint: 'Leo lên hải đăng ở Đảo Sao Đêm.' },
];

export const TUTORIAL_STEPS: { id: string; text: string }[] = [
  { id: 'move', text: 'Giữ joystick bên trái để đi. Vuốt màn hình để xoay camera.' },
  { id: 'plant', text: 'Về Nông trại, bấm nút hành động ở luống đất cạnh nhà để trồng rau.' },
  { id: 'water', text: 'Tưới nước cho cây (nút hành động ở luống đất). Mưa thì cây khỏi cần tưới.' },
  { id: 'harvest', text: 'Khi cây chín, bấm nút hành động để thu hoạch.' },
  { id: 'sell', text: 'Mở ☰ → Chợ để bán nông sản lấy xu.' },
  { id: 'bus', text: 'Ra trạm xe buýt để đi khu khác, hoặc mở ☰ → Bản đồ.' },
  { id: 'shop', text: 'Mở ☰ → Cửa hàng mua hạt giống, con giống và mở thêm đất.' },
  { id: 'done', text: 'Bạn đã biết cách chơi! Khám phá 10 khu và tìm bí mật nhé.' },
];
