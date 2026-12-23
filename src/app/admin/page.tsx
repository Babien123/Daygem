import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { gameById, LIVE_GAMES } from "@/games/registry";
import { categoryById } from "@/platform/categories";
import type { CategoryId } from "@/platform/types";
import { namedPlayers } from "@/server/accounts";
import { boardLeaders, toReview } from "@/server/attempts";
import { leagueOverview } from "@/server/leagues";
import { ratingsOverview } from "@/server/ratings";
import { REASONS } from "@/platform/ratings";
import { ADMIN_COOKIE, adminData, adminToken, isAdminToken } from "@/server/admin";
import { guestName } from "@/server/leaderboard";
import { getDb } from "@/server/db/client";
import { loadPicks, stockholmToday } from "@/server/daily-picks";
import { AdminMarker } from "./AdminMarker";
import { DailyPicker } from "./DailyPicker";
import s from "./admin.module.css";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const when = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "short", timeStyle: "short" }).format(d);
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((100 * a) / b)}%` : "–");
const dayLabel = (iso: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

function Login({ wrong }: { wrong: boolean }) {
  return (
    <div className={s.page}>
      <h1 className={s.title}>Admin</h1>
      <form method="post" action="/api/admin/login" className={s.form}>
        <input name="key" type="password" placeholder="Admin key" aria-label="Admin key" autoComplete="current-password" required />
        <button type="submit">Open</button>
      </form>
      {wrong && <p className={s.muted}>That key didn&apos;t match.</p>}
    </div>
  );
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ wrong?: string; daily?: string }> }) {
  if (!adminToken()) notFound();
  const jar = await cookies();
  if (!isAdminToken(jar.get(ADMIN_COOKIE)?.value)) return <Login wrong={Boolean((await searchParams).wrong)} />;

  const db = getDb();
  if (!db) {
    return (
      <div className={s.page}>
        <h1 className={s.title}>Admin</h1>
        <p className={s.muted}>No database is connected.</p>
      </div>
    );
  }
  const { kpis: k, days, games, hours, latest } = await adminData(db);
  await loadPicks(db, { fresh: true });
  const dailyMessage = (await searchParams).daily;
  const names = await namedPlayers(db);
  const review = await toReview(db);
  const leaders = await boardLeaders(db);
  const leagues = await leagueOverview(db);
  const ratings = await ratingsOverview(db);
  const title = (id: string) => gameById(id)?.title ?? id;
  const categoryOf = (id: string) => gameById(id)?.category as CategoryId | undefined;

  const maxActive = Math.max(1, ...days.map((d) => d.active));
  const maxPlays = Math.max(1, ...games.map((g) => g.plays));
  const played = new Set(games.map((g) => g.gameId));
  const unplayed = LIVE_GAMES.filter((g) => !played.has(g.id));

  const cats = new Map<CategoryId, { plays: number; games: number }>();
  for (const g of games) {
    const c = categoryOf(g.gameId);
    if (!c) continue;
    const e = cats.get(c) ?? { plays: 0, games: 0 };
    e.plays += g.plays;
    e.games += 1;
    cats.set(c, e);
  }
  const catRows = [...cats.entries()].sort((a, b) => b[1].plays - a[1].plays);
  const maxCat = Math.max(1, ...catRows.map(([, v]) => v.plays));
  const hourPlays = Array.from({ length: 24 }, (_, h) => hours.find((x) => x.hour === h)?.plays ?? 0);
  const maxHour = Math.max(1, ...hourPlays);

  return (
    <div className={s.page}>
      <AdminMarker />
      <div>
        <h1 className={s.title}>Admin</h1>
        <p className={s.muted}>
          What players do on Daygem, from the server. Days and times are Stockholm time. Practice plays are recorded from 18 Dec 2026, dailies from 17 Dec.
        </p>
        <p>
          <Link href="/admin/visitors" className={s.toVisitors}>
            Visitors: phone or computer, games opened, where people leave →
          </Link>
        </p>
      </div>

      <DailyPicker today={stockholmToday()} message={dailyMessage} stats={new Map(games.map((g) => [g.gameId, g]))} />

      <section className={s.stats} aria-label="Key numbers">
        <div className={s.stat}>
          <span>Players</span>
          <b>{k.players}</b>
          <small>everyone who has played</small>
        </div>
        <div className={s.stat}>
          <span>Active today</span>
          <b>{k.activeToday}</b>
          <small>{k.newToday} new</small>
        </div>
        <div className={s.stat}>
          <span>Active 7 days</span>
          <b>{k.active7}</b>
        </div>
        <div className={s.stat}>
          <span>Plays today</span>
          <b>{k.playsToday}</b>
        </div>
        <div className={s.stat}>
          <span>Come back</span>
          <b>{pct(k.returning, k.eligibleForReturn)}</b>
          <small>
            {k.returning} of {k.eligibleForReturn} played on 2+ days
          </small>
        </div>
        <div className={s.stat}>
          <span>Flagged</span>
          <b>{k.flagged}</b>
          <small>suspicious runs, not ranked</small>
        </div>
      </section>

      <section>
        <h2 className={s.h2}>Last 14 days</h2>
        <p className={s.muted}>Full sets = players who finished all three dailies that day.</p>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Day</th>
                <th className={s.barCell}>Active players</th>
                <th className={s.num}>Active</th>
                <th className={s.num}>New</th>
                <th className={s.num}>Plays</th>
                <th className={s.num}>Dailies done</th>
                <th className={s.num}>Full sets</th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.day}>
                  <td>{dayLabel(d.day)}</td>
                  <td className={s.barCell}>
                    <div className={s.bar} style={{ width: `${(100 * d.active) / maxActive}%` }} />
                  </td>
                  <td className={s.num}>{d.active}</td>
                  <td className={s.num}>{d.newPlayers}</td>
                  <td className={s.num}>{d.plays}</td>
                  <td className={s.num}>{d.dailies}</td>
                  <td className={s.num}>{d.fullSets}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className={s.h2}>Games, last 7 days</h2>
        <p className={s.muted}>Most played first. These numbers are the best guide to which games to improve, keep in the daily rotation or retire.</p>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Game</th>
                <th>Category</th>
                <th className={s.barCell}>Plays</th>
                <th className={s.num}>Plays</th>
                <th className={s.num}>Players</th>
                <th className={s.num}>Free play</th>
                <th className={s.num} title="Of the dailies started, how many were finished">Daily finished</th>
                <th className={s.num} title="Players who played it more than once this week">Played again</th>
                <th className={s.num}>Median score</th>
                <th className={s.num}>Avg time</th>
              </tr>
            </thead>
            <tbody>
              {games.map((g) => {
                const c = categoryOf(g.gameId);
                return (
                  <tr key={g.gameId}>
                    <td>{title(g.gameId)}</td>
                    <td>{c ? categoryById(c).label : "–"}</td>
                    <td className={s.barCell}>
                      <div className={s.bar} style={{ width: `${(100 * g.plays) / maxPlays}%` }} />
                    </td>
                    <td className={s.num}>{g.plays}</td>
                    <td className={s.num}>{g.players}</td>
                    <td className={s.num}>{g.practice}</td>
                    <td className={s.num}>{g.dailyStarted ? pct(g.dailyFinished, g.dailyStarted) : "–"}</td>
                    <td className={s.num}>{pct(g.repeatPlayers, g.players)}</td>
                    <td className={s.num}>{g.medianScore ?? "–"}</td>
                    <td className={s.num}>{g.avgSeconds != null ? `${g.avgSeconds} s` : "–"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {unplayed.length > 0 && (
          <>
            <p className={s.muted} style={{ marginTop: 16 }}>
              Not played this week ({unplayed.length}):
            </p>
            <div className={s.chips}>
              {unplayed.map((g) => (
                <span key={g.id} className={s.chip}>
                  {g.title}
                </span>
              ))}
            </div>
          </>
        )}
      </section>

      <section id="ratings">
        <h2 className={s.h2}>Player ratings</h2>
        <p className={s.muted}>Stars that players give a game on its results screen (1 to 5, one per player and game, the latest counts). Best average first. Trust an average only once a game has about 10 ratings. Cards show the average from 5 ratings, and ratings nudge Trending (up to ±25%).</p>
        {ratings.length === 0 ? (
          <p className={s.muted}>No ratings yet.</p>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Game</th>
                  <th>Category</th>
                  <th className={s.num}>Average</th>
                  <th className={s.num}>Ratings</th>
                  <th className={s.barCell}>1 to 5 stars</th>
                  <th className={s.num} title="Given or changed in the last 30 days">Last 30 days</th>
                  <th title="Picked under 'What was wrong?' after 1 or 2 stars">What was wrong</th>
                </tr>
              </thead>
              <tbody>
                {ratings.map((r) => {
                  const c = categoryOf(r.gameId);
                  const most = Math.max(1, ...r.counts);
                  return (
                    <tr key={r.gameId}>
                      <td>{title(r.gameId)}</td>
                      <td>{c ? categoryById(c).label : "–"}</td>
                      <td className={s.num}>{r.average.toFixed(1)} ★</td>
                      <td className={s.num}>{r.ratings}</td>
                      <td className={s.barCell}>
                        <div className={s.starBars} title={r.counts.map((n, i) => `${i + 1}★ ${n}`).join(" · ")}>
                          {r.counts.map((n, i) => (
                            <i key={i} style={{ height: `${Math.max(6, (100 * n) / most)}%`, opacity: n ? 1 : 0.25 }} />
                          ))}
                        </div>
                      </td>
                      <td className={s.num}>{r.recent}</td>
                      <td>{r.reasons.length ? r.reasons.map((w) => `${REASONS.find((x) => x.id === w.id)?.label ?? w.id} ${w.n}`).join(" · ") : "–"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className={s.h2}>Categories, last 7 days</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Category</th>
                <th className={s.barCell}>Plays</th>
                <th className={s.num}>Plays</th>
                <th className={s.num}>Games played</th>
              </tr>
            </thead>
            <tbody>
              {catRows.map(([c, v]) => (
                <tr key={c}>
                  <td>{categoryById(c).label}</td>
                  <td className={s.barCell}>
                    <div className={s.bar} style={{ width: `${(100 * v.plays) / maxCat}%` }} />
                  </td>
                  <td className={s.num}>{v.plays}</td>
                  <td className={s.num}>{v.games}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className={s.h2}>When people play, last 7 days</h2>
        <p className={s.muted}>Plays per hour of the day.</p>
        <div className={s.hours} role="img" aria-label="Plays per hour of the day">
          {hourPlays.map((n, h) => (
            <div key={h} className={s.hour} style={{ height: `${(100 * n) / maxHour}%` }} title={`${String(h).padStart(2, "0")}:00 · ${n} plays`} />
          ))}
        </div>
        <div className={s.hourLabels}>
          {hourPlays.map((_, h) => (
            <span key={h}>{h % 3 === 0 ? String(h).padStart(2, "0") : ""}</span>
          ))}
        </div>
      </section>

      <section id="leaders">
        <h2 className={s.h2}>Top scores</h2>
        <p className={s.muted}>Who leads each game&apos;s all-time board, newest first. Remove a score that looks cheated: it leaves every board.</p>
        {leaders.length === 0 ? (
          <p className={s.muted}>No scores yet.</p>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Player</th>
                  <th>Game</th>
                  <th className={s.num}>Score</th>
                  <th className={s.num}>Time</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {leaders.map((a) => (
                  <tr key={a.id}>
                    <td>{a.finishedAt ? when(a.finishedAt) : "–"}</td>
                    <td title={a.userId}>{guestName(a.userId)}</td>
                    <td>
                      {title(a.gameId)}
                      {a.variant && ` · ${a.variant}`}
                    </td>
                    <td className={s.num}>{a.score?.toLocaleString("en-US")}</td>
                    <td className={s.num}>{a.durationMs != null ? `${(a.durationMs / 1000).toFixed(1)} s` : "–"}</td>
                    <td>
                      <form method="post" action="/api/admin/review" className={s.inline}>
                        <input type="hidden" name="id" value={a.id} />
                        <button type="submit" name="action" value="reject">
                          Remove
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="review">
        <h2 className={s.h2}>Held for review {review.length > 0 && <span className={s.badge}>{review.length}</span>}</h2>
        <p className={s.muted}>
          Results far above what everyone else gets (or far faster) are kept off leaderboards and leagues until you decide. &quot;Count it&quot; puts it on the boards,
          &quot;Reject&quot; keeps it off for good. The player isn&apos;t told either way.
        </p>
        {review.length === 0 ? (
          <p className={s.muted}>Nothing to review.</p>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Finished</th>
                  <th>Player</th>
                  <th>Game</th>
                  <th className={s.num}>Score</th>
                  <th className={s.num}>Time</th>
                  <th>Why</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {review.map((a) => (
                  <tr key={a.id}>
                    <td>{a.finishedAt ? when(a.finishedAt) : "–"}</td>
                    <td title={a.userId}>{guestName(a.userId)}</td>
                    <td>{title(a.gameId)}</td>
                    <td className={s.num}>{a.score ?? "–"}</td>
                    <td className={s.num}>{a.durationMs != null ? `${(a.durationMs / 1000).toFixed(1)} s` : "–"}</td>
                    <td>{a.flagReason === "score-outlier" ? "Score far above everyone" : a.flagReason === "time-outlier" ? "Much faster than everyone" : a.flagReason}</td>
                    <td>
                      <form method="post" action="/api/admin/review" className={s.inline}>
                        <input type="hidden" name="id" value={a.id} />
                        <button type="submit" name="action" value="approve">
                          Count it
                        </button>{" "}
                        <button type="submit" name="action" value="reject">
                          Reject
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="leagues">
        <h2 className={s.h2}>Leagues this {leagues.period.kind}</h2>
        <p className={s.muted}>
          {leagues.period.label}: {leagues.players} real {leagues.players === 1 ? "player" : "players"} in {leagues.groups} {leagues.groups === 1 ? "group" : "groups"}. Practice
          rivals fill the empty places until each group has 25 real players.
        </p>
        {leagues.tiers.length > 0 && (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Tier</th>
                  <th className={s.num}>Groups</th>
                  <th className={s.num}>Players</th>
                </tr>
              </thead>
              <tbody>
                {leagues.tiers.map((t) => (
                  <tr key={t.tier}>
                    <td>{t.name}</td>
                    <td className={s.num}>{t.groups}</td>
                    <td className={s.num}>{t.players}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="names">
        <h2 className={s.h2}>Player names</h2>
        <p className={s.muted}>
          Names other players see on the leaderboards, newest first. &quot;Reset&quot; puts one back to its &quot;Player XXXX&quot; name, for example if it is
          hateful. The player can pick a new name later.
        </p>
        {names.length === 0 ? (
          <p className={s.muted}>No one has picked a name yet.</p>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Player</th>
                  <th>Account</th>
                  <th>Since</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {names.map((n) => (
                  <tr key={n.userId}>
                    <td>{n.name}</td>
                    <td title={n.userId}>{guestName(n.userId)}</td>
                    <td>{n.saved ? "Saved" : "Guest"}</td>
                    <td>{when(n.createdAt)}</td>
                    <td>
                      <form method="post" action="/api/admin/reset-name" className={s.inline}>
                        <input type="hidden" name="userId" value={n.userId} />
                        <button type="submit">Reset</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className={s.h2}>Latest 50 plays</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Started</th>
                <th>Player</th>
                <th>Game</th>
                <th>Mode</th>
                <th>Status</th>
                <th className={s.num}>Score</th>
                <th className={s.num}>Time</th>
                <th>Why flagged</th>
              </tr>
            </thead>
            <tbody>
              {latest.map((a) => (
                <tr key={a.id}>
                  <td>{when(a.startedAt)}</td>
                  <td title={a.userId}>{a.userId.slice(0, 8)}</td>
                  <td>{title(a.gameId)}</td>
                  <td>{a.mode === "daily" && a.puzzle ? `Daily No. ${a.puzzle}` : a.mode}{a.variant && ` · ${a.variant}`}</td>
                  <td className={s[a.status]}>{a.status}</td>
                  <td className={s.num}>{a.score ?? "–"}</td>
                  <td className={s.num}>{a.durationMs != null ? `${(a.durationMs / 1000).toFixed(1)} s` : "–"}</td>
                  <td>{a.flagReason ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className={s.h2}>How to read this</h2>
        <ul className={s.notes}>
          <li>Low &quot;Daily finished&quot; means people start a game and give up: too hard, too long or confusing.</li>
          <li>High &quot;Played again&quot; and lots of free play mean a game people enjoy: a candidate for the daily rotation.</li>
          <li>&quot;Come back&quot; is the share of players who returned on another day. It is the most important number for a daily site.</li>
          <li>Games in &quot;Not played this week&quot; are hard to find or not appealing.</li>
        </ul>
      </section>
    </div>
  );
}
