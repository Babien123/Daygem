"use client";

import Link from "next/link";
import { YouTabs } from "@/components/console/YouTabs";
import { useEffect, useMemo, useState } from "react";
import { LeagueTable } from "@/components/platform/LeagueTable";
import { LeagueMoveNotice, RivalOfWeek } from "@/components/platform/LeagueNews";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { usePlayer, useResults, useToday } from "@/platform/hooks";
import { LeagueGem } from "@/components/gem/LeagueGem";
import { GemIcon } from "@/components/ui/GemIcon";
import { GEMS } from "@/platform/gem-list";
import { BEST_DAYS, GROUP_SIZE, MOVE_ZONE, privateTable, TIERS } from "@/platform/league";
import { addFriend, createLeague, deleteLeague, displayName, makeFriendCode, parseFriendCode, removeFriend, setName, updateLeague } from "@/platform/player";
import { sfx } from "@/platform/sfx";
import { SITE } from "@/platform/config";
import { SERVER_SYNC } from "@/platform/server-sync";
import { weekdayOf } from "@/platform/theme";
import { useLeague } from "@/platform/useSocial";
import { periodEnd, periodFor } from "@/platform/league-period";
import type { toLeagueState } from "@/platform/server-league";

type LiveLeague = ReturnType<typeof toLeagueState>;
import s from "@/app/leagues/leagues.module.css";

type Tab = "group" | "friends";

const places = (n: number) => `${n} ${n === 1 ? "place" : "places"}`;

function useEndsIn(end: (now: Date) => Date) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  if (!now) return "";
  const ms = end(now).getTime() - now.getTime();
  const h = Math.floor(ms / 3_600_000);
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h ${Math.floor((ms % 3_600_000) / 60_000)}m`;
}

function useWeekEnds() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  if (!now) return "";
  const end = new Date(now);
  const toMonday = (8 - end.getDay()) % 7 || 7;
  end.setDate(end.getDate() + toMonday);
  end.setHours(0, 0, 0, 0);
  const h = Math.floor((end.getTime() - now.getTime()) / 3_600_000);
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h ${Math.floor(((end.getTime() - now.getTime()) % 3_600_000) / 60_000)}m`;
}

export function LeaguesView({ tab: initial }: { tab?: string }) {
  const [tab, setTab] = useState<Tab>(initial === "friends" ? "friends" : "group");
  // The address is known a moment after the page starts, and can change while it is open.
  useEffect(() => {
    if (initial) setTab(initial === "friends" ? "friends" : "group");
  }, [initial]);
  return (
    <div className="page you wide">
      <YouTabs />
      <header className={s.head}>
        <h1 className={s.title}>Leagues</h1>
        <p className={s.lead}>Each {SERVER_SYNC && SITE.leaguePeriod === "month" ? "month" : "week"} you play in a group of {GROUP_SIZE}. Your Daily results earn points, the top {MOVE_ZONE} move up a tier and the bottom {MOVE_ZONE} move down. Or start a private league with friends.</p>
        <div className={s.tabs} role="tablist" aria-label="League view">
          <button type="button" role="tab" aria-selected={tab === "group"} className={s.tab} onClick={() => setTab("group")}>
            Your group
          </button>
          <button type="button" role="tab" aria-selected={tab === "friends"} className={s.tab} onClick={() => setTab("friends")} data-testid="tab-friends">
            Friends & private leagues
          </button>
        </div>
      </header>
      {tab === "group" ? <Group /> : <Friends />}
    </div>
  );
}

function Group() {
  const today = useToday();
  const league = useLeague();
  const weekEnds = useWeekEnds();
  const live = league && "live" in league ? (league as LiveLeague) : null;
  const monthEnds = useEndsIn((now) => (live && today ? periodEnd(periodFor(today.puzzle, live.period.kind), now) : now));
  const ends = live?.period.kind === "month" ? monthEnds : weekEnds;
  if (!today || !league) return <div className={`skeleton ${s.sk}`} />;
  const you = league.you;
  const unit = live?.period.kind === "month" ? "month" : "week";
  const zone = you.daysPlayed === 0 ? "idle" : you.rank <= MOVE_ZONE ? "up" : you.rank > GROUP_SIZE - MOVE_ZONE ? "down" : "stay";
  const todayIndex = (weekdayOf(today.puzzle) + 6) % 7;
  const last = league.history[league.history.length - 1];

  return (
    <>
      <LeagueMoveNotice />
      <section className={`${s.summary} glint`} data-zone={zone} data-testid="league-summary">
        <div className={s.tierBadge}>
          <LeagueGem tier={league.tier} size={76} />
          <div>
            <div className="eyebrow">Tier {league.tier + 1} of {TIERS.length}</div>
            <div className={s.tierTitle}>{TIERS[league.tier]} league</div>
          </div>
        </div>
        <div className={s.sumStat}>
          <span className="eyebrow">Your place</span>
          <span className={`${s.sumBig} num`}>
            {you.daysPlayed ? `#${you.rank}` : "–"}
            <span className={s.dim}> / {GROUP_SIZE}</span>
          </span>
        </div>
        <div className={s.sumStat}>
          <span className="eyebrow">Points</span>
          <span className={`${s.sumBig} num`}>{you.total}</span>
        </div>
        <div className={s.sumStat}>
          <span className="eyebrow">{unit === "month" ? "Month" : "Week"} ends in</span>
          <span className={`${s.sumBig} num`}>{ends}</span>
        </div>
        <p className={s.zoneMsg}>
          {zone === "idle" || (live && !live.placed)
            ? "Play today's Daily Set to get placed in a group. Players who don't play aren't moved."
            : zone === "up"
              ? league.tier === TIERS.length - 1
                ? "Top of the top tier. Hold it."
                : `Promotion zone: finish here and next ${unit} you play in ${TIERS[league.tier + 1]}.`
              : zone === "down"
                ? league.tier === 0
                  ? "Bottom of the group. Quartz is the first tier, so you can't drop lower."
                  : `Relegation zone: climb ${places(you.rank - (GROUP_SIZE - MOVE_ZONE))} to stay in ${TIERS[league.tier]}.`
                : `Safe. ${places(you.rank - MOVE_ZONE)} from promotion.`}
          {last?.rank && last.moved !== "idle" && (
            <span className={s.lastWeek}>
              {" "}
              Last {unit}: #{last.rank} in {TIERS[last.tier]}
              {last.moved === "up" ? ", promoted" : last.moved === "down" ? ", relegated" : ""}.
            </span>
          )}
        </p>
      </section>

      <div className={s.layout}>
        <div className={s.main}>
          <RivalOfWeek />
          <LeagueTable rows={league.rows} zones todayIndex={live?.period.kind === "month" ? live.period.puzzles.indexOf(today.puzzle) : todayIndex} testId="group-table" />
          {live ? (
            <p className={s.practiceNote} data-testid="league-live-note">
              <Badge tone="muted">Live</Badge>{" "}
              {live.placed
                ? `${live.realPlayers} real ${live.realPlayers === 1 ? "player" : "players"} in your group. `
                : "You'll join a group of real players when you finish a daily. "}
              Practice rivals (marked with their style) fill the empty places until more players join. They play at the level of the real players in the group, and
              everyone in the group sees the same table.
            </p>
          ) : (
            <p className={s.practiceNote}>
              <Badge tone="muted">Preview</Badge> Until accounts launch, your group is filled with practice rivals who play at your level: their scores come from your own usual score in each game, so you climb by beating your average. Friends you add are real.
            </p>
          )}
        </div>
        <aside className={s.aside}>
          <ol className={s.ladder} aria-label="League tiers, highest first">
            {[...TIERS].reverse().map((t, i) => {
              const idx = TIERS.length - 1 - i;
              return (
                <li key={t} className={s.tier} data-top={i === 0 || undefined} data-current={idx === league.tier || undefined}>
                  <span className={`${s.tierNo} num`}>{idx + 1}</span>
                  <GemIcon gem={GEMS[idx]!} size={22} dim={idx > league.tier} />
                  <span className={s.tierName}>{t}</span>
                  {idx === league.tier && <span className={s.here}>You</span>}
                </li>
              );
            })}
          </ol>
          <div className={s.rules}>
            <h2 className="sr-only">How moving up and down works</h2>
            <div className={s.rule}>
              <span className={`${s.zone} ${s.up}`} />
              <div>
                <h3>Top {MOVE_ZONE} move up</h3>
                <p>Finish in the top five of your group and next {unit} you play a tier higher.</p>
              </div>
            </div>
            <div className={s.rule}>
              <span className={`${s.zone} ${s.down}`} />
              <div>
                <h3>Bottom {MOVE_ZONE} move down</h3>
                <p>Players who don&apos;t play all {unit} aren&apos;t moved at all.</p>
              </div>
            </div>
            <p className={s.fine}>Each game you play earns 0 to 100 points by how many in the group you beat, so a hard puzzle never decides a week. Your best {live ? live.period.bestDays : BEST_DAYS} days count.</p>
          </div>
        </aside>
      </div>
    </>
  );
}

function Friends() {
  const today = useToday();
  const results = useResults();
  const player = usePlayer();
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [paste, setPaste] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [newLeague, setNewLeague] = useState<{ name: string; members: string[] } | null>(null);
  const code = useMemo(() => (today ? makeFriendCode(player, results, today.puzzle) : ""), [player, results, today]);
  if (!today) return <div className={`skeleton ${s.sk}`} />;
  const todayIndex = (weekdayOf(today.puzzle) + 6) % 7;
  const me = displayName(player);

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      sfx.hit(1);
      window.setTimeout(() => setCopied((c) => (c === what ? null : c)), 2000);
    } catch {
      setMsg({ tone: "err", text: "Copying isn't allowed here. Select the code and copy it by hand." });
    }
  };
  const invite = (leagueName?: string) =>
    `${leagueName ? `Join my ${leagueName} league on Daygem!` : "Add me on Daygem!"} Go to Leagues → Friends and paste my friend code:\n${code}\nThen send me yours, so we both see each other.`;

  const add = () => {
    const r = parseFriendCode(paste);
    if (!r.ok) return setMsg({ tone: "err", text: r.error });
    const what = addFriend(r.card);
    setMsg(
      what === "self"
        ? { tone: "err", text: "That's your own code. Send it to a friend, and paste theirs here." }
        : what === "older"
          ? { tone: "err", text: `You already have a newer code from ${r.card.name}.` }
          : { tone: "ok", text: what === "added" ? `${r.card.name} added. Ask them for a new code whenever you want fresh scores.` : `${r.card.name}'s scores updated.` },
    );
    if (what === "added" || what === "updated") {
      setPaste("");
      sfx.correct(2);
    }
  };

  return (
    <div className={s.friendsLayout}>
      <section className={s.panel}>
        <h2 className={s.h2}>You</h2>
        <label className={s.field}>
          <span>Display name</span>
          <span className={s.inline}>
            <input
              className={s.input}
              value={nameDraft ?? player.name}
              placeholder="Pick a name friends will see"
              maxLength={18}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={() => {
                if (nameDraft !== null) setName(nameDraft);
                setNameDraft(null);
              }}
              onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
              data-testid="name-input"
            />
          </span>
        </label>
        <div className={s.field}>
          <span>Your friend code</span>
          <textarea className={s.code} readOnly value={code} rows={3} onFocus={(e) => e.target.select()} data-testid="my-code" />
          <div className={s.inline}>
            <Button variant="accent" size="sm" onClick={() => copy(invite(), "invite")} data-testid="copy-invite">
              {copied === "invite" ? "Copied" : "Copy invite message"}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => copy(code, "code")}>
              {copied === "code" ? "Copied" : "Copy code only"}
            </Button>
          </div>
          <p className={s.help}>
            The code carries your name and the last two weeks of Daily scores, nothing else. Send a fresh one when you want friends to see new results.
          </p>
        </div>
      </section>

      <section className={s.panel}>
        <h2 className={s.h2}>Add a friend</h2>
        <textarea className={s.code} placeholder="Paste a friend code (FF1-…) or their whole invite message" value={paste} rows={3} onChange={(e) => setPaste(e.target.value)} data-testid="paste-code" />
        <div className={s.inline}>
          <Button variant="primary" size="sm" onClick={add} disabled={!paste.trim()} data-testid="add-friend">
            Add friend
          </Button>
        </div>
        {msg && (
          <p className={s.msg} data-tone={msg.tone} role="status">
            {msg.text}
          </p>
        )}
        {player.friends.length > 0 ? (
          <ul className={s.friendList} data-testid="friend-list">
            {player.friends.map((f) => {
              const days = Object.keys(f.days).length;
              return (
                <li key={f.id}>
                  <span className={s.fAvatar}>{f.name.slice(0, 1).toUpperCase()}</span>
                  <span className={s.fName}>
                    {f.name}
                    <span className={s.fSub}>
                      {days} {days === 1 ? "day" : "days"} of scores · code from {new Date(f.at).toLocaleDateString("en-US", { day: "numeric", month: "short" })}
                    </span>
                  </span>
                  <button type="button" className={s.textBtn} onClick={() => removeFriend(f.id)} aria-label={`Remove ${f.name}`}>
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={s.help}>No friends yet. Swap codes with someone and you&apos;ll see each other in private leagues and as ghosts to race.</p>
        )}
      </section>

      <section className={`${s.panel} ${s.wide}`}>
        <div className={s.panelHead}>
          <h2 className={s.h2}>Private leagues</h2>
          {!newLeague && (
            <Button variant="secondary" size="sm" onClick={() => setNewLeague({ name: "", members: player.friends.map((f) => f.id) })} data-testid="new-league">
              New league
            </Button>
          )}
        </div>
        {newLeague && (
          <div className={s.create} data-testid="create-league">
            <label className={s.field}>
              <span>League name</span>
              <input className={s.input} value={newLeague.name} maxLength={18} placeholder="Friday Club" onChange={(e) => setNewLeague({ ...newLeague, name: e.target.value })} autoFocus data-testid="league-name" />
            </label>
            {player.friends.length > 0 ? (
              <fieldset className={s.members}>
                <legend>Members</legend>
                {player.friends.map((f) => (
                  <label key={f.id} className={s.check}>
                    <input
                      type="checkbox"
                      checked={newLeague.members.includes(f.id)}
                      onChange={(e) => setNewLeague({ ...newLeague, members: e.target.checked ? [...newLeague.members, f.id] : newLeague.members.filter((m) => m !== f.id) })}
                    />
                    {f.name}
                  </label>
                ))}
              </fieldset>
            ) : (
              <p className={s.help}>You can create it now and add friends once you&apos;ve swapped codes.</p>
            )}
            <div className={s.inline}>
              <Button
                variant="accent"
                size="sm"
                onClick={() => {
                  createLeague(newLeague.name, newLeague.members);
                  setNewLeague(null);
                  sfx.levelUp();
                }}
                data-testid="create-league-btn"
              >
                Create league
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setNewLeague(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {player.leagues.length === 0 && !newLeague && <p className={s.help}>Make a league for your group chat, office or family. Everyone in it sees the same weekly table.</p>}
        {player.leagues.map((l) => {
          const rows = privateTable(results, me, player.friends, l.members, today.puzzle);
          return (
            <div key={l.id} className={s.privLeague} data-testid="private-league">
              <div className={s.panelHead}>
                <h3 className={s.leagueName}>{l.name}</h3>
                <div className={s.inline}>
                  <Button variant="secondary" size="sm" onClick={() => copy(invite(l.name), l.id)}>
                    {copied === l.id ? "Copied" : "Copy invite"}
                  </Button>
                  <button type="button" className={s.textBtn} onClick={() => deleteLeague(l.id)}>
                    Delete
                  </button>
                </div>
              </div>
              <LeagueTable rows={rows} todayIndex={todayIndex} />
              {player.friends.some((f) => !l.members.includes(f.id)) && (
                <div className={s.addRow}>
                  <span>Add:</span>
                  {player.friends
                    .filter((f) => !l.members.includes(f.id))
                    .map((f) => (
                      <button key={f.id} type="button" className={s.pill} onClick={() => updateLeague(l.id, { members: [...l.members, f.id] })}>
                        + {f.name}
                      </button>
                    ))}
                </div>
              )}
            </div>
          );
        })}
      </section>
      <p className={s.practiceNote}>
        <Badge tone="muted">How it works</Badge> There are no accounts yet, so friends swap codes instead of following each other. Everything stays on this device. <Link href="/daily">Play today&apos;s set</Link> so you have scores to share.
      </p>
    </div>
  );
}
