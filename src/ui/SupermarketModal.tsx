import { useState } from 'react';
import {
  Check,
  Gamepad2,
  MapPin,
  Package,
  ShoppingCart,
  Utensils,
  X,
} from 'lucide-react';
import {
  SUPERMARKET_CATALOG,
  type SupermarketCategory,
  type SupermarketItemId,
} from '../game/supermarket';
import { t } from '../game/i18n';
import { useGameStore } from '../game/store';
import { sound } from '../game/audio';
import { CoinIcon } from './Icons';

export default function SupermarketModal() {
  const supermarketOpen = useGameStore((s) => s.supermarketOpen);
  const setSupermarketOpen = useGameStore((s) => s.setSupermarketOpen);
  const setNeighborhoodOpen = useGameStore((s) => s.setNeighborhoodOpen);
  const lang = useGameStore((s) => s.lang);
  const money = useGameStore((s) => s.money);
  const bonusCoins = useGameStore((s) => s.bonusCoins);
  const spentCoins = useGameStore((s) => s.spentCoins);
  const ownedItems = useGameStore((s) => s.upgrades.ownedSupermarketItems);
  const pantryCounts = useGameStore((s) => s.upgrades.pantryCounts);
  const buySupermarketItem = useGameStore((s) => s.buySupermarketItem);
  const consumePantryItem = useGameStore((s) => s.consumePantryItem);
  const pushToast = useGameStore((s) => s.pushToast);

  const [tab, setTab] = useState<SupermarketCategory>('electronics');

  if (!supermarketOpen) return null;

  const isEn = lang === 'en';
  const coins = Math.max(0, money.zain + money.yasser + bonusCoins - spentCoins);
  const items = SUPERMARKET_CATALOG.filter((i) => i.category === tab);

  const handleBuy = (id: SupermarketItemId, cost: number, label: string, consumable: boolean) => {
    if (coins < cost) {
      sound.playWrongItem();
      return;
    }
    if (buySupermarketItem(id)) {
      sound.playPurchase();
      pushToast(
        isEn
          ? `🛒 Bought ${label}!`
          : consumable
            ? `🛒 تم شراء ${label} ووضعه في البيت!`
            : `🎉 تم شراء ${label}!`,
        'gold',
      );
    }
  };

  const handleConsume = (id: SupermarketItemId, label: string) => {
    if (consumePantryItem(id)) {
      sound.playPurchase();
      pushToast(
        isEn ? `😋 Enjoyed ${label}! (+2 coins)` : `😋 بالعافية! تناولتم ${label} (+2 عملة)`,
        'gold',
      );
    }
  };

  const tabs: Array<{ id: SupermarketCategory; label: string; icon: typeof Gamepad2 }> = [
    { id: 'electronics', label: t(lang, 'tabElectronics'), icon: Gamepad2 },
    { id: 'food', label: t(lang, 'tabFood'), icon: Utensils },
    { id: 'other', label: t(lang, 'tabOther'), icon: Package },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-3 sm:p-4"
      onClick={() => setSupermarketOpen(false)}
    >
      <div
        className="storybook-card-cream animate-modal-pop rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-amber-200 pb-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-red-500 border-2 border-red-700 flex items-center justify-center text-white shrink-0">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-stone-900 leading-tight">
                {isEn ? 'Neighborhood Supermarket' : 'سوبرماركت الحي'}
              </h2>
              <p className="text-xs font-bold text-stone-600">
                {isEn
                  ? 'Buy PS5, Gaming PC, food & groceries with your earned coins'
                  : 'اشترِ بلاي ستيشن 5 وكمبيوتر وأكل ومستلزمات بالعملات المكتسبة'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="flex items-center gap-1.5 bg-amber-100 border-2 border-amber-400 rounded-xl px-3 py-1 font-black text-amber-900 tabular-nums">
              <CoinIcon className="w-5 h-5" />
              {coins}
            </span>
            <button
              onClick={() => {
                sound.playClick();
                setNeighborhoodOpen(true);
              }}
              className="btn-secondary rounded-xl px-2.5 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <MapPin className="w-4 h-4 text-emerald-300" />
              <span className="hidden sm:inline">{t(lang, 'viewNeighborhood')}</span>
            </button>
            <button
              onClick={() => {
                sound.playClick();
                setSupermarketOpen(false);
              }}
              className="rounded-xl p-1.5 bg-stone-200 hover:bg-stone-300 text-stone-800 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-3 gap-1.5 bg-amber-100/90 p-1 rounded-2xl mb-4">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                sound.playClick();
                setTab(id);
              }}
              className={`rounded-xl py-2 text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                tab === id
                  ? id === 'electronics'
                    ? 'bg-blue-600 text-white'
                    : id === 'food'
                      ? 'bg-red-500 text-white'
                      : 'bg-emerald-600 text-white'
                  : 'text-stone-700 hover:bg-amber-200/70'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((item) => {
            const title = isEn ? item.nameEn : item.nameAr;
            const desc = isEn ? item.descEn : item.descAr;
            const isOwned = !item.consumable && ownedItems.includes(item.id);
            const qty = item.consumable ? Math.max(0, Number(pantryCounts[item.id] ?? 0)) : 0;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-2.5 ${
                  isOwned
                    ? 'bg-emerald-50 border-emerald-300'
                    : 'bg-amber-50/90 border-amber-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 rounded-2xl border-2 border-black/10 flex items-center justify-center text-2xl shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${item.swatch}, ${item.accent})`,
                    }}
                    aria-hidden="true"
                  >
                    <span>{item.emoji}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-stone-900 text-sm leading-tight truncate">
                        {title}
                      </span>
                      {qty > 0 && (
                        <span className="text-xs font-black text-emerald-700 tabular-nums shrink-0">
                          ×{qty}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-600 mt-1 leading-snug">{desc}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    disabled={isOwned || coins < item.cost}
                    onClick={() => handleBuy(item.id, item.cost, title, item.consumable)}
                    className={`flex-1 rounded-xl py-2 text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                      isOwned
                        ? 'bg-emerald-100 text-emerald-800 cursor-default'
                        : coins >= item.cost
                          ? 'btn-amber'
                          : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    {isOwned ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>{t(lang, 'owned')}</span>
                      </>
                    ) : (
                      <>
                        <CoinIcon className="w-4 h-4" />
                        <span className="tabular-nums">{item.cost}</span>
                      </>
                    )}
                  </button>

                  {item.consumable && qty > 0 && (
                    <button
                      onClick={() => handleConsume(item.id, title)}
                      className="rounded-xl px-3 py-2 text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer whitespace-nowrap"
                    >
                      {isEn ? 'Eat' : 'تناول'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
