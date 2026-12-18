/** Display-name rules, shared by the browser and the server. */
export const MAX_NAME = 18;

export function cleanName(name: string): string {
  return name.replace(/[^\p{L}\p{N} ._-]/gu, "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
}
