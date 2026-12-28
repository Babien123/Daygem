/** How many elements a shared file weighs in place of one class, or 0 for a file that is not shared. */
export function kitWeight(file: string): number;
/** One selector, without commas on the top level, half a class lighter. */
export function lighten(selector: string, weight: number): string;
/** The PostCSS plugin. */
export default function kitWeightPlugin(): { postcssPlugin: string; Once(root: unknown): void };
