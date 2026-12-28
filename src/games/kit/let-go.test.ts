import postcss from "postcss";
import { describe, expect, it } from "vitest";
import { letGo } from "../../../scripts/let-go.mjs";

/** The style after the build step, on one line. */
function after(css: string) {
  const root = postcss.parse(css);
  letGo(root);
  return root.toString().replace(/\s+/g, " ").trim();
}
const COME = "@keyframes come { from { transform: scale(0); } }";
const LEAVE = "@keyframes leave { to { transform: scale(0); } }";

describe("a piece that has come in lets go of its animation", () => {
  it("holds only the first picture, and stays painted as one", () => {
    expect(after(`.tile { animation: come 300ms var(--d) both; } ${COME}`)).toBe(`.tile { animation: come 300ms var(--d) backwards; isolation: isolate; } ${COME}`);
    expect(after(`.tile { animation: come 300ms forwards; } ${COME}`)).toBe(`.tile { animation: come 300ms; isolation: isolate; } ${COME}`);
  });

  it("adds nothing for an animation that only changes colour, or a piece that is one already", () => {
    const glow = "@keyframes glow { from { background: red; } }";
    expect(after(`.tile { animation: glow 1s both; } ${glow}`)).toBe(`.tile { animation: glow 1s backwards; } ${glow}`);
    expect(after(`.tile { isolation: isolate; animation: come 1s both; } ${COME}`)).toBe(`.tile { isolation: isolate; animation: come 1s backwards; } ${COME}`);
    // Isolated, a coin that turns over would go flat.
    const coin = ".coin { transform-style: preserve-3d; }";
    expect(after(`${coin} .row .coin { animation: come 1s both; } ${COME}`)).toBe(`${coin} .row .coin { animation: come 1s backwards; } ${COME}`);
  });

  it("keeps holding what has left, what runs backwards and what never ends", () => {
    for (const rule of [".tile { animation: leave 300ms both; }", ".tile { animation: come 300ms reverse both; }", ".tile { animation: come 2s infinite both; }", ".tile { animation: gone 1s both; }"]) {
      expect(after(`${rule} ${COME} ${LEAVE}`)).toBe(`${rule} ${COME} ${LEAVE}`);
    }
  });

  it("looks at each animation in a list by itself", () => {
    expect(after(`.tile { animation: come 300ms cubic-bezier(0.3, 1.5, 0.6, 1) both, leave 200ms 2s both; } ${COME} ${LEAVE}`)).toBe(
      `.tile { animation: come 300ms cubic-bezier(0.3, 1.5, 0.6, 1) backwards, leave 200ms 2s both; isolation: isolate; } ${COME} ${LEAVE}`,
    );
  });

  it("keeps holding when another rule gives the same piece an animation with an end", () => {
    const swap = '.card[data-out] .face { animation-name: leave; }';
    expect(after(`.face { animation: come 300ms both; } ${swap} ${COME} ${LEAVE}`)).toContain(".face { animation: come 300ms both; }");
    expect(after(`.back { animation: come 300ms both; } ${swap} ${COME} ${LEAVE}`)).toContain(".back { animation: come 300ms backwards;");
  });
});
