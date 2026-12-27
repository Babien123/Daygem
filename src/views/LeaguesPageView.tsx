"use client";

import { fromQuery } from "@/components/swipe/from-query";
import { LeaguesView } from "./LeaguesView";

/** The League page, showing what the address asks for. */
export const LeaguesPageView = fromQuery(LeaguesView, ["tab"]);
