"use client";

import { LEAGUE_LIGHT } from "@/components/console/league-light";
import { GEMS } from "./gem-list";
import { TIERS } from "./league";
import { fitText, logo, rr } from "./share-image";

/**
 * Draws "I just reached Sapphire league" as a picture to share (1080×1920, the size of a story): your new league's
 * stone in its own colours, your place last week, the ladder and the site's address. The text that goes with it is
 * `leagueShareText`. Nothing important lies in the top or bottom 220 px, where story apps put their own buttons.
 */

export interface LeagueCardData {
  /** The league you moved up to, 1-6. */
  tier: number;
  /** Your final place in the league you left. */
  rank: number | null;
  period: "week" | "month";
  name: string;
  link?: string | null;
}

export const LEAGUE_CARD = { width: 1080, height: 1920 };
const W = LEAGUE_CARD.width;
const H = LEAGUE_CARD.height;
const DISPLAY = '"Bricolage Grotesque", "Geist", system-ui, sans-serif';
const SANS = '"Geist", system-ui, sans-serif';

const placeLine = (d: Pick<LeagueCardData, "tier" | "rank" | "period">) => (d.rank ? `Finished #${d.rank} in ${TIERS[d.tier - 1]} last ${d.period}` : null);
const address = (link: string) => link.replace(/^https?:\/\//, "").replace(/\/$/, "");

export function leagueShareText(d: Pick<LeagueCardData, "tier" | "rank" | "period" | "link">): string {
  return [`💎 I just reached ${TIERS[d.tier]} league on Daygem`, placeLine(d), d.link ? `Can you catch me? ${d.link}` : "Can you catch me?"].filter(Boolean).join("\n");
}

const image = (src: string) =>
  new Promise<HTMLImageElement | null>((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });

export async function drawLeagueCard(d: LeagueCardData): Promise<HTMLCanvasElement> {
  try {
    await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 800))]);
  } catch {
    /* fonts are a nicety */
  }
  const [stone, ...steps] = await Promise.all([image(`/gems/${GEMS[d.tier]!.id}-lit.webp`), ...GEMS.map((g) => image(`/gems/${g.id}-lit-96.webp`))]);
  const [a, b, floor] = LEAGUE_LIGHT[d.tier]!;

  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;
  const pool = (x: number, y: number, r: number, rgb: string, alpha: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  };

  // The league's room, as on the screen it is shared from.
  c.fillStyle = floor;
  c.fillRect(0, 0, W, H);
  pool(60, 0, 1000, a, 1);
  pool(W, 260, 860, b, 1);
  pool(0, H + 60, 900, b, 0.8);

  // Beams behind the stone, fading outwards.
  const sy = 700;
  const far = 820;
  for (let i = 0; i < 16; i++) {
    const at = (i / 16) * Math.PI * 2 + 0.1;
    const half = i % 2 ? 0.075 : 0.11;
    const g = c.createRadialGradient(W / 2, sy, 60, W / 2, sy, far);
    g.addColorStop(0, `rgba(${i % 2 ? b : a}, 0.95)`);
    g.addColorStop(1, `rgba(${i % 2 ? b : a}, 0)`);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(W / 2, sy);
    c.arc(W / 2, sy, far, at - half, at + half);
    c.closePath();
    c.fill();
  }
  pool(W / 2, sy, 430, a, 0.9);
  const size = 900;
  // The stone sits a little above the middle of its own picture.
  if (stone) c.drawImage(stone, W / 2 - size / 2, sy - size * 0.47, size, size);

  c.textBaseline = "alphabetic";
  // The wordmark is about 3.9 times as wide as it is tall.
  logo(c, W / 2 - 137, 232, 70);

  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.font = `600 50px ${SANS}`;
  c.fillText(fitText(c, d.name ? `${d.name} just reached` : "I just reached", W - 160), W / 2, 1096);
  c.font = `800 168px ${DISPLAY}`;
  c.fillText(TIERS[d.tier]!, W / 2, 1254);
  c.font = `800 96px ${DISPLAY}`;
  c.fillText("league", W / 2, 1372);
  const place = placeLine(d);
  if (place) {
    c.font = `500 42px ${SANS}`;
    c.fillText(place, W / 2, 1450);
  }

  // The ladder: how far up you are.
  const step = 96;
  const lw = GEMS.length * step + 40;
  rr(c, W / 2 - lw / 2, 1500, lw, 112, 56);
  c.fillStyle = "rgba(0, 0, 0, 0.28)";
  c.fill();
  steps.forEach((im, i) => {
    const x = W / 2 - lw / 2 + 20 + step * (i + 0.5);
    if (i === d.tier) {
      c.beginPath();
      c.arc(x, 1556, 46, 0, Math.PI * 2);
      c.fillStyle = `rgb(${a})`;
      c.fill();
      c.lineWidth = 5;
      c.strokeStyle = "#fff";
      c.stroke();
    }
    c.globalAlpha = i > d.tier ? 0.35 : 1;
    if (im) c.drawImage(im, x - 42, 1556 - 39, 84, 84);
    c.globalAlpha = 1;
  });

  c.fillStyle = "#fff";
  c.font = `700 46px ${SANS}`;
  c.fillText(fitText(c, d.link ? `Catch me on ${address(d.link)}` : "Can you catch me?", W - 160), W / 2, 1690);
  c.textAlign = "left";
  return cv;
}

export async function leagueCardBlob(d: LeagueCardData): Promise<{ blob: Blob; url: string }> {
  const cv = await drawLeagueCard(d);
  const blob = await new Promise<Blob>((res, rej) => cv.toBlob((x) => (x ? res(x) : rej(new Error("toBlob failed"))), "image/png"));
  return { blob, url: cv.toDataURL("image/png") };
}
