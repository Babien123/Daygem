"use client";

import { GEMS, type Gem } from "./gem-list";
import { fitText, logo, rr } from "./share-image";

/**
 * Draws one Daygem as a picture to share (1080×1350, portrait, fits stories and chats): the stone big
 * in its own light, its name and rarity, the day it was collected and by whom. The text that goes with
 * it is `gemShareText`.
 */

export interface GemCardData {
  gem: Gem;
  /** The Daily Set it came from. */
  puzzle: number;
  /** e.g. "Mon, 21 Dec". */
  dateLabel: string;
  flawless: boolean;
  /** How many of this kind you have, this one included. */
  count: number;
  /** Kinds you have at least one of (of 7). */
  kinds: number;
  name: string;
  link?: string | null;
}

const W = 1080;
const H = 1350;
const TEXT = "#f2f2f5";
const TEXT2 = "#a1a1ad";
const TEXT3 = "#6b6b78";
const GOLD = "#f0c866";
const DISPLAY = '"Bricolage Grotesque", "Geist", system-ui, sans-serif';
const SANS = '"Geist", system-ui, sans-serif';
const MONO = '"Geist Mono", ui-monospace, monospace';

const TOTAL = GEMS.reduce((t, g) => t + g.weight, 0);
/** "about 1 day in 13": how often this kind is the gem of the day. */
export const gemOdds = (gem: Gem) => Math.round(TOTAL / gem.weight);

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

const image = (src: string) =>
  new Promise<HTMLImageElement | null>((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });

/** The text that goes with the picture. Spoiler-free: nothing about the puzzles. */
export function gemShareText(d: Pick<GemCardData, "gem" | "puzzle" | "flawless" | "count" | "link">): string {
  const details = [`${d.gem.rarity}, about 1 day in ${gemOdds(d.gem)}`, d.flawless ? "Flawless" : null, d.count > 1 ? `×${d.count} in my collection` : null].filter(Boolean).join(" · ");
  const hook = d.link ? `Can you find one? ${d.link}` : "Can you find one?";
  return [`💎 ${d.gem.name} collected · Daygem No. ${d.puzzle}`, details, hook].join("\n");
}

/** A four-point sparkle, for flawless stones. */
function sparkle(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.closePath();
  c.fill();
}

export async function drawGemCard(d: GemCardData): Promise<HTMLCanvasElement> {
  try {
    await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 800))]);
  } catch {
    /* fonts are a nicety */
  }
  const stone = await image(`/gems/${d.gem.id}-3.webp`);
  const glow = d.gem.glow;

  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;

  // Charcoal, lit from the middle by the stone, a little purple from below.
  c.fillStyle = "#0d0d10";
  c.fillRect(0, 0, W, H);
  const sy = 540;
  const g1 = c.createRadialGradient(W / 2, sy, 40, W / 2, sy, 700);
  g1.addColorStop(0, rgba(glow, 0.38));
  g1.addColorStop(0.55, rgba(glow, 0.1));
  g1.addColorStop(1, rgba(glow, 0));
  c.fillStyle = g1;
  c.fillRect(0, 0, W, H);
  const g2 = c.createRadialGradient(W / 2, H + 120, 30, W / 2, H + 120, 700);
  g2.addColorStop(0, "rgba(139,124,246,0.14)");
  g2.addColorStop(1, "rgba(139,124,246,0)");
  c.fillStyle = g2;
  c.fillRect(0, 0, W, H);

  // The frame.
  rr(c, 48, 48, W - 96, H - 96, 64);
  c.fillStyle = "rgba(20,19,26,0.5)";
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = d.flawless ? "rgba(240,200,102,0.55)" : rgba(glow, 0.42);
  c.stroke();

  logo(c, 104, 112, 48);
  c.textBaseline = "alphabetic";
  c.textAlign = "right";
  c.fillStyle = TEXT3;
  c.font = `500 26px ${MONO}`;
  c.fillText(`DAILY SET NO. ${d.puzzle}`, W - 104, 148);

  // The stone: a soft light behind it, a soft shadow under it.
  const size = 600;
  const halo = c.createRadialGradient(W / 2, sy - 20, 10, W / 2, sy - 20, 330);
  halo.addColorStop(0, rgba(glow, 0.42));
  halo.addColorStop(1, rgba(glow, 0));
  c.fillStyle = halo;
  c.fillRect(0, 0, W, H);
  c.save();
  c.translate(W / 2, sy + 280);
  c.scale(1, 0.18);
  const sh = c.createRadialGradient(0, 0, 0, 0, 0, 260);
  sh.addColorStop(0, "rgba(0,0,0,0.6)");
  sh.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = sh;
  c.beginPath();
  c.arc(0, 0, 260, 0, Math.PI * 2);
  c.fill();
  c.restore();
  if (stone) c.drawImage(stone, W / 2 - size / 2, sy - size / 2, size, size);
  if (d.flawless) {
    c.fillStyle = GOLD;
    for (const [x, y, r] of [
      [W / 2 + 230, sy - 210, 30],
      [W / 2 - 250, sy - 120, 20],
      [W / 2 + 270, sy + 90, 16],
    ] as const)
      sparkle(c, x, y, r);
  }

  // Name and rarity.
  c.textAlign = "center";
  c.fillStyle = TEXT;
  c.font = `800 136px ${DISPLAY}`;
  c.fillText(fitText(c, d.gem.name, W - 240), W / 2, 970);

  c.font = `600 28px ${MONO}`;
  const pill = [d.flawless ? "FLAWLESS" : null, d.gem.rarity.toUpperCase(), `ABOUT 1 DAY IN ${gemOdds(d.gem)}`].filter(Boolean).join("  ·  ");
  const pw = c.measureText(pill).width + 64;
  rr(c, W / 2 - pw / 2, 1010, pw, 62, 31);
  c.fillStyle = d.flawless ? "rgba(240,200,102,0.1)" : "rgba(255,255,255,0.03)";
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = d.flawless ? "rgba(240,200,102,0.6)" : rgba(glow, 0.45);
  c.stroke();
  c.fillStyle = d.flawless ? "#f6dfa2" : TEXT2;
  c.fillText(pill, W / 2, 1051);

  // Who and when.
  c.fillStyle = TEXT2;
  c.font = `500 34px ${SANS}`;
  c.fillText(fitText(c, `Collected ${d.dateLabel}${d.name ? ` by ${d.name}` : ""}`, W - 240), W / 2, 1136);
  c.fillStyle = TEXT3;
  c.font = `500 28px ${SANS}`;
  c.fillText(`×${d.count} in the collection  ·  ${d.kinds} of ${GEMS.length} kinds found`, W / 2, 1182);

  // The challenge.
  c.strokeStyle = "rgba(255,255,255,0.08)";
  c.beginPath();
  c.moveTo(104, 1222);
  c.lineTo(W - 104, 1222);
  c.stroke();
  c.fillStyle = TEXT3;
  c.font = `500 28px ${SANS}`;
  c.fillText(fitText(c, d.link ? `Finish today's three puzzles to find yours · ${d.link.replace(/^https?:\/\//, "").replace(/\/$/, "")}` : "Finish today's three puzzles to find yours.", W - 208), W / 2, 1268);
  c.textAlign = "left";
  return cv;
}

export async function gemCardBlob(d: GemCardData): Promise<{ blob: Blob; url: string }> {
  const cv = await drawGemCard(d);
  const blob = await new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/png"));
  return { blob, url: cv.toDataURL("image/png") };
}
