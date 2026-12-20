import { describe, expect, it } from "vitest";
import { candidates, createTubes, PLAN, QUESTIONS, scoreAnswer } from "./logic";

describe("tube", () => {
  it("replays the steps into the final stack and keeps lifts honest", () => {
    for (const seed of ["a", "b", "c", "daily:7", "x9"]) {
      const tubes = createTubes(seed);
      expect(tubes).toHaveLength(PLAN.length);
      tubes.forEach((t, i) => {
        const [drops, lifts, colours] = PLAN[i]!;
        expect(t.colours).toHaveLength(colours);
        expect(t.steps.filter((x) => x.kind === "lift")).toHaveLength(lifts);
        expect(t.steps.filter((x) => x.kind === "drop").length).toBeGreaterThanOrEqual(drops);
        const stack: string[] = [];
        for (const st of t.steps) {
          if (st.kind === "drop") stack.push(st.gem);
          else {
            expect(stack.length).toBeGreaterThanOrEqual(2);
            expect(stack.pop()).toBe(st.gem);
          }
          expect(t.colours).toContain(st.gem);
        }
        expect(stack).toEqual(t.stack);
        expect(t.stack.length).toBeLessThanOrEqual(10);
      });
    }
  });

  it("asks two questions with exactly one right answer", () => {
    for (let n = 0; n < 40; n++) {
      for (const t of createTubes(`s${n}`)) {
        expect(t.questions).toHaveLength(QUESTIONS);
        for (const q of t.questions) {
          if (q.answerType === "number") expect(q.answer).toBe(t.stack.filter((g) => g === q.ref).length);
          else expect(q.answer).toBe(t.stack[q.slot]);
          if (q.kind === "below" || q.kind === "above") expect(t.stack.filter((g) => g === q.ref)).toHaveLength(1);
        }
        expect(t.questions[0]!.kind).not.toBe(t.questions[1]!.kind);
      }
    }
  });

  it("builds position questions from the right end", () => {
    const qs = candidates(["red", "blue", "green", "white"], ["red", "blue", "green", "white"], 2);
    const find = (kind: string, n = 0) => qs.find((q) => q.kind === kind && (n === 0 || q.n === n))!;
    expect(find("top").answer).toBe("white");
    expect(find("bottom").answer).toBe("red");
    expect(find("fromTop", 2).answer).toBe("green");
    expect(find("fromBottom", 3).answer).toBe("green");
    expect(qs.find((q) => q.kind === "below" && q.ref === "green")!.answer).toBe("blue");
    expect(qs.find((q) => q.kind === "above" && q.ref === "red")!.answer).toBe("blue");
  });

  it("scores with a combo", () => {
    const q = createTubes("z")[0]!.questions[0]!;
    expect(scoreAnswer(q, q.answer, 0).points).toBe(100);
    expect(scoreAnswer(q, q.answer, 2).points).toBe(120);
    expect(scoreAnswer(q, null, 2).points).toBe(0);
  });
});
