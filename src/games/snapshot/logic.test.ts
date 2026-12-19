import { describe, expect, it } from "vitest";
import { createScenes, type Item, PLAN, QUESTIONS_PER_SCENE, scoreReply } from "./logic";

describe("snapshot", () => {
  it("asks three answerable, unambiguous questions per scene", () => {
    for (let k = 0; k < 40; k++) {
      const scenes = createScenes(`s${k}`);
      expect(scenes).toHaveLength(PLAN.length);
      scenes.forEach((sc, i) => {
        const items = sc.cells.filter((c): c is Item => c !== null);
        expect(items).toHaveLength(PLAN[i]!.items);
        expect(new Set(items.map((x) => `${x.shape}|${x.colour}`)).size).toBe(items.length);
        expect(sc.questions).toHaveLength(QUESTIONS_PER_SCENE);
        expect(new Set(sc.questions.map((q) => q.kind)).size).toBe(QUESTIONS_PER_SCENE);
        for (const q of sc.questions) {
          if (q.kind === "where") {
            const it = sc.cells[q.answer]!;
            expect(it).toBeTruthy();
            expect(it.shape).toBe(q.shape);
            expect(it.colour).toBe(q.colour);
            continue;
          }
          expect(q.options).toHaveLength(4);
          const a = q.options[q.answer]!;
          if (q.kind === "colour") {
            const m = items.filter((x) => x.shape === q.shape);
            expect(m).toHaveLength(1);
            expect(a.colour).toBe(m[0]!.colour);
            expect(new Set(q.options.map((o) => o.colour)).size).toBe(4);
          } else if (q.kind === "shape") {
            const m = items.filter((x) => x.colour === q.colour);
            expect(m).toHaveLength(1);
            expect(a.shape).toBe(m[0]!.shape);
            expect(new Set(q.options.map((o) => o.shape)).size).toBe(4);
          } else if (q.kind === "countShape") {
            expect(a.count).toBe(items.filter((x) => x.shape === q.shape).length);
          } else if (q.kind === "countColour") {
            expect(a.count).toBe(items.filter((x) => x.colour === q.colour).length);
          } else if (q.kind === "what") {
            const it = sc.cells[q.cell]!;
            expect(a.shape).toBe(it.shape);
            expect(a.colour).toBe(it.colour);
            expect(new Set(q.options.map((o) => `${o.shape}|${o.colour}`)).size).toBe(4);
          }
        }
      });
    }
  });
  it("scores", () => {
    expect(scoreReply(false, 100, 3).points).toBe(0);
    expect(scoreReply(true, 99_999, 0).points).toBe(100);
    expect(scoreReply(true, 600, 0).points).toBe(160);
    expect(scoreReply(true, 99_999, 5).points).toBe(150);
  });
});
