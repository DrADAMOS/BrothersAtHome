import { LEVELS, type LevelConfig } from './levels';

export type QuestKind =
  | 'collect_total'
  | 'collect_zain'
  | 'collect_yasser'
  | 'complete_specific_room'
  | 'complete_rooms'
  | 'three_star_room'
  | 'switch_coop'
  | 'sweep_spills';

export interface DailyQuestDef {
  id: string;
  kind: QuestKind;
  title: string;
  description: string;
  target: number;
  reward: number;
  targetRoomId?: LevelConfig['id'];
}

export interface DailyQuestProgress extends DailyQuestDef {
  progress: number;
  claimed: boolean;
}

export interface DailyQuestsState {
  dateKey: string;
  streak: number;
  lastAllDoneDate: string | null;
  chestClaimed: boolean;
  quests: DailyQuestProgress[];
}

export const DAILY_CHEST_REWARD = 40;

export function getTodayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getYesterdayKey(d = new Date()): string {
  const prev = new Date(d);
  prev.setDate(prev.getDate() - 1);
  return getTodayKey(prev);
}

// Deterministic hash from YYYY-MM-DD so every day yields fresh, consistent quests
function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function makeSeededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateDailyQuests(dateKey = getTodayKey()): DailyQuestProgress[] {
  const rand = makeSeededRand(hashString(`brothers-at-home-${dateKey}`));
  const room = LEVELS[Math.floor(rand() * LEVELS.length)];

  const totalCount = [6, 8, 10][Math.floor(rand() * 3)];
  const brotherCount = [3, 4][Math.floor(rand() * 2)];
  const roomGoal = [1, 2][Math.floor(rand() * 2)];
  const switchGoal = [4, 6][Math.floor(rand() * 2)];

  const poolSlot1: DailyQuestDef[] = [
    {
      id: `${dateKey}-collect-total`,
      kind: 'collect_total',
      title: `نشاط اليوم: ${totalCount} أغراض`,
      description: `اجمع ${totalCount} أغراض منزلية مع زين وياسر اليوم`,
      target: totalCount,
      reward: totalCount >= 10 ? 28 : 20,
    },
    {
      id: `${dateKey}-collect-zain`,
      kind: 'collect_zain',
      title: `مهمة زين السريعة`,
      description: `ساعد زين على جمع ${brotherCount} أغراض زرقاء`,
      target: brotherCount,
      reward: 18,
    },
    {
      id: `${dateKey}-collect-yasser`,
      kind: 'collect_yasser',
      title: `مهمة ياسر النشيطة`,
      description: `ساعد ياسر على جمع ${brotherCount} أغراض حمراء`,
      target: brotherCount,
      reward: 18,
    },
  ];

  const poolSlot2: DailyQuestDef[] = [
    {
      id: `${dateKey}-room-${room.id}`,
      kind: 'complete_specific_room',
      title: `تنظيف ${room.name}`,
      description: `أكمل جميع مهام ${room.name} بالكامل اليوم`,
      target: 1,
      reward: 24,
      targetRoomId: room.id,
    },
    {
      id: `${dateKey}-rooms-count`,
      kind: 'complete_rooms',
      title: `جولة في المنزل`,
      description:
        roomGoal === 1
          ? 'أنهِ غرفة واحدة كاملة في البيت اليوم'
          : `أنهِ ${roomGoal} غرف مختلفة في البيت اليوم`,
      target: roomGoal,
      reward: roomGoal === 1 ? 18 : 28,
    },
  ];

  const poolSlot3: DailyQuestDef[] = [
    {
      id: `${dateKey}-three-star`,
      kind: 'three_star_room',
      title: 'إنجاز ذهبي (3 نجوم)',
      description: 'أكمل أي غرفة بسرعة واحصل على 3 نجوم',
      target: 1,
      reward: 30,
    },
    {
      id: `${dateKey}-coop-switch`,
      kind: 'switch_coop',
      title: 'روح التعاون',
      description: `بدّل بين زين وياسر ${switchGoal} مرات أثناء العمل`,
      target: switchGoal,
      reward: 16,
    },
    {
      id: `${dateKey}-sweep-spills`,
      kind: 'sweep_spills',
      title: 'لمعان الأرضية',
      description: 'نظّف 3 بقع أو غبار في غرف المنزل اليوم',
      target: 3,
      reward: 24,
    },
  ];

  const pick1 = poolSlot1[Math.floor(rand() * poolSlot1.length)];
  const pick2 = poolSlot2[Math.floor(rand() * poolSlot2.length)];
  const pick3 = poolSlot3[Math.floor(rand() * poolSlot3.length)];

  return [pick1, pick2, pick3].map((q) => ({
    ...q,
    progress: 0,
    claimed: false,
  }));
}

export function createOrRefreshDailyState(existing?: DailyQuestsState | null): DailyQuestsState {
  const today = getTodayKey();
  if (existing && existing.dateKey === today && Array.isArray(existing.quests) && existing.quests.length === 3) {
    return existing;
  }

  const yesterday = getYesterdayKey();
  const keepStreak =
    existing && (existing.lastAllDoneDate === yesterday || existing.lastAllDoneDate === today)
      ? existing.streak
      : 0;

  return {
    dateKey: today,
    streak: keepStreak,
    lastAllDoneDate: existing?.lastAllDoneDate ?? null,
    chestClaimed: false,
    quests: generateDailyQuests(today),
  };
}

export function countClaimableDaily(daily: DailyQuestsState): number {
  const readyQuests = daily.quests.filter((q) => q.progress >= q.target && !q.claimed).length;
  const allClaimedOrDone = daily.quests.every((q) => q.progress >= q.target);
  const chestReady = allClaimedOrDone && !daily.chestClaimed ? 1 : 0;
  return readyQuests + chestReady;
}

export function formatArabicToday(): string {
  return formatToday('ar');
}

export function formatToday(lang: 'ar' | 'en'): string {
  try {
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(new Date());
  } catch {
    return getTodayKey();
  }
}

export function localizeDailyQuest(q: DailyQuestDef, lang: 'ar' | 'en'): { title: string; description: string } {
  if (lang === 'ar') return { title: q.title, description: q.description };
  switch (q.kind) {
    case 'collect_total':
      return {
        title: `Today's Sprint: ${q.target} Items`,
        description: `Tidy ${q.target} household items with Zain & Yasser today`,
      };
    case 'collect_zain':
      return {
        title: "Zain's Quick Task",
        description: `Help Zain put away ${q.target} blue items`,
      };
    case 'collect_yasser':
      return {
        title: "Yasser's Active Task",
        description: `Help Yasser put away ${q.target} red items`,
      };
    case 'complete_specific_room': {
      const room = LEVELS.find((l) => l.id === q.targetRoomId);
      const rName = room ? room.englishName : 'Room';
      return {
        title: `Clean ${rName}`,
        description: `Finish all tasks in ${rName} today`,
      };
    }
    case 'complete_rooms':
      return {
        title: 'House Tour',
        description:
          q.target === 1 ? 'Finish 1 full room today' : `Finish ${q.target} different rooms today`,
      };
    case 'three_star_room':
      return {
        title: 'Golden Finish (3 Stars)',
        description: 'Clear any room fast to earn 3 stars',
      };
    case 'switch_coop':
      return {
        title: 'Team Spirit',
        description: `Switch between Zain & Yasser ${q.target} times`,
      };
    case 'sweep_spills':
      return {
        title: 'Sparkling Floors',
        description: `Clean ${q.target} spills or paw prints today`,
      };
  }
}

