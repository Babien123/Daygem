import type { CSSProperties } from "react";
import type { Tip } from "@/games/kit/FirstTimeTips";
import { Corner, Marble, TurnArrow } from "./Corner";
import s from "./Twist.module.css";

/** Corners of the board, nine holes each. y = your marble, a = the computer's, w = one of a winning five. */
function Mini({ corners, spin }: { corners: string[]; spin?: boolean }) {
  let five = 0;
  return (
    <div className={s.tip}>
      {corners.map((cells, c) => (
        <div key={c} className={spin ? s.tipSpin : undefined}>
          <Corner
            over={
              spin && (
                <span className={s.tipArrow}>
                  <TurnArrow q={0} dir={1} />
                </span>
              )
            }
          >
            {[...cells].map((ch, i) => (
              <span key={i} className={s.hole} data-win={ch === "w" ? "you" : undefined} style={ch === "w" ? ({ "--k": five++ } as CSSProperties) : undefined}>
                {ch !== "." && <Marble side={ch === "a" ? "ai" : "you"} />}
              </span>
            ))}
          </Corner>
        </div>
      ))}
    </div>
  );
}

export const TWIST_TIPS: Tip[] = [
  { title: "Place, then twist", body: "Tap an empty hole for your marble. Then the arrows appear: tap one to turn that corner a quarter turn.", art: <Mini corners={["y........"]} spin /> },
  { title: "Twists move everyone", body: "Turning a corner carries every marble in it, the computer's too. Use it to wreck its line or slide yours into place.", art: <Mini corners={["ya..a...y"]} spin /> },
  { title: "Five in a row", body: "Line up five across, down or diagonally. Lines usually cross two corners, so watch what one twist can do.", art: <Mini corners={["a..www..a", ".a.ww..a."]} /> },
];
