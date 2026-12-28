import { createElement, Suspense } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { lazyPart } from "./lazy";

const draw = (part: Parameters<typeof createElement>[0]) => renderToString(createElement(Suspense, { fallback: "wait" }, createElement(part)));

describe("lazyPart", () => {
  it("shows the fallback until its code is in, and then never again", async () => {
    const Part = lazyPart(async () => ({ Game: () => createElement("b", null, "game") }), "Game");
    expect(draw(Part)).toContain("wait");
    await Part.preload();
    expect(draw(Part)).toContain("<b>game</b>");
    expect(draw(Part)).not.toContain("wait");
  });
});
