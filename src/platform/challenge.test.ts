import { describe, expect, it } from "vitest";
import { challengePlay, challengeText, decodeChallenge, encodeChallenge, type Challenge } from "./challenge";

const base: Challenge = { gameId: "outline", puzzle: 312, name: "Åsa Öberg", score: 1668 };

describe("challenge links", () => {
  it("round-trips name, score and pace", () => {
    const tl: [number, number][] = Array.from({ length: 30 }, (_, i) => [i * 1234, i * 50]);
    const back = decodeChallenge(encodeChallenge({ ...base, timeline: tl }))!;
    expect(back).toMatchObject({ gameId: "outline", puzzle: 312, name: "Åsa Öberg", score: 1668 });
    expect(back.timeline!.length).toBeLessThanOrEqual(16);
    expect(back.timeline![0]).toEqual([0, 0]);
    // The last point always lands on the final score.
    expect(back.timeline!.at(-1)![1]).toBe(1668);
  });

  it("stays short enough for a chat message", () => {
    const tl: [number, number][] = Array.from({ length: 40 }, (_, i) => [i * 2500, i * 300]);
    expect(encodeChallenge({ ...base, timeline: tl }).length).toBeLessThan(400);
  });

  it("rejects broken or hostile codes", () => {
    expect(decodeChallenge(null)).toBeNull();
    expect(decodeChallenge("C1!!!")).toBeNull();
    expect(decodeChallenge("FF1-abc")).toBeNull();
    const bad = (o: object) => decodeChallenge("C1" + Buffer.from(JSON.stringify(o)).toString("base64url"));
    expect(bad({ g: "outline", p: 0, n: "x", s: 1 })).toBeNull();
    expect(bad({ g: "../x", p: 3, n: "x", s: 1 })).toBeNull();
    expect(bad({ g: "outline", p: 3, n: "x", s: -5 })).toBeNull();
    expect(bad({ g: "outline", p: 3, n: "x", s: Infinity })).toBeNull();
    // A bad timeline is dropped, the challenge itself survives.
    expect(bad({ g: "outline", p: 3, n: "x", s: 10, t: [5, 1, 2, 3] })?.timeline).toBeUndefined();
    // Names are cleaned like everywhere else; blocked or empty ones become "A friend".
    expect(bad({ g: "outline", p: 3, n: "<b>", s: 10 })?.name).toBe("b");
    expect(bad({ g: "outline", p: 3, n: "", s: 10 })?.name).toBe("A friend");
  });
});

describe("how a challenge plays", () => {
  const inSet = () => true;
  it("is your daily when you haven't played that puzzle today", () => {
    expect(challengePlay(base, "outline", 312, false, inSet)).toBe("daily");
  });
  it("is a duel once you've played it, or for an older day", () => {
    expect(challengePlay(base, "outline", 312, true, inSet)).toBe("duel");
    expect(challengePlay(base, "outline", 320, false, inSet)).toBe("duel");
  });
  it("waits when the sender is a day ahead, and ignores other games", () => {
    expect(challengePlay(base, "outline", 311, false, inSet)).toBe("later");
    expect(challengePlay(base, "echo", 312, false, inSet)).toBe("wrong-game");
    expect(challengePlay(base, "outline", 312, false, () => false)).toBe("wrong-game");
  });
});

describe("challenge message", () => {
  it("reads right whoever is ahead", () => {
    expect(challengeText({ gameTitle: "Outline", puzzle: 312, score: 1668, to: "Mira", theirs: 1450, link: "https://x/y" })).toContain("I beat you on Outline");
    expect(challengeText({ gameTitle: "Outline", puzzle: 312, score: 1668, to: "Mira", theirs: 1920, link: null })).toContain("you beat me");
    expect(challengeText({ gameTitle: "Outline", puzzle: 312, score: 1668, link: "https://x/y" })).toMatch(/Can you beat me\?\n⚔️ Race my run: https:\/\/x\/y$/);
  });
});
