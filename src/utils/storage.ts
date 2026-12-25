import type { TrackRecord } from '../types/game';

const KEY_RECORDS = 'apex_sprint_records_v1';
const KEY_SOUND = 'apex_sprint_sound_v1';
const KEY_QUALIFIED = 'apex_sprint_qualified_v1';

export type TrackRecordsMap = Record<string, TrackRecord>;

export function loadTrackRecords(): TrackRecordsMap {
  try {
    const raw = localStorage.getItem(KEY_RECORDS);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as TrackRecordsMap) : {};
  } catch {
    return {};
  }
}

export function recordRaceResult(
  trackId: string,
  totalTimeMs: number,
  rank: number
): { records: TrackRecordsMap; previousBestMs: number | null; isNewBest: boolean } {
  const existing = loadTrackRecords();
  const current = existing[trackId];
  const previousBestMs = current?.bestTimeMs ?? null;
  const isNewBest = previousBestMs === null || totalTimeMs < previousBestMs;

  const updated: TrackRecordsMap = {
    ...existing,
    [trackId]: {
      bestTimeMs: isNewBest ? totalTimeMs : previousBestMs,
      bestRank: current ? Math.min(current.bestRank, rank) : rank,
      plays: (current?.plays ?? 0) + 1,
    },
  };

  try {
    localStorage.setItem(KEY_RECORDS, JSON.stringify(updated));
    if (rank <= 10) {
      const qCount = loadQualifiedCount() + 1;
      localStorage.setItem(KEY_QUALIFIED, String(qCount));
    }
  } catch {
    // ignore storage errors
  }

  return { records: updated, previousBestMs, isNewBest };
}

export function loadQualifiedCount(): number {
  try {
    const raw = localStorage.getItem(KEY_QUALIFIED);
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function loadSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(KEY_SOUND);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(KEY_SOUND, String(enabled));
  } catch {
    // ignore
  }
}

export function formatRaceTime(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const minutes = Math.floor(clamped / 60000);
  const seconds = Math.floor((clamped % 60000) / 1000);
  const hundredths = Math.floor((clamped % 1000) / 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(
    hundredths
  ).padStart(2, '0')}`;
}
