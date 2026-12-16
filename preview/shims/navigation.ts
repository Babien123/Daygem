import { useSyncExternalStore } from "react";
import { hashToPath } from "../routes";

const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export function useFullPath() {
  return useSyncExternalStore(subscribe, () => hashToPath(window.location.hash), () => "/");
}

export function usePathname() {
  return useFullPath().split("?")[0] ?? "/";
}

export function notFound(): never {
  throw new Error("not found");
}
