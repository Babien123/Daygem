import { flameLevel } from "@/platform/streak";
import { Flame } from "./Glyphs";
import s from "./StreakFlame.module.css";

/**
 * The streak flame. It grows and changes colour with the streak: orange at first, gold from a
 * week, white-hot from a month and violet from 100 days. From a week it also throws sparks.
 */
export function StreakFlame({ streak, size = 28, risk = false }: { streak: number; size?: number; risk?: boolean }) {
  const lvl = flameLevel(streak);
  const scale = [0.8, 0.86, 0.96, 1.08, 1.2, 1.3][lvl]!;
  return (
    <span className={s.wrap} data-level={lvl} data-risk={risk || undefined} style={{ width: size, height: size }} data-testid="streak-flame">
      <span className={s.glow} aria-hidden />
      <span className={s.flame} style={{ transform: `scale(${scale})` }}>
        <Flame size={size} />
      </span>
      {lvl >= 3 && (
        <span className={s.sparks} aria-hidden>
          <i />
          <i />
          <i />
        </span>
      )}
    </span>
  );
}
