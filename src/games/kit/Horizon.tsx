import a from "./ArcadeField.module.css";
import { Scene, type SceneKind } from "./Scene";

/** A Scene for a world as wide as the room (ArcadeField): on a wide screen it stands there twice, the second one mirrored, so hills stay hills and don't grow into walls. */
export function Horizon({ kind }: { kind: SceneKind }) {
  return (
    <div className={a.horizon} aria-hidden>
      <div>
        <Scene kind={kind} />
      </div>
      <div>
        <Scene kind={kind} />
      </div>
    </div>
  );
}
