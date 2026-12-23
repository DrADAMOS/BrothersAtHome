import { useState } from 'react';
import {
  Award,
  Bot,
  CalendarCheck2,
  ChevronDown,
  ChevronUp,
  Flame,
  Hand,
  Heart,
  MapPin,
  Music,
  Music2,
  PackageCheck,
  Paintbrush,
  Pause,
  Repeat2,
  RotateCcw,
  RotateCw,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Sun,
  Sunset,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { LEVELS, type Brother } from '../game/levels';
import { roomDisplayName, t, trItem } from '../game/i18n';
import { countClaimableDaily } from '../game/quests';
import { getLevelTimers, useGameStore } from '../game/store';
import { sound } from '../game/audio';
import { CoinIcon, StarIcon } from './Icons';

interface GameHUDProps {
  onPickupAction: () => void;
  onDash: () => void;
  onVirtualMove: (x: number, z: number) => void;
  onOrbitCamera: (delta: number) => void;
  onZoomCamera: (delta: number) => void;
}

function formatClock(sec: number): string {
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export default function GameHUD({
  onPickupAction,
  onDash,
  onVirtualMove,
  onOrbitCamera,
  onZoomCamera,
}: GameHUDProps) {
  const phase = useGameStore((s) => s.phase);
  const lang = useGameStore((s) => s.lang);
  const levelIndex = useGameStore((s) => s.levelIndex);
  const controlMode = useGameStore((s) => s.controlMode);
  const challengeMode = useGameStore((s) => s.challengeMode);
  const rushMode = useGameStore((s) => s.rushMode);
  const rushTimeLeft = useGameStore((s) => s.rushTimeLeft);
  const rushScore = useGameStore((s) => s.rushScore);
  const rushCombo = useGameStore((s) => s.rushCombo);
  const teamCombo = useGameStore((s) => s.teamCombo);
  const powerUpActiveSec = useGameStore((s) => s.powerUpActiveSec);
  const lightingMode = useGameStore((s) => s.lightingMode);
  const activeBrother = useGameStore((s) => s.activeBrother);
  const money = useGameStore((s) => s.money);
  const raceScores = useGameStore((s) => s.raceScores);
  const collected = useGameStore((s) => s.collected);
  const carried = useGameStore((s) => s.carried);
  const levelElapsed = useGameStore((s) => s.levelElapsed);
  const muted = useGameStore((s) => s.muted);
  const volume = useGameStore((s) => s.volume);
  const ambienceEnabled = useGameStore((s) => s.ambienceEnabled);
  const musicEnabled = useGameStore((s) => s.musicEnabled);
  const dockCollapsed = useGameStore((s) => s.dockCollapsed);
  const prompts = useGameStore((s) => s.prompts);
  const banter = useGameStore((s) => s.banter);
  const momBubble = useGameStore((s) => s.momBubble);
  const popups = useGameStore((s) => s.popups);
  const dashReadyPct = useGameStore((s) => s.dashReadyPct);
  const toast = useGameStore((s) => s.toast);

  const setActiveBrother = useGameStore((s) => s.setActiveBrother);
  const toggleBrother = useGameStore((s) => s.toggleBrother);
  const setControlMode = useGameStore((s) => s.setControlMode);
  const togglePause = useGameStore((s) => s.togglePause);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const setVolume = useGameStore((s) => s.setVolume);
  const toggleAmbience = useGameStore((s) => s.toggleAmbience);
  const toggleMusic = useGameStore((s) => s.toggleMusic);
  const toggleLighting = useGameStore((s) => s.toggleLighting);
  const setShopOpen = useGameStore((s) => s.setShopOpen);
  const setQuestsOpen = useGameStore((s) => s.setQuestsOpen);
  const setRecordsOpen = useGameStore((s) => s.setRecordsOpen);
  const setHouseMapOpen = useGameStore((s) => s.setHouseMapOpen);
  const setAchievementsOpen = useGameStore((s) => s.setAchievementsOpen);
  const setSupermarketOpen = useGameStore((s) => s.setSupermarketOpen);
  const customizerOpen = useGameStore((s) => s.customizerOpen);
  const setCustomizerOpen = useGameStore((s) => s.setCustomizerOpen);
  const daily = useGameStore((s) => s.daily);
  const bonusCoins = useGameStore((s) => s.bonusCoins);
  const spentCoins = useGameStore((s) => s.spentCoins);
  const setDockCollapsed = useGameStore((s) => s.setDockCollapsed);
  const [audioOpen, setAudioOpen] = useState(false);

  const level = LEVELS[levelIndex] ?? LEVELS[0];
  const timers = getLevelTimers(level, challengeMode);
  const zainItems = level.items.filter((i) => i.owner === 'zain');
  const yasserItems = level.items.filter((i) => i.owner === 'yasser');
  const zainDone = level.isCompetitive ? raceScores.zain : zainItems.filter((i) => collected[i.id]).length;
  const yasserDone = level.isCompetitive ? raceScores.yasser : yasserItems.filter((i) => collected[i.id]).length;
  const partsRemaining = level.items.filter((i) => !collected[i.id]).length;
  const zainCarried = level.items.find((i) => i.id === carried.zain);
  const yasserCarried = level.items.find((i) => i.id === carried.yasser);
  const totalAvailable = Math.max(0, money.zain + money.yasser + bonusCoins - spentCoins);
  const claimable = countClaimableDaily(daily);
  const activeDashPct = dashReadyPct[controlMode === 'coop' ? 'zain' : activeBrother] ?? 1;

  const currentStarsPace =
    levelElapsed <= timers.threeStarSeconds ? 3 : levelElapsed <= timers.parSeconds ? 2 : 1;

  const cycleMode = () => {
    const next = controlMode === 'ai' ? 'coop' : controlMode === 'coop' ? 'solo' : 'ai';
    setControlMode(next);
    sound.playClick();
  };

  if (phase !== 'playing' || customizerOpen) return null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Floating Coin/Score Popups */}
      {popups.map((pop) => (
        <div
          key={pop.id}
          className="fixed -translate-x-1/2 -translate-y-full pointer-events-none z-30 font-black text-base sm:text-lg drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
          style={{ left: pop.screenX, top: pop.screenY }}
        >
          <span
            className={
              pop.color === 'blue'
                ? 'text-sky-300'
                : pop.color === 'red'
                  ? 'text-rose-300'
                  : pop.color === 'green'
                    ? 'text-emerald-300'
                    : 'text-yellow-300'
            }
          >
            {pop.text}
          </span>
        </div>
      ))}

      {/* Mom NPC speech bubble */}
      {momBubble && (
        <div
          key={`mom-${momBubble.id}`}
          className="fixed -translate-x-1/2 -translate-y-full pointer-events-none z-20"
          style={{ left: momBubble.screenX, top: momBubble.screenY }}
        >
          <div className="px-3 py-1.5 rounded-2xl border-2 border-teal-400 bg-teal-950/92 text-teal-50 text-xs font-black shadow-lg whitespace-nowrap">
            {momBubble.text}
          </div>
        </div>
      )}

      {/* Projected Banter Speech Bubbles above Zain & Yasser */}
      {(['zain', 'yasser'] as const).map((b) => {
        const bubble = banter[b];
        if (!bubble) return null;
        return (
          <div
            key={`${b}-${bubble.id}`}
            className="fixed -translate-x-1/2 -translate-y-full pointer-events-none z-20"
            style={{ left: bubble.screenX, top: bubble.screenY }}
          >
            <div
              className={`px-2.5 py-1 rounded-2xl border-2 text-xs font-black shadow-md whitespace-nowrap ${
                b === 'zain'
                  ? 'bg-white border-blue-400 text-blue-950'
                  : 'bg-white border-red-400 text-red-950'
              }`}
            >
              {bubble.text}
            </div>
          </div>
        );
      })}

      {/* Dual Simultaneous Action Prompts (supports both brothers in co-op!) */}
      {(['zain', 'yasser'] as Brother[]).map((b) => {
        const p = prompts[b];
        if (!p) return null;
        return (
          <div
            key={`prompt-${b}`}
            className="fixed -translate-x-1/2 -translate-y-full pointer-events-none z-20"
            style={{ left: p.screenX, top: p.screenY }}
          >
            <div
              className={`px-3 py-1.5 rounded-xl border-2 text-xs sm:text-sm font-extrabold shadow-lg flex items-center gap-2 whitespace-nowrap ${
                p.kind === 'drop'
                  ? 'bg-emerald-950/95 border-emerald-400 text-emerald-50'
                  : p.kind === 'spill' || p.kind === 'chore'
                    ? 'bg-amber-950/95 border-amber-300 text-amber-50'
                    : p.kind === 'cat'
                      ? 'bg-rose-950/95 border-rose-300 text-rose-50'
                      : p.kind === 'highfive'
                        ? 'bg-yellow-500 border-white text-amber-950'
                        : p.canCollect
                          ? b === 'zain'
                            ? 'bg-blue-950/95 border-blue-400 text-blue-50'
                            : 'bg-red-950/95 border-red-400 text-red-50'
                          : 'bg-stone-900/92 border-amber-400/70 text-amber-200'
              }`}
            >
              {p.kind === 'drop' ? (
                <>
                  <PackageCheck className="w-4 h-4 text-emerald-300" />
                  <span>{p.label}</span>
                </>
              ) : p.kind === 'spill' ? (
                <>
                  <span className="key-cap">{p.actionKey}</span>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>{p.label}</span>
                </>
              ) : p.kind === 'chore' ? (
                <>
                  <span className="key-cap">{p.actionKey}</span>
                  <Wrench className="w-3.5 h-3.5 text-yellow-300" />
                  <span>{p.label}</span>
                </>
              ) : p.kind === 'cat' ? (
                <>
                  <span className="key-cap">{p.actionKey}</span>
                  <Heart className="w-3.5 h-3.5 text-rose-300" />
                  <span>{p.label}</span>
                </>
              ) : p.kind === 'highfive' ? (
                <>
                  <span className="key-cap">{p.actionKey}</span>
                  <span>{p.label}</span>
                </>
              ) : p.kind === 'pass' ? (
                <>
                  <span className="key-cap">{p.actionKey}</span>
                  <span>{p.label}</span>
                </>
              ) : p.canCollect ? (
                <>
                  <span className="key-cap">{p.actionKey}</span>
                  <span>
                    {t(lang, 'pickUp')} {p.label}
                  </span>
                </>
              ) : (
                <span>
                  {t(lang, 'belongsTo')} {p.owner === 'zain' ? t(lang, 'zain') : t(lang, 'yasser')}
                </span>
              )}
            </div>
          </div>
        );
      })}

      {/* Top Perimeter Status Strip */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Zain Card */}
        <button
          onClick={() => controlMode !== 'coop' && setActiveBrother('zain')}
          className={`pointer-events-auto text-start rounded-2xl px-3.5 py-2 sm:px-4 sm:py-2.5 border-2 min-w-[132px] sm:min-w-[168px] cursor-pointer transition-transform duration-150 ${
            controlMode === 'coop' || activeBrother === 'zain'
              ? 'brother-active-zain scale-[1.03]'
              : 'storybook-panel opacity-85 hover:opacity-100'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-blue-400 border border-white/80 inline-block" />
              <span className="text-base sm:text-lg font-black leading-none">{t(lang, 'zain')}</span>
            </div>
            {controlMode === 'coop' ? (
              <span className="text-[10px] font-bold bg-blue-400/30 text-blue-100 px-1.5 py-0.5 rounded-md">
                P1 · WASD
              </span>
            ) : activeBrother === 'zain' ? (
              <span className="text-[10px] font-bold bg-blue-400/25 text-blue-100 px-1.5 py-0.5 rounded-md">
                {t(lang, 'active')}
              </span>
            ) : controlMode === 'ai' ? (
              <span className="text-[10px] font-bold bg-emerald-400/20 text-emerald-100 px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                <Bot className="w-3 h-3" /> {t(lang, 'auto')}
              </span>
            ) : null}
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-bold">
            <span className="flex items-center gap-1 text-amber-300 tabular-nums">
              <CoinIcon className="w-4 h-4" />
              {money.zain}
            </span>
            {!rushMode && (
              <span className="text-blue-100/90 tabular-nums">
                {level.isCompetitive ? `🏆 ${zainDone}` : `${zainDone}/${zainItems.length} ${t(lang, 'tasks')}`}
              </span>
            )}
          </div>
          {zainCarried && (
            <div className="mt-1 text-[10px] font-extrabold text-amber-200 truncate">
              📦 {t(lang, 'carrying')}: {trItem(zainCarried.label, lang)}
            </div>
          )}
        </button>

        {/* Center Level / Rush Badge + Quick Toasts */}
        <div className="flex flex-col items-center gap-1.5">
          {rushMode ? (
            <div className="storybook-panel rounded-2xl px-4 py-1.5 sm:px-5 sm:py-2 flex items-center gap-3 border-2 border-purple-400/80">
              <div className="text-center">
                <div className="text-[10px] font-black text-purple-300 flex items-center justify-center gap-1">
                  <Zap className="w-3 h-3" /> {t(lang, 'rushMode')}
                </div>
                <div
                  className={`text-lg font-black tabular-nums leading-tight ${
                    rushTimeLeft <= 12 ? 'text-rose-400' : 'text-amber-50'
                  }`}
                >
                  {formatClock(rushTimeLeft)}
                </div>
              </div>
              <div className="h-7 w-px bg-amber-200/20" />
              <div className="text-center">
                <div className="text-[10px] font-bold text-amber-300">×{rushCombo}</div>
                <div className="text-lg font-black text-yellow-300 tabular-nums leading-tight">
                  {rushScore}
                </div>
              </div>
            </div>
          ) : level.isCompetitive ? (
            <div className="storybook-panel rounded-2xl px-4 py-1.5 sm:px-5 sm:py-2 flex items-center gap-3 border-2 border-amber-400/90">
              <div className="text-center">
                <div className="text-[10px] font-black text-sky-300">{t(lang, 'zain')}</div>
                <div className="text-xl font-black text-sky-200 tabular-nums leading-tight">{raceScores.zain}</div>
              </div>
              <div className="flex flex-col items-center px-2">
                <span className="text-[10px] font-black text-amber-300">{t(lang, 'raceMode')}</span>
                <span className="text-sm font-black text-yellow-300 tabular-nums">{formatClock(levelElapsed)}</span>
                <span className="text-[10px] font-bold text-amber-100/85 tabular-nums">
                  {partsRemaining} {t(lang, 'partsLeft')}
                </span>
              </div>
              <div className="text-center">
                <div className="text-[10px] font-black text-rose-300">{t(lang, 'yasser')}</div>
                <div className="text-xl font-black text-rose-200 tabular-nums leading-tight">{raceScores.yasser}</div>
              </div>
            </div>
          ) : (
            <div className="storybook-panel rounded-2xl px-3.5 py-1.5 sm:px-5 sm:py-2 flex items-center gap-3">
              <div className="text-center">
                <div className="text-[10px] sm:text-[11px] font-bold text-amber-300 leading-tight tabular-nums flex items-center justify-center gap-1">
                  <span>
                    {t(lang, 'levelOf')} {levelIndex + 1} {t(lang, 'of')} {LEVELS.length}
                  </span>
                  {level.isHardSearch && (
                    <span className="inline-flex items-center bg-amber-500 text-amber-950 px-1.5 rounded text-[9px] font-black">
                      {t(lang, 'hardSearch')}
                    </span>
                  )}
                  {challengeMode && (
                    <span className="inline-flex items-center gap-0.5 bg-orange-500 text-white px-1.5 rounded text-[9px] font-black">
                      <Flame className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>
                <div className="text-sm sm:text-lg font-black text-amber-50 leading-tight">
                  {roomDisplayName(level.id, level.name, level.englishName, lang)}
                </div>
              </div>
              <div className="h-7 w-px bg-amber-200/20 hidden sm:block" />
              <div className="hidden sm:flex flex-col items-center gap-0.5">
                <div className="flex items-center">
                  {[1, 2, 3].map((i) => (
                    <StarIcon key={i} filled={i <= currentStarsPace} className="w-4 h-4" />
                  ))}
                </div>
                <div className="text-[11px] font-bold text-amber-100/85 tabular-nums leading-none">
                  {formatClock(levelElapsed)}
                </div>
              </div>
            </div>
          )}

          {(teamCombo > 1 || powerUpActiveSec > 0) && (
            <div className="flex items-center gap-1.5">
              {teamCombo > 1 && (
                <div className="rounded-xl px-2.5 py-0.5 text-[11px] font-black bg-emerald-500 border-2 border-emerald-200 text-emerald-950 shadow-sm tabular-nums">
                  🤝 {t(lang, 'teamCombo')} ×{teamCombo}
                </div>
              )}
              {powerUpActiveSec > 0 && (
                <div className="rounded-xl px-2.5 py-0.5 text-[11px] font-black bg-yellow-400 border-2 border-amber-100 text-amber-950 shadow-sm flex items-center gap-1 tabular-nums">
                  <Star className="w-3 h-3 fill-current" />
                  <span>{t(lang, 'powerUpStar')} {powerUpActiveSec}s</span>
                </div>
              )}
            </div>
          )}

          {toast && (
            <div
              key={toast.id}
              className={`animate-toast rounded-xl px-3 py-1 text-xs sm:text-sm font-extrabold border-2 shadow-md ${
                toast.tone === 'zain'
                  ? 'bg-blue-900/95 border-blue-400 text-blue-50'
                  : toast.tone === 'yasser'
                    ? 'bg-red-900/95 border-red-400 text-red-50'
                    : toast.tone === 'warn'
                      ? 'bg-amber-950/95 border-amber-400 text-amber-200'
                      : 'bg-amber-500 border-yellow-200 text-amber-950'
              }`}
            >
              {toast.text}
            </div>
          )}
        </div>

        {/* Yasser Card + Quick Buttons */}
        <div className="flex items-start gap-2">
          <div className="hidden md:flex flex-col gap-1.5 pointer-events-auto">
            <button
              onClick={() => {
                sound.playClick();
                toggleMute();
              }}
              className="btn-secondary rounded-xl p-2 cursor-pointer"
              title={muted ? t(lang, 'unmute') : t(lang, 'mute')}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                sound.playClick();
                togglePause();
              }}
              className="btn-secondary rounded-xl p-2 cursor-pointer"
              title={t(lang, 'paused')}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => controlMode !== 'coop' && setActiveBrother('yasser')}
            className={`pointer-events-auto text-start rounded-2xl px-3.5 py-2 sm:px-4 sm:py-2.5 border-2 min-w-[132px] sm:min-w-[168px] cursor-pointer transition-transform duration-150 ${
              controlMode === 'coop' || activeBrother === 'yasser'
                ? 'brother-active-yasser scale-[1.03]'
                : 'storybook-panel opacity-85 hover:opacity-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-400 border border-white/80 inline-block" />
                <span className="text-base sm:text-lg font-black leading-none">{t(lang, 'yasser')}</span>
              </div>
              {controlMode === 'coop' ? (
                <span className="text-[10px] font-bold bg-red-400/30 text-red-100 px-1.5 py-0.5 rounded-md">
                  P2 · Arrows
                </span>
              ) : activeBrother === 'yasser' ? (
                <span className="text-[10px] font-bold bg-red-400/25 text-red-100 px-1.5 py-0.5 rounded-md">
                  {t(lang, 'active')}
                </span>
              ) : controlMode === 'ai' ? (
                <span className="text-[10px] font-bold bg-emerald-400/20 text-emerald-100 px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                  <Bot className="w-3 h-3" /> {t(lang, 'auto')}
                </span>
              ) : null}
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-bold">
              <span className="flex items-center gap-1 text-amber-300 tabular-nums">
                <CoinIcon className="w-4 h-4" />
                {money.yasser}
              </span>
              {!rushMode && (
                <span className="text-red-100/90 tabular-nums">
                  {level.isCompetitive ? `🏆 ${yasserDone}` : `${yasserDone}/${yasserItems.length} ${t(lang, 'tasks')}`}
                </span>
              )}
            </div>
            {yasserCarried && (
              <div className="mt-1 text-[10px] font-extrabold text-amber-200 truncate">
                📦 {t(lang, 'carrying')}: {trItem(yasserCarried.label, lang)}
              </div>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Bottom Control Dock */}
      <div className="flex flex-col items-center">
        {/* Mobile Touch Controls */}
        <div className="flex sm:hidden items-end justify-between w-full mb-2 px-1 pointer-events-auto">
          <div className="grid grid-cols-3 gap-1 w-28 h-28">
            <div />
            <button
              onPointerDown={() => onVirtualMove(0, -1)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="btn-secondary rounded-xl font-black text-sm"
            >
              ▲
            </button>
            <div />
            <button
              onPointerDown={() => onVirtualMove(-1, 0)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="btn-secondary rounded-xl font-black text-sm"
            >
              ◀
            </button>
            <button
              onPointerDown={() => onVirtualMove(0, 1)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="btn-secondary rounded-xl font-black text-sm"
            >
              ▼
            </button>
            <button
              onPointerDown={() => onVirtualMove(1, 0)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="btn-secondary rounded-xl font-black text-sm"
            >
              ▶
            </button>
          </div>
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={onDash}
              className="btn-secondary rounded-full w-12 h-12 flex items-center justify-center"
              aria-label={t(lang, 'dashBtn')}
            >
              <Zap className={`w-5 h-5 ${activeDashPct >= 1 ? 'text-yellow-300' : 'opacity-40'}`} />
            </button>
            <button
              onClick={onPickupAction}
              className="btn-amber rounded-full w-16 h-16 flex flex-col items-center justify-center text-xs font-black"
            >
              <Hand className="w-6 h-6" />
              <span>{t(lang, 'actionBtn')}</span>
            </button>
          </div>
        </div>

        {/* Audio & Lighting Popover */}
        {audioOpen && !dockCollapsed && (
          <div className="pointer-events-auto storybook-panel animate-modal-pop rounded-2xl px-4 py-3 mb-2 w-72 flex flex-col gap-2.5 text-xs font-bold text-amber-50">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-amber-200">
                <Volume2 className="w-4 h-4" />
                <span>{t(lang, 'soundVolume')}</span>
              </span>
              <span className="tabular-nums text-amber-300">
                {muted ? t(lang, 'mute') : `${Math.round(volume * 100)}%`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer"
            />
            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-amber-100/15">
              <button
                onClick={() => {
                  toggleAmbience();
                  sound.playClick();
                }}
                className={`rounded-xl py-1.5 px-2 flex items-center justify-center gap-1 border cursor-pointer ${
                  ambienceEnabled
                    ? 'bg-emerald-700/80 border-emerald-400 text-emerald-50'
                    : 'bg-stone-800 border-stone-600 text-stone-300'
                }`}
              >
                <Music2 className="w-3.5 h-3.5" />
                <span>{t(lang, 'roomAmbience')}</span>
              </button>
              <button
                onClick={() => {
                  toggleMusic();
                  sound.playClick();
                }}
                className={`rounded-xl py-1.5 px-2 flex items-center justify-center gap-1 border cursor-pointer ${
                  musicEnabled
                    ? 'bg-sky-700/80 border-sky-400 text-sky-50'
                    : 'bg-stone-800 border-stone-600 text-stone-300'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                <span>{t(lang, 'musicBox')}</span>
              </button>
              <button
                onClick={() => {
                  toggleLighting();
                  sound.playClick();
                }}
                className={`rounded-xl py-1.5 px-2 flex items-center justify-center gap-1 border cursor-pointer ${
                  lightingMode === 'sunset'
                    ? 'bg-orange-700/85 border-orange-300 text-orange-50'
                    : 'bg-amber-700/60 border-amber-300 text-amber-50'
                }`}
              >
                {lightingMode === 'sunset' ? (
                  <Sunset className="w-3.5 h-3.5" />
                ) : (
                  <Sun className="w-3.5 h-3.5" />
                )}
                <span>{lightingMode === 'sunset' ? t(lang, 'lightingSunset') : t(lang, 'lightingDay')}</span>
              </button>
              <button
                onClick={() => {
                  toggleMute();
                  if (muted) sound.playClick();
                }}
                className={`rounded-xl py-1.5 px-2 border cursor-pointer ${
                  muted
                    ? 'bg-red-800/85 border-red-400 text-red-50'
                    : 'bg-stone-800 border-stone-600 text-amber-100'
                }`}
              >
                {muted ? t(lang, 'unmute') : t(lang, 'mute')}
              </button>
            </div>
          </div>
        )}

        {/* Collapse Tab */}
        <button
          onClick={() => {
            setDockCollapsed(!dockCollapsed);
            if (!dockCollapsed) setAudioOpen(false);
          }}
          className="pointer-events-auto storybook-panel border-b-0 rounded-t-xl px-3 py-0.5 text-[11px] font-bold text-amber-200/90 hover:text-white flex items-center gap-1 cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>{t(lang, 'showControls')}</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>{t(lang, 'hide')}</span>
            </>
          )}
        </button>

        {/* Horizontal Dock */}
        <div
          className={`pointer-events-auto transition-all duration-200 ease-out overflow-hidden ${
            dockCollapsed ? 'max-h-0 opacity-0 translate-y-2' : 'max-h-24 opacity-100 translate-y-0'
          }`}
        >
          <div className="storybook-panel rounded-2xl px-3 py-2 sm:px-4 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-[96vw]">
            {controlMode !== 'coop' && (
              <button
                onClick={toggleBrother}
                className="btn-secondary rounded-xl px-2.5 py-1.5 text-xs sm:text-sm font-extrabold flex items-center gap-1 cursor-pointer"
              >
                <Repeat2 className="w-4 h-4 text-amber-300" />
                <span className="hidden sm:inline">{t(lang, 'switchBtn')}</span>
                <span className="key-cap hidden md:inline-flex">Tab</span>
              </button>
            )}

            <button
              onClick={onPickupAction}
              className="btn-amber rounded-xl px-3 py-1.5 text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Hand className="w-4 h-4" />
              <span>{t(lang, 'actionBtn')}</span>
              <span className="key-cap hidden md:inline-flex">E</span>
            </button>

            <button
              onClick={onDash}
              className="relative overflow-hidden btn-secondary rounded-xl px-2.5 py-1.5 text-xs sm:text-sm font-extrabold flex items-center gap-1 cursor-pointer"
              title={t(lang, 'dashBtn')}
            >
              <span
                className="absolute inset-y-0 left-0 bg-yellow-400/25 pointer-events-none transition-all duration-100"
                style={{ width: `${Math.round(activeDashPct * 100)}%` }}
              />
              <Zap className={`w-4 h-4 relative ${activeDashPct >= 1 ? 'text-yellow-300' : 'opacity-45'}`} />
              <span className="relative hidden sm:inline">{t(lang, 'dashBtn')}</span>
              <span className="key-cap hidden md:inline-flex relative">Shift</span>
            </button>

            <button
              onClick={cycleMode}
              className="btn-secondary rounded-xl px-2.5 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
            >
              {controlMode === 'coop' ? (
                <Users className="w-4 h-4 text-sky-300" />
              ) : controlMode === 'ai' ? (
                <Bot className="w-4 h-4 text-emerald-300" />
              ) : (
                <Repeat2 className="w-4 h-4 text-amber-300" />
              )}
              <span className="hidden md:inline">
                {controlMode === 'ai'
                  ? t(lang, 'modeAI')
                  : controlMode === 'coop'
                    ? t(lang, 'modeCoop')
                    : t(lang, 'modeSolo')}
              </span>
            </button>

            <button
              onClick={() => {
                sound.playClick();
                setHouseMapOpen(true);
              }}
              className="btn-secondary rounded-xl px-2 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              title={t(lang, 'houseMap')}
            >
              <MapPin className="w-4 h-4 text-emerald-300" />
            </button>

            <button
              onClick={() => {
                sound.playClick();
                setQuestsOpen(true);
              }}
              className="btn-secondary rounded-xl px-2.5 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              title={t(lang, 'quests')}
            >
              <CalendarCheck2 className="w-4 h-4 text-amber-300" />
              {claimable > 0 && (
                <span className="inline-flex items-center justify-center min-w-[1.15rem] h-4.5 px-1 rounded-md bg-amber-400 text-amber-950 text-[10px] font-black tabular-nums">
                  {claimable}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                sound.playClick();
                setShopOpen(true);
              }}
              className="btn-secondary rounded-xl px-2.5 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              title={t(lang, 'shop')}
            >
              <ShoppingBag className="w-4 h-4 text-amber-300" />
              <span className="flex items-center gap-0.5 text-amber-300 tabular-nums">
                <CoinIcon className="w-3.5 h-3.5" />
                {totalAvailable}
              </span>
            </button>

            <button
              onClick={() => {
                sound.playClick();
                setSupermarketOpen(true);
              }}
              className="btn-secondary rounded-xl px-2 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              title={t(lang, 'supermarket')}
            >
              <ShoppingCart className="w-4 h-4 text-red-300" />
            </button>

            <button
              onClick={() => {
                sound.playClick();
                setCustomizerOpen(true, level.id === 'playroom' ? 'playroom' : 'bedroom');
              }}
              className="btn-secondary rounded-xl px-2 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              title={t(lang, 'decorateRooms')}
            >
              <Paintbrush className="w-4 h-4 text-amber-300" />
            </button>

            <button
              onClick={() => {
                sound.playClick();
                setAchievementsOpen(true);
              }}
              className="hidden sm:flex btn-secondary rounded-xl px-2 py-1.5 text-xs font-extrabold items-center gap-1 cursor-pointer"
              title={t(lang, 'achievements')}
            >
              <Award className="w-4 h-4 text-yellow-300" />
            </button>

            <button
              onClick={() => {
                sound.playClick();
                setRecordsOpen(true);
              }}
              className="hidden sm:flex btn-secondary rounded-xl px-2 py-1.5 text-xs font-extrabold items-center gap-1 cursor-pointer"
              title={t(lang, 'records')}
            >
              <Trophy className="w-4 h-4 text-amber-300" />
            </button>

            <div className="hidden lg:flex items-center gap-0.5 border-s border-amber-200/20 ps-1.5">
              <button
                onClick={() => onOrbitCamera(-0.16)}
                className="btn-secondary rounded-lg p-1.5 cursor-pointer"
                title={t(lang, 'rotateLeft')}
                aria-label={t(lang, 'rotateLeft')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onOrbitCamera(0.16)}
                className="btn-secondary rounded-lg p-1.5 cursor-pointer"
                title={t(lang, 'rotateRight')}
                aria-label={t(lang, 'rotateRight')}
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onZoomCamera(-0.1)}
                className="btn-secondary rounded-lg p-1.5 cursor-pointer"
                title={t(lang, 'zoomIn')}
                aria-label={t(lang, 'zoomIn')}
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onZoomCamera(0.1)}
                className="btn-secondary rounded-lg p-1.5 cursor-pointer"
                title={t(lang, 'zoomOut')}
                aria-label={t(lang, 'zoomOut')}
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={() => {
                sound.playClick();
                setAudioOpen((v) => !v);
              }}
              className={`rounded-xl px-2 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer border-2 ${
                audioOpen ? 'bg-amber-400 border-yellow-200 text-amber-950' : 'btn-secondary'
              }`}
              title={t(lang, 'soundVolume')}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
            </button>

            <button
              onClick={() => {
                sound.playClick();
                togglePause();
              }}
              className="md:hidden btn-secondary rounded-xl p-1.5 cursor-pointer"
              aria-label={t(lang, 'paused')}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
