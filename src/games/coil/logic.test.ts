import { describe, expect, it } from "vitest";
import { CoilSim, type Dir, G, gemPoints } from "./logic";

/** A greedy bot: head toward the gem, avoid walls and itself when it can. */
function bot(sim: CoilSim) {
  const head = sim.body[0]!;
  const target = sim.golden ?? sim.gem;
  const opts: Dir[] = ["up", "down", "left", "right"];
  const safe = (d: Dir) => {
    const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[d];
    const n = { x: head.x + v[0]!, y: head.y + v[1]! };
    return n.x >= 0 && n.y >= 0 && n.x < G && n.y < G && !sim.body.slice(0, -1).some((b) => b.x === n.x && b.y === n.y);
  };
  const want: Dir[] = [];
  if (target.x > head.x) want.push("right");
  if (target.x < head.x) want.push("left");
  if (target.y > head.y) want.push("down");
  if (target.y < head.y) want.push("up");
  const d = [...want, ...opts].find((x) => safe(x) && x !== { up: "down", down: "up", left: "right", right: "left" }[sim.dir]);
  if (d && d !== sim.dir) sim.turn(d);
}

describe("coil", () => {
  it("the same seed gives the same gems", () => {
    const a = new CoilSim("x");
    const b = new CoilSim("x");
    expect(a.gem).toEqual(b.gem);
  });

  it("a greedy bot eats a good number of gems before it dies", () => {
    const sim = new CoilSim("y");
    for (let i = 0; i < 60 * 120 && !sim.over; i++) {
      if (sim.queue.length === 0) bot(sim);
      sim.step(1 / 60);
    }
    expect(sim.eaten).toBeGreaterThan(10);
    expect(sim.body.length).toBeGreaterThan(20);
  });

  it("refuses to reverse into itself and hits the wall going straight", () => {
    const sim = new CoilSim("z");
    expect(sim.turn("left")).toBe(false);
    let why = "";
    for (let i = 0; i < 60 * 10 && !sim.over; i++) for (const e of sim.step(1 / 60)) if (e.kind === "dead") why = e.why;
    expect(why).toBe("wall");
    expect(gemPoints(1)).toBe(10);
    expect(gemPoints(20)).toBe(50);
  });
});
