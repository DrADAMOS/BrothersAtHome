import {
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarCheck2,
  Camera,
  Flame,
  Home,
  MapPin,
  Play,
  RotateCcw,
  ShoppingBag,
  Trophy,
  Zap,
} from 'lucide-react';
import { LEVELS } from '../game/levels';
import { roomDisplayName, t, type Lang } from '../game/i18n';
import { countClaimableDaily } from '../game/quests';
import { useGameStore } from '../game/store';
import { sound } from '../game/audio';
import { CoinIcon, StarIcon } from './Icons';

interface ModalsProps {
  onSavePostcard: (roomTitle: string, stars: number, elapsedSec: number, lang: Lang) => void;
}

export default function Modals({ onSavePostcard }: ModalsProps) {
  const phase = useGameStore((s) => s.phase);
  const lang = useGameStore((s) => s.lang);
  const levelIndex = useGameStore((s) => s.levelIndex);
  const money = useGameStore((s) => s.money);
  const lastStarsEarned = useGameStore((s) => s.lastStarsEarned);
  const lastNewBestTime = useGameStore((s) => s.lastNewBestTime);
  const challengeMode = useGameStore((s) => s.challengeMode);
  const rushScore = useGameStore((s) => s.rushScore);
  const bestRushScore = useGameStore((s) => s.bestRushScore);
  const levelElapsed = useGameStore((s) => s.levelElapsed);
  const bestStars = useGameStore((s) => s.bestStars);
  const daily = useGameStore((s) => s.daily);
  const raceScores = useGameStore((s) => s.raceScores);
  const raceWinner = useGameStore((s) => s.raceWinner);

  const togglePause = useGameStore((s) => s.togglePause);
  const restartLevel = useGameStore((s) => s.restartLevel);
  const restartAll = useGameStore((s) => s.restartAll);
  const nextLevel = useGameStore((s) => s.nextLevel);
  const goToMenu = useGameStore((s) => s.goToMenu);
  const setShopOpen = useGameStore((s) => s.setShopOpen);
  const setQuestsOpen = useGameStore((s) => s.setQuestsOpen);
  const setRecordsOpen = useGameStore((s) => s.setRecordsOpen);
  const setHouseMapOpen = useGameStore((s) => s.setHouseMapOpen);
  const setAchievementsOpen = useGameStore((s) => s.setAchievementsOpen);
  const pushToast = useGameStore((s) => s.pushToast);

  const level = LEVELS[levelIndex] ?? LEVELS[0];
  const levelTitle = roomDisplayName(level.id, level.name, level.englishName, lang);
  const totalBestStars = Object.values(bestStars).reduce((a, b) => a + b, 0);
  const claimable = countClaimableDaily(daily);
  const bonusPerBrother = level.reward + (challengeMode ? 12 : 0);
  const NextArrow = lang === 'en' ? ArrowRight : ArrowLeft;

  if (phase === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/58 p-4">
        <div className="storybook-card-cream animate-modal-pop rounded-3xl w-full max-w-sm p-6 text-center">
          <h2 className="text-3xl font-black text-stone-900">{t(lang, 'paused')}</h2>
          <p className="text-sm font-bold text-stone-600 mt-1 flex items-center justify-center gap-1.5">
            <span>
              {t(lang, 'levelOf')} {levelIndex + 1}: {levelTitle}
            </span>
            {challengeMode && (
              <span className="inline-flex items-center gap-0.5 bg-orange-500 text-white px-1.5 py-0.5 rounded text-[10px] font-black">
                <Flame className="w-3 h-3" />
              </span>
            )}
          </p>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              onClick={() => {
                sound.playClick();
                togglePause();
              }}
              className="btn-amber rounded-2xl py-3 text-lg font-black flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{t(lang, 'resume')}</span>
            </button>
            <button
              onClick={() => {
                sound.playClick();
                restartLevel();
              }}
              className="rounded-2xl py-2.5 bg-amber-100 border-2 border-amber-300 text-amber-950 font-extrabold flex items-center justify-center gap-2 hover:bg-amber-200 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t(lang, 'restartRoom')}</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  sound.playClick();
                  setHouseMapOpen(true);
                }}
                className="rounded-2xl py-2.5 bg-emerald-100 border-2 border-emerald-300 text-emerald-950 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 hover:bg-emerald-200 cursor-pointer"
              >
                <MapPin className="w-4 h-4" />
                <span>{t(lang, 'houseMap')}</span>
              </button>
              <button
                onClick={() => {
                  sound.playClick();
                  setAchievementsOpen(true);
                }}
                className="rounded-2xl py-2.5 bg-amber-100 border-2 border-amber-300 text-amber-950 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 hover:bg-amber-200 cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>{t(lang, 'achievements')}</span>
              </button>
              <button
                onClick={() => {
                  sound.playClick();
                  setQuestsOpen(true);
                }}
                className="rounded-2xl py-2.5 bg-amber-100 border-2 border-amber-300 text-amber-950 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 hover:bg-amber-200 cursor-pointer"
              >
                <CalendarCheck2 className="w-4 h-4" />
                <span>{t(lang, 'quests')}</span>
                {claimable > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[1.2rem] h-4.5 px-1 rounded bg-amber-500 text-amber-950 text-[10px] font-black tabular-nums">
                    {claimable}
                  </span>
                )}
              </button>
              <button
                onClick={() => {
                  sound.playClick();
                  setRecordsOpen(true);
                }}
                className="rounded-2xl py-2.5 bg-amber-100 border-2 border-amber-300 text-amber-950 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 hover:bg-amber-200 cursor-pointer"
              >
                <Trophy className="w-4 h-4" />
                <span>{t(lang, 'records')}</span>
              </button>
            </div>
            <button
              onClick={() => {
                sound.playClick();
                setShopOpen(true);
              }}
              className="rounded-2xl py-2.5 bg-stone-200 text-stone-800 font-extrabold flex items-center justify-center gap-2 hover:bg-stone-300 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{t(lang, 'shop')}</span>
            </button>
            <button
              onClick={() => {
                sound.playClick();
                goToMenu();
              }}
              className="rounded-2xl py-2.5 bg-stone-100 border border-stone-300 text-stone-700 font-bold flex items-center justify-center gap-2 hover:bg-stone-200 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>{t(lang, 'mainMenu')}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'rushOver') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/62 p-4">
        <div className="storybook-card-cream animate-modal-pop rounded-3xl w-full max-w-sm p-6 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-purple-600 border-2 border-yellow-200 flex items-center justify-center text-white">
            <Zap className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-black text-stone-900 mt-3">{t(lang, 'rushOver')}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-purple-50 border-2 border-purple-200 p-3">
              <div className="text-xs font-extrabold text-purple-800">{t(lang, 'score')}</div>
              <div className="text-3xl font-black text-purple-950 tabular-nums mt-0.5">{rushScore}</div>
            </div>
            <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 p-3">
              <div className="text-xs font-extrabold text-amber-800">{t(lang, 'bestScore')}</div>
              <div className="text-3xl font-black text-amber-700 tabular-nums mt-0.5">{bestRushScore}</div>
            </div>
          </div>
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              onClick={() => {
                sound.playClick();
                restartLevel();
              }}
              className="btn-amber rounded-2xl py-3 text-lg font-black flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span>{t(lang, 'playAgain')}</span>
            </button>
            <button
              onClick={() => {
                sound.playClick();
                goToMenu();
              }}
              className="rounded-2xl py-2.5 bg-stone-200 text-stone-800 font-extrabold flex items-center justify-center gap-2 hover:bg-stone-300 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>{t(lang, 'mainMenu')}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'levelComplete') {
    const nextLvl = LEVELS[levelIndex + 1];
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/58 p-4">
        <div className="storybook-card-cream animate-modal-pop rounded-3xl w-full max-w-md p-6 text-center">
          <div className="text-xs font-extrabold text-amber-700 flex items-center justify-center gap-2">
            <span>
              {t(lang, 'levelOf')} {levelIndex + 1} {t(lang, 'of')} {LEVELS.length}
            </span>
            {challengeMode && (
              <span className="inline-flex items-center gap-0.5 bg-orange-500 text-white px-2 py-0.5 rounded-md text-[10px] font-black">
                <Flame className="w-3 h-3" /> {t(lang, 'challengeMode')}
              </span>
            )}
          </div>
          <h2 className="text-3xl font-black text-stone-900 mt-0.5">
            {level.isCompetitive && raceWinner
              ? raceWinner === 'tie'
                ? t(lang, 'tieLabel')
                : `🏆 ${t(lang, 'winnerLabel')}: ${raceWinner === 'zain' ? t(lang, 'zain') : t(lang, 'yasser')}!`
              : `${t(lang, 'roomComplete')} ${levelTitle}`}
          </h2>

          {level.isCompetitive && raceWinner && (
            <div className="mt-2 inline-flex items-center gap-3 rounded-xl bg-amber-100 border-2 border-amber-400 px-3.5 py-1 text-sm font-black text-amber-950 tabular-nums">
              <span className="text-blue-700">{t(lang, 'zain')}: {raceScores.zain}</span>
              <span className="opacity-45">vs</span>
              <span className="text-red-700">{t(lang, 'yasser')}: {raceScores.yasser}</span>
            </div>
          )}

          <div className="mt-4 flex items-center justify-center gap-2">
            {[1, 2, 3].map((i) => (
              <StarIcon
                key={i}
                filled={i <= lastStarsEarned}
                className={i === 2 ? 'w-12 h-12 -mt-2' : 'w-10 h-10'}
              />
            ))}
          </div>
          <div className="text-xs font-bold text-stone-600 mt-1 tabular-nums flex items-center justify-center gap-2">
            <span>
              {t(lang, 'timeLabel')}: {levelElapsed.toFixed(1)}s
            </span>
            {lastNewBestTime && (
              <span className="bg-amber-400 text-amber-950 px-2 py-0.5 rounded-md font-black text-[10px]">
                🏆 {t(lang, 'newBest')}
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-blue-50 border-2 border-blue-200 p-3">
              <div className="text-sm font-black text-blue-900">{t(lang, 'zain')}</div>
              <div className="mt-1 flex items-center justify-center gap-1 text-lg font-black text-amber-600 tabular-nums">
                <CoinIcon className="w-5 h-5" />
                {money.zain}
              </div>
              <div className="text-[11px] font-bold text-blue-700 tabular-nums">
                +{bonusPerBrother} {t(lang, 'bonus')}
              </div>
            </div>
            <div className="rounded-2xl bg-red-50 border-2 border-red-200 p-3">
              <div className="text-sm font-black text-red-900">{t(lang, 'yasser')}</div>
              <div className="mt-1 flex items-center justify-center gap-1 text-lg font-black text-amber-600 tabular-nums">
                <CoinIcon className="w-5 h-5" />
                {money.yasser}
              </div>
              <div className="text-[11px] font-bold text-red-700 tabular-nums">
                +{bonusPerBrother} {t(lang, 'bonus')}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              onClick={() => {
                sound.playClick();
                nextLevel();
              }}
              className="btn-amber rounded-2xl py-3.5 text-lg font-black flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {t(lang, 'nextRoom')}
                {nextLvl ? `: ${roomDisplayName(nextLvl.id, nextLvl.name, nextLvl.englishName, lang)}` : ''}
              </span>
              <NextArrow className="w-5 h-5" />
            </button>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => {
                  sound.playClick();
                  setQuestsOpen(true);
                }}
                className="rounded-2xl py-2.5 bg-amber-100 border-2 border-amber-300 text-amber-950 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1 hover:bg-amber-200 cursor-pointer"
              >
                <CalendarCheck2 className="w-4 h-4" />
                <span>{t(lang, 'quests')}</span>
                {claimable > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[1.1rem] h-4 px-1 rounded bg-amber-500 text-amber-950 text-[10px] font-black tabular-nums">
                    {claimable}
                  </span>
                )}
              </button>
              <button
                onClick={() => {
                  sound.playClick();
                  setShopOpen(true);
                }}
                className="rounded-2xl py-2.5 bg-amber-100 border-2 border-amber-300 text-amber-950 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1 hover:bg-amber-200 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{t(lang, 'shop')}</span>
              </button>
              <button
                onClick={() => {
                  sound.playClick();
                  restartLevel();
                }}
                className="rounded-2xl py-2.5 bg-stone-200 text-stone-800 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1 hover:bg-stone-300 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={() => {
                sound.playClick();
                onSavePostcard(levelTitle, lastStarsEarned, levelElapsed, lang);
                pushToast(t(lang, 'postcardSaved'), 'gold');
              }}
              className="rounded-2xl py-2.5 bg-sky-100 border-2 border-sky-300 text-sky-950 text-sm font-extrabold flex items-center justify-center gap-2 hover:bg-sky-200 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{t(lang, 'savePostcard')}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'gameComplete') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/62 p-4">
        <div className="storybook-card-cream animate-modal-pop rounded-3xl w-full max-w-md p-6 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-200 border-2 border-amber-400 flex items-center justify-center">
            <Trophy className="w-8 h-8 text-amber-700" />
          </div>
          <h2 className="text-3xl font-black text-stone-900 mt-3">
            {level.isCompetitive && raceWinner
              ? raceWinner === 'tie'
                ? t(lang, 'tieLabel')
                : `🏆 ${t(lang, 'winnerLabel')}: ${raceWinner === 'zain' ? t(lang, 'zain') : t(lang, 'yasser')}!`
              : t(lang, 'victoryTitle')}
          </h2>
          {level.isCompetitive && raceWinner && (
            <div className="mt-2 inline-flex items-center gap-3 rounded-xl bg-amber-100 border-2 border-amber-400 px-3.5 py-1 text-sm font-black text-amber-950 tabular-nums">
              <span className="text-blue-700">{t(lang, 'zain')}: {raceScores.zain}</span>
              <span className="opacity-45">vs</span>
              <span className="text-red-700">{t(lang, 'yasser')}: {raceScores.yasser}</span>
            </div>
          )}
          <p className="text-sm font-bold text-stone-600 mt-1">
            {lang === 'en'
              ? `You cleared all ${LEVELS.length} rooms with great teamwork!`
              : `أنهيتم جميع غرف البيت الـ ${LEVELS.length} بتعاون رائع!`}
          </p>

          <div className="mt-4 flex items-center justify-center gap-1.5 text-amber-700 font-black tabular-nums">
            <StarIcon filled className="w-6 h-6" />
            <span>
              {totalBestStars} / {LEVELS.length * 3}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-blue-50 border-2 border-blue-200 p-3">
              <div className="text-sm font-black text-blue-900">{t(lang, 'zain')}</div>
              <div className="mt-1 flex items-center justify-center gap-1 text-xl font-black text-amber-600 tabular-nums">
                <CoinIcon className="w-5 h-5" />
                {money.zain}
              </div>
            </div>
            <div className="rounded-2xl bg-red-50 border-2 border-red-200 p-3">
              <div className="text-sm font-black text-red-900">{t(lang, 'yasser')}</div>
              <div className="mt-1 flex items-center justify-center gap-1 text-xl font-black text-amber-600 tabular-nums">
                <CoinIcon className="w-5 h-5" />
                {money.yasser}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              onClick={() => {
                sound.playClick();
                restartAll();
              }}
              className="btn-amber rounded-2xl py-3.5 text-lg font-black flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span>{t(lang, 'playAgain')}</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  sound.playClick();
                  setAchievementsOpen(true);
                }}
                className="rounded-2xl py-2.5 bg-amber-100 border-2 border-amber-300 text-amber-950 font-extrabold flex items-center justify-center gap-1.5 hover:bg-amber-200 cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>{t(lang, 'achievements')}</span>
              </button>
              <button
                onClick={() => {
                  sound.playClick();
                  goToMenu();
                }}
                className="rounded-2xl py-2.5 bg-stone-200 text-stone-800 font-extrabold flex items-center justify-center gap-1.5 hover:bg-stone-300 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>{t(lang, 'mainMenu')}</span>
              </button>
            </div>
            <button
              onClick={() => {
                sound.playClick();
                onSavePostcard(levelTitle, lastStarsEarned, levelElapsed, lang);
                pushToast(t(lang, 'postcardSaved'), 'gold');
              }}
              className="rounded-2xl py-2.5 bg-sky-100 border-2 border-sky-300 text-sky-950 text-sm font-extrabold flex items-center justify-center gap-2 hover:bg-sky-200 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{t(lang, 'savePostcard')}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
