"use client";

import { useSyncExternalStore } from "react";

/**
 * Adding Daygem to the home screen. Chrome, Edge and Samsung Internet hand the page an install
 * prompt it can open later; iPhones have no such thing, so there we show the steps.
 *
 * "installed"  running from the home screen icon, or just added
 * "prompt"     one tap opens the browser's own dialog
 * "ios"        iPhone or iPad: Share, then Add to Home Screen
 * "menu"       Android without the prompt (yet): it's in the browser's menu
 * "in-app"     inside TikTok, Instagram and the like, which can't add anything
 * "none"       a computer whose browser can't install sites
 */
export type InstallState = "installed" | "prompt" | "ios" | "menu" | "in-app" | "none";

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export interface Device {
  ua: string;
  touchPoints: number;
  standalone: boolean;
}

export const isIos = (d: Device) => /iPhone|iPad|iPod/.test(d.ua) || (/Macintosh/.test(d.ua) && d.touchPoints > 1);
export const isAndroid = (d: Device) => /Android/.test(d.ua);
const IN_APP = /TikTok|musical_ly|BytedanceWebview|Instagram|FBAN|FBAV|Snapchat|Pinterest|; wv\)/i;

/** Pure: what this browser can do. */
export function installState(d: Device, hasPrompt: boolean, justInstalled: boolean): InstallState {
  if (d.standalone || justInstalled) return "installed";
  if (hasPrompt) return "prompt";
  if (IN_APP.test(d.ua)) return "in-app";
  if (isIos(d)) return "ios";
  return isAndroid(d) ? "menu" : "none";
}

export function thisDevice(): Device {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return { ua: nav.userAgent, touchPoints: nav.maxTouchPoints ?? 0, standalone: nav.standalone === true || window.matchMedia("(display-mode: standalone)").matches };
}

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());
let promptEvent: InstallPromptEvent | null = null;
let justInstalled = false;
let listening = false;

/** The prompt is offered once, early in a page load, so this runs from the layout on every page. */
export function listenForInstall() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we ask at a better moment than the first second of a visit
    promptEvent = e as InstallPromptEvent;
    changed();
  });
  window.addEventListener("appinstalled", () => {
    promptEvent = null;
    justInstalled = true;
    changed();
  });
}

/** Opens the browser's own dialog. True when the player said yes. */
export async function promptInstall(): Promise<boolean> {
  const e = promptEvent;
  if (!e) return false;
  promptEvent = null; // each event can be used once; the browser sends a new one if they say no
  await e.prompt();
  const { outcome } = await e.userChoice;
  if (outcome === "accepted") justInstalled = true;
  changed();
  return outcome === "accepted";
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Null until the page is running in the browser. */
export function useInstall(): InstallState | null {
  return useSyncExternalStore(
    subscribe,
    () => installState(thisDevice(), !!promptEvent, justInstalled),
    () => null,
  );
}
