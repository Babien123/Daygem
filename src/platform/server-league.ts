import { type GroupMember, type GroupScore, groupTable, type Moved } from "./league-group";
import type { LeagueState } from "./league";
import { type Period, previousPeriod } from "./league-period";
import { SERVER_SYNC, warmUp } from "./server-sync";

/** What /api/league returns. */
export interface ServerLeague {
  period: Pick<Period, "kind" | "id" | "label" | "bestDays" | "puzzles">;
  tier: number;
  placed: boolean;
  group: { id: string; members: GroupMember[]; scores: GroupScore[] } | null;
  last: { id?: string; period: string; tier: number; rank: number | null; moved: Moved } | null;
}

/**
 * The real league (stage 4), kept in a small store so every page (home, profile, leagues) shows the
 * same group. Fetched when a page asks for it and again after each finished daily.
 */
let state: { puzzle: number; at: number; data: ServerLeague | null } | null = null;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const serverLeague = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: () => state,
};

const FRESH_MS = 60_000;

export function loadServerLeague(puzzle: number, force = false): void {
  if (!SERVER_SYNC || inflight) return;
  if (!force && state && state.puzzle === puzzle && Date.now() - state.at < FRESH_MS) return;
  inflight = (async () => {
    try {
      await warmUp();
      const r = await fetch(`/api/league?puzzle=${puzzle}`, { credentials: "same-origin" });
      state = { puzzle, at: Date.now(), data: r.ok ? ((await r.json()) as ServerLeague) : (state?.data ?? null) };
    } catch {
      state = { puzzle, at: Date.now(), data: state?.data ?? null };
    } finally {
      inflight = null;
      emit();
    }
  })();
}

/** Call after a daily reaches the server: the table (and maybe your placement) changed. */
export function refreshServerLeague(): void {
  if (state) loadServerLeague(state.puzzle, true);
}

/** The server league as the same shape the local league uses, so the pages don't care which. */
export function toLeagueState(d: ServerLeague, name: string, today: number, dayFraction: number): LeagueState & { live: true; placed: boolean; period: ServerLeague["period"]; realPlayers: number } {
  const period = { ...d.period, puzzles: d.period.puzzles };
  const members: GroupMember[] = d.group ? d.group.members.map((m) => (m.you ? { ...m, name: name || m.name } : m)) : [{ key: "you", name: name || "You", you: true }];
  const scores = d.group?.scores ?? [];
  const groupId = d.group?.id ?? `preview:${d.period.id}:${d.tier}`;
  const rows = groupTable(groupId, d.tier, members, scores, period, today, dayFraction);
  const you = rows.find((r) => r.member.kind === "you")!;
  // Only the period right before this one counts as "last week" (older ones are history, not news).
  const prevId = d.period.puzzles.length ? previousPeriod({ ...d.period, puzzles: d.period.puzzles } as Period).id : null;
  const recent = d.last && (!d.last.id || d.last.id === prevId) ? d.last : null;
  const history: LeagueState["history"] = recent ? [{ week: 0, tier: recent.tier, rank: recent.rank, moved: recent.moved }] : [];
  return { tier: d.tier, week: d.period.puzzles[0]!, rows, you, history, live: true, placed: d.placed, period, realPlayers: d.group?.members.length ?? 0 };
}
