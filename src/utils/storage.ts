import type { EndingType } from '../types/game';

export const ENDING_STORAGE_KEY = 'snowbound_manor_endings_v1';

export const ALL_ENDING_TYPES: EndingType[] = [
  'perfect_truth',
  'pyrrhic_closure',
  'scapegoat',
  'three_nights_lost',
];

export interface EndingProgressRecord {
  unlockedEndings: EndingType[];
  totalRuns: number;
  lastEnding?: EndingType;
  updatedAt: string;
}

function createEmptyProgress(): EndingProgressRecord {
  return {
    unlockedEndings: [],
    totalRuns: 0,
    updatedAt: new Date(0).toISOString(),
  };
}

function isValidEndingType(value: unknown): value is EndingType {
  return (
    typeof value === 'string' &&
    (ALL_ENDING_TYPES as string[]).includes(value)
  );
}

export function loadEndingProgress(): EndingProgressRecord {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createEmptyProgress();
  }
  try {
    const raw = window.localStorage.getItem(ENDING_STORAGE_KEY);
    if (!raw) {
      return createEmptyProgress();
    }
    const parsed = JSON.parse(raw) as Partial<EndingProgressRecord>;
    const rawUnlocked = Array.isArray(parsed.unlockedEndings)
      ? parsed.unlockedEndings.filter(isValidEndingType)
      : [];
    const unlockedEndings = Array.from(new Set(rawUnlocked));
    const totalRuns =
      typeof parsed.totalRuns === 'number' &&
      Number.isFinite(parsed.totalRuns) &&
      parsed.totalRuns >= 0
        ? Math.floor(parsed.totalRuns)
        : unlockedEndings.length;
    const lastEnding = isValidEndingType(parsed.lastEnding)
      ? parsed.lastEnding
      : undefined;
    const updatedAt =
      typeof parsed.updatedAt === 'string'
        ? parsed.updatedAt
        : new Date().toISOString();

    return {
      unlockedEndings,
      totalRuns,
      lastEnding,
      updatedAt,
    };
  } catch {
    return createEmptyProgress();
  }
}

export function recordEndingResult(
  endingType: EndingType,
): EndingProgressRecord {
  const current = loadEndingProgress();
  const nextUnlocked = current.unlockedEndings.includes(endingType)
    ? current.unlockedEndings
    : [...current.unlockedEndings, endingType];

  const nextRecord: EndingProgressRecord = {
    unlockedEndings: nextUnlocked,
    totalRuns: current.totalRuns + 1,
    lastEnding: endingType,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(
        ENDING_STORAGE_KEY,
        JSON.stringify(nextRecord),
      );
    } catch {
      // 隐私模式或存储配额受限时静默降级
    }
  }

  return nextRecord;
}

export function resetEndingProgress(): EndingProgressRecord {
  const empty = createEmptyProgress();
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(ENDING_STORAGE_KEY);
    } catch {
      // 静默降级
    }
  }
  return empty;
}
