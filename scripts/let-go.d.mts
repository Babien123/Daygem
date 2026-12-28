/** Changes a parsed style file (a PostCSS Root) where it can, and says how many animations let go. */
export function letGo(root: unknown): number;
/** The PostCSS plugin. */
export default function letGoPlugin(): { postcssPlugin: string; Once(root: unknown): void };
