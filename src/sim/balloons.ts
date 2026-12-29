/** Kinds of harm. An attack carries one or more, and a balloon shrugs it off only when it resists them all. */
export const SHARP = 1, BLAST = 2, CHILL = 4, STING = 8, HEAVY = 16, ANY = 31;

export interface Kind {
  id: string; name: string; hp: number; speed: number; r: number; resist: number;
  /** What comes out when it pops, by kind number. */
  inside: number[]; boss: boolean; tough: boolean; note: string;
}
const k = (id: string, name: string, speed: number, inside: number[], note: string, o: Partial<Kind> = {}): Kind =>
  ({ id, name, hp: 1, speed, r: 13, resist: 0, inside, boss: false, tough: false, note, ...o });

export const BLUSH = 0, PLUM = 5, NUTSHELL = 8, MOSSY = 9, FROSTED = 10, POD = 11, GOURD = 12, MARROW = 13, MELON = 14, AUBERGINE = 15, MOON = 16;
export const KINDS: Kind[] = [
  k('blush', 'Blush', 54, [], 'The plain one. A single pop and it is gone.', { r: 11 }),
  k('tangerine', 'Tangerine', 62, [0], 'One band. Holds a Blush.', { r: 11.5 }),
  k('lemon', 'Lemon', 72, [1], 'Spotted and a bit quicker.', { r: 12 }),
  k('mint', 'Mint', 82, [2], 'Look for the zigzag.', { r: 12.5 }),
  k('bluebell', 'Bluebell', 94, [3], 'Starry, and in a hurry.'),
  k('plum', 'Plum', 108, [4], 'Striped and fast.', { r: 13.5 }),
  k('midnight', 'Midnight', 84, [5, 5], 'Two Plums hide behind the moon.', { r: 14 }),
  k('candy', 'Candy Swirl', 112, [6, 6], 'The deepest layer. Two Midnights inside.', { r: 14.5 }),
  k('nutshell', 'Nutshell', 62, [5, 5], 'Quills and stings bounce off the shell. Crack it with a blast, frost or something heavy.', { hp: 3, r: 14.5, resist: SHARP | STING }),
  k('mossy', 'Mossy', 74, [5, 5], 'Thick moss soaks up every blast. Use something sharp.', { r: 14.5, resist: BLAST }),
  k('frosted', 'Frosted', 88, [5, 5], 'Already frozen. Cold, honey and slowing do nothing to it.', { r: 14, resist: CHILL }),
  k('pod', 'Pea Pod', 66, [2, 2, 2, 2, 2, 2, 2, 2], 'Bursts into eight Lemons at once.', { hp: 4, r: 15 }),
  k('gourd', 'Gourd', 92, [7, 7], 'A tough rind that cracks before it breaks.', { hp: 12, r: 15.5, tough: true }),
  k('marrow', 'The Marrow', 32, [7, 7, 7, 7], 'A small airship with four Candy Swirls in its hold.', { hp: 200, r: 30, boss: true, tough: true }),
  k('melon', 'The Melon', 24, [13, 13, 13], 'Slow, heavy, and full of Marrows.', { hp: 600, r: 40, boss: true, tough: true }),
  k('aubergine', 'The Aubergine', 46, [12, 12, 12, 12, 12, 12], 'Its tailwind hurries every balloon around it.', { hp: 700, r: 33, boss: true, tough: true }),
  k('moon', 'The Harvest Moon', 17, [14, 14, 14], 'The biggest thing in the sky. Three Melons are along for the ride.', { hp: 3200, r: 56, boss: true, tough: true }),
];
/** Pops needed to clear a balloon and everything inside it. */
export const TOTAL: number[] = [];
KINDS.forEach((b, i) => { TOTAL[i] = b.hp + b.inside.reduce((s, c) => s + TOTAL[c], 0); });
/** Lives lost when one gets through. */
export const leak = (kind: number): number => (KINDS[kind].boss ? [25, 60, 45, 200][kind - MARROW] : kind <= 5 ? kind + 1 : kind === GOURD ? 14 : 9);
