export type Brother = 'zain' | 'yasser';

export type ItemKind =
  | 'pillow'
  | 'toy'
  | 'book'
  | 'paper'
  | 'chair'
  | 'box'
  | 'cushion'
  | 'remote'
  | 'leafBag'
  | 'bucket'
  | 'vase'
  | 'wateringCan'
  | 'basket'
  | 'towel'
  | 'socks'
  | 'shirt'
  | 'pot'
  | 'pan'
  | 'spoon'
  | 'mug'
  // Bathroom items
  | 'rubberDuck'
  | 'shampoo'
  | 'soap'
  | 'sponge'
  | 'toothbrushCup'
  // Garage items
  | 'wrench'
  | 'toolbox'
  | 'helmet'
  | 'cone'
  | 'hose'
  | 'oilCan'
  // Dining Room items
  | 'plate'
  | 'bowl'
  | 'napkin'
  | 'pitcher'
  // Playroom items
  | 'legoBox'
  | 'plushBear'
  | 'ball'
  | 'drum'
  // Rooftop items
  | 'lantern'
  | 'plantPot'
  | 'mat'
  // Storage & Missing Parts items
  | 'gear'
  | 'battery'
  | 'chip'
  | 'key'
  | 'flashlight'
  | 'compass'
  | 'walkie'
  | 'bolt';

export interface TaskItem {
  id: string;
  position: [number, number, number];
  owner: Brother;
  label: string;
  kind: ItemKind;
}

export interface DropOffZone {
  owner: Brother;
  position: [number, number];
  label: string;
}

export interface SpillDef {
  id: string;
  position: [number, number];
  color: string;
  label: string;
  reward: number;
  isChallenge?: boolean;
}

export interface RectCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type RoomId =
  | 'bedroom'
  | 'living'
  | 'garden'
  | 'laundry'
  | 'kitchen'
  | 'bathroom'
  | 'garage'
  | 'dining'
  | 'playroom'
  | 'rooftop'
  | 'storage'
  | 'partsRace';

export interface InteractiveChore {
  id: string;
  position: [number, number];
  labelAr: string;
  labelEn: string;
  doneLabelAr: string;
  doneLabelEn: string;
  reward: number;
  kind:
    | 'bed'
    | 'sofa'
    | 'flowers'
    | 'washer'
    | 'stove'
    | 'faucet'
    | 'bench'
    | 'setTable'
    | 'stackBlocks'
    | 'hangLights'
    | 'sortCrates'
    | 'buildMachine';
}

export interface LevelConfig {
  id: RoomId;
  name: string;
  englishName: string;
  tagline: string;
  momTipAr: string;
  momTipEn: string;
  chore: InteractiveChore;
  skyColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  floorColor: string;
  wallColor: string;
  accentColor: string;
  keyColor: string;
  keyIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  isOutdoor: boolean;
  isHardSearch?: boolean;
  isCompetitive?: boolean;
  reward: number;
  parSeconds: number;
  threeStarSeconds: number;
  halfSize: number;
  spawnZain: [number, number];
  spawnYasser: [number, number];
  dropZones: [DropOffZone, DropOffZone];
  spills: SpillDef[];
  challengeMessSpots: Array<[number, number]>;
  colliders: RectCollider[];
  items: TaskItem[];
}

export const LEVELS: LevelConfig[] = [
  {
    id: 'bedroom',
    name: 'غرفة النوم',
    englishName: 'Cozy Bedroom',
    tagline: 'احملوا الألعاب والكتب إلى صناديقها قبل وقت النوم',
    momTipAr: 'يا أبطال، لا تنسوا ترتيب السرير أيضًا!',
    momTipEn: 'Champions, don’t forget to make the bed too!',
    chore: {
      id: 'chore-bed',
      position: [-6.0, -3.5],
      labelAr: 'ترتيب السرير',
      labelEn: 'Make the bed',
      doneLabelAr: 'السرير مرتب!',
      doneLabelEn: 'Bed made!',
      reward: 15,
      kind: 'bed',
    },
    skyColor: '#dce9f5',
    fogColor: '#dce9f5',
    fogNear: 28,
    fogFar: 65,
    floorColor: '#b58759',
    wallColor: '#f6ebd9',
    accentColor: '#3b82f6',
    keyColor: '#ffe7be',
    keyIntensity: 2.3,
    hemiSky: '#c7dff7',
    hemiGround: '#8b6844',
    hemiIntensity: 1.0,
    isOutdoor: false,
    reward: 15,
    parSeconds: 60,
    threeStarSeconds: 36,
    halfSize: 9.1,
    spawnZain: [-1.6, 1.4],
    spawnYasser: [1.6, 2.0],
    dropZones: [
      { owner: 'zain', position: [-6.8, 6.9], label: 'صندوق زين' },
      { owner: 'yasser', position: [6.8, 6.9], label: 'سلة ياسر' },
    ],
    spills: [
      { id: 'sp-bed-1', position: [-0.2, -1.8], color: '#9ca3af', label: 'غبار تحت السرير', reward: 8 },
      { id: 'sp-bed-2', position: [2.2, 5.4], color: '#93c5fd', label: 'قطرات ماء', reward: 8 },
    ],
    challengeMessSpots: [
      [0.2, 3.6],
      [-2.8, 1.0],
      [4.5, -0.8],
    ],
    colliders: [
      // Bed (top-left corner)
      { minX: -9.4, maxX: -4.2, minZ: -9.2, maxZ: -4.6 },
      // Nightstand next to bed
      { minX: -4.0, maxX: -2.4, minZ: -9.1, maxZ: -7.5 },
      // Wardrobe (top-right corner)
      { minX: 4.9, maxX: 9.2, minZ: -9.2, maxZ: -7.1 },
      // Desk (right wall)
      { minX: 7.0, maxX: 9.3, minZ: -1.8, maxZ: 2.8 },
      // Bookshelf (left wall)
      { minX: -9.3, maxX: -7.5, minZ: -0.5, maxZ: 3.1 },
    ],
    items: [
      { id: 'b1', position: [-3.2, 0, -2.5], owner: 'zain', label: 'وسادة كبيرة', kind: 'pillow' },
      { id: 'b2', position: [3.8, 0, -3.5], owner: 'zain', label: 'روبوت ألعاب', kind: 'toy' },
      { id: 'b3', position: [-4.6, 0, 4.4], owner: 'yasser', label: 'كتاب مصوّر', kind: 'book' },
      { id: 'b4', position: [4.2, 0, 4.6], owner: 'yasser', label: 'ورقة رسم', kind: 'paper' },
    ],
  },
  {
    id: 'living',
    name: 'غرفة المعيشة',
    englishName: 'Living Room',
    tagline: 'جهّزوا الصالة وأعيدوا كل غرض إلى ركنه المخصص',
    momTipAr: 'الضيوف قادمون، نسّقوا وسائد الأريكة!',
    momTipEn: 'Guests are coming — fluff the sofa!',
    chore: {
      id: 'chore-sofa',
      position: [-1.2, -5.0],
      labelAr: 'تنسيق الأريكة',
      labelEn: 'Fluff the sofa',
      doneLabelAr: 'الأريكة أنيقة!',
      doneLabelEn: 'Sofa neat!',
      reward: 15,
      kind: 'sofa',
    },
    skyColor: '#e7e1d8',
    fogColor: '#e7e1d8',
    fogNear: 28,
    fogFar: 65,
    floorColor: '#a67b56',
    wallColor: '#f3e7d4',
    accentColor: '#d97706',
    keyColor: '#ffdfb0',
    keyIntensity: 2.35,
    hemiSky: '#d3e4f5',
    hemiGround: '#7a5a3a',
    hemiIntensity: 1.0,
    isOutdoor: false,
    reward: 20,
    parSeconds: 68,
    threeStarSeconds: 42,
    halfSize: 9.1,
    spawnZain: [-1.8, 2.8],
    spawnYasser: [1.8, 3.0],
    dropZones: [
      { owner: 'zain', position: [-7.0, 6.8], label: 'رف زين' },
      { owner: 'yasser', position: [7.0, 6.8], label: 'طاولة ياسر' },
    ],
    spills: [
      { id: 'sp-liv-1', position: [-3.4, -0.4], color: '#d97706', label: 'بقايا عصير', reward: 8 },
      { id: 'sp-liv-2', position: [3.2, 3.8], color: '#a8a29e', label: 'فتات بسكويت', reward: 8 },
    ],
    challengeMessSpots: [
      [0.0, 1.5],
      [-4.2, 2.8],
      [4.5, -1.6],
    ],
    colliders: [
      // Back main sofa
      { minX: -3.2, maxX: 3.2, minZ: -8.9, maxZ: -6.2 },
      // Side armchair
      { minX: -8.8, maxX: -6.2, minZ: -2.0, maxZ: 1.4 },
      // TV Console (right wall)
      { minX: 7.4, maxX: 9.3, minZ: -3.0, maxZ: 3.0 },
      // Coffee table
      { minX: -1.9, maxX: 1.9, minZ: -3.2, maxZ: -1.2 },
      // Corner plant pot
      { minX: 6.2, maxX: 8.2, minZ: -8.2, maxZ: -6.2 },
    ],
    items: [
      { id: 'l1', position: [-4.8, 0, -4.6], owner: 'zain', label: 'كرسي خشبي', kind: 'chair' },
      { id: 'l2', position: [4.6, 0, 1.2], owner: 'zain', label: 'صندوق ضيافة', kind: 'box' },
      { id: 'l3', position: [0.4, 0, -5.0], owner: 'yasser', label: 'وسادة أريكة', kind: 'cushion' },
      { id: 'l4', position: [0.2, 0, 5.4], owner: 'yasser', label: 'ريموت التلفاز', kind: 'remote' },
      { id: 'l5', position: [-5.1, 0, 4.7], owner: 'zain', label: 'كتاب قصص', kind: 'book' },
      { id: 'l6', position: [4.7, 0, -4.1], owner: 'yasser', label: 'مجلة البيت', kind: 'paper' },
    ],
  },
  {
    id: 'garden',
    name: 'الحديقة',
    englishName: 'Sunny Garden',
    tagline: 'اعتنوا بالأشجار واجمعوا أدوات الزراعة في مكانها',
    momTipAr: 'الزهور عطشى، اسقوها برفق يا أخوان!',
    momTipEn: 'The flowers are thirsty — give them water!',
    chore: {
      id: 'chore-flowers',
      position: [-6.2, -4.3],
      labelAr: 'سقي الزهور',
      labelEn: 'Water flowers',
      doneLabelAr: 'الزهور تبتسم!',
      doneLabelEn: 'Flowers watered!',
      reward: 15,
      kind: 'flowers',
    },
    skyColor: '#8ecae6',
    fogColor: '#bfe6f7',
    fogNear: 26,
    fogFar: 68,
    floorColor: '#569447',
    wallColor: '#8ecae6',
    accentColor: '#16a34a',
    keyColor: '#fff1cc',
    keyIntensity: 2.55,
    hemiSky: '#a8e1ff',
    hemiGround: '#4a7a3a',
    hemiIntensity: 1.15,
    isOutdoor: true,
    reward: 25,
    parSeconds: 72,
    threeStarSeconds: 45,
    halfSize: 9.2,
    spawnZain: [-2.0, 1.2],
    spawnYasser: [2.0, 1.4],
    dropZones: [
      { owner: 'zain', position: [-3.4, 7.2], label: 'عربة زين' },
      { owner: 'yasser', position: [6.8, 7.0], label: 'رف ياسر' },
    ],
    spills: [
      { id: 'sp-gar-1', position: [-1.8, -4.2], color: '#78350f', label: 'كومة تراب', reward: 9 },
      { id: 'sp-gar-2', position: [3.4, 1.2], color: '#65a30d', label: 'أوراق يابسة', reward: 9 },
    ],
    challengeMessSpots: [
      [2.8, -4.5],
      [-5.6, 1.8],
      [0.4, 3.2],
    ],
    colliders: [
      // Left upper flower bed
      { minX: -8.6, maxX: -4.8, minZ: -8.4, maxZ: -5.4 },
      // Right upper tree trunk zone
      { minX: 5.7, maxX: 8.1, minZ: -8.2, maxZ: -5.8 },
      // Garden bench
      { minX: -1.8, maxX: 1.8, minZ: -8.1, maxZ: -6.2 },
      // Birdbath center ornament
      { minX: -0.9, maxX: 0.9, minZ: -1.0, maxZ: 0.8 },
      // Bottom-left tree trunk
      { minX: -8.1, maxX: -6.1, minZ: 5.6, maxZ: 7.6 },
    ],
    items: [
      { id: 'g1', position: [-3.9, 0, -3.7], owner: 'zain', label: 'كيس أوراق', kind: 'leafBag' },
      { id: 'g2', position: [4.7, 0, -2.5], owner: 'zain', label: 'دلو حديقة', kind: 'bucket' },
      { id: 'g3', position: [-3.7, 0, 4.4], owner: 'yasser', label: 'أصيص زهور', kind: 'vase' },
      { id: 'g4', position: [4.6, 0, 4.7], owner: 'yasser', label: 'مرش ماء', kind: 'wateringCan' },
      { id: 'g5', position: [0.0, 0, -4.4], owner: 'zain', label: 'صندوق أدوات', kind: 'box' },
      { id: 'g6', position: [0.2, 0, 5.2], owner: 'yasser', label: 'دلو ماء صغير', kind: 'bucket' },
    ],
  },
  {
    id: 'laundry',
    name: 'غرفة الغسيل',
    englishName: 'Laundry Room',
    tagline: 'اجمعوا الملابس والمناشف وسلّموها لسلال الفرز',
    momTipAr: 'بعد الجمع شغّلوا الغسالة لرائحة منعشة!',
    momTipEn: 'Start the washer once things are sorted!',
    chore: {
      id: 'chore-washer',
      position: [-2.8, -5.4],
      labelAr: 'تشغيل الغسالة',
      labelEn: 'Start washer',
      doneLabelAr: 'الغسالة تعمل!',
      doneLabelEn: 'Washer running!',
      reward: 15,
      kind: 'washer',
    },
    skyColor: '#d7e6ec',
    fogColor: '#d7e6ec',
    fogNear: 28,
    fogFar: 65,
    floorColor: '#cfc4b4',
    wallColor: '#e9f0f2',
    accentColor: '#0284c7',
    keyColor: '#fff6e5',
    keyIntensity: 2.35,
    hemiSky: '#d4ecff',
    hemiGround: '#9c9286',
    hemiIntensity: 1.05,
    isOutdoor: false,
    reward: 30,
    parSeconds: 72,
    threeStarSeconds: 45,
    halfSize: 9.1,
    spawnZain: [-1.4, 2.2],
    spawnYasser: [1.4, 2.4],
    dropZones: [
      { owner: 'zain', position: [-6.8, 7.0], label: 'غسيل زين' },
      { owner: 'yasser', position: [6.8, 7.0], label: 'سلة ياسر' },
    ],
    spills: [
      { id: 'sp-lau-1', position: [-2.6, -1.6], color: '#7dd3fc', label: 'رغوة صابون', reward: 9 },
      { id: 'sp-lau-2', position: [3.2, 0.8], color: '#bae6fd', label: 'بركة ماء', reward: 9 },
    ],
    challengeMessSpots: [
      [-1.0, 0.4],
      [2.0, -4.4],
      [-3.5, 6.2],
    ],
    colliders: [
      // Washer + Dryer units along back wall
      { minX: -5.8, maxX: 0.4, minZ: -9.2, maxZ: -6.7 },
      // Utility sink counter
      { minX: 2.4, maxX: 7.4, minZ: -9.2, maxZ: -6.8 },
      // Folding table (left wall)
      { minX: -9.3, maxX: -6.8, minZ: -2.0, maxZ: 3.2 },
      // Tall linen cabinet (right wall)
      { minX: 7.2, maxX: 9.3, minZ: -2.6, maxZ: 2.6 },
    ],
    items: [
      { id: 'w1', position: [-4.2, 0, -3.7], owner: 'zain', label: 'سلة ملابس', kind: 'basket' },
      { id: 'w2', position: [4.2, 0, -3.5], owner: 'zain', label: 'منشفة كبيرة', kind: 'towel' },
      { id: 'w3', position: [-4.1, 0, 4.4], owner: 'yasser', label: 'جوارب نظيفة', kind: 'socks' },
      { id: 'w4', position: [4.4, 0, 4.6], owner: 'yasser', label: 'قميص مطوي', kind: 'shirt' },
      { id: 'w5', position: [-0.2, 0, -4.4], owner: 'yasser', label: 'منشفة يد', kind: 'towel' },
      { id: 'w6', position: [0.4, 0, 5.2], owner: 'zain', label: 'سلة بيضاء', kind: 'basket' },
    ],
  },
  {
    id: 'kitchen',
    name: 'المطبخ',
    englishName: 'Family Kitchen',
    tagline: 'أعيدوا القدور والأكواب لأماكنها ونظفوا المطبخ!',
    momTipAr: 'امسحوا الموقد ليلمع المطبخ كله!',
    momTipEn: 'Wipe the stove so the kitchen shines!',
    chore: {
      id: 'chore-stove',
      position: [2.2, -5.4],
      labelAr: 'تنظيف الموقد',
      labelEn: 'Clean stove',
      doneLabelAr: 'الموقد لامع!',
      doneLabelEn: 'Stove sparkling!',
      reward: 18,
      kind: 'stove',
    },
    skyColor: '#efe2ce',
    fogColor: '#efe2ce',
    fogNear: 28,
    fogFar: 65,
    floorColor: '#d9c2a3',
    wallColor: '#f8f2e8',
    accentColor: '#ea580c',
    keyColor: '#ffe4b5',
    keyIntensity: 2.4,
    hemiSky: '#fff4dc',
    hemiGround: '#a17c58',
    hemiIntensity: 1.05,
    isOutdoor: false,
    reward: 35,
    parSeconds: 76,
    threeStarSeconds: 48,
    halfSize: 9.1,
    spawnZain: [-1.8, 3.0],
    spawnYasser: [1.8, 3.0],
    dropZones: [
      { owner: 'zain', position: [-6.8, 7.0], label: 'رف القدور' },
      { owner: 'yasser', position: [6.8, 7.0], label: 'خزانة الأكواب' },
    ],
    spills: [
      { id: 'sp-kit-1', position: [-3.8, 1.2], color: '#f59e0b', label: 'بقعة عصير', reward: 10 },
      { id: 'sp-kit-2', position: [3.2, 1.6], color: '#fef3c7', label: 'رشة دقيق', reward: 10 },
    ],
    challengeMessSpots: [
      [0.0, 2.5],
      [-3.5, -4.6],
      [3.8, -4.2],
    ],
    colliders: [
      // Back counter & stove
      { minX: -5.4, maxX: 6.4, minZ: -9.2, maxZ: -6.7 },
      // Tall refrigerator (top-left)
      { minX: -9.2, maxX: -6.2, minZ: -9.2, maxZ: -6.4 },
      // Center kitchen island
      { minX: -2.4, maxX: 2.4, minZ: -2.4, maxZ: 0.2 },
      // Side pantry shelf (right wall)
      { minX: 7.4, maxX: 9.3, minZ: -2.8, maxZ: 2.4 },
    ],
    items: [
      { id: 'k1', position: [-5.1, 0, -2.5], owner: 'zain', label: 'قدر طهي', kind: 'pot' },
      { id: 'k2', position: [4.8, 0, -2.4], owner: 'zain', label: 'مقلاة كبيرة', kind: 'pan' },
      { id: 'k3', position: [-4.5, 0, 4.7], owner: 'yasser', label: 'ملعقة خشبية', kind: 'spoon' },
      { id: 'k4', position: [4.4, 0, 4.9], owner: 'yasser', label: 'كوب شاي', kind: 'mug' },
      { id: 'k5', position: [-0.2, 0, -4.8], owner: 'yasser', label: 'كوب قهوة', kind: 'mug' },
      { id: 'k6', position: [0.2, 0, 4.9], owner: 'zain', label: 'قدر حساء', kind: 'pot' },
    ],
  },
  {
    id: 'bathroom',
    name: 'الحمام',
    englishName: 'Bright Bathroom',
    tagline: 'رتبوا أدوات النظافة وامسحوا قطرات الماء اللامعة',
    momTipAr: 'أغلقوا صنبور الماء حتى لا نهدر القطرات!',
    momTipEn: 'Turn off the dripping faucet to save water!',
    chore: {
      id: 'chore-faucet',
      position: [5.2, -5.4],
      labelAr: 'إغلاق الصنبور',
      labelEn: 'Turn off faucet',
      doneLabelAr: 'توقفت القطرات!',
      doneLabelEn: 'Faucet closed!',
      reward: 18,
      kind: 'faucet',
    },
    skyColor: '#d4f1f4',
    fogColor: '#d4f1f4',
    fogNear: 28,
    fogFar: 65,
    floorColor: '#cbe8e4',
    wallColor: '#eefaf8',
    accentColor: '#0d9488',
    keyColor: '#f5fbff',
    keyIntensity: 2.4,
    hemiSky: '#c7f9f5',
    hemiGround: '#6ea8a1',
    hemiIntensity: 1.1,
    isOutdoor: false,
    reward: 38,
    parSeconds: 76,
    threeStarSeconds: 48,
    halfSize: 9.1,
    spawnZain: [-1.5, 2.2],
    spawnYasser: [1.5, 2.2],
    dropZones: [
      { owner: 'zain', position: [-6.8, 7.0], label: 'رف زين' },
      { owner: 'yasser', position: [6.8, 7.0], label: 'سلة ياسر' },
    ],
    spills: [
      { id: 'sp-bath-1', position: [-2.4, -2.0], color: '#38bdf8', label: 'بركة ماء', reward: 10 },
      { id: 'sp-bath-2', position: [2.8, 2.2], color: '#e0f2fe', label: 'رغوة شامبو', reward: 10 },
    ],
    challengeMessSpots: [
      [0.2, -1.6],
      [-4.2, 2.2],
      [4.2, -1.4],
    ],
    colliders: [
      // Bathtub (top-left)
      { minX: -9.1, maxX: -3.2, minZ: -9.1, maxZ: -6.1 },
      // Vanity sink counter (top-right)
      { minX: 2.2, maxX: 8.2, minZ: -9.1, maxZ: -6.6 },
      // Towel cabinet (left wall)
      { minX: -9.3, maxX: -7.1, minZ: -1.8, maxZ: 2.8 },
      // Laundry hamper bench (right wall)
      { minX: 7.2, maxX: 9.3, minZ: -1.8, maxZ: 2.4 },
    ],
    items: [
      { id: 'bt1', position: [-4.0, 0, -3.4], owner: 'zain', label: 'بطة مطاطية', kind: 'rubberDuck' },
      { id: 'bt2', position: [4.2, 0, -3.8], owner: 'zain', label: 'عبوة شامبو', kind: 'shampoo' },
      { id: 'bt3', position: [-4.2, 0, 4.4], owner: 'yasser', label: 'صابونة عطرية', kind: 'soap' },
      { id: 'bt4', position: [4.0, 0, 4.6], owner: 'yasser', label: 'إسفنجة ناعمة', kind: 'sponge' },
      { id: 'bt5', position: [0.0, 0, -4.6], owner: 'yasser', label: 'كوب فرشاة', kind: 'toothbrushCup' },
      { id: 'bt6', position: [0.2, 0, 5.1], owner: 'zain', label: 'منشفة زرقاء', kind: 'towel' },
    ],
  },
  {
    id: 'garage',
    name: 'المرآب',
    englishName: 'Tidy Garage',
    tagline: 'المرحلة الكبرى! نظّموا العُدة والأدوات في الورشة',
    momTipAr: 'رائعون! رتّبوا طاولة الورشة لتكتمل المهمة!',
    momTipEn: 'Awesome! Tidy up the workbench too!',
    chore: {
      id: 'chore-bench',
      position: [-3.2, -5.4],
      labelAr: 'ترتيب الطاولة',
      labelEn: 'Tidy workbench',
      doneLabelAr: 'الورشة مرتبة!',
      doneLabelEn: 'Bench organized!',
      reward: 20,
      kind: 'bench',
    },
    skyColor: '#d9dfe6',
    fogColor: '#d9dfe6',
    fogNear: 28,
    fogFar: 65,
    floorColor: '#9ca3af',
    wallColor: '#e5e7eb',
    accentColor: '#ca8a04',
    keyColor: '#fff3d6',
    keyIntensity: 2.4,
    hemiSky: '#dbe4f0',
    hemiGround: '#6b7280',
    hemiIntensity: 1.05,
    isOutdoor: false,
    reward: 45,
    parSeconds: 80,
    threeStarSeconds: 50,
    halfSize: 9.1,
    spawnZain: [-1.8, 2.8],
    spawnYasser: [1.8, 2.8],
    dropZones: [
      { owner: 'zain', position: [-6.8, 7.0], label: 'ورشة زين' },
      { owner: 'yasser', position: [6.8, 7.0], label: 'مخزن ياسر' },
    ],
    spills: [
      { id: 'sp-garx-1', position: [-2.8, -0.6], color: '#57534e', label: 'نشارة خشب', reward: 12 },
      { id: 'sp-garx-2', position: [3.2, 2.4], color: '#44403c', label: 'بقعة زيت', reward: 12 },
    ],
    challengeMessSpots: [
      [0.0, 1.2],
      [-3.8, -4.6],
      [4.2, -3.4],
    ],
    colliders: [
      // Workbench (back wall left-center)
      { minX: -6.8, maxX: 0.2, minZ: -9.2, maxZ: -6.7 },
      // Red tool cabinet (back-right)
      { minX: 2.6, maxX: 6.4, minZ: -9.2, maxZ: -6.9 },
      // Tire stack (right wall)
      { minX: 6.8, maxX: 9.2, minZ: -2.2, maxZ: 2.2 },
      // Storage rack (left wall)
      { minX: -9.3, maxX: -7.1, minZ: -2.4, maxZ: 2.6 },
    ],
    items: [
      { id: 'gr1', position: [-4.4, 0, -3.4], owner: 'zain', label: 'مفتاح ربط', kind: 'wrench' },
      { id: 'gr2', position: [3.8, 0, -3.8], owner: 'zain', label: 'صندوق عدة', kind: 'toolbox' },
      { id: 'gr3', position: [-4.1, 0, 4.4], owner: 'yasser', label: 'خوذة سلامة', kind: 'helmet' },
      { id: 'gr4', position: [4.2, 0, 4.8], owner: 'yasser', label: 'قمع طريق', kind: 'cone' },
      { id: 'gr5', position: [0.0, 0, -4.2], owner: 'zain', label: 'خرطوم ماء', kind: 'hose' },
      { id: 'gr6', position: [0.2, 0, 5.2], owner: 'yasser', label: 'علبة زيت', kind: 'oilCan' },
    ],
  },
  {
    id: 'dining',
    name: 'غرفة الطعام',
    englishName: 'Dining Room',
    tagline: 'جهّزوا مائدة العائلة وضعوا الأطباق والمناديل في مكانها',
    momTipAr: 'حان وقت الغداء، رتّبوا المائدة معًا!',
    momTipEn: 'Lunch time — set the dining table together!',
    chore: {
      id: 'chore-table',
      position: [0.0, -3.5],
      labelAr: 'ترتيب المائدة',
      labelEn: 'Set the table',
      doneLabelAr: 'المائدة جاهزة!',
      doneLabelEn: 'Table is ready!',
      reward: 20,
      kind: 'setTable',
    },
    skyColor: '#f5e7d5',
    fogColor: '#f5e7d5',
    fogNear: 28,
    fogFar: 65,
    floorColor: '#b07b50',
    wallColor: '#fbf3e7',
    accentColor: '#be123c',
    keyColor: '#ffe7be',
    keyIntensity: 2.38,
    hemiSky: '#fff2e2',
    hemiGround: '#7f5539',
    hemiIntensity: 1.05,
    isOutdoor: false,
    reward: 40,
    parSeconds: 78,
    threeStarSeconds: 48,
    halfSize: 9.1,
    spawnZain: [-2.0, 3.0],
    spawnYasser: [2.0, 3.0],
    dropZones: [
      { owner: 'zain', position: [-6.8, 7.0], label: 'خزانة زين' },
      { owner: 'yasser', position: [6.8, 7.0], label: 'بوفيه ياسر' },
    ],
    spills: [
      { id: 'sp-din-1', position: [-3.4, 0.8], color: '#ef4444', label: 'بقعة عصير توت', reward: 10 },
      { id: 'sp-din-2', position: [3.4, -0.4], color: '#d6d3d1', label: 'فتات خبز', reward: 10 },
    ],
    challengeMessSpots: [
      [0.0, 3.2],
      [-4.2, -3.6],
      [4.2, -3.6],
    ],
    colliders: [
      // Center dining table
      { minX: -2.8, maxX: 2.8, minZ: -2.3, maxZ: 0.7 },
      // Sideboard cabinet (back wall)
      { minX: -4.6, maxX: 4.6, minZ: -9.2, maxZ: -7.1 },
      // Left plant & display stand
      { minX: -9.2, maxX: -6.9, minZ: -3.2, maxZ: 0.8 },
      // Right hutch cabinet
      { minX: 7.2, maxX: 9.2, minZ: -3.2, maxZ: 1.6 },
    ],
    items: [
      { id: 'dn1', position: [-4.8, 0, -2.6], owner: 'zain', label: 'طبق خزفي', kind: 'plate' },
      { id: 'dn2', position: [4.8, 0, -2.4], owner: 'zain', label: 'إبريق عصير', kind: 'pitcher' },
      { id: 'dn3', position: [-4.5, 0, 4.4], owner: 'yasser', label: 'وعاء حساء', kind: 'bowl' },
      { id: 'dn4', position: [4.5, 0, 4.4], owner: 'yasser', label: 'مناديل مطوية', kind: 'napkin' },
      { id: 'dn5', position: [-0.2, 0, -5.2], owner: 'zain', label: 'طبق تقديم', kind: 'plate' },
      { id: 'dn6', position: [0.3, 0, 5.1], owner: 'yasser', label: 'كوب ماء', kind: 'mug' },
    ],
  },
  {
    id: 'playroom',
    name: 'غرفة الألعاب',
    englishName: 'Kids Playroom',
    tagline: 'أجمل غرفة! اجمعوا المكعبات والدمى ورتّبوا زاوية اللعب',
    momTipAr: 'أنهوا برج المكعبات لتصبح الغرفة مذهلة!',
    momTipEn: 'Stack the wooden blocks for a tidy playroom!',
    chore: {
      id: 'chore-blocks',
      position: [-3.2, -5.2],
      labelAr: 'ترتيب المكعبات',
      labelEn: 'Stack blocks',
      doneLabelAr: 'برج رائع!',
      doneLabelEn: 'Blocks stacked!',
      reward: 20,
      kind: 'stackBlocks',
    },
    skyColor: '#e0f2fe',
    fogColor: '#e0f2fe',
    fogNear: 28,
    fogFar: 65,
    floorColor: '#f3e5ab',
    wallColor: '#fff9eb',
    accentColor: '#9333ea',
    keyColor: '#fff4d4',
    keyIntensity: 2.45,
    hemiSky: '#dbeafe',
    hemiGround: '#a89f8d',
    hemiIntensity: 1.08,
    isOutdoor: false,
    reward: 42,
    parSeconds: 78,
    threeStarSeconds: 48,
    halfSize: 9.1,
    spawnZain: [-1.8, 2.2],
    spawnYasser: [1.8, 2.4],
    dropZones: [
      { owner: 'zain', position: [-6.8, 7.0], label: 'صندوق زين' },
      { owner: 'yasser', position: [6.8, 7.0], label: 'خيمة ياسر' },
    ],
    spills: [
      { id: 'sp-ply-1', position: [-2.4, 0.2], color: '#f472b6', label: 'قصاصات ورق', reward: 10 },
      { id: 'sp-ply-2', position: [3.1, 1.4], color: '#60a5fa', label: 'بقع ألوان مائية', reward: 10 },
    ],
    challengeMessSpots: [
      [0.2, 2.8],
      [-4.2, -2.8],
      [4.2, -3.2],
    ],
    colliders: [
      // Craft/blocks table (back-left)
      { minX: -6.2, maxX: -0.4, minZ: -9.1, maxZ: -6.5 },
      // Toy shelf (back-right)
      { minX: 2.8, maxX: 7.8, minZ: -9.1, maxZ: -7.0 },
      // Beanbag left
      { minX: -9.0, maxX: -6.6, minZ: -1.6, maxZ: 1.4 },
      // Small bookcase right
      { minX: 7.3, maxX: 9.2, minZ: -1.8, maxZ: 2.2 },
    ],
    items: [
      { id: 'pl1', position: [-4.4, 0, -2.8], owner: 'zain', label: 'علبة مكعبات', kind: 'legoBox' },
      { id: 'pl2', position: [4.2, 0, -3.2], owner: 'zain', label: 'كرة ملونة', kind: 'ball' },
      { id: 'pl3', position: [-4.2, 0, 4.4], owner: 'yasser', label: 'دب محشو', kind: 'plushBear' },
      { id: 'pl4', position: [4.4, 0, 4.4], owner: 'yasser', label: 'طبل لعبة', kind: 'drum' },
      { id: 'pl5', position: [0.0, 0, -4.4], owner: 'zain', label: 'روبوت ألعاب', kind: 'toy' },
      { id: 'pl6', position: [0.2, 0, 5.1], owner: 'yasser', label: 'كتاب قصص', kind: 'book' },
    ],
  },
  {
    id: 'rooftop',
    name: 'سطح المنزل',
    englishName: 'Rooftop Terrace',
    tagline: 'المرحلة الختامية! نسّقوا الجلسة وأضيئوا فوانيس السطح تحت السماء',
    momTipAr: 'يا أبطال! شغّلوا أضواء الزينة قبل الغروب!',
    momTipEn: 'Heroes! Switch on the string lights before sunset!',
    chore: {
      id: 'chore-lights',
      position: [0.0, -5.2],
      labelAr: 'تشغيل الأضواء',
      labelEn: 'Turn on lights',
      doneLabelAr: 'الأضواء تتلألأ!',
      doneLabelEn: 'Lights glowing!',
      reward: 25,
      kind: 'hangLights',
    },
    skyColor: '#7dd3fc',
    fogColor: '#bae6fd',
    fogNear: 28,
    fogFar: 74,
    floorColor: '#d6c5b3',
    wallColor: '#7dd3fc',
    accentColor: '#f59e0b',
    keyColor: '#ffecc2',
    keyIntensity: 2.55,
    hemiSky: '#bae6fd',
    hemiGround: '#8b7355',
    hemiIntensity: 1.15,
    isOutdoor: true,
    reward: 50,
    parSeconds: 82,
    threeStarSeconds: 52,
    halfSize: 9.2,
    spawnZain: [-2.0, 1.8],
    spawnYasser: [2.0, 1.8],
    dropZones: [
      { owner: 'zain', position: [-6.8, 7.0], label: 'رف زين' },
      { owner: 'yasser', position: [6.8, 7.0], label: 'صندوق ياسر' },
    ],
    spills: [
      { id: 'sp-rf-1', position: [-3.2, -1.8], color: '#84cc16', label: 'أوراق نبات', reward: 12 },
      { id: 'sp-rf-2', position: [3.2, 2.2], color: '#a8a29e', label: 'غبار الشرفة', reward: 12 },
    ],
    challengeMessSpots: [
      [-1.0, 3.0],
      [3.8, -3.5],
      [-4.6, 2.4],
    ],
    colliders: [
      // Back pergola lounge bench
      { minX: -3.2, maxX: 3.2, minZ: -8.6, maxZ: -6.4 },
      // Left planter box
      { minX: -8.8, maxX: -5.8, minZ: -8.4, maxZ: -5.8 },
      // Right planter box
      { minX: 5.8, maxX: 8.8, minZ: -8.4, maxZ: -5.8 },
      // Low terrace coffee table
      { minX: -1.5, maxX: 1.5, minZ: -1.3, maxZ: 0.9 },
    ],
    items: [
      { id: 'rf1', position: [-4.6, 0, -3.6], owner: 'zain', label: 'فانوس مضيء', kind: 'lantern' },
      { id: 'rf2', position: [4.6, 0, -3.4], owner: 'zain', label: 'أصيص زرع', kind: 'plantPot' },
      { id: 'rf3', position: [-4.4, 0, 4.4], owner: 'yasser', label: 'وسادة جلسة', kind: 'cushion' },
      { id: 'rf4', position: [4.5, 0, 4.6], owner: 'yasser', label: 'بساط شرفة', kind: 'mat' },
      { id: 'rf5', position: [-0.2, 0, -4.4], owner: 'zain', label: 'مرش ماء', kind: 'wateringCan' },
      { id: 'rf6', position: [0.3, 0, 5.2], owner: 'yasser', label: 'فانوس صغير', kind: 'lantern' },
    ],
  },
  {
    id: 'storage',
    name: 'غرفة المخزن',
    englishName: 'Cluttered Storage',
    tagline: 'مليئة بالصناديق والأغراض المتداخلة! ابحثوا بدقة عن القطع المخبّأة',
    momTipAr: 'الأغراض مختبئة بين الصناديق المكدّسة، فتشوا كل زاوية بحذر!',
    momTipEn: 'Items are tucked behind stacked boxes — search every corner carefully!',
    chore: {
      id: 'chore-crates',
      position: [0.0, -4.6],
      labelAr: 'فرز الصناديق',
      labelEn: 'Sort crates',
      doneLabelAr: 'تم الفرز!',
      doneLabelEn: 'Crates sorted!',
      reward: 30,
      kind: 'sortCrates',
    },
    skyColor: '#c9bfb2',
    fogColor: '#c9bfb2',
    fogNear: 24,
    fogFar: 60,
    floorColor: '#8d7c6b',
    wallColor: '#d9d2c7',
    accentColor: '#b45309',
    keyColor: '#ffd99e',
    keyIntensity: 2.15,
    hemiSky: '#dfd6c8',
    hemiGround: '#5f5245',
    hemiIntensity: 0.92,
    isOutdoor: false,
    isHardSearch: true,
    reward: 55,
    parSeconds: 115,
    threeStarSeconds: 70,
    halfSize: 9.1,
    spawnZain: [-1.4, 4.2],
    spawnYasser: [1.4, 4.2],
    dropZones: [
      { owner: 'zain', position: [-6.9, 7.2], label: 'صندوق زين' },
      { owner: 'yasser', position: [6.9, 7.2], label: 'سلة ياسر' },
    ],
    spills: [
      { id: 'sp-st-1', position: [-2.4, 1.8], color: '#78716c', label: 'غبار كثيف', reward: 12 },
      { id: 'sp-st-2', position: [3.2, -0.4], color: '#57534e', label: 'نشارة قديمة', reward: 12 },
      { id: 'sp-st-3', position: [0.0, 2.8], color: '#a8a29e', label: 'وبر سجاد', reward: 12 },
    ],
    challengeMessSpots: [
      [-1.4, 0.2],
      [2.6, 2.8],
      [-4.2, -2.0],
    ],
    colliders: [
      // Back wall tall industrial racks
      { minX: -9.3, maxX: -2.4, minZ: -9.3, maxZ: -7.1 },
      { minX: 2.4, maxX: 9.3, minZ: -9.3, maxZ: -7.1 },
      // Left wall crate maze cluster
      { minX: -9.3, maxX: -6.9, minZ: -3.2, maxZ: 2.6 },
      // Right wall stacked boxes & rug roll cluster
      { minX: 6.9, maxX: 9.3, minZ: -3.0, maxZ: 2.8 },
      // Center-left overlapping pallet island
      { minX: -4.2, maxX: -1.6, minZ: -2.6, maxZ: -0.4 },
      // Center-right luggage & barrel island
      { minX: 1.6, maxX: 4.1, minZ: -2.2, maxZ: 0.2 },
      // Lower-left tucked box pile
      { minX: -5.4, maxX: -3.2, minZ: 1.8, maxZ: 3.6 },
      // Lower-right crate & tire cluster
      { minX: 3.2, maxX: 5.4, minZ: 2.0, maxZ: 3.8 },
    ],
    items: [
      // Hidden deep inside corridors & behind overlapping clutter piles
      { id: 'st1', position: [-7.8, 0, -5.6], owner: 'zain', label: 'مفتاح قديم', kind: 'key' },
      { id: 'st2', position: [7.6, 0, -5.4], owner: 'yasser', label: 'بوصلة مستكشف', kind: 'compass' },
      { id: 'st3', position: [-0.2, 0, -2.8], owner: 'zain', label: 'كشاف يدوي', kind: 'flashlight' },
      { id: 'st4', position: [0.3, 0, -0.1], owner: 'yasser', label: 'جهاز لاسلكي', kind: 'walkie' },
      { id: 'st5', position: [-5.5, 0, -0.2], owner: 'zain', label: 'ترس مفقود', kind: 'gear' },
      { id: 'st6', position: [5.5, 0, 0.2], owner: 'yasser', label: 'بطارية مخزنة', kind: 'battery' },
      { id: 'st7', position: [-7.4, 0, 4.2], owner: 'yasser', label: 'شريحة مخبأة', kind: 'chip' },
      { id: 'st8', position: [7.3, 0, 4.4], owner: 'zain', label: 'برغي قديم', kind: 'bolt' },
    ],
  },
  {
    id: 'partsRace',
    name: 'سباق الأجزاء المفقودة',
    englishName: 'Missing Parts Race',
    tagline: 'تنافسوا عبر كل غرف البيت! من يجمع الأجزاء المفقودة أسرع هو الفائز',
    momTipAr: 'الأجزاء مبعثرة في كل غرفة! أسرع أخ يجمع أكثر هو البطل!',
    momTipEn: 'Parts are scattered in every room! Fastest brother to collect more wins!',
    chore: {
      id: 'chore-machine',
      position: [0.0, 0.0],
      labelAr: 'تشغيل المنصة',
      labelEn: 'Boot platform',
      doneLabelAr: 'المنصة تعمل!',
      doneLabelEn: 'Platform ready!',
      reward: 25,
      kind: 'buildMachine',
    },
    skyColor: '#e2e8f0',
    fogColor: '#e2e8f0',
    fogNear: 28,
    fogFar: 68,
    floorColor: '#cbd5e1',
    wallColor: '#f8fafc',
    accentColor: '#eab308',
    keyColor: '#fff2cc',
    keyIntensity: 2.5,
    hemiSky: '#dbeafe',
    hemiGround: '#64748b',
    hemiIntensity: 1.08,
    isOutdoor: false,
    isHardSearch: true,
    isCompetitive: true,
    reward: 40,
    parSeconds: 90,
    threeStarSeconds: 50,
    halfSize: 9.2,
    spawnZain: [-2.2, 5.2],
    spawnYasser: [2.2, 5.2],
    dropZones: [
      { owner: 'zain', position: [-7.2, 7.2], label: 'محطة زين' },
      { owner: 'yasser', position: [7.2, 7.2], label: 'محطة ياسر' },
    ],
    spills: [
      { id: 'sp-pr-1', position: [-5.0, -5.0], color: '#94a3b8', label: 'غبار سباق', reward: 6 },
      { id: 'sp-pr-2', position: [5.0, -5.0], color: '#f59e0b', label: 'بقع زيت', reward: 6 },
    ],
    challengeMessSpots: [
      [0.0, -4.5],
      [-5.2, 2.5],
      [5.2, 2.5],
    ],
    colliders: [
      // Low cutaway dividing walls with wide doorways so brothers sprint room-to-room!
      // Vertical divider (top segment, leaves doorway z: -2.0..+2.0 open)
      { minX: -0.35, maxX: 0.35, minZ: -9.4, maxZ: -2.8 },
      // Vertical divider (bottom segment, leaves doorway z: 2.2..9.4 mostly open at center)
      { minX: -0.35, maxX: 0.35, minZ: 2.8, maxZ: 6.4 },
      // Horizontal divider (left segment, leaves doorway x: -3.2..-1.2 open)
      { minX: -9.4, maxX: -4.2, minZ: -0.35, maxZ: 0.35 },
      // Horizontal divider (right segment, leaves doorway x: 1.2..3.2 open)
      { minX: 4.2, maxX: 9.4, minZ: -0.35, maxZ: 0.35 },
      // Corner room miniature furniture obstacles
      // Bedroom bed (top-left)
      { minX: -8.9, maxX: -5.6, minZ: -8.9, maxZ: -6.4 },
      // Kitchen counter (top-right)
      { minX: 5.4, maxX: 9.0, minZ: -9.0, maxZ: -6.8 },
      // Living sofa (bottom-left)
      { minX: -9.0, maxX: -6.6, minZ: 2.6, maxZ: 5.4 },
      // Storage crates (bottom-right)
      { minX: 6.2, maxX: 9.0, minZ: 2.4, maxZ: 5.2 },
    ],
    items: [
      // 10 contested missing parts scattered across ALL 4 rooms (Bedroom, Kitchen, Living, Storage)!
      { id: 'pr1', position: [-3.4, 0, -7.8], owner: 'zain', label: 'ترس ذهبي', kind: 'gear' },
      { id: 'pr2', position: [-7.8, 0, -3.2], owner: 'yasser', label: 'بطارية زرقاء', kind: 'battery' },
      { id: 'pr3', position: [3.2, 0, -7.2], owner: 'zain', label: 'شريحة ذكية', kind: 'chip' },
      { id: 'pr4', position: [7.8, 0, -3.0], owner: 'yasser', label: 'مفتاح محرك', kind: 'key' },
      { id: 'pr5', position: [-4.2, 0, 3.2], owner: 'zain', label: 'برغي عملاق', kind: 'bolt' },
      { id: 'pr6', position: [-2.6, 0, 7.6], owner: 'yasser', label: 'مفتاح ربط', kind: 'wrench' },
      { id: 'pr7', position: [4.2, 0, 3.0], owner: 'zain', label: 'كشاف سباق', kind: 'flashlight' },
      { id: 'pr8', position: [3.2, 0, 7.4], owner: 'yasser', label: 'جهاز لاسلكي', kind: 'walkie' },
      { id: 'pr9', position: [-5.8, 0, -4.6], owner: 'zain', label: 'بوصلة دقيقة', kind: 'compass' },
      { id: 'pr10', position: [5.4, 0, -4.4], owner: 'yasser', label: 'ترس فضي', kind: 'gear' },
    ],
  },
];


