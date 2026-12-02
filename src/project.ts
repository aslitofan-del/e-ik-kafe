export type XYZ = [number, number, number];
export type XZ = [number, number];
export const room = { width: 8, length: 10, height: 3.65, wall: 0.24, slab: 0.16, door: [1.01, 2.67] as XZ };
export const windows = [
  { start: -4.43, end: -2.02 },
  { start: -1.82, end: 0.62 },
  { start: 0.82, end: 3.92 },
];
export const eyeHeight = 1.58;
export const views = [
  { id: 'entry', name: 'Giriş aksı', caption: 'Eşik ve karşılama', position: [1.86, 1.62, 4.67], target: [-0.28, 1.39, -1.74], fov: 64 },
  { id: 'general', name: 'Genel perspektif', caption: 'Oturma ve servis ilişkisi', position: [-1.57, 1.68, 3.38], target: [-0.96, 1.37, -2.08], fov: 62 },
  { id: 'bar', name: 'Kahve barı', caption: 'Servis ve malzeme', position: [-1.10, 1.57, -1.80], target: [1.34, 1.47, -3.72], fov: 57 },
  { id: 'chair', name: 'Kavis 01', caption: 'Modüler sandalye', position: [1.40, 1.14, 1.91], target: [3.04, 0.76, 1.31], fov: 58 },
] satisfies { id: string; name: string; caption: string; position: XYZ; target: XYZ; fov: number }[];

export const palette = {
  oak: { name: 'Doğal meşe', swatch: '#a67850', description: 'Mat yağlı, açık gözenekli meşe. Lif yönü panelde düşey, masa ve sandalyede taşıyıcı parçaların eksenini izler.', use: 'Mobilya, panel ve raflar', finish: 'Mat yağ', scale: '1,83 × 1,83 m' },
  plaster: { name: 'Mineral sıva', swatch: '#dacbb6', description: 'Açık kireç tonunda, ince taneli mineral sıva. Pencere ışığını geniş duvar yüzeylerine dağıtır.', use: 'Duvarlar ve pencere söveleri', finish: 'İnce perdah', scale: '1 × 1 m' },
  stone: { name: 'Terrazzo', swatch: '#c4b8a2', description: 'Açık taş agregalı terrazzo. Döşemede ince derzle, tezgâh ve masalarda yuvarlatılmış kenarla uygulanır.', use: 'Döşeme ve tezgâh', finish: 'Honlu', scale: '2 × 2 m' },
  fabric: { name: 'Dokuma kumaş', swatch: '#727963', description: 'Zeytin tonlu, dokulu döşemelik kumaş. Minderlerin kavisli ahşap gövdeden ayrılmasını sağlar.', use: 'Bank ve sandalye minderleri', finish: 'Mat dokuma', scale: '0,37 × 0,36 m' },
  metal: { name: 'Fırçalı bronz', swatch: '#8a6b55', description: 'Koyu bronz tonlu fırçalanmış metal. İnce doğrama kesitleri ve bağlantı detaylarında kullanılır.', use: 'Doğrama ve armatür', finish: 'Saten fırça', scale: 'Prosedürel' },
  clay: { name: 'Kil sıva', swatch: '#a0634b', description: 'Pişmiş toprak tonunda perdahlı kil sıva. Servis nişinde meşe panel ve taş tezgâhla birlikte kullanılır.', use: 'Kahve nişi ve oturma duvarı', finish: 'Mat perdah', scale: '2 × 2 m' },
};
export type MaterialId = keyof typeof palette;

export const kavis = { width: .605, depth: .707, height: .705, seatWidth: .452, seatDepth: .510, seatHeight: .465, jointY: .392, railX: .266 };
export const assemblySteps = [
  'Dört ayağı yerleştir',
  'Lamine kolçakları ayak yuvalarına oturt',
  'Ayak ve kolçak bağlantılarını sabitle',
  'Traversleri ve lamine sırtlığı yerleştir',
  'Travers ve sırtlık bağlantılarını sabitle',
  'Oturak tablasını traverslere oturt',
  'Minderi sabitle',
] as const;

export type KavisPart = {
  id: string;
  name: string;
  material: MaterialId;
  kind: 'leg' | 'rail' | 'bolt' | 'traverse' | 'seat' | 'back' | 'pad';
  size: XYZ;
  position: XYZ;
  rotation: XYZ;
  joint: string;
  materialNote?: string;
  step: number;
  requires: string[];
  insert: XYZ;
  end?: 'front' | 'rear';
};

const basePart = { rotation: [0,0,0] as XYZ, insert: [0,-1,0] as XYZ };
const sides = [
  { id: 'left', name: 'Sol', sign: -1 },
  { id: 'right', name: 'Sağ', sign: 1 },
] as const;
const ends = [
  { id: 'front', name: 'ön', foot: .244, splice: .280 },
  { id: 'rear', name: 'arka', foot: -.307, splice: -.222 },
] as const;

const legs: KavisPart[] = sides.flatMap(side => ends.map(end => ({
  ...basePart,
  id: side.id + '-' + end.id + '-leg',
  name: side.name + ' ' + end.name + ' ayak',
  kind: 'leg',
  end: end.id,
  material: 'oak',
  size: [.102,.420,end.id === 'front' ? .140 : .195],
  position: [side.sign * kavis.railX,0,end.foot],
  step: 1,
  requires: [],
  joint: 'Ayaktaki orta zıvana kolçağın yuvasına girer. Zemine oturan pabuç, ayak bileşenine bağlıdır.',
})));
const rails: KavisPart[] = sides.map(side => ({
  ...basePart,
  id: side.id,
  name: side.name + ' lamine kolçak',
  kind: 'rail',
  material: 'oak',
  size: [.081,.272,.610],
  position: [side.sign * kavis.railX,kavis.jointY,0],
  step: 2,
  requires: ends.map(end=>side.id + '-' + end.id + '-leg'),
  joint: 'Lamine kolçağın iki yuvası ayak zıvanalarına yukarıdan oturur. Cıvata eklemi kilitler.',
}));

function fastening(side: typeof sides[number], id: string, name: string, y: number, z: number, step: number, requires: string[]): KavisPart {
  return {
    id: side.id + '-' + id, name: side.name + ' ' + name, kind: 'bolt', material: 'metal',
    size: [.021,.036,.021], position: [side.sign * .296, y, z],
    rotation: [0,0,-side.sign * Math.PI/2], insert: [-side.sign,0,0], step, requires,
    materialNote: 'Çelik gövde, bronz bitişli baş',
    joint: 'Eksen boyunca takılan M8 cıvata ve rondela. Baş çapı 20 mm, gövde çapı 8 mm.',
  };
}

export const pieces: KavisPart[] = [
  ...legs,
  ...rails,
  ...sides.flatMap(side=>ends.map(end=>fastening(side, end.id+'-lap-bolt', end.name+' ayak cıvatası', .406, end.splice, 3, [side.id, side.id+'-'+end.id+'-leg']))),
  { ...basePart, id: 'front', name: 'Ön travers', kind: 'traverse', material: 'oak', size: [.464,.078,.064], position: [0,.335,.238], step: 4, requires: ['left','right'], joint: 'Uçlar ayakların iç yüzündeki taşıyıcı mesnetlere oturur. Cıvatalar sökülebilir bağlantıyı tamamlar.' },
  { ...basePart, id: 'rear', name: 'Arka travers', kind: 'traverse', material: 'oak', size: [.464,.077,.064], position: [0,.284,-.224], step: 4, requires: ['left','right'], joint: 'Arka travers iki ayağı bağlar ve oturak tablasının arka kenarını taşır.' },
  { ...basePart, id: 'back', name: 'Lamine sırtlık', kind: 'back', material: 'oak', size: [.464,.285,.103], position: [0,.557,-.218], rotation: [-.25,0,0], insert: [0,0,-1], step: 4, requires: ['left','right'], joint: 'Bükümlü sırtlık, kolçakların arka kollarına gömülü dişli yuva ile sabitlenir.' },
  ...sides.flatMap(side=>[
    fastening(side,'front-traverse-bolt','ön travers cıvatası',.334,.262,5,['front',side.id+'-front-leg']),
    fastening(side,'rear-traverse-bolt','arka travers cıvatası',.288,-.246,5,['rear',side.id+'-rear-leg']),
    fastening(side,'back-bolt','sırtlık cıvatası',.532,-.175,5,['back',side.id]),
  ]),
  { ...basePart, id: 'seat', name: 'Oturak tablası', kind: 'seat', material: 'oak', size: [.460,.027,.526], position: [0,.352,.002], rotation: [-.095,0,0], step: 6, requires: ['left-front-traverse-bolt','right-front-traverse-bolt','left-rear-traverse-bolt','right-rear-traverse-bolt'], joint: 'Tabla ön ve arka traverse oturur. Vida başları oturma yüzeyinden uzakta, alttadır.' },
  { ...basePart, id: 'pad', name: 'Sökülebilir minder', kind: 'pad', material: 'fabric', size: [kavis.seatWidth,.103,kavis.seatDepth], position: [0,.408,.008], rotation: [-.095,0,0], step: 7, requires: ['seat'], joint: 'Dikişli kılıf ve gizli tekstil şeritleriyle oturak tablasına sabitlenir.' },
];

export const lights = {
  daylight: { intensity: 3.2, color: '#fff2de', position: [-8.0, 5.40, 2.8] as XYZ },
  pendants: { intensity: 7.2, color: '#ffe1b7' },
  niche: { intensity: 2.65, color: '#ffd3a2' },
  accent: { intensity: 5.2, color: '#ffd8a9' },
};

export const banquetteTables = [-2.45, -0.29, 1.91];
export const banquetteTableX = -2.78;
export const banquetteChairX = -2.07;
export const commonTable = { x: 0.21, z: -0.42, width: 1.02, length: 2.52, height: 0.747 };
export const commonChairs: { x: number; z: number; yaw: number }[] = [
  {x: -0.64, z: -0.91, yaw: Math.PI / 2}, {x: -0.64, z: 0.11, yaw: Math.PI / 2},
  {x: 1.07, z: -0.91, yaw: -Math.PI / 2}, {x: 1.07, z: 0.11, yaw: -Math.PI / 2},
];
export const exhibit = { x: 3.05, z: 1.32, yaw: -0.82, radius: 0.65 };
export const bar = { x: 1.54, z: -2.91, width: 4.22, depth: 1.16, height: 1.06, radius: 0.48 };

export const lightGroups = {
  daylight: 'Gün ışığı',
  pendants: 'Sarkıtlar',
  niche: 'Kahve nişi',
  accent: 'Sergi ve aplikler',
} as const;
export type LightGroup = keyof typeof lightGroups;
export type LightingMode = 'day' | 'night';
export type LightingSettings = { level: Record<LightGroup, number>; kelvin: number };
export const lightProfiles: Record<LightingMode, LightingSettings> = {
  day: { level: { daylight: 100, pendants: 32, niche: 46, accent: 49 }, kelvin: 3150 },
  night: { level: { daylight: 0, pendants: 115, niche: 80, accent: 100 }, kelvin: 2950 },
};

export const experienceAnchors = [
  { id: 'coffee-order', object: 'coffee-order-counter', approach: [0.05, -2.06] as XZ },
  { id: 'coffee-pickup', object: 'coffee-pickup-counter', approach: [2.77, -2.05] as XZ },
  { id: 'kavis-inspect', object: 'kavis-01', approach: [1.66, 1.30] as XZ },
  ...banquetteTables.flatMap((z, i) => [
    { id: 'window-seat-' + i, object: 'window-chair-' + i, approach: [-1.55, z] as XZ },
    { id: 'bench-seat-' + i, object: 'banquette', approach: [-2.78, z + .59] as XZ },
  ]),
  ...commonChairs.map(({ x, z }, i) => ({ id: 'common-seat-' + i, object: 'communal-chair-' + i, approach: [x + Math.sign(x) * 0.45, z] as XZ })),
];

export const serviceAisle = { backCounterFront: -4.43, barBack: bar.z - bar.depth / 2 };
const obstacles = [
  [-4, -3.20, -4.09, 3.31],
  [commonTable.x - commonTable.width / 2, commonTable.x + commonTable.width / 2, commonTable.z - commonTable.length / 2, commonTable.z + commonTable.length / 2],
  [-0.51, 3.92, -4.98, serviceAisle.backCounterFront],
  [3.34, 3.76, 2.31, 2.72], [3.53, 4, -1.25, 0.47], [-3.61, -3.17, -4.67, -4.19],
  ...banquetteTables.map(z => [banquetteChairX - 0.25, banquetteChairX + 0.25, z - 0.25, z + 0.25]),
  ...commonChairs.map(({ x, z }) => [x - 0.25, x + 0.25, z - 0.22, z + 0.22]),
];

function outsideBar(x: number, z: number, radius: number) {
  const width = bar.width / 2 - bar.radius;
  const depth = bar.depth / 2 - bar.radius;
  const dx = Math.max(0, Math.abs(x - bar.x) - width);
  const dz = Math.max(0, Math.abs(z - bar.z) - depth);
  return Math.hypot(dx, dz) >= bar.radius + radius;
}

export const bodyRadius = .16;

export function canOccupy(x: number, z: number, radius = bodyRadius) {
  if (Math.abs(x) > room.width / 2 - radius || Math.abs(z) > room.length / 2 - radius) return false;
  if (!outsideBar(x, z, radius) || Math.hypot(x - exhibit.x, z - exhibit.z) < exhibit.radius + radius) return false;
  if (banquetteTables.some(tableZ => Math.hypot(x - banquetteTableX, z - tableZ) < 0.345 + radius)) return false;
  return !obstacles.some(([left, right, back, front]) => {
    const nearX = Math.max(left, Math.min(x, right));
    const nearZ = Math.max(back, Math.min(z, front));
    return (x - nearX) ** 2 + (z - nearZ) ** 2 < radius ** 2;
  });
}

export function isWalkSegmentFree(from: XZ, to: XZ, radius = bodyRadius) {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .045));
  for (let i = 0; i <= steps; i++) {
    if (!canOccupy(from[0] + dx * i / steps, from[1] + dz * i / steps, radius)) return false;
  }
  return true;
}
