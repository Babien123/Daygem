import { getMe, pullHistory } from "./account";
import { isIos, thisDevice } from "./install";
import { cleanName, playerStore } from "./player";
import { resultsStore } from "./results-store";
import { SERVER_SYNC } from "./server-sync";

const DONE_KEY = "daygem:carried-over";

/**
 * On an iPhone the home screen app starts with empty storage: Safari hands over its cookies (so the
 * player is still the same guest) but not the results kept on the page. The first time the app
 * opens, fetch the dailies and the name back from the server, or the streak would look lost.
 */
export async function carryOverHistory(): Promise<void> {
  const d = thisDevice();
  if (!SERVER_SYNC || !d.standalone || !isIos(d)) return;
  try {
    if (window.localStorage.getItem(DONE_KEY) || resultsStore.getSnapshot().length) return;
    const me = await getMe();
    if (!me) return; // offline: try again next time
    if (me.name && !playerStore.get().name) playerStore.set({ ...playerStore.get(), name: cleanName(me.name) });
    await pullHistory();
    window.localStorage.setItem(DONE_KEY, "1");
  } catch {
    /* storage off: nothing to carry into */
  }
}
