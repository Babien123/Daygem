"use client";

import { fromQuery } from "@/components/swipe/from-query";
import { LeaderboardsView } from "./LeaderboardsView";

/** The Ranks page, showing what the address asks for. */
export const LeaderboardsPageView = fromQuery(LeaderboardsView, ["board", "game", "variant"]);
