"use client";

import type { Gem } from "./gem-list";
import { fitText, logo, rr } from "./share-image";

/**
 * Draws your player card as a picture (1080×1350, portrait): name, league, your latest Daygem, the
 * numbers, the seven kinds on a shelf and your strongest categories. The same card as the top of the You tab.
 */

export interface PlayerCardData {
  name: string;
  /** e.g. "Quartz league · 17th", or null before any league week. */
  league: string | null;
  /** The stone the card is lit by: your latest, or today's while you have none. */
  gem: Gem;
  hasGem: boolean;
  stats: { label: string; value: string }[];
  streak: number;
  /** Every kind in ladder order with how many you have. */
  shelf: { gem: Gem; count: number }[];
  strengths: { label: string; value: number; color: string }[];
  link?: string | null;
}

const W = 1080;
const H = 1350;
const TEXT = "#f2f2f5";
const TEXT2 = "#a1a1ad";
const TEXT3 = "#6b6b78";
const DISPLAY = '"Bricolage Grotesque", "Geist", system-ui, sans-serif';
const SANS = '"Geist", system-ui, sans-serif';
const MONO = '"Geist Mono", ui-monospace, monospace';

const image = (src: string) =>
  new Promise<HTMLImageElement | null>((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export async function drawPlayerCard(d: PlayerCardData): Promise<HTMLCanvasElement> {
  try {
    await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 800))]);
  } catch {
    /* fonts are a nicety */
  }
  const [hero, ...shelfImgs] = await Promise.all([image(`/gems/${d.gem.id}-${d.hasGem ? 3 : 0}.webp`), ...d.shelf.map((x) => image(`/gems/${x.gem.id}-${x.count > 0 ? 3 : 0}-320.webp`))]);

  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;
  const glowHex = d.gem.glow;

  // Background: charcoal, lit from the top right by the stone.
  c.fillStyle = "#0d0d10";
  c.fillRect(0, 0, W, H);
  const g1 = c.createRadialGradient(W - 140, 200, 30, W - 140, 200, 820);
  g1.addColorStop(0, rgba(glowHex, 0.34));
  g1.addColorStop(1, rgba(glowHex, 0));
  c.fillStyle = g1;
  c.fillRect(0, 0, W, H);
  const g2 = c.createRadialGradient(0, H, 30, 0, H, 760);
  g2.addColorStop(0, "rgba(139,124,246,0.16)");
  g2.addColorStop(1, "rgba(139,124,246,0)");
  c.fillStyle = g2;
  c.fillRect(0, 0, W, H);

  // The card.
  rr(c, 48, 48, W - 96, H - 96, 64);
  c.fillStyle = "rgba(20,19,26,0.72)";
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = rgba(glowHex, 0.42);
  c.stroke();

  logo(c, 104, 112, 48);
  c.textBaseline = "alphabetic";
  c.textAlign = "right";
  c.fillStyle = TEXT3;
  c.font = `500 26px ${MONO}`;
  c.fillText("PLAYER CARD", W - 104, 148);
  c.textAlign = "left";

  // The stone.
  if (hero) c.drawImage(hero, W - 104 - 330, 190, 330, 330);

  // Who.
  const ax = 104 + 78, ay = 320;
  c.beginPath();
  c.arc(ax, ay, 78, 0, Math.PI * 2);
  c.fillStyle = "#0f0e14";
  c.fill();
  c.lineWidth = 5;
  c.strokeStyle = rgba(glowHex, 0.75);
  c.stroke();
  c.fillStyle = "#ffffff";
  c.font = `800 76px ${DISPLAY}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText((d.name.slice(0, 1) || "?").toUpperCase(), ax, ay + 4);
  c.textAlign = "left";
  c.textBaseline = "alphabetic";

  c.fillStyle = TEXT;
  c.font = `800 92px ${DISPLAY}`;
  c.fillText(fitText(c, d.name || "Guest player", 600), 104, 500);
  c.fillStyle = TEXT2;
  c.font = `500 36px ${SANS}`;
  c.fillText(fitText(c, [d.league, d.streak > 0 ? `${d.streak} day streak` : null].filter(Boolean).join("  ·  ") || "Playing Daygem", W - 208), 104, 558);

  // The numbers.
  const sy = 620;
  c.strokeStyle = "rgba(255,255,255,0.1)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(104, sy);
  c.lineTo(W - 104, sy);
  c.stroke();
  const cw = (W - 208) / d.stats.length;
  d.stats.forEach((st, i) => {
    const x = 104 + i * cw + (i ? 28 : 0);
    if (i) {
      c.beginPath();
      c.moveTo(104 + i * cw, sy + 30);
      c.lineTo(104 + i * cw, sy + 150);
      c.stroke();
    }
    c.fillStyle = TEXT;
    let size = 68;
    c.font = `800 ${size}px ${DISPLAY}`;
    while (size > 40 && c.measureText(st.value).width > cw - 44) c.font = `800 ${(size -= 4)}px ${DISPLAY}`;
    c.fillText(fitText(c, st.value, cw - 44), x, sy + 98);
    c.fillStyle = TEXT3;
    c.font = `500 22px ${MONO}`;
    c.fillText(st.label.toUpperCase(), x, sy + 142);
  });

  // The shelf: all seven kinds, yours lit.
  const hy = 810;
  rr(c, 104, hy, W - 208, 210, 36);
  c.fillStyle = "#0f0e14";
  c.fill();
  c.strokeStyle = "rgba(255,255,255,0.08)";
  c.stroke();
  const gw = (W - 208 - 40) / d.shelf.length;
  d.shelf.forEach((x, i) => {
    const cx = 124 + i * gw + gw / 2;
    const im = shelfImgs[i];
    if (im) {
      c.globalAlpha = x.count > 0 ? 1 : 0.5;
      c.drawImage(im, cx - 56, hy + 22, 112, 112);
      c.globalAlpha = 1;
    }
    c.textAlign = "center";
    c.fillStyle = x.count > 0 ? TEXT : TEXT3;
    c.font = `600 26px ${MONO}`;
    c.fillText(x.count > 0 ? `×${x.count}` : "?", cx, hy + 176);
    c.textAlign = "left";
  });

  // Strengths.
  const by = 1066;
  d.strengths.slice(0, 3).forEach((st, i) => {
    const y = by + i * 52;
    c.fillStyle = TEXT;
    c.font = `600 30px ${SANS}`;
    c.fillText(fitText(c, st.label, 240), 104, y + 10);
    rr(c, 370, y - 10, 500, 22, 11);
    c.fillStyle = "#1c1b23";
    c.fill();
    rr(c, 370, y - 10, Math.max(22, 500 * (st.value / 100)), 22, 11);
    c.fillStyle = st.color;
    c.fill();
    c.fillStyle = TEXT;
    c.font = `600 30px ${MONO}`;
    c.textAlign = "right";
    c.fillText(`${st.value}`, W - 104, y + 10);
    c.textAlign = "left";
  });
  if (!d.strengths.length) {
    c.fillStyle = TEXT3;
    c.font = `500 30px ${SANS}`;
    c.fillText("Three new puzzles every day. One gem to collect.", 104, by + 40);
  }

  c.fillStyle = TEXT3;
  c.font = `500 28px ${SANS}`;
  c.fillText(fitText(c, d.link ? `Play today's puzzles at ${d.link.replace(/^https?:\/\//, "")}` : "Same puzzles for everyone, every day.", W - 208), 104, H - 100);
  return cv;
}

export async function playerCardBlob(d: PlayerCardData): Promise<{ blob: Blob; url: string }> {
  const cv = await drawPlayerCard(d);
  const blob = await new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/png"));
  return { blob, url: cv.toDataURL("image/png") };
}
