import { create } from 'zustand';
import { loadDifficultyData, recordStars } from './difficultySave';
import { LEVELS, type Brother, type LevelConfig } from './levels';
import { ACHIEVEMENTS, type Lang } from './i18n';
import {
  createOrRefreshDailyState,
  DAILY_CHEST_REWARD,
  getTodayKey,
  getYesterdayKey,
  type DailyQuestsState,
} from './quests';
import { getHatDef, getOutfitDef, type HatId, type OutfitId } from './wardrobe';
import { getSupermarketItem, type SupermarketItemId } from './supermarket';
import {
  BEDROOM_ADDONS,
  BEDROOM_BEDDINGS,
  BEDROOM_RUGS,
  BEDROOM_WALLS,
  PLAYROOM_ADDONS,
  PLAYROOM_BEANBAGS,
  PLAYROOM_MATS,
  PLAYROOM_WALLS,
  defaultRoomCustom,
  findAddon,
  findOption,
  type BedroomAddonId,
  type BedroomRugId,
  type BedroomWallId,
  type BeddingId,
  type BeanbagId,
  type CustomizableRoomId,
  type PlaymatId,
  type PlayroomAddonId,
  type PlayroomWallId,
  type RoomCustomState,
} from './roomCustomization';

export type GamePhase =
  | 'menu'
  | 'playing'
  | 'paused'
  | 'levelComplete'
  | 'gameComplete'
  | 'rushOver';
export type ControlMode = 'ai' | 'coop' | 'solo';
export type LightingMode = 'day' | 'sunset';
export type Difficulty = 'easy' | 'normal' | 'hard' | 'expert';
export type StarsByDifficulty = Record<Difficulty, Record<string, number>>;

export const CHALLENGE_TIME_MULT = 0.78;
export const RUSH_START_SECONDS = 65;

export function getLevelTimers(level: LevelConfig, challengeMode: boolean, difficulty: Difficulty = 'normal') {
  const difficultyMult: Record<Difficulty, number> = { easy: 1.25, normal: 1, hard: 0.86, expert: 0.74 };
  const multiplier = difficultyMult[difficulty] * (challengeMode ? CHALLENGE_TIME_MULT : 1);
  return {
    threeStarSeconds: Math.max(18, Math.round(level.threeStarSeconds * multiplier)),
    parSeconds: Math.max(28, Math.round(level.parSeconds * multiplier)),
  };
}

export interface ItemPrompt {
  itemId: string;
  label: string;
  owner: Brother;
  kind: 'item' | 'drop' | 'spill' | 'wrong' | 'chore' | 'cat' | 'highfive' | 'pass';
  actionKey: string;
  canCollect: boolean;
  screenX: number;
  screenY: number;
}

export interface BanterBubble {
  id: number;
  text: string;
  screenX: number;
  screenY: number;
}

export interface FloatingPopup {
  id: number;
  text: string;
  color: 'gold' | 'blue' | 'red' | 'green';
  screenX: number;
  screenY: number;
}

export interface ToastNotice {
  id: number;
  text: string;
  tone: 'zain' | 'yasser' | 'gold' | 'warn';
}

export interface UpgradesState {
  speedLevel: number; // 0..3
  reachLevel: number; // 0..3
  vacuumTool: boolean;
  zainCrown: boolean;
  zainCape: boolean;
  yasserHat: boolean;
  yasserGlasses: boolean;
  catBowTie: boolean;
  catBell: boolean;
  rainbowDash: boolean;
  trophyShelf: boolean;
  partyBunting: boolean;
  royalRug: boolean;
  ownedHats: Record<Brother, HatId[]>;
  equippedHat: Record<Brother, HatId>;
  ownedOutfits: Record<Brother, OutfitId[]>;
  equippedOutfit: Record<Brother, OutfitId>;
  ownedSupermarketItems: SupermarketItemId[];
  pantryCounts: Partial<Record<SupermarketItemId, number>>;
  roomCustom: RoomCustomState;
}

export interface PlayerStats {
  choresDone: number;
  petsCount: number;
  highFives: number;
  spillsTotal: number;
  challengeWins: number;
}

interface PersistedMeta {
  lang: Lang;
  muted: boolean;
  volume: number;
  ambienceEnabled: boolean;
  musicEnabled: boolean;
  lightingMode: LightingMode;
  controlMode: ControlMode;
  bestStars: Record<string, number>;
  difficulty: Difficulty;
  starsByDifficulty: StarsByDifficulty;
  bestTimes: Record<string, number>;
  bestChallengeTimes: Record<string, number>;
  bestRushScore: number;
  upgrades: UpgradesState;
  daily: DailyQuestsState;
  bonusCoins: number;
  stats: PlayerStats;
  unlockedAchievements: string[];
  hasSeenStory: boolean;
}

const STORAGE_KEY = 'brothers_at_home_save_v1';

const defaultUpgrades: UpgradesState = {
  speedLevel: 0,
  reachLevel: 0,
  vacuumTool: false,
  zainCrown: false,
  zainCape: false,
  yasserHat: false,
  yasserGlasses: false,
  catBowTie: false,
  catBell: false,
  rainbowDash: false,
  trophyShelf: false,
  partyBunting: false,
  royalRug: false,
  ownedHats: { zain: ['none'], yasser: ['none'] },
  equippedHat: { zain: 'none', yasser: 'none' },
  ownedOutfits: { zain: ['default'], yasser: ['default'] },
  equippedOutfit: { zain: 'default', yasser: 'default' },
  ownedSupermarketItems: [],
  pantryCounts: {},
  roomCustom: structuredClone(defaultRoomCustom),
};

const defaultStats: PlayerStats = {
  choresDone: 0,
  petsCount: 0,
  highFives: 0,
  spillsTotal: 0,
  challengeWins: 0,
};

function applyDocumentLang(lang: Lang) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
}

function loadMeta(): PersistedMeta {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        lang: 'ar',
        muted: false,
        volume: 0.8,
        ambienceEnabled: true,
        musicEnabled: true,
        lightingMode: 'day',
        controlMode: 'ai',
        bestStars: {},
        ...loadDifficultyData({}),
        bestTimes: {},
        bestChallengeTimes: {},
        bestRushScore: 0,
        upgrades: { ...defaultUpgrades },
        daily: createOrRefreshDailyState(null),
        bonusCoins: 0,
        stats: { ...defaultStats },
        unlockedAchievements: [],
        hasSeenStory: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedMeta>;
    const mode = parsed.controlMode;
    const lang: Lang = parsed.lang === 'en' ? 'en' : 'ar';
    const lightingMode: LightingMode = parsed.lightingMode === 'sunset' ? 'sunset' : 'day';
    return {
      lang,
      muted: Boolean(parsed.muted),
      volume:
        typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : 0.8,
      ambienceEnabled:
        typeof parsed.ambienceEnabled === 'boolean' ? parsed.ambienceEnabled : true,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      lightingMode,
      controlMode: mode === 'ai' || mode === 'coop' || mode === 'solo' ? mode : 'ai',
      bestStars: parsed.bestStars ?? {},
      ...loadDifficultyData(parsed),
      bestTimes: parsed.bestTimes ?? {},
      bestChallengeTimes: parsed.bestChallengeTimes ?? {},
      bestRushScore: Math.max(0, Number(parsed.bestRushScore ?? 0)),
      upgrades: (() => {
        const legacyZainCrown = Boolean(parsed.upgrades?.zainCrown);
        const legacyYasserHat = Boolean(parsed.upgrades?.yasserHat);
        const rawOwnedHats = parsed.upgrades?.ownedHats;
        const zHats = new Set<HatId>(Array.isArray(rawOwnedHats?.zain) ? rawOwnedHats.zain : ['none']);
        const yHats = new Set<HatId>(Array.isArray(rawOwnedHats?.yasser) ? rawOwnedHats.yasser : ['none']);
        zHats.add('none');
        yHats.add('none');
        if (legacyZainCrown) zHats.add('crown');
        if (legacyYasserHat) yHats.add('chef');

        const rawOwnedOutfits = parsed.upgrades?.ownedOutfits;
        const zOutfits = new Set<OutfitId>(Array.isArray(rawOwnedOutfits?.zain) ? rawOwnedOutfits.zain : ['default']);
        const yOutfits = new Set<OutfitId>(Array.isArray(rawOwnedOutfits?.yasser) ? rawOwnedOutfits.yasser : ['default']);
        zOutfits.add('default');
        yOutfits.add('default');

        const zEqHat: HatId =
          parsed.upgrades?.equippedHat?.zain && zHats.has(parsed.upgrades.equippedHat.zain)
            ? parsed.upgrades.equippedHat.zain
            : legacyZainCrown
              ? 'crown'
              : 'none';
        const yEqHat: HatId =
          parsed.upgrades?.equippedHat?.yasser && yHats.has(parsed.upgrades.equippedHat.yasser)
            ? parsed.upgrades.equippedHat.yasser
            : legacyYasserHat
              ? 'chef'
              : 'none';
        const zEqOutfit: OutfitId =
          parsed.upgrades?.equippedOutfit?.zain && zOutfits.has(parsed.upgrades.equippedOutfit.zain)
            ? parsed.upgrades.equippedOutfit.zain
            : 'default';
        const yEqOutfit: OutfitId =
          parsed.upgrades?.equippedOutfit?.yasser && yOutfits.has(parsed.upgrades.equippedOutfit.yasser)
            ? parsed.upgrades.equippedOutfit.yasser
            : 'default';

        return {
          speedLevel: Math.min(3, Math.max(0, Number(parsed.upgrades?.speedLevel ?? 0))),
          reachLevel: Math.min(3, Math.max(0, Number(parsed.upgrades?.reachLevel ?? 0))),
          vacuumTool: Boolean(parsed.upgrades?.vacuumTool),
          zainCrown: legacyZainCrown || zHats.has('crown'),
          zainCape: Boolean(parsed.upgrades?.zainCape),
          yasserHat: legacyYasserHat || yHats.has('chef'),
          yasserGlasses: Boolean(parsed.upgrades?.yasserGlasses),
          catBowTie: Boolean(parsed.upgrades?.catBowTie),
          catBell: Boolean(parsed.upgrades?.catBell),
          rainbowDash: Boolean(parsed.upgrades?.rainbowDash),
          trophyShelf: Boolean(parsed.upgrades?.trophyShelf),
          partyBunting: Boolean(parsed.upgrades?.partyBunting),
          royalRug: Boolean(parsed.upgrades?.royalRug),
          ownedHats: { zain: Array.from(zHats), yasser: Array.from(yHats) },
          equippedHat: { zain: zEqHat, yasser: yEqHat },
          ownedOutfits: { zain: Array.from(zOutfits), yasser: Array.from(yOutfits) },
          equippedOutfit: { zain: zEqOutfit, yasser: yEqOutfit },
          ownedSupermarketItems: Array.isArray(parsed.upgrades?.ownedSupermarketItems)
            ? (parsed.upgrades!.ownedSupermarketItems as SupermarketItemId[])
            : [],
          pantryCounts:
            parsed.upgrades?.pantryCounts && typeof parsed.upgrades.pantryCounts === 'object'
              ? parsed.upgrades.pantryCounts
              : {},
          roomCustom: (() => {
            const rc = parsed.upgrades?.roomCustom;
            return {
              bedroom: {
                wall: rc?.bedroom?.wall ?? 'cream',
                bedding: rc?.bedroom?.bedding ?? 'blue',
                rug: rc?.bedroom?.rug ?? 'blue',
                deskFlipped: Boolean(rc?.bedroom?.deskFlipped),
                ownedWalls: Array.isArray(rc?.bedroom?.ownedWalls)
                  ? Array.from(new Set(['cream', ...rc.bedroom.ownedWalls])) as BedroomWallId[]
                  : ['cream'],
                ownedBeddings: Array.isArray(rc?.bedroom?.ownedBeddings)
                  ? Array.from(new Set(['blue', ...rc.bedroom.ownedBeddings])) as BeddingId[]
                  : ['blue'],
                ownedRugs: Array.isArray(rc?.bedroom?.ownedRugs)
                  ? Array.from(new Set(['blue', ...rc.bedroom.ownedRugs])) as BedroomRugId[]
                  : ['blue'],
                ownedAddons: Array.isArray(rc?.bedroom?.ownedAddons) ? rc.bedroom.ownedAddons : [],
                activeAddons: Array.isArray(rc?.bedroom?.activeAddons) ? rc.bedroom.activeAddons : [],
              },
              playroom: {
                wall: rc?.playroom?.wall ?? 'vanilla',
                mat: rc?.playroom?.mat ?? 'purple',
                beanbag: rc?.playroom?.beanbag ?? 'pink',
                toyShelfSwapped: Boolean(rc?.playroom?.toyShelfSwapped),
                ownedWalls: Array.isArray(rc?.playroom?.ownedWalls)
                  ? Array.from(new Set(['vanilla', ...rc.playroom.ownedWalls])) as PlayroomWallId[]
                  : ['vanilla'],
                ownedMats: Array.isArray(rc?.playroom?.ownedMats)
                  ? Array.from(new Set(['purple', ...rc.playroom.ownedMats])) as PlaymatId[]
                  : ['purple'],
                ownedBeanbags: Array.isArray(rc?.playroom?.ownedBeanbags)
                  ? Array.from(new Set(['pink', ...rc.playroom.ownedBeanbags])) as BeanbagId[]
                  : ['pink'],
                ownedAddons: Array.isArray(rc?.playroom?.ownedAddons) ? rc.playroom.ownedAddons : [],
                activeAddons: Array.isArray(rc?.playroom?.activeAddons) ? rc.playroom.activeAddons : [],
              },
            };
          })(),
        };
      })(),
      daily: createOrRefreshDailyState(parsed.daily),
      bonusCoins: Math.max(0, Number(parsed.bonusCoins ?? 0)),
      stats: {
        choresDone: Math.max(0, Number(parsed.stats?.choresDone ?? 0)),
        petsCount: Math.max(0, Number(parsed.stats?.petsCount ?? 0)),
        highFives: Math.max(0, Number(parsed.stats?.highFives ?? 0)),
        spillsTotal: Math.max(0, Number(parsed.stats?.spillsTotal ?? 0)),
        challengeWins: Math.max(0, Number(parsed.stats?.challengeWins ?? 0)),
      },
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
      hasSeenStory: Boolean(parsed.hasSeenStory),
    };
  } catch {
    return {
      lang: 'ar',
      muted: false,
      volume: 0.8,
      ambienceEnabled: true,
      musicEnabled: true,
      lightingMode: 'day',
      controlMode: 'ai',
      bestStars: {},
      ...loadDifficultyData({}),
      bestTimes: {},
      bestChallengeTimes: {},
      bestRushScore: 0,
      upgrades: { ...defaultUpgrades },
      daily: createOrRefreshDailyState(null),
      bonusCoins: 0,
      stats: { ...defaultStats },
      unlockedAchievements: [],
      hasSeenStory: false,
    };
  }
}

function saveMeta(meta: PersistedMeta) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage errors
  }
}

function countOwnedShopItems(u: UpgradesState): number {
  let c = 0;
  if (u.speedLevel > 0) c++;
  if (u.reachLevel > 0) c++;
  if (u.vacuumTool) c++;
  if (u.zainCrown) c++;
  if (u.zainCape) c++;
  if (u.yasserHat) c++;
  if (u.yasserGlasses) c++;
  if (u.catBowTie) c++;
  if (u.catBell) c++;
  if (u.rainbowDash) c++;
  if (u.trophyShelf) c++;
  if (u.partyBunting) c++;
  if (u.royalRug) c++;
  c += Math.max(0, u.ownedHats.zain.length - 1);
  c += Math.max(0, u.ownedHats.yasser.length - 1);
  c += Math.max(0, u.ownedOutfits.zain.length - 1);
  c += Math.max(0, u.ownedOutfits.yasser.length - 1);
  c += u.ownedSupermarketItems.length;
  return c;
}

function computeSpend(
  s: { money: Record<Brother, number>; spentCoins: number; bonusCoins: number },
  cost: number,
  gainedAchCoins: number,
): { nextSpent: number; nextBonus: number } {
  const runAvail = Math.max(0, s.money.zain + s.money.yasser - s.spentCoins);
  const fromRun = Math.min(cost, runAvail);
  const fromBonus = Math.max(0, cost - fromRun);
  return {
    nextSpent: s.spentCoins + fromRun,
    nextBonus: Math.max(0, s.bonusCoins - fromBonus) + gainedAchCoins,
  };
}

function evaluateNewAchievements(ctx: {
  bestStars: Record<string, number>;
  stats: PlayerStats;
  bestRushScore: number;
  upgrades: UpgradesState;
  unlocked: string[];
}): { unlocked: string[]; gainedCoins: number; newlyUnlocked: (typeof ACHIEVEMENTS)[number][] } {
  const set = new Set(ctx.unlocked);
  const newlyUnlocked: (typeof ACHIEVEMENTS)[number][] = [];
  let gainedCoins = 0;

  const clearedRooms = Object.keys(ctx.bestStars).filter((k) => (ctx.bestStars[k] ?? 0) > 0).length;
  const anyThreeStar = Object.values(ctx.bestStars).some((s) => s >= 3);

  const checks: Record<string, boolean> = {
    first_room: clearedRooms >= 1,
    all_rooms: clearedRooms >= LEVELS.length,
    three_star_ace: anyThreeStar,
    chore_hero: ctx.stats.choresDone >= 3,
    pet_friend: ctx.stats.petsCount >= 5,
    high_five_duo: ctx.stats.highFives >= 3,
    spill_sweeper: ctx.stats.spillsTotal >= 8,
    rush_runner: ctx.bestRushScore >= 120,
    challenge_winner: ctx.stats.challengeWins >= 1,
    fashion_icon: countOwnedShopItems(ctx.upgrades) >= 4,
  };

  for (const ach of ACHIEVEMENTS) {
    if (!set.has(ach.id) && checks[ach.id]) {
      set.add(ach.id);
      gainedCoins += ach.reward;
      newlyUnlocked.push(ach);
    }
  }

  return { unlocked: Array.from(set), gainedCoins, newlyUnlocked };
}

function advanceDaily(
  daily: DailyQuestsState,
  event:
    | { type: 'collect'; owner: Brother }
    | { type: 'switch' }
    | { type: 'spill' }
    | { type: 'room_done'; roomId: string; stars: number },
): { next: DailyQuestsState; newlyCompletedTitles: string[] } {
  const refreshed = createOrRefreshDailyState(daily);
  const newlyCompletedTitles: string[] = [];

  const quests = refreshed.quests.map((q) => {
    if (q.progress >= q.target) return q;
    let inc = 0;
    if (event.type === 'collect') {
      if (q.kind === 'collect_total') inc = 1;
      else if (q.kind === 'collect_zain' && event.owner === 'zain') inc = 1;
      else if (q.kind === 'collect_yasser' && event.owner === 'yasser') inc = 1;
    } else if (event.type === 'switch') {
      if (q.kind === 'switch_coop') inc = 1;
    } else if (event.type === 'spill') {
      if (q.kind === 'sweep_spills') inc = 1;
    } else if (event.type === 'room_done') {
      if (q.kind === 'complete_rooms') inc = 1;
      else if (q.kind === 'complete_specific_room' && q.targetRoomId === event.roomId) inc = 1;
      else if (q.kind === 'three_star_room' && event.stars >= 3) inc = 1;
    }

    if (inc === 0) return q;
    const progress = Math.min(q.target, q.progress + inc);
    if (progress >= q.target && q.progress < q.target) {
      newlyCompletedTitles.push(q.title);
    }
    return { ...q, progress };
  });

  return {
    next: { ...refreshed, quests },
    newlyCompletedTitles,
  };
}

const makeCollected = (idx: number): Record<string, boolean> => {
  const obj: Record<string, boolean> = {};
  LEVELS[idx].items.forEach((item) => {
    obj[item.id] = false;
  });
  return obj;
};

let toastSeq = 1;
const initialMeta = loadMeta();
applyDocumentLang(initialMeta.lang);

export const SPEED_COSTS = [20, 35, 55];
export const REACH_COSTS = [20, 35, 55];
export const VACUUM_COST = 35;
export const CROWN_COST = 30;
export const CAPE_COST = 28;
export const HAT_COST = 30;
export const GLASSES_COST = 25;
export const CAT_BOW_COST = 22;
export const CAT_BELL_COST = 26;
export const RAINBOW_DASH_COST = 36;
export const TROPHY_COST = 45;
export const BUNTING_COST = 32;
export const ROYAL_RUG_COST = 42;

interface GameStore {
  phase: GamePhase;
  lang: Lang;
  levelIndex: number;
  runNonce: number;
  controlMode: ControlMode;
  challengeMode: boolean;
  difficulty: Difficulty;
  rushMode: boolean;
  rushTimeLeft: number;
  rushScore: number;
  rushCombo: number;
  bestRushScore: number;
  lightingMode: LightingMode;
  money: Record<Brother, number>;
  spentCoins: number;
  activeBrother: Brother;
  collected: Record<string, boolean>;
  carried: Record<Brother, string | null>;
  spillsCleaned: Record<string, boolean>;
  choreDone: boolean;
  levelElapsed: number;
  lastStarsEarned: number;
  lastNewBestTime: boolean;
  brotherDoneAwarded: Record<Brother, boolean>;
  raceScores: Record<Brother, number>;
  raceWinner: Brother | 'tie' | null;
  bestStars: Record<string, number>;
  starsByDifficulty: StarsByDifficulty;
  bestTimes: Record<string, number>;
  bestChallengeTimes: Record<string, number>;
  stats: PlayerStats;
  unlockedAchievements: string[];
  muted: boolean;
  volume: number;
  ambienceEnabled: boolean;
  musicEnabled: boolean;
  shopOpen: boolean;
  questsOpen: boolean;
  recordsOpen: boolean;
  houseMapOpen: boolean;
  achievementsOpen: boolean;
  storyOpen: boolean;
  neighborhoodOpen: boolean;
  supermarketOpen: boolean;
  customizerOpen: boolean;
  hasSeenStory: boolean;
  teamCombo: number;
  powerUpActiveSec: number;
  daily: DailyQuestsState;
  bonusCoins: number;
  upgrades: UpgradesState;
  prompts: Partial<Record<Brother, ItemPrompt>>;
  banter: Partial<Record<Brother, BanterBubble>>;
  momBubble: BanterBubble | null;
  popups: FloatingPopup[];
  dashReadyPct: Record<Brother, number>;
  toast: ToastNotice | null;
  dockCollapsed: boolean;

  startGame: (fromLevel?: number, opts?: { rush?: boolean }) => void;
  toggleLang: () => void;
  setControlMode: (mode: ControlMode) => void;
  toggleChallengeMode: () => void;
  setDifficulty: (difficulty: Difficulty) => void;
  toggleRushMode: () => void;
  toggleLighting: () => void;
  setActiveBrother: (b: Brother) => void;
  toggleBrother: () => void;
  pickUpItem: (id: string, owner: Brother) => boolean;
  depositItem: (
    id: string,
    owner: Brother,
  ) => {
    brotherFinished: boolean;
    levelFinished: boolean;
    reward: number;
    owner: Brother;
    questCompletedTitle?: string;
    newBestTime?: boolean;
  } | null;
  cleanSpill: (
    spillId: string,
    reward: number,
  ) => { questCompletedTitle?: string } | null;
  completeChore: (reward: number) => boolean;
  recordPet: (reward: number) => void;
  recordHighFive: (reward: number) => void;
  recordRushPoint: (base: number, bonusSec: number) => void;
  tickRushTime: (sec: number) => void;
  setLevelElapsed: (sec: number) => void;
  nextLevel: () => void;
  restartLevel: () => void;
  restartAll: () => void;
  goToMenu: () => void;
  togglePause: () => void;
  toggleMute: () => void;
  setVolume: (v: number) => void;
  toggleAmbience: () => void;
  toggleMusic: () => void;
  setShopOpen: (open: boolean) => void;
  setQuestsOpen: (open: boolean) => void;
  setRecordsOpen: (open: boolean) => void;
  setHouseMapOpen: (open: boolean) => void;
  setAchievementsOpen: (open: boolean) => void;
  setStoryOpen: (open: boolean) => void;
  setNeighborhoodOpen: (open: boolean) => void;
  setSupermarketOpen: (open: boolean) => void;
  setCustomizerOpen: (open: boolean, initialRoom?: CustomizableRoomId) => void;
  dismissStory: () => void;
  addBonusCoins: (amount: number) => void;
  setTeamCombo: (combo: number) => void;
  setPowerUpActiveSec: (sec: number) => void;
  claimDailyQuest: (questId: string) => boolean;
  claimDailyChest: () => boolean;
  setDockCollapsed: (collapsed: boolean) => void;
  setPrompts: (prompts: Partial<Record<Brother, ItemPrompt>>) => void;
  setBanter: (banter: Partial<Record<Brother, BanterBubble>>) => void;
  setMomBubble: (bubble: BanterBubble | null) => void;
  setPopups: (popups: FloatingPopup[]) => void;
  setDashReadyPct: (pct: Record<Brother, number>) => void;
  pushToast: (text: string, tone: ToastNotice['tone']) => void;
  buySpeedUpgrade: () => boolean;
  buyReachUpgrade: () => boolean;
  buyVacuumTool: () => boolean;
  buyZainCrown: () => boolean;
  buyZainCape: () => boolean;
  buyYasserHat: () => boolean;
  buyYasserGlasses: () => boolean;
  buyCatBowTie: () => boolean;
  buyCatBell: () => boolean;
  buyRainbowDash: () => boolean;
  buyTrophyShelf: () => boolean;
  buyPartyBunting: () => boolean;
  buyRoyalRug: () => boolean;
  buyBrotherHat: (brother: Brother, hatId: HatId) => boolean;
  equipBrotherHat: (brother: Brother, hatId: HatId) => void;
  buyBrotherOutfit: (brother: Brother, outfitId: OutfitId) => boolean;
  equipBrotherOutfit: (brother: Brother, outfitId: OutfitId) => void;
  buySupermarketItem: (id: SupermarketItemId) => boolean;
  consumePantryItem: (id: SupermarketItemId) => boolean;
  setBedroomWall: (id: BedroomWallId) => boolean;
  setBedroomBedding: (id: BeddingId) => boolean;
  setBedroomRug: (id: BedroomRugId) => boolean;
  toggleBedroomDeskFlip: () => void;
  toggleBedroomAddon: (id: BedroomAddonId) => boolean;
  setPlayroomWall: (id: PlayroomWallId) => boolean;
  setPlayroomMat: (id: PlaymatId) => boolean;
  setPlayroomBeanbag: (id: BeanbagId) => boolean;
  togglePlayroomShelfSwap: () => void;
  togglePlayroomAddon: (id: PlayroomAddonId) => boolean;
  getTotalAvailableCoins: () => number;
}

function persistFromState(s: PersistedMeta) {
  saveMeta(s);
}

function snapshotMeta(s: GameStore): PersistedMeta {
  return {
    lang: s.lang,
    muted: s.muted,
    volume: s.volume,
    ambienceEnabled: s.ambienceEnabled,
    musicEnabled: s.musicEnabled,
    lightingMode: s.lightingMode,
    controlMode: s.controlMode,
    bestStars: s.bestStars,
    difficulty: s.difficulty,
    starsByDifficulty: s.starsByDifficulty,
    bestTimes: s.bestTimes,
    bestChallengeTimes: s.bestChallengeTimes,
    bestRushScore: s.bestRushScore,
    upgrades: s.upgrades,
    daily: s.daily,
    bonusCoins: s.bonusCoins,
    stats: s.stats,
    unlockedAchievements: s.unlockedAchievements,
    hasSeenStory: s.hasSeenStory,
  };
}

export const useGameStore = create<GameStore>((set, get) => ({
  phase: 'menu',
  lang: initialMeta.lang,
  levelIndex: 0,
  runNonce: 0,
  controlMode: initialMeta.controlMode,
  challengeMode: false,
  difficulty: initialMeta.difficulty,
  starsByDifficulty: initialMeta.starsByDifficulty,
  rushMode: false,
  rushTimeLeft: RUSH_START_SECONDS,
  rushScore: 0,
  rushCombo: 1,
  bestRushScore: initialMeta.bestRushScore,
  lightingMode: initialMeta.lightingMode,
  money: { zain: 0, yasser: 0 },
  spentCoins: 0,
  activeBrother: 'zain',
  collected: makeCollected(0),
  carried: { zain: null, yasser: null },
  spillsCleaned: {},
  choreDone: false,
  levelElapsed: 0,
  lastStarsEarned: 3,
  lastNewBestTime: false,
  brotherDoneAwarded: { zain: false, yasser: false },
  raceScores: { zain: 0, yasser: 0 },
  raceWinner: null,
  bestStars: initialMeta.bestStars,
  bestTimes: initialMeta.bestTimes,
  bestChallengeTimes: initialMeta.bestChallengeTimes,
  stats: initialMeta.stats,
  unlockedAchievements: initialMeta.unlockedAchievements,
  muted: initialMeta.muted,
  volume: initialMeta.volume,
  ambienceEnabled: initialMeta.ambienceEnabled,
  musicEnabled: initialMeta.musicEnabled,
  shopOpen: false,
  questsOpen: false,
  recordsOpen: false,
  houseMapOpen: false,
  achievementsOpen: false,
  storyOpen: false,
  neighborhoodOpen: false,
  supermarketOpen: false,
  customizerOpen: false,
  hasSeenStory: initialMeta.hasSeenStory,
  teamCombo: 1,
  powerUpActiveSec: 0,
  daily: initialMeta.daily,
  bonusCoins: initialMeta.bonusCoins,
  upgrades: initialMeta.upgrades,
  prompts: {},
  banter: {},
  momBubble: null,
  popups: [],
  dashReadyPct: { zain: 1, yasser: 1 },
  toast: null,
  dockCollapsed: false,

  startGame: (fromLevel = 0, opts) => {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, fromLevel));
    const isRush = opts?.rush ?? get().rushMode;
    set((s) => ({
      phase: 'playing',
      levelIndex: idx,
      rushMode: isRush,
      rushTimeLeft: RUSH_START_SECONDS,
      rushScore: 0,
      rushCombo: 1,
      teamCombo: 1,
      powerUpActiveSec: 0,
      runNonce: s.runNonce + 1,
      activeBrother: 'zain',
      collected: makeCollected(idx),
      carried: { zain: null, yasser: null },
      spillsCleaned: {},
      choreDone: false,
      levelElapsed: 0,
      lastNewBestTime: false,
      brotherDoneAwarded: { zain: false, yasser: false },
      raceScores: { zain: 0, yasser: 0 },
      raceWinner: null,
      prompts: {},
      banter: {},
      momBubble: null,
      popups: [],
      dashReadyPct: { zain: 1, yasser: 1 },
      shopOpen: false,
      questsOpen: false,
      recordsOpen: false,
      houseMapOpen: false,
      achievementsOpen: false,
      storyOpen: false,
      neighborhoodOpen: false,
      supermarketOpen: false,
      customizerOpen: false,
      daily: createOrRefreshDailyState(s.daily),
    }));
  },

  toggleLang: () => {
    const s = get();
    const lang: Lang = s.lang === 'ar' ? 'en' : 'ar';
    applyDocumentLang(lang);
    const nextMeta = { ...snapshotMeta(s), lang };
    persistFromState(nextMeta);
    set({ lang });
  },

  setControlMode: (mode) => {
    const s = get();
    persistFromState({ ...snapshotMeta(s), controlMode: mode });
    set({ controlMode: mode });
  },

  setDifficulty: (difficulty) => {
    const state = get();
    persistFromState({ ...snapshotMeta(state), difficulty });
    set({ difficulty, challengeMode: false, rushMode: false });
  },

  toggleChallengeMode: () => {
    set((s) => ({ challengeMode: !s.challengeMode, rushMode: false }));
  },

  toggleRushMode: () => {
    set((s) => ({ rushMode: !s.rushMode, challengeMode: false }));
  },

  toggleLighting: () => {
    const s = get();
    const lightingMode: LightingMode = s.lightingMode === 'day' ? 'sunset' : 'day';
    persistFromState({ ...snapshotMeta(s), lightingMode });
    set({ lightingMode });
  },

  setActiveBrother: (b) => {
    const s = get();
    if (s.activeBrother === b) return;
    if (s.phase === 'playing') {
      const { next, newlyCompletedTitles } = advanceDaily(s.daily, { type: 'switch' });
      persistFromState({ ...snapshotMeta(s), daily: next });
      if (newlyCompletedTitles.length > 0) {
        const id = toastSeq++;
        set({
          activeBrother: b,
          daily: next,
          toast: { id, text: `🎯 ${newlyCompletedTitles[0]}`, tone: 'gold' },
        });
        return;
      }
      set({ activeBrother: b, daily: next });
      return;
    }
    set({ activeBrother: b });
  },

  toggleBrother: () => {
    const s = get();
    const nextB: Brother = s.activeBrother === 'zain' ? 'yasser' : 'zain';
    if (s.phase === 'playing') {
      const { next, newlyCompletedTitles } = advanceDaily(s.daily, { type: 'switch' });
      persistFromState({ ...snapshotMeta(s), daily: next });
      if (newlyCompletedTitles.length > 0) {
        const id = toastSeq++;
        set({
          activeBrother: nextB,
          daily: next,
          toast: { id, text: `🎯 ${newlyCompletedTitles[0]}`, tone: 'gold' },
        });
        return;
      }
      set({ activeBrother: nextB, daily: next });
      return;
    }
    set({ activeBrother: nextB });
  },

  pickUpItem: (id, owner) => {
    const state = get();
    if (state.phase !== 'playing' || state.collected[id] || state.carried[owner]) return false;
    const level = LEVELS[state.levelIndex];
    const item = level.items.find((i) => i.id === id);
    if (!item || (!level.isCompetitive && item.owner !== owner)) return false;
    set({ carried: { ...state.carried, [owner]: id } });
    return true;
  },

  depositItem: (id, owner) => {
    const state = get();
    if (state.phase !== 'playing' || state.collected[id]) return null;
    const level = LEVELS[state.levelIndex];
    const item = level.items.find((i) => i.id === id);
    if (!item || (!level.isCompetitive && item.owner !== owner)) return null;

    const newCollected = { ...state.collected, [id]: true };
    const newCarried = { ...state.carried, [owner]: null };

    // In Rush Mode, items respawn continuously in waves inside the engine!
    if (state.rushMode) {
      const nextRushScore = state.rushScore + 15 * state.rushCombo;
      const nextCombo = Math.min(5, state.rushCombo + 1);
      const nextTime = Math.min(90, state.rushTimeLeft + 4);
      const nextBestRush = Math.max(state.bestRushScore, nextRushScore);
      const nextMoney = { ...state.money, [owner]: state.money[owner] + 4 };
      const ach = evaluateNewAchievements({
        bestStars: state.bestStars,
        stats: state.stats,
        bestRushScore: nextBestRush,
        upgrades: state.upgrades,
        unlocked: state.unlockedAchievements,
      });
      const questStep = advanceDaily(state.daily, { type: 'collect', owner });
      const nextBonus = state.bonusCoins + ach.gainedCoins;
      persistFromState({
        ...snapshotMeta(state),
        bestRushScore: nextBestRush,
        daily: questStep.next,
        bonusCoins: nextBonus,
        unlockedAchievements: ach.unlocked,
      });
      set({
        carried: newCarried,
        money: nextMoney,
        rushScore: nextRushScore,
        rushCombo: nextCombo,
        rushTimeLeft: nextTime,
        bestRushScore: nextBestRush,
        daily: questStep.next,
        bonusCoins: nextBonus,
        unlockedAchievements: ach.unlocked,
      });
      return {
        brotherFinished: false,
        levelFinished: false,
        reward: 4,
        owner,
        questCompletedTitle: ach.newlyUnlocked[0]
          ? state.lang === 'en'
            ? ach.newlyUnlocked[0].titleEn
            : ach.newlyUnlocked[0].titleAr
          : questStep.newlyCompletedTitles[0],
      };
    }

    const nextRaceScores = level.isCompetitive
      ? { ...state.raceScores, [owner]: state.raceScores[owner] + 1 }
      : state.raceScores;

    const brotherItems = level.items.filter((i) => i.owner === owner);
    const brotherFinished =
      !level.isCompetitive &&
      !state.brotherDoneAwarded[owner] &&
      brotherItems.every((i) => newCollected[i.id]);

    const nextMoney = { ...state.money };
    const nextAwarded = { ...state.brotherDoneAwarded };
    let reward = 0;

    if (level.isCompetitive) {
      reward = 10;
      nextMoney[owner] += reward;
    } else if (brotherFinished) {
      reward = level.reward + (state.challengeMode ? 12 : 0);
      nextMoney[owner] += reward;
      nextAwarded[owner] = true;
    }

    const levelFinished = level.items.every((i) => newCollected[i.id]);
    let questStep = advanceDaily(state.daily, { type: 'collect', owner });
    const allNewQuests = [...questStep.newlyCompletedTitles];

    if (levelFinished) {
      let raceWinner: Brother | 'tie' | null = null;
      if (level.isCompetitive) {
        if (nextRaceScores.zain > nextRaceScores.yasser) {
          raceWinner = 'zain';
          nextMoney.zain += 40;
        } else if (nextRaceScores.yasser > nextRaceScores.zain) {
          raceWinner = 'yasser';
          nextMoney.yasser += 40;
        } else {
          raceWinner = 'tie';
          nextMoney.zain += 20;
          nextMoney.yasser += 20;
        }
      }

      const elapsed = Math.max(1, Math.round(state.levelElapsed * 10) / 10);
      const timers = getLevelTimers(level, state.challengeMode, state.difficulty);
      const stars =
        elapsed <= timers.threeStarSeconds ? 3 : elapsed <= timers.parSeconds ? 2 : 1;
      const prevBest = state.bestStars[level.id] ?? 0;
      const bestStars = { ...state.bestStars, [level.id]: Math.max(prevBest, stars) };
      const starsByDifficulty = recordStars(state.starsByDifficulty, state.difficulty, level.id, stars);

      let bestTimes = state.bestTimes;
      let bestChallengeTimes = state.bestChallengeTimes;
      let newBestTime = false;
      let nextStats = state.stats;

      if (state.challengeMode) {
        const prevT = state.bestChallengeTimes[level.id];
        if (prevT === undefined || elapsed < prevT) {
          bestChallengeTimes = { ...state.bestChallengeTimes, [level.id]: elapsed };
          newBestTime = true;
        }
        nextStats = { ...nextStats, challengeWins: nextStats.challengeWins + 1 };
      } else {
        const prevT = state.bestTimes[level.id];
        if (prevT === undefined || elapsed < prevT) {
          bestTimes = { ...state.bestTimes, [level.id]: elapsed };
          newBestTime = true;
        }
      }

      const roomStep = advanceDaily(questStep.next, {
        type: 'room_done',
        roomId: level.id,
        stars,
      });
      questStep = roomStep;
      allNewQuests.push(...roomStep.newlyCompletedTitles);

      const ach = evaluateNewAchievements({
        bestStars,
        stats: nextStats,
        bestRushScore: state.bestRushScore,
        upgrades: state.upgrades,
        unlocked: state.unlockedAchievements,
      });
      const nextBonus = state.bonusCoins + ach.gainedCoins;

      persistFromState({
        ...snapshotMeta(state),
        bestStars,
        starsByDifficulty,
        bestTimes,
        bestChallengeTimes,
        stats: nextStats,
        unlockedAchievements: ach.unlocked,
        daily: questStep.next,
        bonusCoins: nextBonus,
      });

      set({
        collected: newCollected,
        carried: newCarried,
        money: nextMoney,
        brotherDoneAwarded: nextAwarded,
        raceScores: nextRaceScores,
        raceWinner,
        lastStarsEarned: stars,
        lastNewBestTime: newBestTime,
        bestStars,
        starsByDifficulty,
        bestTimes,
        bestChallengeTimes,
        stats: nextStats,
        unlockedAchievements: ach.unlocked,
        daily: questStep.next,
        bonusCoins: nextBonus,
        phase: state.levelIndex + 1 >= LEVELS.length ? 'gameComplete' : 'levelComplete',
        prompts: {},
        banter: {},
        momBubble: null,
      });

      return {
        brotherFinished,
        levelFinished,
        reward,
        owner,
        questCompletedTitle: allNewQuests[0],
        newBestTime,
      };
    }

    persistFromState({ ...snapshotMeta(state), daily: questStep.next });
    set({
      collected: newCollected,
      carried: newCarried,
      money: nextMoney,
      brotherDoneAwarded: nextAwarded,
      raceScores: nextRaceScores,
      daily: questStep.next,
    });

    return {
      brotherFinished,
      levelFinished,
      reward,
      owner,
      questCompletedTitle: allNewQuests[0],
    };
  },

  cleanSpill: (spillId, reward) => {
    const state = get();
    if (state.phase !== 'playing' || state.spillsCleaned[spillId]) return null;
    const spillsCleaned = { ...state.spillsCleaned, [spillId]: true };
    const nextStats = { ...state.stats, spillsTotal: state.stats.spillsTotal + 1 };
    const ach = evaluateNewAchievements({
      bestStars: state.bestStars,
      stats: nextStats,
      bestRushScore: state.bestRushScore,
      upgrades: state.upgrades,
      unlocked: state.unlockedAchievements,
    });
    const nextBonus = state.bonusCoins + reward + ach.gainedCoins;
    const questStep = advanceDaily(state.daily, { type: 'spill' });
    const nextRushScore = state.rushMode ? state.rushScore + 10 * state.rushCombo : state.rushScore;
    const nextBestRush = Math.max(state.bestRushScore, nextRushScore);
    const nextRushTime = state.rushMode ? Math.min(90, state.rushTimeLeft + 3) : state.rushTimeLeft;

    persistFromState({
      ...snapshotMeta(state),
      stats: nextStats,
      unlockedAchievements: ach.unlocked,
      daily: questStep.next,
      bonusCoins: nextBonus,
      bestRushScore: nextBestRush,
    });
    set({
      spillsCleaned,
      stats: nextStats,
      unlockedAchievements: ach.unlocked,
      bonusCoins: nextBonus,
      daily: questStep.next,
      rushScore: nextRushScore,
      bestRushScore: nextBestRush,
      rushTimeLeft: nextRushTime,
    });
    return {
      questCompletedTitle: ach.newlyUnlocked[0]
        ? state.lang === 'en'
          ? ach.newlyUnlocked[0].titleEn
          : ach.newlyUnlocked[0].titleAr
        : questStep.newlyCompletedTitles[0],
    };
  },

  completeChore: (reward) => {
    const state = get();
    if (state.phase !== 'playing' || state.choreDone) return false;
    const nextStats = { ...state.stats, choresDone: state.stats.choresDone + 1 };
    const ach = evaluateNewAchievements({
      bestStars: state.bestStars,
      stats: nextStats,
      bestRushScore: state.bestRushScore,
      upgrades: state.upgrades,
      unlocked: state.unlockedAchievements,
    });
    const nextBonus = state.bonusCoins + reward + ach.gainedCoins;
    persistFromState({
      ...snapshotMeta(state),
      stats: nextStats,
      unlockedAchievements: ach.unlocked,
      bonusCoins: nextBonus,
    });
    set({
      choreDone: true,
      stats: nextStats,
      unlockedAchievements: ach.unlocked,
      bonusCoins: nextBonus,
    });
    return true;
  },

  recordPet: (reward) => {
    const state = get();
    const nextStats = { ...state.stats, petsCount: state.stats.petsCount + 1 };
    const ach = evaluateNewAchievements({
      bestStars: state.bestStars,
      stats: nextStats,
      bestRushScore: state.bestRushScore,
      upgrades: state.upgrades,
      unlocked: state.unlockedAchievements,
    });
    const nextBonus = state.bonusCoins + reward + ach.gainedCoins;
    persistFromState({
      ...snapshotMeta(state),
      stats: nextStats,
      unlockedAchievements: ach.unlocked,
      bonusCoins: nextBonus,
    });
    set({ stats: nextStats, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
  },

  recordHighFive: (reward) => {
    const state = get();
    const nextStats = { ...state.stats, highFives: state.stats.highFives + 1 };
    const ach = evaluateNewAchievements({
      bestStars: state.bestStars,
      stats: nextStats,
      bestRushScore: state.bestRushScore,
      upgrades: state.upgrades,
      unlocked: state.unlockedAchievements,
    });
    const nextBonus = state.bonusCoins + reward + ach.gainedCoins;
    persistFromState({
      ...snapshotMeta(state),
      stats: nextStats,
      unlockedAchievements: ach.unlocked,
      bonusCoins: nextBonus,
    });
    set({ stats: nextStats, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
  },

  recordRushPoint: (base, bonusSec) => {
    const s = get();
    if (!s.rushMode) return;
    const rushScore = s.rushScore + base * s.rushCombo;
    const bestRushScore = Math.max(s.bestRushScore, rushScore);
    const rushTimeLeft = Math.min(90, s.rushTimeLeft + bonusSec);
    persistFromState({ ...snapshotMeta(s), bestRushScore });
    set({ rushScore, bestRushScore, rushTimeLeft });
  },

  tickRushTime: (sec) => {
    const s = get();
    if (!s.rushMode || s.phase !== 'playing') return;
    const left = Math.max(0, s.rushTimeLeft - sec);
    if (left <= 0) {
      persistFromState({ ...snapshotMeta(s), bestRushScore: Math.max(s.bestRushScore, s.rushScore) });
      set({
        rushTimeLeft: 0,
        bestRushScore: Math.max(s.bestRushScore, s.rushScore),
        phase: 'rushOver',
        prompts: {},
        banter: {},
        momBubble: null,
      });
      return;
    }
    set({ rushTimeLeft: left });
  },

  setLevelElapsed: (sec) => set({ levelElapsed: sec }),

  nextLevel: () => {
    const state = get();
    const nextIdx = state.levelIndex + 1;
    if (nextIdx >= LEVELS.length) {
      set({ phase: 'gameComplete', shopOpen: false, prompts: {}, banter: {}, momBubble: null });
      return;
    }
    set((s) => ({
      levelIndex: nextIdx,
      runNonce: s.runNonce + 1,
      activeBrother: 'zain',
      collected: makeCollected(nextIdx),
      carried: { zain: null, yasser: null },
      spillsCleaned: {},
      choreDone: false,
      levelElapsed: 0,
      lastNewBestTime: false,
      brotherDoneAwarded: { zain: false, yasser: false },
      raceScores: { zain: 0, yasser: 0 },
      raceWinner: null,
      phase: 'playing',
      shopOpen: false,
      prompts: {},
      banter: {},
      momBubble: null,
      popups: [],
    }));
  },

  restartLevel: () => {
    const idx = get().levelIndex;
    set((s) => ({
      phase: 'playing',
      runNonce: s.runNonce + 1,
      activeBrother: 'zain',
      collected: makeCollected(idx),
      carried: { zain: null, yasser: null },
      spillsCleaned: {},
      choreDone: false,
      rushTimeLeft: s.rushMode ? RUSH_START_SECONDS : s.rushTimeLeft,
      rushScore: s.rushMode ? 0 : s.rushScore,
      rushCombo: s.rushMode ? 1 : s.rushCombo,
      levelElapsed: 0,
      lastNewBestTime: false,
      brotherDoneAwarded: { zain: false, yasser: false },
      raceScores: { zain: 0, yasser: 0 },
      raceWinner: null,
      prompts: {},
      banter: {},
      momBubble: null,
      popups: [],
      shopOpen: false,
    }));
  },

  restartAll: () => {
    set((s) => ({
      phase: 'playing',
      levelIndex: 0,
      rushMode: false,
      runNonce: s.runNonce + 1,
      money: { zain: 0, yasser: 0 },
      spentCoins: 0,
      activeBrother: 'zain',
      collected: makeCollected(0),
      carried: { zain: null, yasser: null },
      spillsCleaned: {},
      choreDone: false,
      levelElapsed: 0,
      lastNewBestTime: false,
      brotherDoneAwarded: { zain: false, yasser: false },
      raceScores: { zain: 0, yasser: 0 },
      raceWinner: null,
      prompts: {},
      banter: {},
      momBubble: null,
      popups: [],
      shopOpen: false,
    }));
  },

  goToMenu: () => {
    set({
      phase: 'menu',
      prompts: {},
      banter: {},
      momBubble: null,
      popups: [],
      shopOpen: false,
      recordsOpen: false,
      houseMapOpen: false,
      achievementsOpen: false,
      neighborhoodOpen: false,
      supermarketOpen: false,
      customizerOpen: false,
    });
  },

  togglePause: () => {
    const s = get();
    if (s.storyOpen) return set({ storyOpen: false });
    if (s.customizerOpen) return set({ customizerOpen: false });
    if (s.supermarketOpen) return set({ supermarketOpen: false });
    if (s.neighborhoodOpen) return set({ neighborhoodOpen: false });
    if (s.shopOpen) return set({ shopOpen: false });
    if (s.questsOpen) return set({ questsOpen: false });
    if (s.recordsOpen) return set({ recordsOpen: false });
    if (s.houseMapOpen) return set({ houseMapOpen: false });
    if (s.achievementsOpen) return set({ achievementsOpen: false });
    if (s.phase === 'playing') set({ phase: 'paused', prompts: {}, banter: {}, momBubble: null });
    else if (s.phase === 'paused') set({ phase: 'playing' });
  },

  toggleMute: () => {
    const s = get();
    const next = !s.muted;
    persistFromState({ ...snapshotMeta(s), muted: next });
    set({ muted: next });
  },

  setVolume: (v) => {
    const s = get();
    const clamped = Math.max(0, Math.min(1, v));
    persistFromState({ ...snapshotMeta(s), volume: clamped, muted: clamped <= 0.001 });
    set({ volume: clamped, muted: clamped <= 0.001 });
  },

  toggleAmbience: () => {
    const s = get();
    const next = !s.ambienceEnabled;
    persistFromState({ ...snapshotMeta(s), ambienceEnabled: next });
    set({ ambienceEnabled: next });
  },

  toggleMusic: () => {
    const s = get();
    const next = !s.musicEnabled;
    persistFromState({ ...snapshotMeta(s), musicEnabled: next });
    set({ musicEnabled: next });
  },

  setShopOpen: (open) =>
    set({
      shopOpen: open,
      ...(open
        ? {
            questsOpen: false,
            recordsOpen: false,
            houseMapOpen: false,
            achievementsOpen: false,
            storyOpen: false,
            neighborhoodOpen: false,
            supermarketOpen: false,
            customizerOpen: false,
          }
        : {}),
    }),
  setQuestsOpen: (open) =>
    set({
      questsOpen: open,
      ...(open
        ? {
            shopOpen: false,
            recordsOpen: false,
            houseMapOpen: false,
            achievementsOpen: false,
            storyOpen: false,
            neighborhoodOpen: false,
            supermarketOpen: false,
            customizerOpen: false,
          }
        : {}),
    }),
  setRecordsOpen: (open) =>
    set({
      recordsOpen: open,
      ...(open
        ? {
            shopOpen: false,
            questsOpen: false,
            houseMapOpen: false,
            achievementsOpen: false,
            storyOpen: false,
            neighborhoodOpen: false,
            supermarketOpen: false,
            customizerOpen: false,
          }
        : {}),
    }),
  setHouseMapOpen: (open) =>
    set({
      houseMapOpen: open,
      ...(open
        ? {
            shopOpen: false,
            questsOpen: false,
            recordsOpen: false,
            achievementsOpen: false,
            storyOpen: false,
            neighborhoodOpen: false,
            supermarketOpen: false,
            customizerOpen: false,
          }
        : {}),
    }),
  setAchievementsOpen: (open) =>
    set({
      achievementsOpen: open,
      ...(open
        ? {
            shopOpen: false,
            questsOpen: false,
            recordsOpen: false,
            houseMapOpen: false,
            storyOpen: false,
            neighborhoodOpen: false,
            supermarketOpen: false,
            customizerOpen: false,
          }
        : {}),
    }),
  setStoryOpen: (open) =>
    set({
      storyOpen: open,
      ...(open
        ? {
            shopOpen: false,
            questsOpen: false,
            recordsOpen: false,
            houseMapOpen: false,
            achievementsOpen: false,
            neighborhoodOpen: false,
            supermarketOpen: false,
            customizerOpen: false,
          }
        : {}),
    }),
  setNeighborhoodOpen: (open) =>
    set({
      neighborhoodOpen: open,
      ...(open
        ? {
            shopOpen: false,
            questsOpen: false,
            recordsOpen: false,
            houseMapOpen: false,
            achievementsOpen: false,
            storyOpen: false,
            supermarketOpen: false,
            customizerOpen: false,
          }
        : {}),
    }),
  setSupermarketOpen: (open) =>
    set({
      supermarketOpen: open,
      ...(open
        ? {
            shopOpen: false,
            questsOpen: false,
            recordsOpen: false,
            houseMapOpen: false,
            achievementsOpen: false,
            storyOpen: false,
            neighborhoodOpen: false,
            customizerOpen: false,
          }
        : {}),
    }),
  setCustomizerOpen: (open, initialRoom) => {
    const nextIdx = initialRoom === 'playroom' ? 8 : initialRoom === 'bedroom' ? 0 : get().levelIndex;
    set({
      customizerOpen: open,
      ...(open
        ? {
            levelIndex: nextIdx,
            shopOpen: false,
            questsOpen: false,
            recordsOpen: false,
            houseMapOpen: false,
            achievementsOpen: false,
            storyOpen: false,
            neighborhoodOpen: false,
            supermarketOpen: false,
          }
        : {}),
    });
  },
  dismissStory: () => {
    const s = get();
    persistFromState({ ...snapshotMeta(s), hasSeenStory: true });
    set({ hasSeenStory: true, storyOpen: false });
  },
  addBonusCoins: (amount) => {
    if (amount <= 0) return;
    const s = get();
    const bonusCoins = s.bonusCoins + amount;
    persistFromState({ ...snapshotMeta(s), bonusCoins });
    set({ bonusCoins });
  },
  setTeamCombo: (teamCombo) => set({ teamCombo }),
  setPowerUpActiveSec: (powerUpActiveSec) => set({ powerUpActiveSec }),

  claimDailyQuest: (questId) => {
    const s = get();
    const target = s.daily.quests.find((q) => q.id === questId);
    if (!target || target.claimed || target.progress < target.target) return false;
    const quests = s.daily.quests.map((q) => (q.id === questId ? { ...q, claimed: true } : q));
    const nextDaily: DailyQuestsState = { ...s.daily, quests };
    const nextBonus = s.bonusCoins + target.reward;
    persistFromState({ ...snapshotMeta(s), daily: nextDaily, bonusCoins: nextBonus });
    set({ daily: nextDaily, bonusCoins: nextBonus });
    return true;
  },

  claimDailyChest: () => {
    const s = get();
    const allDone = s.daily.quests.every((q) => q.progress >= q.target);
    if (!allDone || s.daily.chestClaimed) return false;
    const today = getTodayKey();
    const yesterday = getYesterdayKey();
    const nextStreak =
      s.daily.lastAllDoneDate === yesterday
        ? s.daily.streak + 1
        : s.daily.lastAllDoneDate === today
          ? s.daily.streak
          : 1;
    const nextDaily: DailyQuestsState = {
      ...s.daily,
      chestClaimed: true,
      streak: nextStreak,
      lastAllDoneDate: today,
    };
    const nextBonus = s.bonusCoins + DAILY_CHEST_REWARD;
    persistFromState({ ...snapshotMeta(s), daily: nextDaily, bonusCoins: nextBonus });
    set({ daily: nextDaily, bonusCoins: nextBonus });
    return true;
  },

  setDockCollapsed: (collapsed) => set({ dockCollapsed: collapsed }),
  setPrompts: (prompts) => set({ prompts }),
  setBanter: (banter) => set({ banter }),
  setMomBubble: (momBubble) => set({ momBubble }),
  setPopups: (popups) => set({ popups }),
  setDashReadyPct: (dashReadyPct) => set({ dashReadyPct }),

  pushToast: (text, tone) => {
    const id = toastSeq++;
    set({ toast: { id, text, tone } });
  },

  getTotalAvailableCoins: () => {
    const s = get();
    return Math.max(0, s.money.zain + s.money.yasser + s.bonusCoins - s.spentCoins);
  },

  buySpeedUpgrade: () => {
    const s = get();
    if (s.upgrades.speedLevel >= 3) return false;
    const cost = SPEED_COSTS[s.upgrades.speedLevel];
    if (s.getTotalAvailableCoins() < cost) return false;
    const upgrades = { ...s.upgrades, speedLevel: s.upgrades.speedLevel + 1 };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, cost, ach.gainedCoins);
    persistFromState({ ...snapshotMeta(s), upgrades, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    return true;
  },

  buyReachUpgrade: () => {
    const s = get();
    if (s.upgrades.reachLevel >= 3) return false;
    const cost = REACH_COSTS[s.upgrades.reachLevel];
    if (s.getTotalAvailableCoins() < cost) return false;
    const upgrades = { ...s.upgrades, reachLevel: s.upgrades.reachLevel + 1 };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, cost, ach.gainedCoins);
    persistFromState({ ...snapshotMeta(s), upgrades, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    return true;
  },

  buyVacuumTool: () => {
    const s = get();
    if (s.upgrades.vacuumTool || s.getTotalAvailableCoins() < VACUUM_COST) return false;
    const upgrades = { ...s.upgrades, vacuumTool: true };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, VACUUM_COST, ach.gainedCoins);
    persistFromState({ ...snapshotMeta(s), upgrades, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    return true;
  },

  buyZainCrown: () => {
    return get().buyBrotherHat('zain', 'crown');
  },

  buyZainCape: () => {
    const s = get();
    if (s.upgrades.zainCape || s.getTotalAvailableCoins() < CAPE_COST) return false;
    const upgrades = { ...s.upgrades, zainCape: true };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, CAPE_COST, ach.gainedCoins);
    persistFromState({ ...snapshotMeta(s), upgrades, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    return true;
  },

  buyYasserHat: () => {
    return get().buyBrotherHat('yasser', 'chef');
  },

  buyYasserGlasses: () => {
    const s = get();
    if (s.upgrades.yasserGlasses || s.getTotalAvailableCoins() < GLASSES_COST) return false;
    const upgrades = { ...s.upgrades, yasserGlasses: true };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, GLASSES_COST, ach.gainedCoins);
    persistFromState({ ...snapshotMeta(s), upgrades, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    return true;
  },

  buyTrophyShelf: () => {
    const s = get();
    if (s.upgrades.trophyShelf || s.getTotalAvailableCoins() < TROPHY_COST) return false;
    const upgrades = { ...s.upgrades, trophyShelf: true };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, TROPHY_COST, ach.gainedCoins);
    persistFromState({ ...snapshotMeta(s), upgrades, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    return true;
  },

  buyPartyBunting: () => {
    const s = get();
    if (s.upgrades.partyBunting || s.getTotalAvailableCoins() < BUNTING_COST) return false;
    const upgrades = { ...s.upgrades, partyBunting: true };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, BUNTING_COST, ach.gainedCoins);
    persistFromState({ ...snapshotMeta(s), upgrades, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    return true;
  },

  buyCatBowTie: () => {
    const s = get();
    if (s.upgrades.catBowTie || s.getTotalAvailableCoins() < CAT_BOW_COST) return false;
    const upgrades = { ...s.upgrades, catBowTie: true };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, CAT_BOW_COST, ach.gainedCoins);
    persistFromState({ ...snapshotMeta(s), upgrades, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    return true;
  },

  buyCatBell: () => {
    const s = get();
    if (s.upgrades.catBell || s.getTotalAvailableCoins() < CAT_BELL_COST) return false;
    const upgrades = { ...s.upgrades, catBell: true };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, CAT_BELL_COST, ach.gainedCoins);
    persistFromState({ ...snapshotMeta(s), upgrades, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    return true;
  },

  buyRainbowDash: () => {
    const s = get();
    if (s.upgrades.rainbowDash || s.getTotalAvailableCoins() < RAINBOW_DASH_COST) return false;
    const upgrades = { ...s.upgrades, rainbowDash: true };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, RAINBOW_DASH_COST, ach.gainedCoins);
    persistFromState({ ...snapshotMeta(s), upgrades, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    return true;
  },

  buyRoyalRug: () => {
    const s = get();
    if (s.upgrades.royalRug || s.getTotalAvailableCoins() < ROYAL_RUG_COST) return false;
    const upgrades = { ...s.upgrades, royalRug: true };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, ROYAL_RUG_COST, ach.gainedCoins);
    persistFromState({ ...snapshotMeta(s), upgrades, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    return true;
  },

  buyBrotherHat: (brother, hatId) => {
    const s = get();
    if (s.upgrades.ownedHats[brother].includes(hatId)) {
      const upgrades = {
        ...s.upgrades,
        equippedHat: { ...s.upgrades.equippedHat, [brother]: hatId },
      };
      persistFromState({ ...snapshotMeta(s), upgrades });
      set({ upgrades });
      return true;
    }
    const def = getHatDef(hatId);
    if (s.getTotalAvailableCoins() < def.cost) return false;
    const nextOwned = [...s.upgrades.ownedHats[brother], hatId];
    const upgrades: UpgradesState = {
      ...s.upgrades,
      zainCrown: brother === 'zain' && hatId === 'crown' ? true : s.upgrades.zainCrown,
      yasserHat: brother === 'yasser' && hatId === 'chef' ? true : s.upgrades.yasserHat,
      ownedHats: { ...s.upgrades.ownedHats, [brother]: nextOwned },
      equippedHat: { ...s.upgrades.equippedHat, [brother]: hatId },
    };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, def.cost, ach.gainedCoins);
    persistFromState({ ...snapshotMeta(s), upgrades, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    return true;
  },

  equipBrotherHat: (brother, hatId) => {
    const s = get();
    if (!s.upgrades.ownedHats[brother].includes(hatId)) return;
    const upgrades = {
      ...s.upgrades,
      equippedHat: { ...s.upgrades.equippedHat, [brother]: hatId },
    };
    persistFromState({ ...snapshotMeta(s), upgrades });
    set({ upgrades });
  },

  buyBrotherOutfit: (brother, outfitId) => {
    const s = get();
    if (s.upgrades.ownedOutfits[brother].includes(outfitId)) {
      const upgrades = {
        ...s.upgrades,
        equippedOutfit: { ...s.upgrades.equippedOutfit, [brother]: outfitId },
      };
      persistFromState({ ...snapshotMeta(s), upgrades });
      set({ upgrades });
      return true;
    }
    const def = getOutfitDef(outfitId);
    if (s.getTotalAvailableCoins() < def.cost) return false;
    const nextOwned = [...s.upgrades.ownedOutfits[brother], outfitId];
    const upgrades: UpgradesState = {
      ...s.upgrades,
      ownedOutfits: { ...s.upgrades.ownedOutfits, [brother]: nextOwned },
      equippedOutfit: { ...s.upgrades.equippedOutfit, [brother]: outfitId },
    };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, def.cost, ach.gainedCoins);
    persistFromState({ ...snapshotMeta(s), upgrades, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, unlockedAchievements: ach.unlocked, bonusCoins: nextBonus });
    return true;
  },

  equipBrotherOutfit: (brother, outfitId) => {
    const s = get();
    if (!s.upgrades.ownedOutfits[brother].includes(outfitId)) return;
    const upgrades = {
      ...s.upgrades,
      equippedOutfit: { ...s.upgrades.equippedOutfit, [brother]: outfitId },
    };
    persistFromState({ ...snapshotMeta(s), upgrades });
    set({ upgrades });
  },

  buySupermarketItem: (id) => {
    const s = get();
    const def = getSupermarketItem(id);
    if (!def) return false;
    if (!def.consumable && s.upgrades.ownedSupermarketItems.includes(id)) return false;
    if (s.getTotalAvailableCoins() < def.cost) return false;

    const nextOwned = def.consumable
      ? s.upgrades.ownedSupermarketItems
      : [...s.upgrades.ownedSupermarketItems, id];
    const nextPantry = def.consumable
      ? {
          ...s.upgrades.pantryCounts,
          [id]: Math.max(0, Number(s.upgrades.pantryCounts[id] ?? 0)) + 1,
        }
      : s.upgrades.pantryCounts;

    const upgrades: UpgradesState = {
      ...s.upgrades,
      ownedSupermarketItems: nextOwned,
      pantryCounts: nextPantry,
    };
    const ach = evaluateNewAchievements({
      bestStars: s.bestStars,
      stats: s.stats,
      bestRushScore: s.bestRushScore,
      upgrades,
      unlocked: s.unlockedAchievements,
    });
    const { nextSpent, nextBonus } = computeSpend(s, def.cost, ach.gainedCoins);
    persistFromState({
      ...snapshotMeta(s),
      upgrades,
      unlockedAchievements: ach.unlocked,
      bonusCoins: nextBonus,
    });
    set({
      upgrades,
      spentCoins: nextSpent,
      unlockedAchievements: ach.unlocked,
      bonusCoins: nextBonus,
    });
    return true;
  },

  consumePantryItem: (id) => {
    const s = get();
    const count = Math.max(0, Number(s.upgrades.pantryCounts[id] ?? 0));
    if (count <= 0) return false;
    const nextPantry = { ...s.upgrades.pantryCounts, [id]: count - 1 };
    const upgrades: UpgradesState = { ...s.upgrades, pantryCounts: nextPantry };
    const nextBonus = s.bonusCoins + 2;
    persistFromState({ ...snapshotMeta(s), upgrades, bonusCoins: nextBonus });
    set({ upgrades, bonusCoins: nextBonus });
    return true;
  },

  setBedroomWall: (id) => {
    const s = get();
    const b = s.upgrades.roomCustom.bedroom;
    if (b.ownedWalls.includes(id)) {
      const upgrades = {
        ...s.upgrades,
        roomCustom: { ...s.upgrades.roomCustom, bedroom: { ...b, wall: id } },
      };
      persistFromState({ ...snapshotMeta(s), upgrades });
      set({ upgrades });
      return true;
    }
    const cost = findOption(BEDROOM_WALLS, id).cost;
    if (s.getTotalAvailableCoins() < cost) return false;
    const upgrades = {
      ...s.upgrades,
      roomCustom: {
        ...s.upgrades.roomCustom,
        bedroom: { ...b, wall: id, ownedWalls: [...b.ownedWalls, id] },
      },
    };
    const { nextSpent, nextBonus } = computeSpend(s, cost, 0);
    persistFromState({ ...snapshotMeta(s), upgrades, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, bonusCoins: nextBonus });
    return true;
  },

  setBedroomBedding: (id) => {
    const s = get();
    const b = s.upgrades.roomCustom.bedroom;
    if (b.ownedBeddings.includes(id)) {
      const upgrades = {
        ...s.upgrades,
        roomCustom: { ...s.upgrades.roomCustom, bedroom: { ...b, bedding: id } },
      };
      persistFromState({ ...snapshotMeta(s), upgrades });
      set({ upgrades });
      return true;
    }
    const cost = findOption(BEDROOM_BEDDINGS, id).cost;
    if (s.getTotalAvailableCoins() < cost) return false;
    const upgrades = {
      ...s.upgrades,
      roomCustom: {
        ...s.upgrades.roomCustom,
        bedroom: { ...b, bedding: id, ownedBeddings: [...b.ownedBeddings, id] },
      },
    };
    const { nextSpent, nextBonus } = computeSpend(s, cost, 0);
    persistFromState({ ...snapshotMeta(s), upgrades, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, bonusCoins: nextBonus });
    return true;
  },

  setBedroomRug: (id) => {
    const s = get();
    const b = s.upgrades.roomCustom.bedroom;
    if (b.ownedRugs.includes(id)) {
      const upgrades = {
        ...s.upgrades,
        roomCustom: { ...s.upgrades.roomCustom, bedroom: { ...b, rug: id } },
      };
      persistFromState({ ...snapshotMeta(s), upgrades });
      set({ upgrades });
      return true;
    }
    const cost = findOption(BEDROOM_RUGS, id).cost;
    if (s.getTotalAvailableCoins() < cost) return false;
    const upgrades = {
      ...s.upgrades,
      roomCustom: {
        ...s.upgrades.roomCustom,
        bedroom: { ...b, rug: id, ownedRugs: [...b.ownedRugs, id] },
      },
    };
    const { nextSpent, nextBonus } = computeSpend(s, cost, 0);
    persistFromState({ ...snapshotMeta(s), upgrades, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, bonusCoins: nextBonus });
    return true;
  },

  toggleBedroomDeskFlip: () => {
    const s = get();
    const b = s.upgrades.roomCustom.bedroom;
    const upgrades = {
      ...s.upgrades,
      roomCustom: { ...s.upgrades.roomCustom, bedroom: { ...b, deskFlipped: !b.deskFlipped } },
    };
    persistFromState({ ...snapshotMeta(s), upgrades });
    set({ upgrades });
  },

  toggleBedroomAddon: (id) => {
    const s = get();
    const b = s.upgrades.roomCustom.bedroom;
    if (b.ownedAddons.includes(id)) {
      const exists = b.activeAddons.includes(id);
      const activeAddons = exists
        ? b.activeAddons.filter((x) => x !== id)
        : [...b.activeAddons, id];
      const upgrades = {
        ...s.upgrades,
        roomCustom: { ...s.upgrades.roomCustom, bedroom: { ...b, activeAddons } },
      };
      persistFromState({ ...snapshotMeta(s), upgrades });
      set({ upgrades });
      return true;
    }
    const def = findAddon(BEDROOM_ADDONS, id);
    if (!def || s.getTotalAvailableCoins() < def.cost) return false;
    const upgrades = {
      ...s.upgrades,
      roomCustom: {
        ...s.upgrades.roomCustom,
        bedroom: {
          ...b,
          ownedAddons: [...b.ownedAddons, id],
          activeAddons: [...b.activeAddons, id],
        },
      },
    };
    const { nextSpent, nextBonus } = computeSpend(s, def.cost, 0);
    persistFromState({ ...snapshotMeta(s), upgrades, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, bonusCoins: nextBonus });
    return true;
  },

  setPlayroomWall: (id) => {
    const s = get();
    const p = s.upgrades.roomCustom.playroom;
    if (p.ownedWalls.includes(id)) {
      const upgrades = {
        ...s.upgrades,
        roomCustom: { ...s.upgrades.roomCustom, playroom: { ...p, wall: id } },
      };
      persistFromState({ ...snapshotMeta(s), upgrades });
      set({ upgrades });
      return true;
    }
    const cost = findOption(PLAYROOM_WALLS, id).cost;
    if (s.getTotalAvailableCoins() < cost) return false;
    const upgrades = {
      ...s.upgrades,
      roomCustom: {
        ...s.upgrades.roomCustom,
        playroom: { ...p, wall: id, ownedWalls: [...p.ownedWalls, id] },
      },
    };
    const { nextSpent, nextBonus } = computeSpend(s, cost, 0);
    persistFromState({ ...snapshotMeta(s), upgrades, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, bonusCoins: nextBonus });
    return true;
  },

  setPlayroomMat: (id) => {
    const s = get();
    const p = s.upgrades.roomCustom.playroom;
    if (p.ownedMats.includes(id)) {
      const upgrades = {
        ...s.upgrades,
        roomCustom: { ...s.upgrades.roomCustom, playroom: { ...p, mat: id } },
      };
      persistFromState({ ...snapshotMeta(s), upgrades });
      set({ upgrades });
      return true;
    }
    const cost = findOption(PLAYROOM_MATS, id).cost;
    if (s.getTotalAvailableCoins() < cost) return false;
    const upgrades = {
      ...s.upgrades,
      roomCustom: {
        ...s.upgrades.roomCustom,
        playroom: { ...p, mat: id, ownedMats: [...p.ownedMats, id] },
      },
    };
    const { nextSpent, nextBonus } = computeSpend(s, cost, 0);
    persistFromState({ ...snapshotMeta(s), upgrades, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, bonusCoins: nextBonus });
    return true;
  },

  setPlayroomBeanbag: (id) => {
    const s = get();
    const p = s.upgrades.roomCustom.playroom;
    if (p.ownedBeanbags.includes(id)) {
      const upgrades = {
        ...s.upgrades,
        roomCustom: { ...s.upgrades.roomCustom, playroom: { ...p, beanbag: id } },
      };
      persistFromState({ ...snapshotMeta(s), upgrades });
      set({ upgrades });
      return true;
    }
    const cost = findOption(PLAYROOM_BEANBAGS, id).cost;
    if (s.getTotalAvailableCoins() < cost) return false;
    const upgrades = {
      ...s.upgrades,
      roomCustom: {
        ...s.upgrades.roomCustom,
        playroom: { ...p, beanbag: id, ownedBeanbags: [...p.ownedBeanbags, id] },
      },
    };
    const { nextSpent, nextBonus } = computeSpend(s, cost, 0);
    persistFromState({ ...snapshotMeta(s), upgrades, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, bonusCoins: nextBonus });
    return true;
  },

  togglePlayroomShelfSwap: () => {
    const s = get();
    const p = s.upgrades.roomCustom.playroom;
    const upgrades = {
      ...s.upgrades,
      roomCustom: { ...s.upgrades.roomCustom, playroom: { ...p, toyShelfSwapped: !p.toyShelfSwapped } },
    };
    persistFromState({ ...snapshotMeta(s), upgrades });
    set({ upgrades });
  },

  togglePlayroomAddon: (id) => {
    const s = get();
    const p = s.upgrades.roomCustom.playroom;
    if (p.ownedAddons.includes(id)) {
      const exists = p.activeAddons.includes(id);
      const activeAddons = exists
        ? p.activeAddons.filter((x) => x !== id)
        : [...p.activeAddons, id];
      const upgrades = {
        ...s.upgrades,
        roomCustom: { ...s.upgrades.roomCustom, playroom: { ...p, activeAddons } },
      };
      persistFromState({ ...snapshotMeta(s), upgrades });
      set({ upgrades });
      return true;
    }
    const def = findAddon(PLAYROOM_ADDONS, id);
    if (!def || s.getTotalAvailableCoins() < def.cost) return false;
    const upgrades = {
      ...s.upgrades,
      roomCustom: {
        ...s.upgrades.roomCustom,
        playroom: {
          ...p,
          ownedAddons: [...p.ownedAddons, id],
          activeAddons: [...p.activeAddons, id],
        },
      },
    };
    const { nextSpent, nextBonus } = computeSpend(s, def.cost, 0);
    persistFromState({ ...snapshotMeta(s), upgrades, bonusCoins: nextBonus });
    set({ upgrades, spentCoins: nextSpent, bonusCoins: nextBonus });
    return true;
  },
}));
