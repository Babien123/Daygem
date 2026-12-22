import { describe, expect, it } from "vitest";
import { installState } from "./install";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
const dev = (ua: string, touchPoints = 5, standalone = false) => ({ ua, touchPoints, standalone });

describe("add to home screen", () => {
  it("offers what each browser can do", () => {
    expect(installState(dev(IPHONE), false, false)).toBe("ios");
    expect(installState(dev(MAC, 5), false, false)).toBe("ios"); // an iPad says it is a Mac
    expect(installState(dev(MAC, 0), false, false)).toBe("none");
    expect(installState(dev(ANDROID), true, false)).toBe("prompt");
    expect(installState(dev(ANDROID), false, false)).toBe("menu");
  });
  it("points out of in-app browsers and stops once installed", () => {
    expect(installState(dev(`${IPHONE} Instagram 390.0`), false, false)).toBe("in-app");
    expect(installState(dev(`${ANDROID} BytedanceWebview/d8a21c6`), false, false)).toBe("in-app");
    expect(installState(dev(IPHONE, 5, true), false, false)).toBe("installed");
    expect(installState(dev(ANDROID), false, true)).toBe("installed");
  });
});
