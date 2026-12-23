import { useState } from 'react';
import {
  ArrowLeftRight,
  BedDouble,
  Check,
  Gamepad2,
  Paintbrush,
  Sparkles,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import {
  BEDROOM_ADDONS,
  BEDROOM_BEDDINGS,
  BEDROOM_RUGS,
  BEDROOM_WALLS,
  PLAYROOM_ADDONS,
  PLAYROOM_BEANBAGS,
  PLAYROOM_MATS,
  PLAYROOM_WALLS,
  type AddonOption,
  type CustomizableRoomId,
  type SwatchOption,
} from '../game/roomCustomization';
import { t } from '../game/i18n';
import { useGameStore } from '../game/store';
import { sound } from '../game/audio';
import { CoinIcon } from './Icons';

type SubTab = 'style' | 'furniture';

export default function RoomCustomizerModal() {
  const customizerOpen = useGameStore((s) => s.customizerOpen);
  const setCustomizerOpen = useGameStore((s) => s.setCustomizerOpen);
  const levelIndex = useGameStore((s) => s.levelIndex);
  const lang = useGameStore((s) => s.lang);
  const lightingMode = useGameStore((s) => s.lightingMode);
  const toggleLighting = useGameStore((s) => s.toggleLighting);
  const money = useGameStore((s) => s.money);
  const bonusCoins = useGameStore((s) => s.bonusCoins);
  const spentCoins = useGameStore((s) => s.spentCoins);
  const pushToast = useGameStore((s) => s.pushToast);

  const roomCustom = useGameStore((s) => s.upgrades.roomCustom);
  const setBedroomWall = useGameStore((s) => s.setBedroomWall);
  const setBedroomBedding = useGameStore((s) => s.setBedroomBedding);
  const setBedroomRug = useGameStore((s) => s.setBedroomRug);
  const toggleBedroomDeskFlip = useGameStore((s) => s.toggleBedroomDeskFlip);
  const toggleBedroomAddon = useGameStore((s) => s.toggleBedroomAddon);

  const setPlayroomWall = useGameStore((s) => s.setPlayroomWall);
  const setPlayroomMat = useGameStore((s) => s.setPlayroomMat);
  const setPlayroomBeanbag = useGameStore((s) => s.setPlayroomBeanbag);
  const togglePlayroomShelfSwap = useGameStore((s) => s.togglePlayroomShelfSwap);
  const togglePlayroomAddon = useGameStore((s) => s.togglePlayroomAddon);

  const [tab, setTab] = useState<SubTab>('style');

  if (!customizerOpen) return null;

  const isAr = lang === 'ar';
  const activeRoom: CustomizableRoomId = levelIndex === 8 ? 'playroom' : 'bedroom';
  const coins = Math.max(0, money.zain + money.yasser + bonusCoins - spentCoins);

  const handleSwatch = <T extends string>(
    option: SwatchOption<T>,
    owned: T[],
    active: T,
    applyFn: (id: T) => boolean,
  ) => {
    sound.unlock();
    if (active === option.id) {
      sound.playClick();
      return;
    }
    const alreadyOwned = owned.includes(option.id);
    const ok = applyFn(option.id);
    if (ok) {
      if (alreadyOwned) {
        sound.playClick();
      } else {
        sound.playPurchase();
        pushToast(
          isAr ? `تم شراء ${option.nameAr}` : `Unlocked ${option.nameEn}`,
          'gold',
        );
      }
    } else {
      sound.playWrongItem();
      pushToast(
        isAr ? `تحتاج ${option.cost} عملة` : `Need ${option.cost} coins`,
        'warn',
      );
    }
  };

  const handleAddon = <T extends string>(
    addon: AddonOption<T>,
    owned: T[],
    active: T[],
    toggleFn: (id: T) => boolean,
  ) => {
    sound.unlock();
    const alreadyOwned = owned.includes(addon.id);
    const wasActive = active.includes(addon.id);
    const ok = toggleFn(addon.id);
    if (ok) {
      if (!alreadyOwned) {
        sound.playPurchase();
        pushToast(
          isAr ? `تمت إضافة ${addon.nameAr}` : `Added ${addon.nameEn}`,
          'gold',
        );
      } else {
        sound.playClick();
        if (!wasActive) {
          pushToast(isAr ? `تم إظهار ${addon.nameAr}` : `Placed ${addon.nameEn}`, 'gold');
        }
      }
    } else {
      sound.playWrongItem();
      pushToast(
        isAr ? `تحتاج ${addon.cost} عملة` : `Need ${addon.cost} coins`,
        'warn',
      );
    }
  };

  const renderSwatchRow = <T extends string>(
    title: string,
    items: SwatchOption<T>[],
    owned: T[],
    active: T,
    applyFn: (id: T) => boolean,
  ) => (
    <div className="flex flex-col gap-1.5 min-w-0">
      <div className="text-[11px] font-black text-amber-900/80 px-0.5">{title}</div>
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {items.map((opt) => {
          const isOwned = owned.includes(opt.id);
          const isActive = active === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => handleSwatch(opt, owned, active, applyFn)}
              className={`shrink-0 flex items-center gap-2 rounded-xl border-2 px-2.5 py-1.5 transition-all cursor-pointer ${
                isActive
                  ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-400/50 text-stone-900'
                  : 'bg-white border-amber-200/90 hover:border-amber-400 text-stone-800'
              }`}
            >
              <span
                className="relative w-6 h-6 rounded-lg border border-black/20 shrink-0 shadow-inner flex items-center justify-center overflow-hidden"
                style={{
                  background: opt.accent
                    ? `linear-gradient(135deg, ${opt.hex} 58%, ${opt.accent} 58%)`
                    : opt.hex,
                }}
              >
                {isActive && (
                  <Check className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />
                )}
              </span>
              <span className="flex flex-col items-start leading-tight">
                <span className="text-[11px] font-black whitespace-nowrap">
                  {isAr ? opt.nameAr : opt.nameEn}
                </span>
                {isActive ? (
                  <span className="text-[9px] font-extrabold text-emerald-700">
                    {isAr ? 'مُفعّل' : 'Active'}
                  </span>
                ) : isOwned || opt.cost === 0 ? (
                  <span className="text-[9px] font-bold text-stone-500">
                    {isAr ? 'متاح' : 'Owned'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-amber-700 tabular-nums">
                    <CoinIcon className="w-2.5 h-2.5" />
                    {opt.cost}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const bc = roomCustom.bedroom;
  const pc = roomCustom.playroom;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 pointer-events-none flex justify-center p-2 sm:p-3">
      {/* Bottom-docked drawer keeps the upper ~64% of the 3D room completely unobstructed */}
      <div className="pointer-events-auto storybook-card-cream animate-modal-pop rounded-3xl w-full max-w-5xl max-h-[42vh] sm:max-h-[38vh] flex flex-col overflow-hidden shadow-[0_-10px_40px_rgba(0,0,0,0.45)] border-2 border-amber-400/90">
        {/* Compact Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b-2 border-amber-200/80 bg-amber-50/95">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-400 border-2 border-amber-600 flex items-center justify-center text-amber-950 shrink-0">
              <Paintbrush className="w-4 h-4" />
            </div>
            <h2 className="text-sm sm:text-base font-black text-stone-900">
              {t(lang, 'customizerTitle')}
            </h2>

            {/* Room Switcher */}
            <div className="flex items-center gap-1 bg-amber-200/55 rounded-xl p-0.5 ms-1">
              <button
                onClick={() => {
                  sound.unlock();
                  sound.playRoomPreview();
                  setCustomizerOpen(true, 'bedroom');
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors ${
                  activeRoom === 'bedroom'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-stone-700 hover:bg-white/70'
                }`}
              >
                <BedDouble className="w-3.5 h-3.5" />
                <span>{isAr ? 'غرفة النوم' : 'Bedroom'}</span>
              </button>
              <button
                onClick={() => {
                  sound.unlock();
                  sound.playRoomPreview();
                  setCustomizerOpen(true, 'playroom');
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors ${
                  activeRoom === 'playroom'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-stone-700 hover:bg-white/70'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'غرفة الألعاب' : 'Playroom'}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Sub-tabs */}
            <div className="flex items-center gap-1 bg-white/80 border border-amber-200 rounded-xl p-0.5">
              <button
                onClick={() => {
                  sound.playClick();
                  setTab('style');
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer transition-colors ${
                  tab === 'style'
                    ? 'bg-amber-400 text-amber-950'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {activeRoom === 'bedroom'
                  ? isAr
                    ? 'الجدران والمفرش'
                    : 'Colors & Rug'
                  : isAr
                    ? 'الألوان والبساط'
                    : 'Colors & Mat'}
              </button>
              <button
                onClick={() => {
                  sound.playClick();
                  setTab('furniture');
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors ${
                  tab === 'furniture'
                    ? 'bg-amber-400 text-amber-950'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>
                  {activeRoom === 'bedroom'
                    ? isAr
                      ? 'الأثاث والديكور'
                      : 'Furniture & Decor'
                    : isAr
                      ? 'الأثاث والألعاب'
                      : 'Furniture & Toys'}
                </span>
              </button>
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl bg-amber-400/30 border border-amber-400 px-2.5 py-1 text-xs font-black text-amber-950 tabular-nums">
              <CoinIcon className="w-3.5 h-3.5" />
              {coins}
            </div>

            <button
              onClick={() => {
                sound.playClick();
                toggleLighting();
              }}
              className="w-8 h-8 rounded-xl bg-white hover:bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center cursor-pointer"
              title={lightingMode === 'day' ? t(lang, 'lightingSunset') : t(lang, 'lightingDay')}
            >
              {lightingMode === 'sunset' ? (
                <Sunset className="w-4 h-4 text-orange-600" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
            </button>

            <button
              onClick={() => {
                sound.playClick();
                setCustomizerOpen(false);
              }}
              className="w-8 h-8 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-800 flex items-center justify-center cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-3.5 py-2.5 flex-1">
          {activeRoom === 'bedroom' && tab === 'style' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {renderSwatchRow(
                isAr ? 'طلاء الجدران' : 'Wall Paint',
                BEDROOM_WALLS,
                bc.ownedWalls,
                bc.wall,
                setBedroomWall,
              )}
              {renderSwatchRow(
                isAr ? 'مفرش السرير' : 'Bedding',
                BEDROOM_BEDDINGS,
                bc.ownedBeddings,
                bc.bedding,
                setBedroomBedding,
              )}
              {renderSwatchRow(
                isAr ? 'السجادة' : 'Rug',
                BEDROOM_RUGS,
                bc.ownedRugs,
                bc.rug,
                setBedroomRug,
              )}
            </div>
          )}

          {activeRoom === 'playroom' && tab === 'style' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {renderSwatchRow(
                isAr ? 'طلاء الجدران' : 'Wall Paint',
                PLAYROOM_WALLS,
                pc.ownedWalls,
                pc.wall,
                setPlayroomWall,
              )}
              {renderSwatchRow(
                isAr ? 'بساط اللعب' : 'Playmat',
                PLAYROOM_MATS,
                pc.ownedMats,
                pc.mat,
                setPlayroomMat,
              )}
              {renderSwatchRow(
                isAr ? 'مقعد البين باج' : 'Beanbag',
                PLAYROOM_BEANBAGS,
                pc.ownedBeanbags,
                pc.beanbag,
                setPlayroomBeanbag,
              )}
            </div>
          )}

          {activeRoom === 'bedroom' && tab === 'furniture' && (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 bg-blue-50 border-2 border-blue-200 rounded-2xl px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <ArrowLeftRight className="w-4 h-4 text-blue-700 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-black text-blue-950 truncate">
                      {t(lang, 'arrangeLayout')}
                    </div>
                    <div className="text-[10px] font-bold text-blue-800/80 truncate">
                      {isAr
                        ? 'بدّل مكان مكتب الدراسة والكمبيوتر مع رف الكتب فوراً'
                        : 'Swap the study desk & PC side with the bookshelf'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    sound.unlock();
                    sound.playClick();
                    toggleBedroomDeskFlip();
                    pushToast(
                      isAr
                        ? bc.deskFlipped
                          ? 'تمت إعادة الترتيب الأصلي'
                          : 'تم تبديل أماكن المكتب والمكتبة!'
                        : bc.deskFlipped
                          ? 'Layout reset'
                          : 'Swapped desk & bookshelf!',
                      'zain',
                    );
                  }}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>
                    {bc.deskFlipped
                      ? isAr
                        ? 'الترتيب المعكوس'
                        : 'Flipped'
                      : isAr
                        ? 'بدّل الترتيب'
                        : 'Swap Sides'}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {BEDROOM_ADDONS.map((addon) => {
                  const isOwned = bc.ownedAddons.includes(addon.id);
                  const isActive = bc.activeAddons.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      onClick={() =>
                        handleAddon(addon, bc.ownedAddons, bc.activeAddons, toggleBedroomAddon)
                      }
                      className={`text-start rounded-2xl border-2 p-2.5 flex flex-col justify-between gap-2 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-400/40'
                          : isOwned
                            ? 'bg-white border-emerald-300 hover:border-emerald-500'
                            : 'bg-white border-amber-200 hover:border-amber-400'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-xl leading-none shrink-0">{addon.emoji}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-stone-900 leading-tight">
                            {isAr ? addon.nameAr : addon.nameEn}
                          </div>
                          <div className="text-[10px] font-semibold text-stone-600 leading-snug mt-0.5">
                            {isAr ? addon.descAr : addon.descEn}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-end">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-2 py-0.5 text-[10px] font-black">
                            <Check className="w-3 h-3" />
                            {isAr ? 'موضوع في الغرفة' : 'Placed'}
                          </span>
                        ) : isOwned ? (
                          <span className="rounded-lg bg-stone-200 text-stone-800 px-2 py-0.5 text-[10px] font-black">
                            {isAr ? 'إظهار' : 'Show'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400 text-amber-950 px-2.5 py-0.5 text-[10px] font-black tabular-nums">
                            <CoinIcon className="w-3 h-3" />
                            {addon.cost}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeRoom === 'playroom' && tab === 'furniture' && (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 bg-violet-50 border-2 border-violet-200 rounded-2xl px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <ArrowLeftRight className="w-4 h-4 text-violet-700 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-black text-violet-950 truncate">
                      {t(lang, 'arrangeLayout')}
                    </div>
                    <div className="text-[10px] font-bold text-violet-800/80 truncate">
                      {isAr
                        ? 'بدّل أماكن طاولة الرسم ورف الألعاب في غرفة الألعاب'
                        : 'Swap the craft table side with the toy shelf'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    sound.unlock();
                    sound.playClick();
                    togglePlayroomShelfSwap();
                    pushToast(
                      isAr
                        ? pc.toyShelfSwapped
                          ? 'تمت إعادة الترتيب الأصلي'
                          : 'تم تبديل أماكن الطاولة والرف!'
                        : pc.toyShelfSwapped
                          ? 'Layout reset'
                          : 'Swapped table & toy shelf!',
                      'yasser',
                    );
                  }}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>
                    {pc.toyShelfSwapped
                      ? isAr
                        ? 'الترتيب المعكوس'
                        : 'Swapped'
                      : isAr
                        ? 'بدّل الترتيب'
                        : 'Swap Sides'}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {PLAYROOM_ADDONS.map((addon) => {
                  const isOwned = pc.ownedAddons.includes(addon.id);
                  const isActive = pc.activeAddons.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      onClick={() =>
                        handleAddon(addon, pc.ownedAddons, pc.activeAddons, togglePlayroomAddon)
                      }
                      className={`text-start rounded-2xl border-2 p-2.5 flex flex-col justify-between gap-2 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-400/40'
                          : isOwned
                            ? 'bg-white border-emerald-300 hover:border-emerald-500'
                            : 'bg-white border-amber-200 hover:border-amber-400'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-xl leading-none shrink-0">{addon.emoji}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-stone-900 leading-tight">
                            {isAr ? addon.nameAr : addon.nameEn}
                          </div>
                          <div className="text-[10px] font-semibold text-stone-600 leading-snug mt-0.5">
                            {isAr ? addon.descAr : addon.descEn}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-end">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-2 py-0.5 text-[10px] font-black">
                            <Check className="w-3 h-3" />
                            {isAr ? 'موضوع في الغرفة' : 'Placed'}
                          </span>
                        ) : isOwned ? (
                          <span className="rounded-lg bg-stone-200 text-stone-800 px-2 py-0.5 text-[10px] font-black">
                            {isAr ? 'إظهار' : 'Show'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400 text-amber-950 px-2.5 py-0.5 text-[10px] font-black tabular-nums">
                            <CoinIcon className="w-3 h-3" />
                            {addon.cost}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
