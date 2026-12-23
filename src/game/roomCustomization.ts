export type CustomizableRoomId = 'bedroom' | 'playroom';

export type BedroomWallId = 'cream' | 'sky' | 'sage' | 'peach' | 'midnight';
export type BeddingId = 'blue' | 'red' | 'galaxy' | 'emerald' | 'gold';
export type BedroomRugId = 'blue' | 'sunset' | 'mint' | 'royal';
export type BedroomAddonId = 'fairyLights' | 'posterSet' | 'gamingChair' | 'floorCushions';

export type PlayroomWallId = 'vanilla' | 'sky' | 'pink' | 'lime' | 'lavender';
export type PlaymatId = 'purple' | 'track' | 'ocean' | 'rainbow';
export type BeanbagId = 'pink' | 'blue' | 'yellow' | 'mint';
export type PlayroomAddonId = 'teepeeTent' | 'arcadeMachine' | 'fairyLights' | 'chalkboard' | 'miniSlide';

export interface SwatchOption<T extends string> {
  id: T;
  nameAr: string;
  nameEn: string;
  hex: string;
  accent?: string;
  cost: number;
}

export interface AddonOption<T extends string> {
  id: T;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  cost: number;
  emoji: string;
}

export const BEDROOM_WALLS: SwatchOption<BedroomWallId>[] = [
  { id: 'cream', nameAr: 'كريمي دافئ', nameEn: 'Warm Cream', hex: '#f6ebd9', cost: 0 },
  { id: 'sky', nameAr: 'سماوي هادئ', nameEn: 'Calm Sky', hex: '#dbeafe', cost: 15 },
  { id: 'sage', nameAr: 'أخضر نعناعي', nameEn: 'Mint Sage', hex: '#dcfce7', cost: 15 },
  { id: 'peach', nameAr: 'خوخي لطيف', nameEn: 'Soft Peach', hex: '#ffedd5', cost: 15 },
  { id: 'midnight', nameAr: 'أزرق ليلي', nameEn: 'Starry Night', hex: '#334155', cost: 22 },
];

export const BEDROOM_BEDDINGS: SwatchOption<BeddingId>[] = [
  { id: 'blue', nameAr: 'أزرق ملكي', nameEn: 'Royal Blue', hex: '#2563eb', accent: '#fde68a', cost: 0 },
  { id: 'red', nameAr: 'أحمر رياضي', nameEn: 'Sport Red', hex: '#dc2626', accent: '#fecaca', cost: 18 },
  { id: 'galaxy', nameAr: 'مجرة الفضاء', nameEn: 'Space Galaxy', hex: '#312e81', accent: '#38bdf8', cost: 24 },
  { id: 'emerald', nameAr: 'غابة زمردية', nameEn: 'Forest Green', hex: '#059669', accent: '#bbf7d0', cost: 18 },
  { id: 'gold', nameAr: 'ذهبي مشرق', nameEn: 'Sunny Gold', hex: '#d97706', accent: '#fef08a', cost: 20 },
];

export const BEDROOM_RUGS: SwatchOption<BedroomRugId>[] = [
  { id: 'blue', nameAr: 'كلاسيكية زرقاء', nameEn: 'Classic Blue', hex: '#3b82f6', accent: '#fbbf24', cost: 0 },
  { id: 'sunset', nameAr: 'غروب دافئ', nameEn: 'Warm Sunset', hex: '#ea580c', accent: '#fef3c7', cost: 16 },
  { id: 'mint', nameAr: 'نعناعية عصرية', nameEn: 'Fresh Mint', hex: '#14b8a6', accent: '#f0fdfa', cost: 16 },
  { id: 'royal', nameAr: 'بنفسجية ملكية', nameEn: 'Royal Violet', hex: '#7e22ce', accent: '#fde047', cost: 22 },
];

export const BEDROOM_ADDONS: AddonOption<BedroomAddonId>[] = [
  {
    id: 'fairyLights',
    nameAr: 'أضواء الزينة المضيئة',
    nameEn: 'Fairy String Lights',
    descAr: 'سلسلة مصابيح دافئة متألقة فوق السرير والجدار',
    descEn: 'Warm glowing string lights across the bedroom wall',
    cost: 20,
    emoji: '✨',
  },
  {
    id: 'posterSet',
    nameAr: 'ملصقات الفضاء والأبطال',
    nameEn: 'Space & Hero Posters',
    descAr: 'لوحات ملونة ومميزة تزيّن الجدار الخلفي',
    descEn: 'Colorful framed posters decorating the wall',
    cost: 18,
    emoji: '🚀',
  },
  {
    id: 'gamingChair',
    nameAr: 'كرسي ألعاب مريح',
    nameEn: 'Pro Gaming Chair',
    descAr: 'كرسي مكتب أنيق بجانب طاولة الدراسة والكمبيوتر',
    descEn: 'Sporty ergonomic chair right beside the desk',
    cost: 28,
    emoji: '💺',
  },
  {
    id: 'floorCushions',
    nameAr: 'ركن الوسائد الدافئ',
    nameEn: 'Cozy Floor Cushions',
    descAr: 'وسائد أرضية كبيرة ودب لطيف للقراءة والاسترخاء',
    descEn: 'Oversized reading cushions and plush buddy near the bed',
    cost: 22,
    emoji: '🧸',
  },
];

export const PLAYROOM_WALLS: SwatchOption<PlayroomWallId>[] = [
  { id: 'vanilla', nameAr: 'فانيلا دافئ', nameEn: 'Warm Vanilla', hex: '#fff9eb', cost: 0 },
  { id: 'sky', nameAr: 'سماوي مرح', nameEn: 'Playful Sky', hex: '#e0f2fe', cost: 15 },
  { id: 'pink', nameAr: 'وردي لطيف', nameEn: 'Cotton Pink', hex: '#fce7f3', cost: 15 },
  { id: 'lime', nameAr: 'ليموني منعش', nameEn: 'Fresh Lime', hex: '#ecfccb', cost: 15 },
  { id: 'lavender', nameAr: 'بنفسجي حالم', nameEn: 'Lavender Dream', hex: '#f3e8ff', cost: 20 },
];

export const PLAYROOM_MATS: SwatchOption<PlaymatId>[] = [
  { id: 'purple', nameAr: 'نجوم بنفسجية', nameEn: 'Starry Purple', hex: '#7c3aed', accent: '#fef08a', cost: 0 },
  { id: 'track', nameAr: 'سجادة السباق', nameEn: 'Race Track', hex: '#475569', accent: '#facc15', cost: 20 },
  { id: 'ocean', nameAr: 'أمواج المحيط', nameEn: 'Ocean Waves', hex: '#0284c7', accent: '#bae6fd', cost: 18 },
  { id: 'rainbow', nameAr: 'قوس قزح', nameEn: 'Rainbow Joy', hex: '#ec4899', accent: '#fde047', cost: 22 },
];

export const PLAYROOM_BEANBAGS: SwatchOption<BeanbagId>[] = [
  { id: 'pink', nameAr: 'وردي مرح', nameEn: 'Bubble Pink', hex: '#f472b6', cost: 0 },
  { id: 'blue', nameAr: 'أزرق بحري', nameEn: 'Ocean Blue', hex: '#3b82f6', cost: 14 },
  { id: 'yellow', nameAr: 'أصفر مشمس', nameEn: 'Sunny Yellow', hex: '#facc15', cost: 14 },
  { id: 'mint', nameAr: 'أخضر نعناعي', nameEn: 'Cool Mint', hex: '#10b981', cost: 14 },
];

export const PLAYROOM_ADDONS: AddonOption<PlayroomAddonId>[] = [
  {
    id: 'teepeeTent',
    nameAr: 'خيمة اللعب السحرية',
    nameEn: 'Magic Play Tent',
    descAr: 'خيمة قماشية مخططة بوسادة مضيئة في الزاوية',
    descEn: 'Striped cozy teepee tent tucked in the playroom corner',
    cost: 34,
    emoji: '⛺',
  },
  {
    id: 'arcadeMachine',
    nameAr: 'جهاز أركيد كلاسيكي',
    nameEn: 'Retro Arcade',
    descAr: 'جهاز ألعاب أركيد بشاشة مضيئة وأزرار ملونة',
    descEn: 'Classic arcade cabinet with glowing screen and joystick',
    cost: 45,
    emoji: '🕹️',
  },
  {
    id: 'fairyLights',
    nameAr: 'أضواء الحفلة الملونة',
    nameEn: 'Colorful Globe Lights',
    descAr: 'مصابيح ملونة معلقة تمنح الغرفة جواً رائعاً',
    descEn: 'Vibrant globe lights strung across the playroom',
    cost: 22,
    emoji: '💡',
  },
  {
    id: 'chalkboard',
    nameAr: 'سبورة الرسم والإبداع',
    nameEn: 'Drawing Chalkboard',
    descAr: 'سبورة كبيرة على الجدار للرسم والكتابة بالطباشير',
    descEn: 'Wall-mounted chalkboard with colorful doodles and tray',
    cost: 24,
    emoji: '🎨',
  },
  {
    id: 'miniSlide',
    nameAr: 'زحليقة ألعاب صغيرة',
    nameEn: 'Indoor Mini Slide',
    descAr: 'زحليقة آمنة بالأحمر والأصفر بجانب بساط اللعب',
    descEn: 'Cheerful red & yellow indoor slide beside the playmat',
    cost: 38,
    emoji: '🛝',
  },
];

export interface RoomCustomState {
  bedroom: {
    wall: BedroomWallId;
    bedding: BeddingId;
    rug: BedroomRugId;
    deskFlipped: boolean;
    ownedWalls: BedroomWallId[];
    ownedBeddings: BeddingId[];
    ownedRugs: BedroomRugId[];
    ownedAddons: BedroomAddonId[];
    activeAddons: BedroomAddonId[];
  };
  playroom: {
    wall: PlayroomWallId;
    mat: PlaymatId;
    beanbag: BeanbagId;
    toyShelfSwapped: boolean;
    ownedWalls: PlayroomWallId[];
    ownedMats: PlaymatId[];
    ownedBeanbags: BeanbagId[];
    ownedAddons: PlayroomAddonId[];
    activeAddons: PlayroomAddonId[];
  };
}

export const defaultRoomCustom: RoomCustomState = {
  bedroom: {
    wall: 'cream',
    bedding: 'blue',
    rug: 'blue',
    deskFlipped: false,
    ownedWalls: ['cream'],
    ownedBeddings: ['blue'],
    ownedRugs: ['blue'],
    ownedAddons: [],
    activeAddons: [],
  },
  playroom: {
    wall: 'vanilla',
    mat: 'purple',
    beanbag: 'pink',
    toyShelfSwapped: false,
    ownedWalls: ['vanilla'],
    ownedMats: ['purple'],
    ownedBeanbags: ['pink'],
    ownedAddons: [],
    activeAddons: [],
  },
};

export function findOption<T extends string>(list: SwatchOption<T>[], id: T): SwatchOption<T> {
  return list.find((o) => o.id === id) ?? list[0];
}

export function findAddon<T extends string>(list: AddonOption<T>[], id: T): AddonOption<T> | undefined {
  return list.find((o) => o.id === id);
}
