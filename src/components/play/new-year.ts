/**
 * The new year, during its first four hours on the player's own clock: the time for the greeting on Home. Otherwise null.
 */
export function freshYear(now: Date): number | null {
  return now.getMonth() === 0 && now.getDate() === 1 && now.getHours() < 4 ? now.getFullYear() : null;
}

/** New Year's Eve on the player's own clock: all of 31 December and the small hours after midnight. */
export function isNewYearsEve(now: Date): boolean {
  const [month, day] = [now.getMonth(), now.getDate()];
  return (month === 11 && day === 31) || (month === 0 && day === 1 && now.getHours() < 4);
}
