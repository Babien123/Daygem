import type { Metadata } from "next";
import { SEARCH_TEXT } from "@/games/search-text";
import { categoryById } from "./categories";
import { SITE } from "./config";
import type { CategoryId, GameMeta } from "./types";

/** Google cuts descriptions at roughly this length. */
export const DESCRIPTION_MAX = 160;
const FREE = " Free, no sign-up.";

const base = () => SITE.publicUrl?.replace(/\/$/, "") ?? null;

/**
 * The page's one true address, so /play/outline?mode=practice and the vercel.app copy all count as
 * the same page. Left out until the public address is known: a guessed one would be worse than none.
 */
export function canonical(path: string): Pick<Metadata, "alternates"> {
  const b = base();
  return b ? { alternates: { canonical: `${b}${path}` } } : {};
}

/** Adds "Free, no sign-up." when there is room for it. */
const withFree = (text: string) => (text.length + FREE.length <= DESCRIPTION_MAX ? text + FREE : text);

/** Title (without the site name, which the layout adds) and description for a game's page. */
export function gameSearchText(game: Pick<GameMeta, "id" | "title" | "tagline">): { title: string; description: string } {
  const own = SEARCH_TEXT[game.id];
  if (!own) return { title: game.title, description: game.tagline };
  return { title: `${game.title}: ${own[0]}`, description: withFree(own[1]) };
}

export function gameMetadata(game: GameMeta): Metadata {
  const { title, description } = gameSearchText(game);
  // openGraph and twitter titles are left to Next, which copies them from here.
  return { title, description, ...canonical(`/play/${game.id}`) };
}

/** "Words games" and "Numbers games" are not what anyone types. */
const GAMES_LABEL: Partial<Record<CategoryId, string>> = { words: "Word", numbers: "Number" };

export function categoryMetadata(id: CategoryId, count: number): Metadata {
  const c = categoryById(id);
  return {
    title: `${GAMES_LABEL[id] ?? c.label} Games: ${count} Free Online Games`,
    description: withFree(c.description),
    ...canonical(`/categories/${id}`),
  };
}

/** Facts about the game for search engines (schema.org), as a string that is safe inside a script tag. Null until the public address is known. */
export function gameJsonLd(game: GameMeta): string | null {
  const b = base();
  if (!b) return null;
  const c = categoryById(game.category);
  const url = `${b}/play/${game.id}`;
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["VideoGame", "WebApplication"],
        name: game.title,
        url,
        description: gameSearchText(game).description,
        genre: c.label,
        applicationCategory: "GameApplication",
        operatingSystem: "Any",
        gamePlatform: "Web browser",
        inLanguage: "en",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
        publisher: { "@type": "Organization", name: SITE.name, url: b },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE.name, item: b },
          { "@type": "ListItem", position: 2, name: `${c.label} games`, item: `${b}/categories/${c.id}` },
          { "@type": "ListItem", position: 3, name: game.title, item: url },
        ],
      },
    ],
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
