import { useState } from 'react';
import {
  Bell,
  Check,
  Crown,
  Flag,
  Glasses,
  Heart,
  Magnet,
  Shield,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Trophy,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import type { Brother } from '../game/levels';
import { HAT_CATALOG, OUTFIT_CATALOG, getOutfitColors, type HatId, type OutfitId } from '../game/wardrobe';
import {
  BUNTING_COST,
  CAPE_COST,
  CAT_BELL_COST,
  CAT_BOW_COST,
  GLASSES_COST,
  RAINBOW_DASH_COST,
  REACH_COSTS,
  ROYAL_RUG_COST,
  SPEED_COSTS,
  TROPHY_COST,
  VACUUM_COST,
  useGameStore,
} from '../game/store';
import { t } from '../game/i18n';
import { sound } from '../game/audio';
import { CoinIcon } from './Icons';

type ShopTab = 'zain' | 'yasser' | 'tools' | 'decor';

export default function ShopModal() {
  const shopOpen = useGameStore((s) => s.shopOpen);
  const lang = useGameStore((s) => s.lang);
  const setShopOpen = useGameStore((s) => s.setShopOpen);
  const setSupermarketOpen = useGameStore((s) => s.setSupermarketOpen);
  const upgrades = useGameStore((s) => s.upgrades);
  const money = useGameStore((s) => s.money);
  const bonusCoins = useGameStore((s) => s.bonusCoins);
  const spentCoins = useGameStore((s) => s.spentCoins);
  const buySpeedUpgrade = useGameStore((s) => s.buySpeedUpgrade);
  const buyReachUpgrade = useGameStore((s) => s.buyReachUpgrade);
  const buyVacuumTool = useGameStore((s) => s.buyVacuumTool);
  const buyZainCape = useGameStore((s) => s.buyZainCape);
  const buyYasserGlasses = useGameStore((s) => s.buyYasserGlasses);
  const buyCatBowTie = useGameStore((s) => s.buyCatBowTie);
  const buyCatBell = useGameStore((s) => s.buyCatBell);
  const buyRainbowDash = useGameStore((s) => s.buyRainbowDash);
  const buyTrophyShelf = useGameStore((s) => s.buyTrophyShelf);
  const buyPartyBunting = useGameStore((s) => s.buyPartyBunting);
  const buyRoyalRug = useGameStore((s) => s.buyRoyalRug);
  const buyBrotherHat = useGameStore((s) => s.buyBrotherHat);
  const equipBrotherHat = useGameStore((s) => s.equipBrotherHat);
  const buyBrotherOutfit = useGameStore((s) => s.buyBrotherOutfit);
  const equipBrotherOutfit = useGameStore((s) => s.equipBrotherOutfit);
  const pushToast = useGameStore((s) => s.pushToast);
  const [tab, setTab] = useState<ShopTab>('zain');

  if (!shopOpen) return null;

  const isEn = lang === 'en';
  const coins = Math.max(0, money.zain + money.yasser + bonusCoins - spentCoins);
  const speedCost = upgrades.speedLevel < 3 ? SPEED_COSTS[upgrades.speedLevel] : null;
  const reachCost = upgrades.reachLevel < 3 ? REACH_COSTS[upgrades.reachLevel] : null;

  const handleBuy = (fn: () => boolean, label: string) => {
    if (fn()) {
      sound.playPurchase();
      pushToast(isEn ? `✨ Bought ${label}!` : `✨ تم شراء ${label}!`, 'gold');
    } else {
      sound.playWrongItem();
    }
  };

  const handleHatAction = (brother: Brother, hatId: HatId, cost: number, label: string) => {
    const owned = upgrades.ownedHats[brother].includes(hatId);
    if (owned) {
      equipBrotherHat(brother, hatId);
      sound.playClick();
      return;
    }
    if (coins < cost) {
      sound.playWrongItem();
      return;
    }
    if (buyBrotherHat(brother, hatId)) {
      sound.playPurchase();
      pushToast(isEn ? `🎩 ${label} equipped!` : `🎩 تم شراء وارتداء ${label}!`, brother);
    }
  };

  const handleOutfitAction = (brother: Brother, outfitId: OutfitId, cost: number, label: string) => {
    const owned = upgrades.ownedOutfits[brother].includes(outfitId);
    if (owned) {
      equipBrotherOutfit(brother, outfitId);
      sound.playClick();
      return;
    }
    if (coins < cost) {
      sound.playWrongItem();
      return;
    }
    if (buyBrotherOutfit(brother, outfitId)) {
      sound.playPurchase();
      pushToast(isEn ? `👕 ${label} equipped!` : `👕 تم شراء وارتداء ${label}!`, brother);
    }
  };

  const renderBuyButton = (
    owned: boolean,
    cost: number | null,
    onClick: () => void,
    label = t(lang, 'owned'),
  ) => (
    <button
      disabled={owned || cost === null || coins < cost}
      onClick={onClick}
      className={`rounded-xl py-2 text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer ${
        owned || cost === null
          ? 'bg-emerald-100 text-emerald-800 cursor-default'
          : coins >= cost
            ? 'btn-amber'
            : 'bg-stone-200 text-stone-500 cursor-not-allowed'
      }`}
    >
      {owned || cost === null ? (
        label
      ) : (
        <>
          <CoinIcon className="w-4 h-4" />
          <span className="tabular-nums">{cost}</span>
        </>
      )}
    </button>
  );

  const renderBrotherWardrobe = (brother: Brother) => {
    const isZain = brother === 'zain';
    const bName = isZain ? t(lang, 'zain') : t(lang, 'yasser');
    const accentBg = isZain ? 'bg-blue-50 border-blue-200 text-blue-950' : 'bg-red-50 border-red-200 text-red-950';
    const equippedBg = isZain ? 'bg-blue-600 text-white' : 'bg-red-600 text-white';
    const ownedHats = upgrades.ownedHats[brother];
    const eqHat = upgrades.equippedHat[brother];
    const ownedOutfits = upgrades.ownedOutfits[brother];
    const eqOutfit = upgrades.equippedOutfit[brother];

    return (
      <div className="space-y-4">
        {/* Outfits / Clothes */}
        <div>
          <div className="flex items-center gap-1.5 text-sm font-black text-stone-800 mb-2">
            <Shirt className={`w-4 h-4 ${isZain ? 'text-blue-600' : 'text-red-600'}`} />
            <span>{isEn ? `${bName}'s Clothes` : `ملابس ${bName}`}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {OUTFIT_CATALOG.map((outfit) => {
              const colors = getOutfitColors(brother, outfit.id);
              const owned = ownedOutfits.includes(outfit.id);
              const equipped = eqOutfit === outfit.id;
              const title = isEn ? outfit.nameEn : outfit.nameAr;
              return (
                <div
                  key={outfit.id}
                  className={`rounded-2xl border-2 p-2.5 flex flex-col justify-between gap-2 ${
                    equipped ? `${accentBg} ring-2 ring-amber-400` : 'bg-amber-50/80 border-amber-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span
                        className="w-6 h-6 rounded-lg border-2 border-black/15 shrink-0"
                        style={{ backgroundColor: colors.shirtHex }}
                      />
                      <span
                        className="w-3.5 h-6 rounded-md border border-black/15 shrink-0"
                        style={{ backgroundColor: colors.trimHex }}
                      />
                      <span
                        className="w-3.5 h-6 rounded-md border border-black/15 shrink-0"
                        style={{ backgroundColor: colors.pantsHex }}
                      />
                    </div>
                    <div className="font-black text-xs text-stone-900 leading-tight">{title}</div>
                  </div>
                  <button
                    disabled={!owned && coins < outfit.cost}
                    onClick={() => handleOutfitAction(brother, outfit.id, outfit.cost, title)}
                    className={`rounded-xl py-1.5 text-xs font-black flex items-center justify-center gap-1 cursor-pointer ${
                      equipped
                        ? equippedBg
                        : owned
                          ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                          : coins >= outfit.cost
                            ? 'btn-amber'
                            : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Worn' : 'مرتدى'}</span>
                      </>
                    ) : owned ? (
                      <span>{isEn ? 'Wear' : 'ارتداء'}</span>
                    ) : (
                      <>
                        <CoinIcon className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{outfit.cost}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hats */}
        <div>
          <div className="flex items-center gap-1.5 text-sm font-black text-stone-800 mb-2">
            <Crown className="w-4 h-4 text-amber-500" />
            <span>{isEn ? `${bName}'s Hats` : `قبعات ${bName}`}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {HAT_CATALOG.map((hat) => {
              const owned = ownedHats.includes(hat.id);
              const equipped = eqHat === hat.id;
              const title = isEn ? hat.nameEn : hat.nameAr;
              return (
                <div
                  key={hat.id}
                  className={`rounded-2xl border-2 p-2.5 flex flex-col justify-between gap-2 ${
                    equipped ? `${accentBg} ring-2 ring-amber-400` : 'bg-amber-50/80 border-amber-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="w-6 h-6 rounded-full border-2 border-black/15 shrink-0"
                        style={{ backgroundColor: hat.swatch }}
                      />
                      <span className="font-black text-xs text-stone-900 leading-tight">{title}</span>
                    </div>
                  </div>
                  <button
                    disabled={!owned && coins < hat.cost}
                    onClick={() => handleHatAction(brother, hat.id, hat.cost, title)}
                    className={`rounded-xl py-1.5 text-xs font-black flex items-center justify-center gap-1 cursor-pointer ${
                      equipped
                        ? equippedBg
                        : owned
                          ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                          : coins >= hat.cost
                            ? 'btn-amber'
                            : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Worn' : 'مرتدى'}</span>
                      </>
                    ) : owned ? (
                      <span>{isEn ? 'Wear' : 'ارتداء'}</span>
                    ) : (
                      <>
                        <CoinIcon className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{hat.cost}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Signature Accessory */}
        {isZain ? (
          <div className="rounded-2xl bg-blue-50 border-2 border-blue-200 p-3 flex items-center justify-between gap-3">
            <div>
              <div className="font-black text-blue-950 text-sm flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-blue-600" />
                {isEn ? "Zain's Hero Cape" : 'وشاح البطل لزين'}
              </div>
              <p className="text-xs text-blue-900/75 mt-0.5">
                {isEn ? 'Royal blue cape with golden trim' : 'وشاح أزرق بحافة ذهبية في 3D'}
              </p>
            </div>
            <div className="w-24 shrink-0">
              {renderBuyButton(upgrades.zainCape, CAPE_COST, () =>
                handleBuy(buyZainCape, isEn ? "Zain's Hero Cape" : 'وشاح البطل لزين'),
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-red-50 border-2 border-red-200 p-3 flex items-center justify-between gap-3">
            <div>
              <div className="font-black text-red-950 text-sm flex items-center gap-1.5">
                <Glasses className="w-4 h-4 text-sky-600" />
                {isEn ? "Yasser's Cool Shades" : 'نظارات ياسر'}
              </div>
              <p className="text-xs text-red-900/75 mt-0.5">
                {isEn ? 'Stylish sunglasses in 3D' : 'نظارات شمسية عصرية في 3D'}
              </p>
            </div>
            <div className="w-24 shrink-0">
              {renderBuyButton(upgrades.yasserGlasses, GLASSES_COST, () =>
                handleBuy(buyYasserGlasses, isEn ? "Yasser's Cool Shades" : 'نظارات ياسر'),
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-3 sm:p-4">
      <div className="storybook-card-cream animate-modal-pop rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6">
        <div className="flex items-center justify-between border-b-2 border-amber-200 pb-3 mb-3">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-amber-600" />
            <h2 className="text-xl sm:text-2xl font-black text-stone-900">
              {isEn ? 'Clothes, Hats & Shop' : 'متجر الملابس والقبعات'}
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="flex items-center gap-1.5 bg-amber-100 border-2 border-amber-400 rounded-xl px-3 py-1 font-black text-amber-900 tabular-nums">
              <CoinIcon className="w-5 h-5" />
              {coins}
            </span>
            <button
              onClick={() => {
                sound.playClick();
                setSupermarketOpen(true);
              }}
              className="rounded-xl px-2.5 py-1.5 bg-red-500 hover:bg-red-600 text-white text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t(lang, 'supermarket')}</span>
            </button>
            <button
              onClick={() => {
                sound.playClick();
                setShopOpen(false);
              }}
              className="rounded-xl p-1.5 bg-stone-200 hover:bg-stone-300 text-stone-800 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-4 gap-1.5 bg-amber-100/90 p-1 rounded-2xl mb-4">
          {([
            ['zain', t(lang, 'zain')],
            ['yasser', t(lang, 'yasser')],
            ['tools', t(lang, 'shopTabTools')],
            ['decor', isEn ? 'Home & Cat' : 'البيت ومشمش'],
          ] as Array<[ShopTab, string]>).map(([id, text]) => (
            <button
              key={id}
              onClick={() => {
                sound.playClick();
                setTab(id);
              }}
              className={`rounded-xl py-1.5 text-xs sm:text-sm font-black cursor-pointer transition-colors ${
                tab === id
                  ? id === 'zain'
                    ? 'bg-blue-500 text-white'
                    : id === 'yasser'
                      ? 'bg-red-500 text-white'
                      : 'bg-amber-400 text-amber-950'
                  : 'text-stone-700 hover:bg-amber-200/70'
              }`}
            >
              {text}
            </button>
          ))}
        </div>

        {tab === 'zain' && renderBrotherWardrobe('zain')}
        {tab === 'yasser' && renderBrotherWardrobe('yasser')}

        {tab === 'tools' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-amber-50 border-2 border-amber-200 p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-black text-stone-900 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-600" />
                    {isEn ? 'Speed Sneakers' : 'حذاء السرعة'}
                  </span>
                  <span className="text-xs font-bold text-amber-700 tabular-nums">
                    {upgrades.speedLevel}/3
                  </span>
                </div>
                <p className="text-xs text-stone-600 mt-1">
                  {isEn ? 'Makes both brothers walk faster' : 'يزيد سرعة حركة الأخوين معًا'}
                </p>
              </div>
              {renderBuyButton(
                speedCost === null,
                speedCost,
                () => handleBuy(buySpeedUpgrade, isEn ? 'Speed Sneakers' : 'حذاء السرعة'),
                t(lang, 'doneLabel'),
              )}
            </div>

            <div className="rounded-2xl bg-amber-50 border-2 border-amber-200 p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-black text-stone-900 flex items-center gap-1.5">
                    <Magnet className="w-4 h-4 text-sky-600" />
                    {isEn ? 'Grab Reach' : 'مدى الالتقاط'}
                  </span>
                  <span className="text-xs font-bold text-sky-700 tabular-nums">
                    {upgrades.reachLevel}/3
                  </span>
                </div>
                <p className="text-xs text-stone-600 mt-1">
                  {isEn ? 'Pick up items from farther away' : 'التقاط الأغراض من مسافة أبعد'}
                </p>
              </div>
              {renderBuyButton(
                reachCost === null,
                reachCost,
                () => handleBuy(buyReachUpgrade, isEn ? 'Grab Reach' : 'مدى الالتقاط'),
                t(lang, 'doneLabel'),
              )}
            </div>

            <div className="sm:col-span-2 rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="font-black text-emerald-950 flex items-center gap-1.5">
                  <Wind className="w-4 h-4 text-emerald-600" />
                  {isEn ? 'Smart Vacuum' : 'المكنسة الذكية'}
                </div>
                <p className="text-xs text-emerald-900/75 mt-1">
                  {isEn
                    ? 'Auto-cleans spills and paw prints when walking over them!'
                    : 'تنظيف تلقائي وفوري للبقع والغبار عند المرور فوقها!'}
                </p>
              </div>
              <div className="w-28 shrink-0">
                {renderBuyButton(upgrades.vacuumTool, VACUUM_COST, () =>
                  handleBuy(buyVacuumTool, isEn ? 'Smart Vacuum' : 'المكنسة الذكية'),
                )}
              </div>
            </div>

            <div className="sm:col-span-2 rounded-2xl bg-fuchsia-50 border-2 border-fuchsia-200 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="font-black text-fuchsia-950 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-fuchsia-600" />
                  {isEn ? 'Rainbow Dash Trail' : 'أثر الاندفاع الملون'}
                </div>
                <p className="text-xs text-fuchsia-900/75 mt-1">
                  {isEn
                    ? 'Leaves sparkling rainbow particles whenever you dash!'
                    : 'يترك أثرًا ملونًا متألقًا خلف الأخوين عند الاندفاع!'}
                </p>
              </div>
              <div className="w-28 shrink-0">
                {renderBuyButton(upgrades.rainbowDash, RAINBOW_DASH_COST, () =>
                  handleBuy(buyRainbowDash, isEn ? 'Rainbow Dash Trail' : 'أثر الاندفاع الملون'),
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'decor' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-rose-50 border-2 border-rose-200 p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <div className="font-black text-rose-950 flex items-center gap-1.5">
                  <Heart className="w-4 h-4 text-rose-500" />
                  {isEn ? "Mishmish's Bow-Tie" : 'ربطة عنق مشمش'}
                </div>
                <p className="text-xs text-rose-900/75 mt-1">
                  {isEn ? 'Cute red bow-tie for the cat!' : 'ربطة عنق حمراء لطيفة للقط مشمش!'}
                </p>
              </div>
              {renderBuyButton(upgrades.catBowTie, CAT_BOW_COST, () =>
                handleBuy(buyCatBowTie, isEn ? "Mishmish's Bow-Tie" : 'ربطة عنق مشمش'),
              )}
            </div>

            <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <div className="font-black text-amber-950 flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-amber-600" />
                  {isEn ? "Mishmish's Bell Collar" : 'طوق الجرس لمشمش'}
                </div>
                <p className="text-xs text-amber-900/75 mt-1">
                  {isEn ? 'Shiny golden bell collar!' : 'طوق أحمر بجرس ذهبي لامع!'}
                </p>
              </div>
              {renderBuyButton(upgrades.catBell, CAT_BELL_COST, () =>
                handleBuy(buyCatBell, isEn ? "Mishmish's Bell Collar" : 'طوق الجرس لمشمش'),
              )}
            </div>

            <div className="rounded-2xl bg-amber-50 border-2 border-amber-200 p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <div className="font-black text-stone-900 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-600" />
                  {isEn ? 'Golden House Cup' : 'كأس البيت الذهبي'}
                </div>
                <p className="text-xs text-stone-600 mt-1">
                  {isEn ? 'Displayed gleaming inside all 10 rooms!' : 'يظهر لامعًا داخل كل غرف المنزل الـ 10!'}
                </p>
              </div>
              {renderBuyButton(upgrades.trophyShelf, TROPHY_COST, () =>
                handleBuy(buyTrophyShelf, isEn ? 'Golden House Cup' : 'كأس البيت الذهبي'),
              )}
            </div>

            <div className="rounded-2xl bg-purple-50 border-2 border-purple-200 p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <div className="font-black text-purple-950 flex items-center gap-1.5">
                  <Flag className="w-4 h-4 text-purple-600" />
                  {isEn ? 'Party Bunting' : 'أعلام الزينة الاحتفالية'}
                </div>
                <p className="text-xs text-purple-900/75 mt-1">
                  {isEn ? 'Colorful flags across every room!' : 'زينة ملونة تملأ الجدران والحديقة!'}
                </p>
              </div>
              {renderBuyButton(upgrades.partyBunting, BUNTING_COST, () =>
                handleBuy(buyPartyBunting, isEn ? 'Party Bunting' : 'أعلام الزينة الاحتفالية'),
              )}
            </div>

            <div className="sm:col-span-2 rounded-2xl bg-rose-50 border-2 border-rose-300 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="font-black text-rose-950 flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-600" />
                  {isEn ? 'Royal Rug Theme' : 'سجادة القصر الملكية'}
                </div>
                <p className="text-xs text-rose-900/75 mt-1">
                  {isEn
                    ? 'Adds a plush gold-trimmed centerpiece rug across the home!'
                    : 'تضيف سجادة ملكية فاخرة بحواف ذهبية في وسط الغرف!'}
                </p>
              </div>
              <div className="w-28 shrink-0">
                {renderBuyButton(upgrades.royalRug, ROYAL_RUG_COST, () =>
                  handleBuy(buyRoyalRug, isEn ? 'Royal Rug Theme' : 'سجادة القصر الملكية'),
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
