"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { CATEGORIES } from "@/platform/categories";
import type { Row } from "@/platform/league";
import { BEST_DAYS, GROUP_SIZE, MOVE_ZONE } from "@/platform/league";
import s from "./LeagueTable.module.css";

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

/** A weekly league table: rank, player, points per day and the best-five total. */
export function LeagueTable({ rows, zones = false, todayIndex, testId }: { rows: readonly Row[]; zones?: boolean; todayIndex: number; testId?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className={s.wrap} data-testid={testId}>
      <div className={s.table} role="table" aria-label="League table">
        <div className={`${s.row} ${s.head}`} role="row">
          <span role="columnheader">#</span>
          <span role="columnheader">Player</span>
          {DAYS.map((d, i) => (
            <span key={i} role="columnheader" className={s.day} data-today={i === todayIndex || undefined}>
              {d}
            </span>
          ))}
          <span role="columnheader" className={s.total} title={`Best ${BEST_DAYS} days`}>
            Pts
          </span>
        </div>
        {rows.map((r) => {
          const zone = zones ? (r.rank <= MOVE_ZONE ? "up" : r.rank > GROUP_SIZE - MOVE_ZONE ? "down" : undefined) : undefined;
          const p = r.member.persona;
          const isOpen = open === r.member.id;
          const played = r.days.filter((d) => d !== null);
          const bestDay = played.length ? Math.max(...(played as number[])) : null;
          return (
            <div key={r.member.id} className={s.group} role="rowgroup">
            <div className={s.row} role="row" data-you={r.member.kind === "you" || undefined} data-zone={zone} data-testid={r.member.kind === "you" ? "league-you" : undefined}>
              <span className={`${s.rank} num`} role="cell">
                {r.rank}
              </span>
              <span className={s.player} role="cell">
                <Avatar name={r.member.name} persona={p} kind={r.member.kind} />
                {p ? (
                  <button type="button" className={s.nameBtn} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.member.id)} data-testid="rival-name">
                    <span className={s.name}>{r.member.name}</span>
                    <span className={s.style} data-style={p.style}>
                      {p.label}
                    </span>
                  </button>
                ) : (
                  <span className={s.name}>{r.member.name}</span>
                )}
                {r.member.kind === "you" && r.member.name !== "You" && <span className={s.tag}>you</span>}
                {r.member.kind === "friend" && <span className={`${s.tag} ${s.friend}`}>friend</span>}
              </span>
              {r.days.map((d, i) => (
                <span key={i} className={`${s.day} num`} role="cell" data-today={i === todayIndex || undefined} data-empty={d === null || undefined}>
                  {d === null ? "·" : d}
                </span>
              ))}
              <span className={`${s.total} num`} role="cell">
                {r.total}
              </span>
            </div>
            {p && isOpen && (
              <div className={s.card} role="row" data-testid="rival-card">
                <Avatar name={r.member.name} persona={p} size={44} />
                <div className={s.cardText} role="cell">
                  <b>{r.member.name}</b>
                  <span className={s.style} data-style={p.style}>
                    {p.label}
                  </span>
                  <p>{p.blurb}</p>
                  <p className={s.cardMeta}>
                    Favourite: {CATEGORIES.find((c) => c.id === p.favourite)?.label ?? p.favourite} · {played.length} day{played.length === 1 ? "" : "s"} played this week
                    {bestDay !== null ? ` · best day ${bestDay} pts` : ""}
                  </p>
                  <p className={s.cardNote}>Practice rival. Real players replace practice rivals once accounts open.</p>
                </div>
              </div>
            )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
