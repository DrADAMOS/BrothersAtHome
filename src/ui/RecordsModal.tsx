import { Flame, Timer, Trophy, X } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { roomDisplayName, t, type Lang } from '../game/i18n';
import { useGameStore } from '../game/store';
import { sound } from '../game/audio';
import { StarIcon } from './Icons';

function formatTime(sec: number | undefined, lang: Lang): string {
  if (sec === undefined) return '—';
  const s = Math.floor(sec);
  const tenths = Math.round((sec - s) * 10);
  if (s >= 60) {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r.toString().padStart(2, '0')}`;
  }
  return lang === 'en' ? `${s}.${tenths}s` : `${s}.${tenths}ث`;
}

export default function RecordsModal() {
  const recordsOpen = useGameStore((s) => s.recordsOpen);
  const lang = useGameStore((s) => s.lang);
  const setRecordsOpen = useGameStore((s) => s.setRecordsOpen);
  const bestStars = useGameStore((s) => s.bestStars);
  const bestTimes = useGameStore((s) => s.bestTimes);
  const bestChallengeTimes = useGameStore((s) => s.bestChallengeTimes);

  if (!recordsOpen) return null;

  const totalStars = LEVELS.reduce((acc, lvl) => acc + (bestStars[lvl.id] ?? 0), 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/62 p-4">
      <div className="storybook-card-cream animate-modal-pop rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b-2 border-amber-200 pb-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="w-6 h-6 text-amber-600" />
              <h2 className="text-2xl font-black text-stone-900">{t(lang, 'recordsTitle')}</h2>
            </div>
            <p className="text-xs font-bold text-stone-600 mt-0.5 tabular-nums">
              {t(lang, 'totalStars')}: {totalStars} / {LEVELS.length * 3}
            </p>
          </div>
          <button
            onClick={() => {
              sound.playClick();
              setRecordsOpen(false);
            }}
            className="rounded-xl p-1.5 bg-stone-200 hover:bg-stone-300 text-stone-800 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[320px] flex flex-col gap-2">
            <div className="grid grid-cols-[1.4fr_0.9fr_0.85fr_0.85fr] px-3 py-1 text-[11px] font-black text-stone-500">
              <span>{t(lang, 'roomCol')}</span>
              <span className="text-center">{t(lang, 'starsCol')}</span>
              <span className="text-center flex items-center justify-center gap-1">
                <Timer className="w-3.5 h-3.5" /> {t(lang, 'normalCol')}
              </span>
              <span className="text-center flex items-center justify-center gap-1 text-orange-600">
                <Flame className="w-3.5 h-3.5" /> {t(lang, 'challengeCol')}
              </span>
            </div>

            {LEVELS.map((lvl, idx) => {
              const stars = bestStars[lvl.id] ?? 0;
              const norm = bestTimes[lvl.id];
              const chal = bestChallengeTimes[lvl.id];
              return (
                <div
                  key={lvl.id}
                  className="grid grid-cols-[1.4fr_0.9fr_0.85fr_0.85fr] items-center rounded-2xl bg-amber-50/90 border-2 border-amber-200 px-3 py-2.5 text-sm font-bold text-stone-900"
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="text-xs text-amber-700 font-black tabular-nums">{idx + 1}.</span>
                    <span className="truncate font-black">
                      {roomDisplayName(lvl.id, lvl.name, lvl.englishName, lang)}
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-0.5">
                    {[1, 2, 3].map((i) => (
                      <StarIcon key={i} filled={i <= stars} className="w-4 h-4" />
                    ))}
                  </div>
                  <div className="text-center font-black text-sky-800 tabular-nums text-xs sm:text-sm">
                    {formatTime(norm, lang)}
                  </div>
                  <div className="text-center font-black text-orange-700 tabular-nums text-xs sm:text-sm">
                    {formatTime(chal, lang)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-3 text-center text-[11px] font-bold text-stone-500">
          {t(lang, 'recordsHint')}
        </p>
      </div>
    </div>
  );
}
