"use client";

import { fromQuery } from "@/components/swipe/from-query";
import { ExploreView } from "./ExploreView";

/** The Games page, showing what the address asks for. */
export const ExplorePageView = fromQuery(ExploreView, ["category"]);
