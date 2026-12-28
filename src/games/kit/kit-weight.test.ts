import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { kitWeight, lighten } from "../../../scripts/kit-weight.mjs";

/** What a selector weighs: ids, classes, elements. Enough of the rules for the ones the shared files use. */
function weight(selector: string): [number, number, number] {
  let [ids, classes, elements] = [0, 0, 0];
  const add = (w: [number, number, number]) => { ids += w[0]; classes += w[1]; elements += w[2]; };
  for (let i = 0; i < selector.length; ) {
    const rest = selector.slice(i);
    const fn = rest.match(/^:(?:is|not|has|where|global|nth-child|nth-last-child)\(/);
    const plain = rest.match(/^::[\w-]+|^:[\w-]+|^\.[\w-]+|^\[[^\]]*\]|^#[\w-]+|^[a-zA-Z][\w-]*/)?.[0];
    if (fn) {
      let end = fn[0].length;
      for (let deep = 1; deep; end++) deep += rest[end] === "(" ? 1 : rest[end] === ")" ? -1 : 0;
      const inside = rest.slice(fn[0].length, end - 1);
      if (fn[0].startsWith(":nth")) classes++;
      else if (fn[0] !== ":where(") {
        const heaviest = inside.split(/,(?![^(]*\))/).map((s) => weight(s.trim())).sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2])[0];
        if (heaviest) add(heaviest);
      }
      i += end;
    } else if (plain) {
      if (plain.startsWith("#")) ids++;
      else if (/^(::|[a-zA-Z])/.test(plain)) elements++;
      else classes++;
      i += plain.length;
    } else i++;
  }
  return [ids, classes, elements];
}

const games = path.resolve(import.meta.dirname, "..");
const shared = [...readdirSync(import.meta.dirname).map((f) => `kit/${f}`), "pairs/toys.module.css", "headcount/beside.module.css"].filter((f) => f.endsWith(".module.css"));

/** Every selector of a style file, without the steps of its keyframes. */
function selectors(file: string) {
  const css = readFileSync(path.join(games, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes [\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, "");
  return [...css.matchAll(/([^{};]+)\{/g)].map((m) => (m[1] ?? "").trim()).filter((s) => s && !s.startsWith("@")).flatMap((s) => s.split(/,(?![^(]*\))/).map((p) => p.trim()));
}

describe("a game's own class wins over a shared one, whatever order the build puts the files in", () => {
  it("takes half a class off a shared rule", () => {
    expect(lighten(".option", 2)).toBe(":where(.option):not(kit kit)");
    expect(lighten('.option[data-state="answer"]::after', 2)).toBe(':where(.option):not(kit kit)[data-state="answer"]::after');
    expect(lighten(".wings > .option > .keycap", 2)).toBe(".wings > .option > :where(.keycap):not(kit kit)");
    expect(lighten(":is(.next, .quiet):hover:not(:disabled)", 2)).toBe(":where(.next, .quiet):not(kit kit):hover:not(:disabled)");
    expect(lighten(".fit > *", 3)).toBe(":where(.fit):not(kit kit kit) > *");
  });

  it("leaves the games' own files alone", () => {
    expect(kitWeight("/repo/src/games/spill/Spill.module.css")).toBe(0);
    expect(kitWeight("/repo/src/design/globals.css")).toBe(0);
    expect(kitWeight("/repo/src/games/kit/Stage.module.css")).toBeLessThan(kitWeight("/repo/src/games/kit/MapBoard.module.css"));
  });

  it.each(shared)("%s: every rule ends up exactly one class lighter and still over the resets", (file) => {
    const by = kitWeight(`/repo/src/games/${file}`);
    expect(by).toBeGreaterThan(1);
    for (const s of selectors(file)) {
      const [ids, classes, elements] = weight(s);
      if (s.includes(":where(")) continue; // already light by hand
      expect([s, ...weight(lighten(s, by))]).toEqual([s, ids, classes - 1, elements + by]);
    }
  });
});
