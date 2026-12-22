import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { gameById } from "@/games/registry";
import { ADMIN_COOKIE, adminToken, isAdminToken } from "@/server/admin";
import { getDb } from "@/server/db/client";
import { DEVICES, visitData, type Device, type DeviceRow } from "@/server/visits";
import a from "../admin.module.css";
import s from "./visitors.module.css";

export const metadata: Metadata = { title: "Visitors", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const RANGES = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
];
const NAMES: Record<Device, string> = { phone: "Phone", computer: "Computer", tablet: "Tablet" };
const PLACES: Record<string, string> = {
  results: "Results, after finishing a game",
  "mid-game": "In the middle of a game",
  "game-start": "A game's start screen, without pressing Play",
  home: "Home",
  explore: "Games (Explore)",
  daily: "Today's games",
  leaderboards: "Leaderboards",
  leagues: "Leagues",
  profile: "Profile",
  archive: "Archive",
  categories: "A category page",
  report: "Weekly report",
};
const pct = (n: number, of: number) => (of > 0 ? `${Math.round((100 * n) / of)}%` : "–");
const dayLabel = (iso: string, short = false) =>
  new Intl.DateTimeFormat("en-GB", { ...(short ? {} : { weekday: "short" }), day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

/** A round top for the axis: 1, 2 or 5 times a power of ten, split in halves (or whole steps when small). */
function axis(max: number): { top: number; ticks: number[] } {
  const p = 10 ** Math.floor(Math.log10(Math.max(1, max)));
  const top = Math.max(2, [1, 2, 4, 6, 10].map((k) => k * p).find((v) => v >= max)!);
  return { top, ticks: [top / 2, top] };
}

function Split({ phone, computer, tablet = 0, max }: { phone: number; computer: number; tablet?: number; max: number }) {
  const parts = { phone, computer, tablet };
  return (
    <div className={s.split} title={DEVICES.filter((d) => parts[d]).map((d) => `${NAMES[d]} ${parts[d]}`).join(" · ")}>
      {DEVICES.map((d) => (parts[d] ? <div key={d} className={s.seg} data-d={d} style={{ width: `${(100 * parts[d]) / max}%` }} /> : null))}
    </div>
  );
}

export default async function VisitorsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  if (!adminToken()) notFound();
  if (!isAdminToken((await cookies()).get(ADMIN_COOKIE)?.value)) redirect("/admin");
  const db = getDb();
  if (!db) redirect("/admin");
  const asked = Number((await searchParams).days);
  const range = RANGES.find((r) => r.days === asked) ?? RANGES[1]!;
  const v = await visitData(db, range.days);

  const none = { visitors: 0, visits: 0, opened: 0, started: 0, finished: 0, bounced: 0 };
  const rows: DeviceRow[] = DEVICES.map((d) => v.devices.find((x) => x.device === d) ?? { device: d, ...none }).filter((r) => r.device !== "tablet" || r.visits > 0);
  const sum = (k: keyof typeof none) => rows.reduce((n, r) => n + r[k], 0);
  const all = { visitors: sum("visitors"), visits: sum("visits"), opened: sum("opened"), started: sum("started"), finished: sum("finished"), bounced: sum("bounced") };
  const phones = rows.find((r) => r.device === "phone")!.visitors;
  const { top, ticks } = axis(Math.max(...v.days.map((d) => d.phone + d.computer + d.tablet)));
  const labelEvery = Math.ceil(v.days.length / 5);
  const maxOpened = Math.max(1, ...v.games.map((g) => g.phone + g.computer));
  const maxExit = Math.max(1, ...v.exits.map((e) => e.total));
  const ended = v.exits.reduce((n, e) => n + e.total, 0);
  const period = range.days === 1 ? "today" : `last ${range.days} days`;

  const legend = (
    <div className={s.legend}>
      {rows.map((r) => (
        <span key={r.device}>
          <i className={s.dot} data-d={r.device} />
          {NAMES[r.device]}
        </span>
      ))}
    </div>
  );

  return (
    <div className={`${a.page} ${s.page}`}>
      <div>
        <Link href="/admin" className={s.back}>
          ← Admin
        </Link>
        <h1 className={a.title}>Visitors</h1>
        <p className={a.muted}>
          Everyone who opens the site, also those who never play.{" "}
          {v.since ? `Counted since ${dayLabel(v.since)}.` : "Nothing counted yet: numbers show up with the first visit."} Your own visits don&apos;t count on devices where
          you are signed in here.
        </p>
        <nav className={s.ranges} aria-label="Period">
          {RANGES.map((r) => (
            <Link key={r.days} href={`/admin/visitors?days=${r.days}`} aria-current={r === range ? "page" : undefined}>
              {r.label}
            </Link>
          ))}
        </nav>
      </div>

      <section className={a.stats} aria-label="Key numbers">
        <div className={a.stat}>
          <span>Visitors</span>
          <b>{all.visitors}</b>
          <small>{all.visits} visits</small>
        </div>
        <div className={a.stat}>
          <span>On a phone</span>
          <b>{pct(phones, all.visitors)}</b>
          <small>
            {phones} of {all.visitors} visitors
          </small>
        </div>
        <div className={a.stat}>
          <span>Pressed Play</span>
          <b>{pct(all.started, all.visits)}</b>
          <small>of all visits</small>
        </div>
        <div className={a.stat}>
          <span>One page only</span>
          <b>{pct(all.bounced, all.visits)}</b>
          <small>came, did nothing more, left</small>
        </div>
      </section>

      <section>
        <h2 className={a.h2}>Visitors per day, last {v.days.length} days</h2>
        {legend}
        <div className={s.chart}>
          <div className={s.plot}>
            {ticks.map((t) => (
              <div key={t} className={s.grid} style={{ bottom: `${(100 * t) / top}%` }}>
                <i>{t}</i>
              </div>
            ))}
            {v.days.map((d, i) => {
              const parts = [...DEVICES].reverse().filter((k) => d[k] > 0);
              return (
                <div
                  key={d.day}
                  className={s.col}
                  tabIndex={0}
                  role="img"
                  aria-label={`${dayLabel(d.day)}: ${rows.map((r) => `${NAMES[r.device]} ${d[r.device]}`).join(", ")}`}
                  data-side={i < 3 ? "start" : i > v.days.length - 4 ? "end" : undefined}
                >
                  {parts.map((k) => (
                    <div key={k} className={s.seg} data-d={k} style={{ height: `calc(${(100 * d[k]) / top}% - 2px)` }} />
                  ))}
                  <span className={s.tip} aria-hidden>
                    <b>{dayLabel(d.day)}</b>
                    {rows.map((r) => `${NAMES[r.device]} ${d[r.device]}`).join(" · ")}
                  </span>
                </div>
              );
            })}
          </div>
          <div className={s.days} aria-hidden>
            {v.days.map((d, i) => (
              <span key={d.day}>{(v.days.length - 1 - i) % labelEvery === 0 ? dayLabel(d.day, true) : ""}</span>
            ))}
          </div>
        </div>
        <details className={s.details}>
          <summary>Show as a table</summary>
          <div className={a.tableWrap}>
            <table className={a.table}>
              <thead>
                <tr>
                  <th>Day</th>
                  {rows.map((r) => (
                    <th key={r.device} className={a.num}>
                      {NAMES[r.device]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...v.days].reverse().map((d) => (
                  <tr key={d.day}>
                    <td>{dayLabel(d.day)}</td>
                    {rows.map((r) => (
                      <td key={r.device} className={a.num}>
                        {d[r.device]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <section>
        <h2 className={a.h2}>Phone against computer, {period}</h2>
        <p className={a.muted}>How far a visit gets. A big gap between phone and computer means the phone version loses people at that step.</p>
        <div className={a.tableWrap}>
          <table className={a.table}>
            <thead>
              <tr>
                <th>Device</th>
                <th className={a.num}>Visitors</th>
                <th className={a.num}>Visits</th>
                <th className={a.num}>Opened a game</th>
                <th className={a.num}>Pressed Play</th>
                <th className={a.num}>Finished a game</th>
                <th className={a.num}>One page only</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.device}>
                  <td>
                    <i className={s.dot} data-d={r.device} /> {NAMES[r.device]}
                  </td>
                  <td className={a.num}>{r.visitors}</td>
                  <td className={a.num}>{r.visits}</td>
                  <td className={a.num}>{pct(r.opened, r.visits)}</td>
                  <td className={a.num}>{pct(r.started, r.visits)}</td>
                  <td className={a.num}>{pct(r.finished, r.visits)}</td>
                  <td className={a.num}>{pct(r.bounced, r.visits)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className={a.h2}>Where people leave, {period}</h2>
        <p className={a.muted}>The last thing each visit did. Leaving from the results is fine; leaving from Home or a start screen means nothing caught their interest.</p>
        {v.exits.length === 0 ? (
          <p className={a.muted}>No finished visits yet. A visit counts as over after 30 quiet minutes.</p>
        ) : (
          <>
            {legend}
            <div className={a.tableWrap}>
              <table className={a.table}>
                <thead>
                  <tr>
                    <th>Last seen on</th>
                    <th className={a.num}>Visits</th>
                    <th className={a.num}>Share</th>
                    <th className={a.barCell}>Phone and computer</th>
                  </tr>
                </thead>
                <tbody>
                  {v.exits.map((e) => (
                    <tr key={e.place}>
                      <td>{PLACES[e.place] ?? `/${e.place}`}</td>
                      <td className={a.num}>{e.total}</td>
                      <td className={a.num}>{pct(e.total, ended)}</td>
                      <td className={a.barCell}>
                        <Split phone={e.phone} computer={e.computer} tablet={e.tablet} max={maxExit} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section>
        <h2 className={a.h2}>Games people open, {period}</h2>
        <p className={a.muted}>Per visit. &quot;Left here&quot; is how many visits ended in the game before it was finished.</p>
        {v.games.length === 0 ? (
          <p className={a.muted}>No games opened yet.</p>
        ) : (
          <div className={a.tableWrap}>
            <table className={a.table}>
              <thead>
                <tr>
                  <th>Game</th>
                  <th className={a.num}>Opened</th>
                  <th className={a.num}>Phone</th>
                  <th className={a.num}>Computer</th>
                  <th className={a.num}>Pressed Play</th>
                  <th className={a.num} title="Of those who pressed Play">Finished</th>
                  <th className={a.num}>Left here</th>
                  <th className={a.barCell}>Phone and computer</th>
                </tr>
              </thead>
              <tbody>
                {v.games.map((g) => (
                  <tr key={g.gameId}>
                    <td>{gameById(g.gameId)?.title ?? g.gameId}</td>
                    <td className={a.num}>{g.opened}</td>
                    <td className={a.num}>{g.phone}</td>
                    <td className={a.num}>{g.computer}</td>
                    <td className={a.num}>{pct(g.started, g.opened)}</td>
                    <td className={a.num}>{pct(g.finished, g.started)}</td>
                    <td className={a.num}>{g.left}</td>
                    <td className={a.barCell}>
                      <Split phone={g.phone} computer={g.computer} max={maxOpened} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className={a.h2}>Where people come from, {period}</h2>
        <p className={a.muted}>
          &quot;Direct&quot; is a typed address, a bookmark, or an app that doesn&apos;t say. For exact numbers, end the link in a profile with <code>?utm_source=tiktok</code> (or
          youtube, instagram).
        </p>
        {v.sources.length > 0 && (
          <div className={a.tableWrap}>
            <table className={a.table}>
              <thead>
                <tr>
                  <th>From</th>
                  <th className={a.num}>Visits</th>
                  <th className={a.num}>On a phone</th>
                  <th className={a.num}>Pressed Play</th>
                </tr>
              </thead>
              <tbody>
                {v.sources.map((r) => (
                  <tr key={r.source}>
                    <td>{r.source === "direct" ? "Direct" : r.source}</td>
                    <td className={a.num}>{r.visits}</td>
                    <td className={a.num}>{pct(r.phone, r.visits)}</td>
                    <td className={a.num}>{pct(r.started, r.visits)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className={a.h2}>How it counts</h2>
        <ul className={a.notes}>
          <li>No cookies. A visitor gets a new random code every day, so someone who comes on two days counts as two visitors. &quot;Come back&quot; on the admin page covers returning players.</li>
          <li>A visit ends after 30 quiet minutes. Robots are left out as far as they say what they are.</li>
          <li>Small errors to expect: two people with the same phone model on the same network can count as one, and iPads mostly count as computers.</li>
        </ul>
      </section>
    </div>
  );
}
