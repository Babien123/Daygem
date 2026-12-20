"use client";

import { WORD } from "@/components/layout/logo-paths";
import { bucketOf, placementText, type Placement } from "./rank";
import { compactRounds } from "./share";
import type { RoundOutcome } from "./types";

/**
 * Draws a share card (1080×1350, portrait, fits phone stories and chats) on a canvas.
 * Spoiler-free like the text: only squares per round, scores and the streak.
 */

export interface CardRow {
  title: string;
  /** Category colour. */
  color: string;
  rounds: readonly RoundOutcome[] | null;
  score: number | null;
}

export interface CardData {
  eyebrow: string;
  title: string;
  rows: CardRow[];
  total: number;
  streak: number;
  footer?: string;
  badge?: string;
  /** How this compares, e.g. "+18% on my usual · better than 82% of my league". */
  vs?: string | null;
  /** The challenge line, "Can you beat me?" by default. */
  hook?: string;
  /** Where to play, shown under the hook. */
  link?: string | null;
  /**
   * One game's card: the place this run earned, drawn as the main motif exactly as on the results
   * screen ("12th place · out of 248 players", with the crowd's curve and your needle when there is one).
   */
  place?: { placement: Placement; title: string; score: number };
}

const W = 1080;
const H = 1350;
const BG = "#0d0d10";
const ACCENT = "#8b7cf6";
const TEXT = "#f2f2f5";
const TEXT2 = "#a1a1ad";
const TEXT3 = "#6b6b78";

const DISPLAY = '"Bricolage Grotesque", "Geist", system-ui, sans-serif';
const SANS = '"Geist", system-ui, sans-serif';

export function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

const squareColor = (q: number) => (q >= 0.8 ? ACCENT : q >= 0.4 ? "#4f7fd9" : q > 0 ? "#cfcfd8" : "#26262d");

/** The wordmark "day ◆ gem" from the same outlines as the site logo, `h` px tall, top-left at x, y. */
export function logo(c: CanvasRenderingContext2D, x: number, y: number, h: number) {
  const [bx, by, , bh] = WORD.box;
  const k = h / bh;
  c.save();
  c.translate(x - bx * k, y - by * k);
  c.scale(k, k);
  c.fillStyle = TEXT;
  c.fill(new Path2D(WORD.day));
  c.fill(new Path2D(WORD.gem));
  const { cx, cy, r } = WORD.loz;
  const facets: [number, number, number, number, string][] = [
    [-r, 0, 0, -r, "#9d90f8"],
    [0, -r, r, 0, "#c3baff"],
    [r, 0, 0, r, ACCENT],
    [0, r, -r, 0, "#5b4bd4"],
  ];
  for (const [ax, ay, bx2, by2, col] of facets) {
    c.beginPath();
    c.moveTo(cx + ax, cy + ay);
    c.lineTo(cx + bx2, cy + by2);
    c.lineTo(cx, cy);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
  c.restore();
}

export function fitText(c: CanvasRenderingContext2D, text: string, max: number): string {
  if (c.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && c.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t}…`;
}

export async function drawShareCard(data: CardData): Promise<HTMLCanvasElement> {
  try {
    await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 800))]);
  } catch {
    /* fonts are a nicety */
  }
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;

  // Background: charcoal with a soft purple glow from the top.
  c.fillStyle = BG;
  c.fillRect(0, 0, W, H);
  const glow = c.createRadialGradient(W * 0.5, -120, 40, W * 0.5, -120, 900);
  glow.addColorStop(0, "rgba(139,124,246,0.32)");
  glow.addColorStop(1, "rgba(139,124,246,0)");
  c.fillStyle = glow;
  c.fillRect(0, 0, W, H);
  // Fine grid texture.
  c.strokeStyle = "rgba(255,255,255,0.025)";
  c.lineWidth = 1;
  for (let x = 0; x <= W; x += 54) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, H);
    c.stroke();
  }

  // Header
  logo(c, 84, 88, 52);
  c.textBaseline = "middle";
  c.fillStyle = TEXT2;
  c.font = `500 30px ${SANS}`;
  c.textAlign = "right";
  c.fillText(data.eyebrow, W - 84, 113);
  c.textAlign = "left";

  c.fillStyle = TEXT;
  c.font = `700 92px ${DISPLAY}`;
  c.textBaseline = "alphabetic";
  c.fillText(fitText(c, data.title, W - 168), 84, 300);
  if (data.badge) {
    c.font = `600 30px ${SANS}`;
    const bw = c.measureText(data.badge).width + 44;
    rr(c, 84, 336, bw, 54, 27);
    c.fillStyle = "rgba(139,124,246,0.16)";
    c.fill();
    c.strokeStyle = "rgba(139,124,246,0.45)";
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = "#c4baff";
    c.textBaseline = "middle";
    c.fillText(data.badge, 106, 364);
    c.textBaseline = "alphabetic";
  }

  // The place, as on the results screen: label, the big ordinal, who it is out of, and the crowd's curve.
  let top = 440;
  if (data.place) {
    const pt = placementText(data.place.placement, data.place.title);
    const gold = pt.tier === "gold";
    c.fillStyle = TEXT3;
    c.font = `500 26px ${SANS}`;
    c.fillText(pt.label.replace(/^Your/, "My").toUpperCase().split("").join("\u200a"), 84, 462);
    const hg = c.createLinearGradient(0, 470, 0, 580);
    hg.addColorStop(0.25, gold ? "#fff6d8" : "#ffffff");
    hg.addColorStop(1, gold ? "#f0c866" : "#cdc4ff");
    c.fillStyle = hg;
    c.font = `800 118px ${DISPLAY}`;
    c.fillText(fitText(c, pt.headline.replace(/^Your/, "My"), W - 168), 78, 574);
    if (pt.sub) {
      c.fillStyle = TEXT2;
      c.font = `500 34px ${SANS}`;
      c.fillText(fitText(c, `${pt.sub.before}${pt.sub.strong}${pt.sub.after}`, W - 168), 84, 628);
    }
    top = 672;
    const d = data.place.placement.kind === "today" && pt.crowd ? data.place.placement.dist : null;
    if (d) {
      const x0 = 84, w = W - 168, base = 768, hMax = 90;
      const n = d.counts.length, gap = 6, bw = (w - gap * (n - 1)) / n;
      const max = Math.max(1, ...d.counts);
      const mine = bucketOf(d, data.place.score);
      d.counts.forEach((cnt, i) => {
        const bh = cnt === 0 && i !== mine ? 0 : Math.max(i === mine ? 12 : 6, (cnt / max) * hMax);
        if (!bh) return;
        rr(c, x0 + i * (bw + gap), base - bh, bw, bh, Math.min(6, bw / 3));
        c.fillStyle = i === mine ? (gold ? "#f0c866" : ACCENT) : "#322f47";
        c.fill();
      });
      // The needle on your bar.
      const nx = x0 + mine * (bw + gap) + bw / 2;
      c.strokeStyle = "rgba(255,255,255,0.85)";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(nx, 668);
      c.lineTo(nx, base - 14);
      c.stroke();
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(nx, 668, 7, 0, Math.PI * 2);
      c.fill();
      top = 786;
    }
  }
  const rowH = data.place ? 178 : Math.min(210, (H - top - 420) / Math.max(1, data.rows.length));
  data.rows.forEach((row, i) => {
    const y = top + i * rowH;
    rr(c, 84, y, W - 168, rowH - 24, 28);
    c.fillStyle = "rgba(255,255,255,0.035)";
    c.fill();
    c.strokeStyle = "rgba(255,255,255,0.08)";
    c.lineWidth = 2;
    c.stroke();
    // colour tab
    rr(c, 84, y, 10, rowH - 24, 5);
    c.fillStyle = row.color;
    c.fill();

    c.fillStyle = TEXT;
    c.font = `700 44px ${DISPLAY}`;
    c.fillText(fitText(c, row.title, 520), 124, y + 66);
    c.textAlign = "right";
    c.font = `700 48px ${DISPLAY}`;
    c.fillStyle = row.score === null ? TEXT3 : TEXT;
    c.fillText(row.score === null ? "–" : row.score.toLocaleString("en-US"), W - 124, y + 68);
    c.textAlign = "left";

    const rounds = compactRounds(row.rounds ?? [], 12);
    const n = Math.max(1, rounds.length);
    const gap = 10;
    const size = Math.min(54, (W - 248 - gap * (n - 1)) / n);
    if (!row.rounds) {
      c.fillStyle = TEXT3;
      c.font = `500 30px ${SANS}`;
      c.fillText("Not played", 124, y + 128);
    } else
      rounds.forEach((r, k) => {
        rr(c, 124 + k * (size + gap), y + 96, size, size, Math.min(12, size / 4));
        c.fillStyle = squareColor(r.quality);
        c.fill();
      });
  });

  // Total
  const ty = H - 360;
  c.strokeStyle = "rgba(255,255,255,0.1)";
  c.beginPath();
  c.moveTo(84, ty - 40);
  c.lineTo(W - 84, ty - 40);
  c.stroke();
  c.fillStyle = TEXT2;
  c.font = `500 32px ${SANS}`;
  c.fillText("Total", 84, ty + 20);
  c.fillStyle = TEXT;
  c.font = `800 96px ${DISPLAY}`;
  c.fillText(data.total.toLocaleString("en-US"), 84, ty + 120);
  if (data.streak > 0) {
    c.textAlign = "right";
    c.fillStyle = "#ffb86b";
    c.font = `700 52px ${DISPLAY}`;
    c.fillText(`${data.streak}`, W - 84, ty + 112);
    const nw = c.measureText(`${data.streak}`).width;
    c.fillStyle = TEXT2;
    c.font = `500 32px ${SANS}`;
    c.fillText(data.streak === 1 ? "day streak  " : "day streak  ", W - 84 - nw - 6, ty + 108);
    c.textAlign = "left";
  }
  if (data.vs) {
    c.fillStyle = "#9fe3b8";
    c.font = `600 32px ${SANS}`;
    c.fillText(fitText(c, data.vs, W - 168), 84, ty + 176);
  }
  // The hook: a challenge in a pill, then where to play.
  const hook = data.hook ?? "Can you beat me?";
  c.font = `700 46px ${DISPLAY}`;
  const hw = c.measureText(hook).width + 64;
  rr(c, 84, H - 178, hw, 76, 38);
  const hg = c.createLinearGradient(84, 0, 84 + hw, 0);
  hg.addColorStop(0, "#8b7cf6");
  hg.addColorStop(1, "#b49cff");
  c.fillStyle = hg;
  c.fill();
  c.fillStyle = "#0d0d10";
  c.textBaseline = "middle";
  c.fillText(hook, 116, H - 139);
  c.textBaseline = "alphabetic";
  c.fillStyle = TEXT3;
  c.font = `500 28px ${SANS}`;
  c.fillText(fitText(c, data.link ? `Play today's puzzles at ${data.link.replace(/^https?:\/\//, "")}` : (data.footer ?? "Same puzzles for everyone, every day."), W - 168), 84, H - 52);
  return cv;
}

export async function shareCardBlob(data: CardData): Promise<{ blob: Blob; url: string }> {
  const cv = await drawShareCard(data);
  const blob = await new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/png"));
  return { blob, url: cv.toDataURL("image/png") };
}
