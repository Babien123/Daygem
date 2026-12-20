/** Where each of the 16 points sits, in a 0..100 box: outer square, then inner square, clockwise from top-left. */
const ring = (a: number, b: number) => [[a, a], [50, a], [b, a], [b, 50], [b, b], [50, b], [a, b], [a, 50]] as const;
export const POS: readonly (readonly [number, number])[] = [...ring(8, 92), ...ring(30, 70)];
