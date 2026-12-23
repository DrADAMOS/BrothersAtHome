import { CalendarCheck2, Check, Flame, Gift, X } from 'lucide-react';
import { DAILY_CHEST_REWARD, formatToday, localizeDailyQuest } from '../game/quests';
import { t } from '../game/i18n';
import { useGameStore } from '../game/store';
import { sound } from '../game/audio';
import { CoinIcon } from './Icons';

export default function QuestsModal() {
  const questsOpen = useGameStore((s) => s.questsOpen);
  const lang = useGameStore((s) => s.lang);
  const setQuestsOpen = useGameStore((s) => s.setQuestsOpen);
  const daily = useGameStore((s) => s.daily);
  const claimDailyQuest = useGameStore((s) => s.claimDailyQuest);
  const claimDailyChest = useGameStore((s) => s.claimDailyChest);
  const pushToast = useGameStore((s) => s.pushToast);

  if (!questsOpen) return null;

  const isEn = lang === 'en';
  const doneCount = daily.quests.filter((q) => q.progress >= q.target).length;
  const allDone = doneCount === daily.quests.length;
  const chestReady = allDone && !daily.chestClaimed;

  const handleClaimQuest = (id: string, reward: number) => {
    if (claimDailyQuest(id)) {
      sound.playPurchase();
      pushToast(
        isEn ? `🎁 Claimed +${reward} coins!` : `🎁 استلمت +${reward} عملة من مهمة يومية!`,
        'gold',
      );
    }
  };

  const handleClaimChest = () => {
    if (claimDailyChest()) {
      sound.playBrotherReward();
      pushToast(
        isEn
          ? `🏆 Daily Chest opened: +${DAILY_CHEST_REWARD} coins!`
          : `🏆 مبروك! صندوق اليوم: +${DAILY_CHEST_REWARD} عملة!`,
        'gold',
      );
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/62 p-4">
      <div className="storybook-card-cream animate-modal-pop rounded-3xl w-full max-w-lg p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b-2 border-amber-200 pb-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarCheck2 className="w-6 h-6 text-amber-600" />
              <h2 className="text-2xl font-black text-stone-900">{t(lang, 'dailyQuests')}</h2>
            </div>
            <p className="text-xs font-bold text-stone-600 mt-0.5">{formatToday(lang)}</p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-orange-100 border-2 border-orange-300 px-2.5 py-1 text-xs font-black text-orange-800 tabular-nums">
              <Flame className="w-4 h-4 text-orange-500" />
              <span>
                {daily.streak} {t(lang, 'streakDays')}
              </span>
            </div>
            <button
              onClick={() => {
                sound.playClick();
                setQuestsOpen(false);
              }}
              className="rounded-xl p-1.5 bg-stone-200 hover:bg-stone-300 text-stone-800 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {daily.quests.map((q) => {
            const loc = localizeDailyQuest(q, lang);
            const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
            const completed = q.progress >= q.target;

            return (
              <div
                key={q.id}
                className={`rounded-2xl border-2 p-3.5 flex items-center justify-between gap-3 ${
                  q.claimed
                    ? 'bg-emerald-50 border-emerald-200 opacity-90'
                    : completed
                      ? 'bg-amber-100 border-amber-400'
                      : 'bg-amber-50/75 border-amber-200'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm sm:text-base text-stone-900 truncate">
                      {loc.title}
                    </span>
                    <span className="flex items-center gap-0.5 text-xs font-black text-amber-700 bg-amber-200/75 px-2 py-0.5 rounded-lg tabular-nums shrink-0">
                      <CoinIcon className="w-3.5 h-3.5" />+{q.reward}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-stone-600 mt-0.5">{loc.description}</p>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-2.5 rounded-full bg-stone-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          completed ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-black text-stone-700 tabular-nums w-10 text-end">
                      {Math.min(q.progress, q.target)}/{q.target}
                    </span>
                  </div>
                </div>

                <div className="shrink-0">
                  {q.claimed ? (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-200/80 text-emerald-900 px-3 py-2 text-xs font-black">
                      <Check className="w-4 h-4" />
                      {t(lang, 'claimed')}
                    </span>
                  ) : completed ? (
                    <button
                      onClick={() => handleClaimQuest(q.id, q.reward)}
                      className="btn-amber rounded-xl px-3.5 py-2 text-xs font-black cursor-pointer"
                    >
                      {t(lang, 'claim')}
                    </button>
                  ) : (
                    <span className="inline-flex items-center rounded-xl bg-stone-200 text-stone-600 px-3 py-2 text-xs font-bold tabular-nums">
                      {pct}%
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div
          className={`mt-4 rounded-2xl border-2 p-4 flex items-center justify-between gap-3 ${
            daily.chestClaimed
              ? 'bg-emerald-100 border-emerald-300'
              : chestReady
                ? 'bg-gradient-to-l from-amber-200 to-yellow-100 border-amber-500'
                : 'bg-stone-100 border-stone-300'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center border-2 ${
                daily.chestClaimed
                  ? 'bg-emerald-200 border-emerald-400 text-emerald-800'
                  : chestReady
                    ? 'bg-amber-400 border-yellow-200 text-amber-950'
                    : 'bg-stone-200 border-stone-300 text-stone-500'
              }`}
            >
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <div className="font-black text-stone-900 text-sm sm:text-base">
                {t(lang, 'chestTitle')}
              </div>
              <div className="text-xs font-bold text-stone-600 tabular-nums">
                {isEn
                  ? `Finish all 3 quests (${doneCount}/3) for +${DAILY_CHEST_REWARD} bonus coins!`
                  : `أنجز جميع المهام الـ 3 (${doneCount}/3) لفتح +${DAILY_CHEST_REWARD} عملة إضافية!`}
              </div>
            </div>
          </div>

          {daily.chestClaimed ? (
            <span className="rounded-xl bg-emerald-200 text-emerald-900 px-3 py-2 text-xs font-black shrink-0">
              {t(lang, 'openedChest')}
            </span>
          ) : chestReady ? (
            <button
              onClick={handleClaimChest}
              className="btn-amber rounded-xl px-4 py-2 text-sm font-black shrink-0 cursor-pointer"
            >
              {t(lang, 'openChest')}
            </button>
          ) : (
            <span className="rounded-xl bg-stone-200 text-stone-600 px-3 py-2 text-xs font-black shrink-0 tabular-nums">
              {doneCount}/3
            </span>
          )}
        </div>

        <p className="mt-3 text-center text-[11px] font-bold text-stone-500">
          {t(lang, 'questsHint')}
        </p>
      </div>
    </div>
  );
}
