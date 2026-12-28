/*
 * A game's own class always wins over a shared one.
 *
 * A game dresses a shared piece by putting its own class beside the shared one: className={`${k.option} ${s.opt}`}.
 * The two rules weigh the same, so the style file that loads last wins. In development that is the game's. The built site
 * merges the files in an order of its own, which any change can shuffle, so there it can be either one: pawns have come
 * out five times too big that way, in the built site only.
 *
 * So the shared files get half a class lighter on their way through the build (postcss.config.mjs):
 *
 *   .option                       (0,1,0)   :where(.option):not(kit kit)                       (0,0,2)
 *   .option[data-state="answer"]  (0,2,0)   :where(.option):not(kit kit)[data-state="answer"]  (0,1,2)
 *
 * Now a game's `.opt` beats `.option`, and `.option[data-state="answer"]` still beats `.opt`, whatever order the files
 * come in. `:not(kit kit)` is true for everything (there is no <kit>); it only adds the weight of two elements, to stay
 * above the resets in globals.css. Stage is what the other shared files build on, so it is the lightest of them.
 *
 * Write the shared files as usual. Nothing to remember there.
 */

const SHARED = /(?:^|\/)src\/games\/(?:kit\/[\w-]+|pairs\/toys|headcount\/beside)\.module\.css$/;

/** How many elements a shared file weighs in place of one class, or 0 for a file that is not shared. */
export const kitWeight = (file) => (!SHARED.test(file) ? 0 : /\/Stage\.module\.css$/.test(file) ? 2 : 3);

/** One selector, without commas on the top level, half a class lighter. */
export function lighten(selector, weight) {
  // Every class outside brackets, and every :is() of classes, with the part of the selector it belongs to.
  const spots = [];
  let part = 0;
  for (let i = 0, deep = 0; i < selector.length; i++) {
    const c = selector[i];
    const end = (open) => { let k = i + open, d = 1; while (d) { d += (selector[k] === "(") - (selector[k] === ")"); k++; } return k; };
    if (!deep && /[\s>+~]/.test(c)) part = i;
    else if (!deep && c === ".") { const name = selector.slice(i).match(/^\.[\w-]+/)[0]; spots.push({ part, from: i, to: i + name.length, names: name }); }
    else if (!deep && selector.startsWith(":is(.", i)) { const to = end(4); spots.push({ part, from: i, to, names: selector.slice(i + 4, to - 1) }); }
    if (c === "(" || c === "[") deep++;
    else if (c === ")" || c === "]") deep--;
  }
  if (!spots.length) return selector;
  // In the last part that has a class, the first one: that is the piece the rule is about.
  const at = spots.find((s) => s.part === spots.at(-1).part);
  return `${selector.slice(0, at.from)}:where(${at.names}):not(${Array(weight).fill("kit").join(" ")})${selector.slice(at.to)}`;
}

/** The PostCSS plugin. */
export default function kitWeightPlugin() {
  return {
    postcssPlugin: "kit-weight",
    Once(root) {
      const weight = kitWeight((root.source?.input.file ?? "").replaceAll("\\", "/"));
      if (!weight) return;
      root.walkRules((rule) => {
        if (rule.parent?.type === "atrule" && /keyframes$/.test(rule.parent.name)) return;
        rule.selectors = rule.selectors.map((s) => lighten(s, weight));
      });
    },
  };
}
