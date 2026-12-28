import b from "@/games/kit/Backdrop.module.css";
import s from "./TuneUp.module.css";

/** The front of the amplifier the knob sits on: a grille over the loudspeaker, a smooth round plate, and a screw in every corner. */
export function Panel() {
  return (
    <span className={`${b.scene} ${s.panel}`} aria-hidden>
      <i className={s.grille} />
      <i className={s.round} />
      <i className={s.screws}>
        <i />
        <i />
        <i />
        <i />
      </i>
    </span>
  );
}
