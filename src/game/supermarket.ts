export type SupermarketCategory = 'electronics' | 'food' | 'other';

export type SupermarketItemId =
  | 'ps5'
  | 'gaming_pc'
  | 'tablet'
  | 'headphones'
  | 'pizza'
  | 'burger'
  | 'fruits'
  | 'juice'
  | 'cake'
  | 'milk_eggs'
  | 'ice_cream'
  | 'soccer_ball'
  | 'bicycle'
  | 'books_pack'
  | 'plant_pack';

export interface SupermarketItemDef {
  id: SupermarketItemId;
  category: SupermarketCategory;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  cost: number;
  consumable: boolean;
  swatch: string;
  accent: string;
  emoji: string;
}

export const SUPERMARKET_CATALOG: SupermarketItemDef[] = [
  // Electronics & Gaming
  {
    id: 'ps5',
    category: 'electronics',
    nameAr: 'بلاي ستيشن 5',
    nameEn: 'PlayStation 5',
    descAr: 'جهاز ألعاب مع يد تحكم يظهر داخل غرفة المعيشة واللعب!',
    descEn: 'Console with controller shown live in Living & Playroom!',
    cost: 120,
    consumable: false,
    swatch: '#f8fafc',
    accent: '#2563eb',
    emoji: '🎮',
  },
  {
    id: 'gaming_pc',
    category: 'electronics',
    nameAr: 'كمبيوتر ألعاب',
    nameEn: 'Gaming PC',
    descAr: 'كمبيوتر مكتبي متكامل بشاشة مضيئة وكيس RGB يظهر على المكتب!',
    descEn: 'Full desktop PC with glowing monitor & RGB tower on the desk!',
    cost: 150,
    consumable: false,
    swatch: '#0f172a',
    accent: '#06b6d4',
    emoji: '🖥️',
  },
  {
    id: 'tablet',
    category: 'electronics',
    nameAr: 'تابلت تعليمي',
    nameEn: 'Smart Tablet',
    descAr: 'جهاز لوحي للرسم والقصص والألعاب التعليمية',
    descEn: 'Tablet for drawing, stories, and learning games',
    cost: 65,
    consumable: false,
    swatch: '#334155',
    accent: '#38bdf8',
    emoji: '📱',
  },
  {
    id: 'headphones',
    category: 'electronics',
    nameAr: 'سماعات ألعاب',
    nameEn: 'Pro Headphones',
    descAr: 'سماعات رأس مريحة بصوت نقي للعب والموسيقى',
    descEn: 'Comfy gaming headphones with crisp sound',
    cost: 45,
    consumable: false,
    swatch: '#1e293b',
    accent: '#f59e0b',
    emoji: '🎧',
  },

  // Food & Groceries (consumable!)
  {
    id: 'pizza',
    category: 'food',
    nameAr: 'بيتزا طازجة',
    nameEn: 'Fresh Pizza',
    descAr: 'بيتزا ساخنة بالجبن والزيتون — تظهر على طاولة البيت!',
    descEn: 'Hot cheesy pizza — appears on the home table!',
    cost: 18,
    consumable: true,
    swatch: '#f59e0b',
    accent: '#dc2626',
    emoji: '🍕',
  },
  {
    id: 'burger',
    category: 'food',
    nameAr: 'وجبة برجر عائلية',
    nameEn: 'Family Burger Meal',
    descAr: 'برجر لذيذ مع بطاطس مقرمشة لزين وياسر',
    descEn: 'Tasty burger meal with crispy fries for Zain & Yasser',
    cost: 22,
    consumable: true,
    swatch: '#b45309',
    accent: '#22c55e',
    emoji: '🍔',
  },
  {
    id: 'fruits',
    category: 'food',
    nameAr: 'سلة فواكه طازجة',
    nameEn: 'Fresh Fruit Basket',
    descAr: 'تفاح وبرتقال وموز طازج من قسم الخضار',
    descEn: 'Fresh apples, oranges, and bananas',
    cost: 15,
    consumable: true,
    swatch: '#16a34a',
    accent: '#f97316',
    emoji: '🧺',
  },
  {
    id: 'juice',
    category: 'food',
    nameAr: 'عصير برتقال طبيعي',
    nameEn: 'Orange Juice',
    descAr: 'عبوة عصير باردة ومنعشة بعد الترتيب',
    descEn: 'Chilled refreshing juice after chores',
    cost: 12,
    consumable: true,
    swatch: '#fb923c',
    accent: '#fef08a',
    emoji: '🧃',
  },
  {
    id: 'cake',
    category: 'food',
    nameAr: 'كيكة شوكولاتة',
    nameEn: 'Chocolate Cake',
    descAr: 'كيكة احتفالية لذيذة لمكافأة الأخوين',
    descEn: 'Celebration chocolate cake for the brothers',
    cost: 28,
    consumable: true,
    swatch: '#78350f',
    accent: '#f472b6',
    emoji: '🎂',
  },
  {
    id: 'milk_eggs',
    category: 'food',
    nameAr: 'حليب وبيض طازج',
    nameEn: 'Milk & Eggs',
    descAr: 'أساسيات فطور الصباح للبيت',
    descEn: 'Fresh morning breakfast essentials',
    cost: 10,
    consumable: true,
    swatch: '#f8fafc',
    accent: '#60a5fa',
    emoji: '🥛',
  },
  {
    id: 'ice_cream',
    category: 'food',
    nameAr: 'آيس كريم',
    nameEn: 'Ice Cream Tub',
    descAr: 'مثلجات باردة بنكهة الفانيلا والفراولة',
    descEn: 'Vanilla and strawberry ice cream treat',
    cost: 16,
    consumable: true,
    swatch: '#fce7f3',
    accent: '#ec4899',
    emoji: '🍨',
  },

  // Other Neighborhood Essentials & Fun
  {
    id: 'soccer_ball',
    category: 'other',
    nameAr: 'كرة قدم احترافية',
    nameEn: 'Soccer Ball',
    descAr: 'كرة للعب في الحديقة العامة — تظهر داخل البيت!',
    descEn: 'Match ball for the public park — shown in 3D at home!',
    cost: 30,
    consumable: false,
    swatch: '#f8fafc',
    accent: '#18181b',
    emoji: '⚽',
  },
  {
    id: 'bicycle',
    category: 'other',
    nameAr: 'دراجة هوائية',
    nameEn: 'Neighborhood Bike',
    descAr: 'دراجة سريعة للتجول في بلوك الحديقة والمدرسة',
    descEn: 'Fast bike for riding between the park and school',
    cost: 85,
    consumable: false,
    swatch: '#0ea5e9',
    accent: '#facc15',
    emoji: '🚲',
  },
  {
    id: 'books_pack',
    category: 'other',
    nameAr: 'مجموعة قصص ودفاتر',
    nameEn: 'Books & Stationery',
    descAr: 'كتب وقصص ومستلزمات مدرسة الحي',
    descEn: 'Stories and supplies for the neighborhood school',
    cost: 25,
    consumable: false,
    swatch: '#a855f7',
    accent: '#fde047',
    emoji: '📚',
  },
  {
    id: 'plant_pack',
    category: 'other',
    nameAr: 'شتلات وزهور منزلية',
    nameEn: 'Balcony Flowers',
    descAr: 'زهور ملونة لتزيين البيت والشرفة',
    descEn: 'Colorful flowers to brighten up the house',
    cost: 20,
    consumable: false,
    swatch: '#22c55e',
    accent: '#fb7185',
    emoji: '🪴',
  },
];

export function getSupermarketItem(id: SupermarketItemId): SupermarketItemDef | undefined {
  return SUPERMARKET_CATALOG.find((item) => item.id === id);
}

export const FOOD_ITEM_IDS: SupermarketItemId[] = SUPERMARKET_CATALOG.filter(
  (item) => item.consumable,
).map((item) => item.id);
