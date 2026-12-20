import { DifficultyId, RankingEntry } from './types';

const RANKING_KEY = 'tori_math_battle_rankings_v1';
const PLAYER_NAME_KEY = 'tori_math_battle_player_name_v1';
const MUTE_KEY = 'tori_math_battle_mute_v1';
const DIFFICULTY_KEY = 'tori_math_battle_difficulty_v1';

export function loadRankings(): RankingEntry[] {
  try {
    const raw = localStorage.getItem(RANKING_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RankingEntry =>
          item &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.score === 'number' &&
          typeof item.correctCount === 'number'
      )
      .sort((a, b) => b.score - a.score || b.correctCount - a.correctCount)
      .slice(0, 10);
  } catch {
    return [];
  }
}

export function saveRankingEntry(entry: RankingEntry): { rankings: RankingEntry[]; rank: number } {
  const existing = loadRankings();
  const merged = [...existing, entry]
    .sort((a, b) => b.score - a.score || b.correctCount - a.correctCount)
    .slice(0, 10);
  try {
    localStorage.setItem(RANKING_KEY, JSON.stringify(merged));
  } catch {
    // ignore quota errors
  }
  const idx = merged.findIndex((r) => r.id === entry.id);
  return { rankings: merged, rank: idx === -1 ? -1 : idx + 1 };
}

export function clearRankings(): void {
  try {
    localStorage.removeItem(RANKING_KEY);
  } catch {
    // ignore
  }
}

export function renameRankingEntry(id: string, name: string): RankingEntry[] {
  const cleanName = name.trim().slice(0, 12) || 'ゆうしゃ';
  const existing = loadRankings();
  const updated = existing.map((r) => (r.id === id ? { ...r, name: cleanName } : r));
  try {
    localStorage.setItem(RANKING_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function loadPlayerName(): string {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name.trim().slice(0, 12));
  } catch {
    // ignore
  }
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function loadDifficulty(): DifficultyId {
  try {
    const val = localStorage.getItem(DIFFICULTY_KEY);
    if (val === 'easy' || val === 'normal' || val === 'hard') return val;
    return 'normal';
  } catch {
    return 'normal';
  }
}

export function saveDifficulty(diff: DifficultyId): void {
  try {
    localStorage.setItem(DIFFICULTY_KEY, diff);
  } catch {
    // ignore
  }
}
