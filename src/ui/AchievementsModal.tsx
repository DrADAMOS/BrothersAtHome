import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Heart,
  Home,
  Lock,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Wind,
  Wrench,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS, t } from '../game/i18n';
import { useGameStore } from '../game/store';
import { sound } from '../game/audio';
import { CoinIcon } from './Icons';

const ICON_MAP: Record<string, typeof Trophy> = {
  home: Home,
  crown: Crown,
  star: Star,
  wrench: Wrench,
  heart: Heart,
  sparkles: Sparkles,
  wind: Wind,
  flame: Flame,
  trophy: Trophy,
  shield: Shield,
};

export default function AchievementsModal() {
  const achievementsOpen = useGameStore((s) => s.achievementsOpen);
  const setAchievementsOpen = useGameStore((s) => s.setAchievementsOpen);
  const unlockedAchievements = useGameStore((s) => s.unlockedAchievements);
  const stats = useGameStore((s) => s.stats);
  const bestRushScore = useGameStore((s) => s.bestRushScore);
  const lang = useGameStore((s) => s.lang);

  if (!achievementsOpen) return null;

  const unlockedSet = new Set(unlockedAchievements);
  const count = unlockedAchievements.length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/62 p-3 sm:p-4"
      onClick={() => setAchievementsOpen(false)}
    >
      <div
        className="storybook-card-cream animate-modal-pop rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-amber-200/80">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 border-2 border-amber-600 flex items-center justify-center text-amber-950">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-stone-900">
                {t(lang, 'achievements')}
              </h2>
              <p className="text-xs font-bold text-stone-600 tabular-nums">
                {count} / {ACHIEVEMENTS.length}{' '}
                {lang === 'en' ? 'unlocked' : 'إنجاز مكتمل'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.playClick();
              setAchievementsOpen(false);
            }}
            className="w-9 h-9 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-800 flex items-center justify-center cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Badge sticker grid */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = unlockedSet.has(ach.id);
            const Icon = ICON_MAP[ach.icon] ?? Trophy;
            return (
              <div
                key={ach.id}
                className={`rounded-2xl border-2 p-3 flex items-center gap-3 transition-colors ${
                  unlocked
                    ? 'bg-gradient-to-br from-amber-100 to-yellow-50 border-amber-400'
                    : 'bg-stone-100/85 border-stone-300 opacity-75'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-2xl border-2 flex items-center justify-center shrink-0 ${
                    unlocked
                      ? 'bg-amber-400 border-amber-600 text-amber-950'
                      : 'bg-stone-200 border-stone-300 text-stone-500'
                  }`}
                >
                  {unlocked ? <Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-sm font-black text-stone-900 truncate">
                      {lang === 'en' ? ach.titleEn : ach.titleAr}
                    </span>
                    {unlocked && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </div>
                  <div className="text-[11px] font-bold text-stone-600 leading-snug mt-0.5">
                    {lang === 'en' ? ach.descEn : ach.descAr}
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-black text-amber-700 tabular-nums">
                    <CoinIcon className="w-3.5 h-3.5" />
                    <span>+{ach.reward}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Lifetime stats footer */}
        <div className="mt-4 pt-3 border-t-2 border-amber-200/80 grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
          <div className="rounded-xl bg-amber-100/80 border border-amber-300 p-2">
            <div className="text-base font-black text-stone-900 tabular-nums">{stats.choresDone}</div>
            <div className="text-[10px] font-bold text-stone-600">
              {lang === 'en' ? 'Chores' : 'المهام'}
            </div>
          </div>
          <div className="rounded-xl bg-rose-100/80 border border-rose-300 p-2">
            <div className="text-base font-black text-stone-900 tabular-nums">{stats.petsCount}</div>
            <div className="text-[10px] font-bold text-stone-600">
              {lang === 'en' ? 'Cat Pets' : 'مداعبات'}
            </div>
          </div>
          <div className="rounded-xl bg-sky-100/80 border border-sky-300 p-2">
            <div className="text-base font-black text-stone-900 tabular-nums">{stats.highFives}</div>
            <div className="text-[10px] font-bold text-stone-600">
              {lang === 'en' ? 'High-Fives' : 'تحيات'}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-100/80 border border-emerald-300 p-2">
            <div className="text-base font-black text-stone-900 tabular-nums">{stats.spillsTotal}</div>
            <div className="text-[10px] font-bold text-stone-600">
              {lang === 'en' ? 'Spills' : 'تنظيف'}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-xl bg-purple-100/80 border border-purple-300 p-2">
            <div className="text-base font-black text-stone-900 tabular-nums">{bestRushScore}</div>
            <div className="text-[10px] font-bold text-stone-600">
              {lang === 'en' ? 'Best Rush' : 'أفضل سباق'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
