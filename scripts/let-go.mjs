/*
 * A piece that has come in lets go of its animation.
 *
 * Nearly everything in the games comes in with an animation like this one:
 *
 *   .tile { animation: fall 420ms var(--d) both; }
 *   @keyframes fall { from { transform: translateY(-80px) scale(0.6); } }
 *
 * "both" holds the first picture until the animation starts, which is wanted. It also holds the last one for good, which
 * looks the same as letting go: the tile lies where it lies. But for the browser a held animation can go on at any moment.
 * Every tile keeps a layer of its own on the graphics card, the coloured room behind the game is painted to one side and
 * laid in again for every frame, and a hover that lifts the tile is not shown at all. Half of what a quiet board cost a
 * phone was this.
 *
 * So on the way through the build (postcss.config.mjs) "both" becomes "backwards", and "forwards" goes, wherever the
 * keyframes have no end of their own. While it was held the piece was also painted as one, in its turn between its
 * neighbours; "isolation: isolate" keeps that as it was.
 *
 * Left alone: keyframes with a "to" or "100%" (a piece that leaves must stay gone), animations that run in reverse or for
 * ever, and those that another rule gives a different name with an end. Write the games' styles as usual. The one thing
 * to remember: don't write an end that says "transform: none" when that is how the piece looks anyway.
 */

const GAMES = /(?:^|\/)src\/(?:games|components\/play)\/.+\.css$/;
/** What makes the browser paint a piece as one while it is animated. */
const AS_ONE = /^(?:transform|translate|rotate|scale|opacity|filter|clip-path|offset(?:-.+)?)$/;

/** A list split at its commas, but not at those inside brackets. */
function parts(value) {
  const out = [""];
  let deep = 0;
  for (const c of value) {
    if (c === "(") deep++;
    else if (c === ")") deep--;
    if (c === "," && !deep) out.push("");
    else out[out.length - 1] += c;
  }
  return out;
}

/** The piece a selector is about: the classes of its last part, or the element if that has no class. */
function piece(selector) {
  const last = selector.replace(/\([^()]*\)/g, "").replace(/\[[^\]]*\]/g, "").trim().split(/[\s>+~]+/).at(-1);
  const pseudo = last.match(/::[\w-]+/)?.[0] ?? "";
  const names = last.match(/\.[\w-]+/g) ?? [last.match(/^[\w-]+/)?.[0] ?? "*"];
  return names.map((name) => name + pseudo);
}
const pieces = (rule) => rule.selectors.flatMap(piece);

/** Changes a parsed style file where it can, and says how many animations let go. */
export function letGo(root) {
  /** Each animation by name: whether it has an end of its own, and whether its piece is painted as one. */
  const frames = new Map();
  root.walkAtRules(/^(?:-webkit-)?keyframes$/, (at) => {
    const it = frames.get(at.params) ?? { ends: false, asOne: false };
    at.walkRules((step) => { it.ends ||= step.selectors.some((s) => /^(?:to|100%)$/.test(s)); });
    at.walkDecls(AS_ONE, () => { it.asOne = true; });
    frames.set(at.params, it);
  });

  const renamed = new Set();
  const solid = new Set();
  root.walkDecls("animation-name", (d) => { if (parts(d.value).some((name) => frames.get(name.trim())?.ends)) pieces(d.parent).forEach((p) => renamed.add(p)); });
  root.walkDecls("transform-style", (d) => { if (d.value === "preserve-3d") pieces(d.parent).forEach((p) => solid.add(p)); });

  let count = 0;
  root.walkDecls("animation", (d) => {
    const mine = pieces(d.parent);
    if (mine.some((p) => renamed.has(p))) return;
    let asOne = false;
    const value = parts(d.value).map((one) => {
      const words = one.trim().split(/\s+/);
      const it = frames.get(words.find((w) => frames.has(w)));
      if (!it || it.ends || !/\b(?:both|forwards)\b/.test(one) || /\b(?:infinite|(?:alternate-)?reverse|alternate)\b/.test(one)) return one;
      count++;
      asOne ||= it.asOne;
      return one.replace(/\bboth\b/, "backwards").replace(/\s*\bforwards\b/, "");
    }).join(",");
    if (value === d.value) return;
    d.value = value;
    // A solid piece (one that shows its back when it turns) is painted as one already, and would go flat.
    if (asOne && !mine.some((p) => solid.has(p)) && !d.parent.some((n) => n.prop === "isolation")) d.after({ prop: "isolation", value: "isolate" });
  });
  return count;
}

/** The PostCSS plugin. */
export default function letGoPlugin() {
  return {
    postcssPlugin: "let-go",
    Once(root) {
      if (GAMES.test((root.source?.input.file ?? "").replaceAll("\\", "/"))) letGo(root);
    },
  };
}
