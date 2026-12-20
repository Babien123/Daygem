import { gameById, LIVE_GAMES } from "@/games/registry";
import { type GameStats, suggestWeek } from "@/platform/auto-fill";
import { DAILY_POOL } from "@/platform/daily-pool";
import { newGameIds } from "@/platform/new-games";
import { CATEGORIES } from "@/platform/categories";
import { pickFor } from "@/platform/daily-picks";
import { puzzleNumberFor } from "@/platform/daily";
import { FIXED_DAILY, fixedTrioFor } from "@/platform/fixed-daily";
import { gamesForPuzzle, setForPuzzle } from "@/platform/schedule";
import s from "./admin.module.css";

const addDays = (dateKey: string, n: number) => {
  const d = new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const dayLabel = (iso: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

const SOURCE: Record<string, string> = {
  picked: "Picked here",
  fixed: "Fixed list (code)",
  theme: "Theme day",
  rotation: "Automatic rotation",
};
const MESSAGES: Record<string, string> = {
  saved: "Saved. Players see it within a few minutes (on their next page load).",
  filled: "The coming week is filled. Change any day below, or press Undo pick to put it back.",
  "nothing-to-fill": "Every day in the coming week is already picked by hand.",
  "bad-games": "Pick three different games.",
  "past-date": "That day is already over.",
  "bad-date": "That date didn't look right.",
};

/** The next days' Daily Sets, each with three pickers. Expects loadPicks() to have run. */
export const FILL_DAYS = 7;

/** Suggested sets for the next FILL_DAYS days, from tomorrow; hand-picked days stay as they are. */
export function weekSuggestion(today: string, stats?: ReadonlyMap<string, GameStats>) {
  const start = addDays(today, 1);
  return suggestWeek({
    start,
    days: FILL_DAYS,
    games: LIVE_GAMES,
    known: (d) => (d < start ? gamesForPuzzle(puzzleNumberFor(d)) : pickFor(d)),
    locked: (d) => !!pickFor(d),
    stats,
    dailyPool: DAILY_POOL,
    newGames: newGameIds(today),
  });
}

export function DailyPicker({ today, days = 9, message, stats }: { today: string; days?: number; message?: string; stats?: ReadonlyMap<string, GameStats> }) {
  const byCategory = CATEGORIES.map((c) => ({ c, games: LIVE_GAMES.filter((g) => g.category === c.id).sort((a, b) => a.title.localeCompare(b.title)) })).filter((x) => x.games.length);
  const rows = Array.from({ length: days }, (_, i) => {
    const dateKey = addDays(today, i);
    const puzzle = puzzleNumberFor(dateKey);
    const { slots, theme } = setForPuzzle(puzzle);
    const source = pickFor(dateKey) ? "picked" : fixedTrioFor(puzzle, dateKey) ? "fixed" : theme ? "theme" : "rotation";
    return { dateKey, puzzle, games: slots.map((x) => x.gameId ?? ""), source };
  });
  return (
    <section id="daily" className={s.dailySection}>
      <h2 className={s.h2}>Daily Set</h2>
      <p className={s.muted}>
        Pick the three games for any coming day. Days you don&apos;t pick follow {FIXED_DAILY.enabled ? "the fixed list in src/platform/fixed-daily.ts" : "the automatic rotation"}. Changing today
        moves today&apos;s set for everyone: results already played in a game you swap out stop counting on today&apos;s boards.
      </p>
      {message && <p className={s.notice} data-testid="daily-pick-message">{MESSAGES[message] ?? message}</p>}
      <FillWeek today={today} stats={stats} />
      <div className={s.picks}>
        {rows.map((r, i) => (
          <form key={r.dateKey} method="post" action="/api/admin/daily-picks" className={s.pick} data-testid={`pick-${r.dateKey}`} data-source={r.source}>
            <input type="hidden" name="date" value={r.dateKey} />
            <div className={s.pickHead}>
              <b>{i === 0 ? "Today" : i === 1 ? "Tomorrow" : dayLabel(r.dateKey)}</b>
              <span className={s.muted}>
                {dayLabel(r.dateKey)} · No. {r.puzzle} · {SOURCE[r.source]}
              </span>
            </div>
            {[0, 1, 2].map((slot) => (
              <select key={slot} name={`slot${slot}`} defaultValue={r.games[slot]} aria-label={`Game ${slot + 1} on ${r.dateKey}`}>
                {byCategory.map(({ c, games }) => (
                  <optgroup key={c.id} label={c.label}>
                    {games.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            ))}
            <div className={s.pickActions}>
              <button type="submit" name="action" value="save">
                Save
              </button>
              {r.source === "picked" && (
                <button type="submit" name="action" value="reset" className={s.ghost}>
                  Undo pick
                </button>
              )}
            </div>
          </form>
        ))}
      </div>
    </section>
  );
}

const name = (id: string) => gameById(id)?.title ?? id;

/** "Fill the coming week": a preview of the suggested sets and one button that saves them. */
function FillWeek({ today, stats }: { today: string; stats?: ReadonlyMap<string, GameStats> }) {
  const week = weekSuggestion(today, stats);
  const open = week.filter((d) => !d.kept);
  return (
    <form method="post" action="/api/admin/daily-picks" className={s.fill} data-testid="fill-week">
      <input type="hidden" name="action" value="fill" />
      <div className={s.fillHead}>
        <div>
          <b>Fill the coming week</b>
          <p className={s.muted}>
            A suggestion for the next {FILL_DAYS} days: geography, then memory, then a quick game from another category. No game twice in two weeks, no sound or long
            games, and games players finish and come back to first{stats?.size ? "" : " (once there are play numbers)"}. Days that are already picked stay as they are.
          </p>
        </div>
        <button type="submit" disabled={!open.length}>
          {open.length ? `Fill ${open.length} ${open.length === 1 ? "day" : "days"}` : "All picked"}
        </button>
      </div>
      <ol className={s.fillList}>
        {week.map((d) => (
          <li key={d.dateKey} data-kept={d.kept || undefined}>
            <span className={s.fillDay}>{dayLabel(d.dateKey)}</span>
            <span>{d.games.map(name).join(" · ")}</span>
            {d.kept ? <span className={s.muted}>already picked</span> : <input type="hidden" name={`fill-${d.dateKey}`} value={d.games.join(",")} />}
          </li>
        ))}
      </ol>
    </form>
  );
}
