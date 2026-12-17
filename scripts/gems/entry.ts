import { createForge } from "../../src/components/gem/engine";
(window as any).forge = (opts: any) => {
  const c = document.getElementById("c") as HTMLCanvasElement;
  (window as any).__f?.dispose();
  const f = createForge({ canvas: c, ...opts });
  (window as any).__f = f;
  return true;
};
