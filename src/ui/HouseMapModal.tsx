import {
  Archive,
  Bath,
  BedDouble,
  Car,
  Flag,
  Gamepad2,
  MapPin,
  Paintbrush,
  Play,
  Shirt,
  Sofa,
  Sparkles,
  Trees,
  Utensils,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { LEVELS, type RoomId } from '../game/levels';
import { roomDisplayName, t } from '../game/i18n';
import { useGameStore } from '../game/store';
import { sound } from '../game/audio';
import { StarIcon } from './Icons';

const ROOM_ICONS: Record<RoomId, typeof BedDouble> = {
  bedroom: BedDouble,
  living: Sofa,
  garden: Trees,
  laundry: Shirt,
  kitchen: UtensilsCrossed,
  bathroom: Bath,
  garage: Car,
  dining: Utensils,
  playroom: Gamepad2,
  rooftop: Sparkles,
  storage: Archive,
  partsRace: Flag,
};

const ROOM_COLORS: Record<RoomId, string> = {
  bedroom: 'from-blue-100 to-sky-50 border-blue-300 text-blue-950',
  living: 'from-amber-100 to-orange-50 border-amber-300 text-amber-950',
  garden: 'from-emerald-100 to-lime-50 border-emerald-400 text-emerald-950',
  laundry: 'from-cyan-100 to-sky-50 border-cyan-300 text-cyan-950',
  kitchen: 'from-orange-100 to-amber-50 border-orange-300 text-orange-950',
  bathroom: 'from-teal-100 to-cyan-50 border-teal-300 text-teal-950',
  garage: 'from-slate-200 to-stone-100 border-slate-400 text-slate-900',
  dining: 'from-rose-100 to-amber-50 border-rose-300 text-rose-950',
  playroom: 'from-violet-100 to-fuchsia-50 border-violet-300 text-violet-950',
  rooftop: 'from-indigo-100 to-amber-50 border-indigo-300 text-indigo-950',
  storage: 'from-stone-300 to-amber-100 border-amber-700 text-stone-950',
  partsRace: 'from-yellow-200 to-orange-100 border-amber-500 text-amber-950',
};

function fmtTime(sec?: number): string {
  if (sec === undefined) return '—';
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(1).padStart(4, '0');
  return m > 0 ? `${m}:${s}` : `${sec.toFixed(1)}s`;
}

export default function HouseMapModal() {
  const houseMapOpen = useGameStore((s) => s.houseMapOpen);
  const setHouseMapOpen = useGameStore((s) => s.setHouseMapOpen);
  const setNeighborhoodOpen = useGameStore((s) => s.setNeighborhoodOpen);
  const setCustomizerOpen = useGameStore((s) => s.setCustomizerOpen);
  const bestStars = useGameStore((s) => s.bestStars);
  const bestTimes = useGameStore((s) => s.bestTimes);
  const startGame = useGameStore((s) => s.startGame);
  const levelIndex = useGameStore((s) => s.levelIndex);
  const lang = useGameStore((s) => s.lang);

  if (!houseMapOpen) return null;

  const firstUnfinished = LEVELS.findIndex((l) => (bestStars[l.id] ?? 0) === 0);

  const renderRoomCard = (roomIdx: number, spanClass = '') => {
    const lvl = LEVELS[roomIdx];
    if (!lvl) return null;
    const Icon = ROOM_ICONS[lvl.id];
    const stars = bestStars[lvl.id] ?? 0;
    const isNext = roomIdx === firstUnfinished;
    const isCurrent = roomIdx === levelIndex;
    return (
      <button
        key={lvl.id}
        onClick={() => {
          sound.unlock();
          sound.playClick();
          startGame(roomIdx);
        }}
        className={`group relative rounded-2xl border-2 bg-gradient-to-br p-3 text-start transition-transform duration-150 hover:scale-[1.02] cursor-pointer flex flex-col justify-between min-h-[100px] ${ROOM_COLORS[lvl.id]} ${
          isNext ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-amber-50' : ''
        } ${spanClass}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-white/85 border border-black/10 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-black opacity-65 tabular-nums">
                {lang === 'en' ? `Room ${roomIdx + 1}` : `غرفة ${roomIdx + 1}`}
              </div>
              <div className="text-sm font-black leading-tight">
                {roomDisplayName(lvl.id, lvl.name, lvl.englishName, lang)}
              </div>
            </div>
          </div>
          {isNext && (
            <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-amber-950 text-[10px] font-black shrink-0">
              {lang === 'en' ? 'Next' : 'التالي'}
            </span>
          )}
          {!isNext && isCurrent && (
            <span className="px-1.5 py-0.5 rounded-md bg-stone-900/15 text-[10px] font-black shrink-0">
              {lang === 'en' ? 'Here' : 'هنا'}
            </span>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5">
            {[1, 2, 3].map((i) => (
              <StarIcon key={i} filled={i <= stars} className="w-3.5 h-3.5" />
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-extrabold opacity-75 tabular-nums">
              {fmtTime(bestTimes[lvl.id])}
            </span>
            <span className="w-6 h-6 rounded-full bg-white/90 border border-black/10 flex items-center justify-center group-hover:bg-amber-400 transition-colors">
              <Play className="w-3 h-3 fill-current" />
            </span>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/62 p-3 sm:p-4"
      onClick={() => setHouseMapOpen(false)}
    >
      <div
        className="storybook-card-cream animate-modal-pop rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-amber-200/80">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 border-2 border-amber-600 flex items-center justify-center text-amber-950">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-stone-900">
                {t(lang, 'houseMap')}
              </h2>
              <p className="text-xs font-bold text-stone-600">
                {lang === 'en'
                  ? `Pick any of the ${LEVELS.length} rooms to jump right in`
                  : `اختر أي غرفة من الغرف الـ ${LEVELS.length} للانتقال إليها مباشرة`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => {
                sound.playClick();
                setCustomizerOpen(true, levelIndex === 8 ? 'playroom' : 'bedroom');
              }}
              className="btn-secondary rounded-xl px-3 py-1.5 text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Paintbrush className="w-4 h-4 text-amber-300" />
              <span>{t(lang, 'decorateRooms')}</span>
            </button>
            <button
              onClick={() => {
                sound.playClick();
                setNeighborhoodOpen(true);
              }}
              className="btn-amber rounded-xl px-3 py-1.5 text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <MapPin className="w-4 h-4" />
              <span>{t(lang, 'viewNeighborhood')}</span>
            </button>
            <button
              onClick={() => {
                sound.playClick();
                setHouseMapOpen(false);
              }}
              className="w-9 h-9 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-800 flex items-center justify-center cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Roof silhouette */}
        <div className="mt-4 flex justify-center">
          <div className="w-full h-3 rounded-t-full bg-gradient-to-r from-amber-700 via-orange-600 to-amber-700 shadow-sm" />
        </div>

        <div className="bg-amber-50/90 border-2 border-t-0 border-amber-300 rounded-b-2xl p-3 space-y-3">
          {/* Rooftop Terrace */}
          <div>
            <div className="text-[11px] font-black text-amber-800/80 mb-1.5 px-1">
              {lang === 'en' ? 'Rooftop' : 'السطح'}
            </div>
            <div className="grid grid-cols-1 gap-2.5">{renderRoomCard(9)}</div>
          </div>

          {/* Upper Floor: Bedroom, Bathroom, Laundry, Playroom */}
          <div className="border-t-2 border-dashed border-amber-300/80 pt-3">
            <div className="text-[11px] font-black text-amber-800/80 mb-1.5 px-1">
              {lang === 'en' ? 'Upper Floor' : 'الطابق العلوي'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {renderRoomCard(0)}
              {renderRoomCard(8)}
              {renderRoomCard(5)}
              {renderRoomCard(3)}
            </div>
          </div>

          {/* Ground Floor: Living, Kitchen, Dining */}
          <div className="border-t-2 border-dashed border-amber-300/80 pt-3">
            <div className="text-[11px] font-black text-amber-800/80 mb-1.5 px-1">
              {lang === 'en' ? 'Ground Floor' : 'الطابق الأرضي'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {renderRoomCard(1)}
              {renderRoomCard(4)}
              {renderRoomCard(7)}
            </div>
          </div>

          {/* Outdoors & Garage */}
          <div className="border-t-2 border-dashed border-amber-300/80 pt-3">
            <div className="text-[11px] font-black text-amber-800/80 mb-1.5 px-1">
              {lang === 'en' ? 'Outdoors & Garage' : 'الخارج والمرآب'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {renderRoomCard(2)}
              {renderRoomCard(6)}
            </div>
          </div>

          {/* Storage & Competitive Race */}
          <div className="border-t-2 border-dashed border-amber-500/80 pt-3">
            <div className="text-[11px] font-black text-amber-900 mb-1.5 px-1">
              {lang === 'en' ? 'Search & Race Challenges' : 'تحدي المخزن والسباق التنافسي'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {renderRoomCard(10)}
              {renderRoomCard(11)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
