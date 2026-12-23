import { useState } from 'react';
import {
  Award,
  BookOpen,
  Bot,
  CalendarCheck2,
  Flame,
  Globe,
  MapPin,
  Music,
  Paintbrush,
  Play,
  ShoppingBag,
  ShoppingCart,
  Sun,
  Sunset,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { LEVELS } from '../game/levels';
import { roomDisplayName, t } from '../game/i18n';
import { countClaimableDaily } from '../game/quests';
import { useGameStore, type ControlMode } from '../game/store';
import { sound } from '../game/audio';
import { CoinIcon, StarIcon, TitleLockupSVG } from './Icons';

export default function TitleOverlay() {
  const startGame = useGameStore((s) => s.startGame);
  const levelIndex = useGameStore((s) => s.levelIndex);
  const bestStars = useGameStore((s) => s.bestStars);
  const muted = useGameStore((s) => s.muted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const musicEnabled = useGameStore((s) => s.musicEnabled);
  const toggleMusic = useGameStore((s) => s.toggleMusic);
  const lightingMode = useGameStore((s) => s.lightingMode);
  const toggleLighting = useGameStore((s) => s.toggleLighting);
  const lang = useGameStore((s) => s.lang);
  const toggleLang = useGameStore((s) => s.toggleLang);
  const daily = useGameStore((s) => s.daily);
  const controlMode = useGameStore((s) => s.controlMode);
  const setControlMode = useGameStore((s) => s.setControlMode);
  const challengeMode = useGameStore((s) => s.challengeMode);\n  const difficulty = useGameStore((s) => s.difficulty);\n  const setDifficulty = useGameStore((s) => s.setDifficulty);
  const toggleChallengeMode = useGameStore((s) => s.toggleChallengeMode);
  const rushMode = useGameStore((s) => s.rushMode);
  const toggleRushMode = useGameStore((s) => s.toggleRushMode);
  const setQuestsOpen = useGameStore((s) => s.setQuestsOpen);
  const setRecordsOpen = useGameStore((s) => s.setRecordsOpen);
  const setHouseMapOpen = useGameStore((s) => s.setHouseMapOpen);
  const setAchievementsOpen = useGameStore((s) => s.setAchievementsOpen);
  const setStoryOpen = useGameStore((s) => s.setStoryOpen);
  const setShopOpen = useGameStore((s) => s.setShopOpen);
  const setNeighborhoodOpen = useGameStore((s) => s.setNeighborhoodOpen);
  const setSupermarketOpen = useGameStore((s) => s.setSupermarketOpen);
  const setCustomizerOpen = useGameStore((s) => s.setCustomizerOpen);
  const money = useGameStore((s) => s.money);
  const bonusCoins = useGameStore((s) => s.bonusCoins);
  const spentCoins = useGameStore((s) => s.spentCoins);
  const hasSeenStory = useGameStore((s) => s.hasSeenStory);
  const unlockedAchievements = useGameStore((s) => s.unlockedAchievements);
  const [selectedLevel, setSelectedLevel] = useState(levelIndex);
  const claimable = countClaimableDaily(daily);
  const coins = Math.max(0, money.zain + money.yasser + bonusCoins - spentCoins);

  const modes: Array<{ id: ControlMode; label: string; icon: typeof Bot }> = [
    { id: 'ai', label: t(lang, 'modeAI'), icon: Bot },
    { id: 'coop', label: t(lang, 'modeCoop'), icon: Users },
    { id: 'solo', label: t(lang, 'modeSolo'), icon: User },
  ];

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3.5 sm:p-6">
      <div
        className="fixed inset-0 pointer-events-none -z-10"
        style={{
          background:
            'linear-gradient(180deg, rgba(16,14,12,0.52) 0%, rgba(16,14,12,0.08) 40%, rgba(16,14,12,0.72) 100%)',
        }}
      />

      {/* Top row: Daily Quests, House Map, Badges, Records | Lang, Lighting, Music, Mute */}
      <div className="flex items-start justify-between gap-2 pointer-events-auto flex-wrap">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              setQuestsOpen(true);
            }}
            className="btn-secondary rounded-xl px-3 py-2 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <CalendarCheck2 className="w-4 h-4 text-amber-300" />
            <span>{t(lang, 'dailyQuests')}</span>
            {claimable > 0 && (
              <span className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 rounded-md bg-amber-400 text-amber-950 text-[11px] font-black tabular-nums">
                {claimable}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              setHouseMapOpen(true);
            }}
            className="btn-secondary rounded-xl px-3 py-2 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-emerald-300" />
            <span className="hidden sm:inline">{t(lang, 'houseMap')}</span>
          </button>

          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              setAchievementsOpen(true);
            }}
            className="btn-secondary rounded-xl px-3 py-2 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <Award className="w-4 h-4 text-yellow-300" />
            <span className="hidden md:inline">{t(lang, 'achievements')}</span>
            <span className="text-[11px] opacity-80 tabular-nums">{unlockedAchievements.length}</span>
          </button>

          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              setRecordsOpen(true);
            }}
            className="btn-secondary rounded-xl px-2.5 py-2 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer"
            title={t(lang, 'records')}
          >
            <Trophy className="w-4 h-4 text-amber-300" />
          </button>

          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              setShopOpen(true);
            }}
            className="btn-amber rounded-xl px-3 py-2 text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t(lang, 'shop')}</span>
            <span className="inline-flex items-center gap-0.5 rounded-md bg-black/15 px-1.5 py-0.5 text-[11px] font-black tabular-nums">
              <CoinIcon className="w-3.5 h-3.5" />
              {coins}
            </span>
          </button>

          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              setSupermarketOpen(true);
            }}
            className="btn-secondary rounded-xl px-3 py-2 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer border-red-400/60"
          >
            <ShoppingCart className="w-4 h-4 text-red-300" />
            <span>{t(lang, 'supermarket')}</span>
          </button>

          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              setNeighborhoodOpen(true);
            }}
            className="btn-secondary rounded-xl px-3 py-2 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer border-emerald-400/60"
          >
            <MapPin className="w-4 h-4 text-emerald-300" />
            <span>{t(lang, 'neighborhood')}</span>
          </button>

          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              setCustomizerOpen(true, selectedLevel === 8 ? 'playroom' : 'bedroom');
            }}
            className="btn-secondary rounded-xl px-3 py-2 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer border-amber-300/70"
          >
            <Paintbrush className="w-4 h-4 text-amber-300" />
            <span>{t(lang, 'decorateRooms')}</span>
          </button>

          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              setStoryOpen(true);
            }}
            className="btn-secondary rounded-xl px-2.5 py-2 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer"
            title={t(lang, 'storyBtn')}
          >
            <BookOpen className="w-4 h-4 text-amber-200" />
            <span className="hidden lg:inline">{t(lang, 'storyBtn')}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              toggleLang();
            }}
            className="btn-secondary rounded-xl px-2.5 py-2 text-xs font-black flex items-center gap-1 cursor-pointer"
            title="Language"
          >
            <Globe className="w-4 h-4 text-sky-300" />
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              toggleLighting();
            }}
            className="btn-secondary rounded-xl p-2 cursor-pointer"
            title={lightingMode === 'day' ? t(lang, 'lightingSunset') : t(lang, 'lightingDay')}
          >
            {lightingMode === 'sunset' ? (
              <Sunset className="w-4 h-4 text-orange-300" />
            ) : (
              <Sun className="w-4 h-4 text-amber-300" />
            )}
          </button>

          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              toggleMusic();
            }}
            className={`btn-secondary rounded-xl p-2 cursor-pointer ${!musicEnabled ? 'opacity-60' : ''}`}
            title={t(lang, 'musicBox')}
          >
            <Music className={`w-4 h-4 ${musicEnabled ? 'text-emerald-300' : 'text-stone-400'}`} />
          </button>

          <button
            onClick={() => {
              toggleMute();
              sound.playClick();
            }}
            className="btn-secondary rounded-xl p-2 cursor-pointer"
            title={muted ? t(lang, 'unmute') : t(lang, 'mute')}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Center Lockup */}
      <div className="flex flex-col items-center -mt-auto mb-auto pt-1 sm:pt-3">
        <TitleLockupSVG />
        <p className="mt-1.5 text-sm sm:text-base font-bold text-amber-50 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
          {t(lang, 'appTagline')}
        </p>
      </div>

      {/* Bottom controls + room chips + start button */}
      <div className="flex flex-col items-center gap-2 pointer-events-auto pb-1">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="storybook-panel rounded-2xl p-1 flex items-center gap-1">
            {modes.map(({ id, label, icon: Icon }) => {
              const active = controlMode === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    sound.unlock();
                    sound.playClick();
                    setControlMode(id);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active ? 'bg-sky-400 text-sky-950' : 'text-amber-50/85 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="storybook-panel rounded-2xl p-1 flex items-center gap-1" aria-label={lang === 'en' ? 'Difficulty' : 'مستوى الصعوبة'}>
            {([
              { id: 'easy', ar: 'سهل', en: 'Easy' },
              { id: 'normal', ar: 'متوسط', en: 'Normal' },
              { id: 'hard', ar: 'صعب', en: 'Hard' },
              { id: 'expert', ar: 'خبير', en: 'Expert' },
            ] as const).map((option) => (
              <button
                key={option.id}
                onClick={() => {
                  sound.unlock();
                  sound.playClick();
                  setDifficulty(option.id);
                }}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-black cursor-pointer transition-colors ${
                  difficulty === option.id
                    ? option.id === 'expert' ? 'bg-rose-600 text-white' : option.id === 'hard' ? 'bg-orange-500 text-white' : 'bg-emerald-500 text-emerald-950'
                    : 'text-amber-50/85 hover:bg-white/10'
                }`}
              >
                {lang === 'en' ? option.en : option.ar}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              toggleChallengeMode();
            }}
            className={`rounded-2xl px-3 py-2 text-xs font-black border-2 flex items-center gap-1.5 cursor-pointer transition-transform ${
              challengeMode
                ? 'bg-orange-500 border-yellow-200 text-white scale-[1.03]'
                : 'storybook-panel text-amber-100/90 hover:text-white'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>{t(lang, 'challengeMode')}</span>
          </button>

          <button
            onClick={() => {
              sound.unlock();
              sound.playClick();
              toggleRushMode();
            }}
            className={`rounded-2xl px-3 py-2 text-xs font-black border-2 flex items-center gap-1.5 cursor-pointer transition-transform ${
              rushMode
                ? 'bg-purple-600 border-yellow-200 text-white scale-[1.03]'
                : 'storybook-panel text-amber-100/90 hover:text-white'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>{t(lang, 'rushMode')}</span>
          </button>
        </div>

        {/* Room selector strip */}
        <div className="storybook-panel rounded-2xl p-1.5 flex flex-wrap items-center justify-center gap-1 max-w-[96vw]">
          {LEVELS.map((lvl, idx) => {
            const stars = bestStars[lvl.id] ?? 0;
            const active = selectedLevel === idx;
            return (
              <button
                key={lvl.id}
                onClick={() => {
                  sound.unlock();
                  sound.playRoomPreview();
                  setSelectedLevel(idx);
                  useGameStore.setState({ levelIndex: idx });
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-transform duration-150 ${
                  active ? 'bg-amber-400 text-amber-950 scale-[1.03]' : 'text-amber-50/85 hover:bg-white/10'
                }`}
              >
                <span className="tabular-nums opacity-70">{idx + 1}.</span>
                <span>{roomDisplayName(lvl.id, lvl.name, lvl.englishName, lang)}</span>
                {stars > 0 && (
                  <span className="flex items-center -mr-0.5">
                    <StarIcon filled className="w-3 h-3" />
                    <span className="text-[10px] tabular-nums">{stars}</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          onClick={() => {
            sound.unlock();
            startGame(selectedLevel, { rush: rushMode });
            if (!hasSeenStory) {
              setStoryOpen(true);
            }
          }}
          className="btn-amber rounded-2xl px-10 py-3 text-lg sm:text-xl font-black flex items-center gap-3 cursor-pointer"
        >
          <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
          <span>{rushMode ? t(lang, 'rushMode') : t(lang, 'startGame')}</span>
        </button>

        <div className="text-[11px] sm:text-xs font-semibold text-amber-50/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
          {controlMode === 'coop' ? (
            <>
              <span>P1: WASD + E + Shift</span>
              <span className="opacity-45">·</span>
              <span>P2: Arrows + Enter + .</span>
              <span className="opacity-45">·</span>
              <span>L: {t(lang, 'lightingSunset')}</span>
            </>
          ) : (
            <>
              <span>WASD / Arrows</span>
              <span className="opacity-45">·</span>
              <span>E / Space: {t(lang, 'actionBtn')}</span>
              <span className="opacity-45">·</span>
              <span>Shift: {t(lang, 'dashBtn')}</span>
              <span className="opacity-45">·</span>
              <span>Tab: {t(lang, 'switchBtn')}</span>
              <span className="opacity-45">·</span>
              <span>L: {t(lang, 'lightingSunset')}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
