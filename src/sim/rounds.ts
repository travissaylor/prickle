import { KINDS, TOTAL } from './balloons.ts';
import { Rng } from './rng.ts';

export interface Group { kind: number; mist: boolean; sprout: boolean; count: number; gap: number; at: number }
const LETTERS = 'abcdefghNMFPG1234';
/**
 * One line per round. `c~20/.5@8` reads: 20 Lemons, half a second apart, starting 8 seconds in, hidden by mist.
 * `~` is mist and `^` is a sprout that grows layers back. a-h are the plain layers, N nutshell, M mossy,
 * F frosted, P pea pod, G gourd, 1 marrow, 2 melon, 3 aubergine, 4 harvest moon.
 */
export const ROUNDS: string[] = `
a14/1.3
a26/.85
a14/.8 b8/1@6
a18/.6 b18/.8@5
b16/.7 c6/1.1@8
a24/.35 b16/.6@6 c8/.9@12
b26/.5 c14/.8@7
a40/.22 c16/.7@6
c22/.55 d5/1.4@8
b40/.28 c18/.5@8 d6/1@14
d14/.8 c20/.4@6
c30/.35 d16/.6@8 c^6/1@14
d26/.5 c24/.3@12
b60/.16 d22/.5@8 c^10/.6@12
d20/.45 e8/1@8
c~12/.7 d24/.4@6 e8/.8@12
d^18/.6 e14/.6@8
P3/3 c40/.2@4 e14/.5@10
e26/.45 d~16/.5@8
1x1/1 d30/.3@6
e30/.38 f6/1@10
N4/2 e24/.4@6 d^14/.5@12
f14/.6 e30/.3@8
e~20/.45 f14/.5@8 P3/2@6
M5/1.6 f16/.45@8 c60/.1@10
N8/1.2 f20/.4@8
F7/1.2 e^24/.35@6 f16/.4@14
f40/.28 P5/1.4@8
N10/.9 M8/1@8 f~14/.5@14
1x2/9 f30/.3@4
g10/.9 f36/.25@8
e90/.11 g10/.7@8
g14/.7 N12/.6@8 F10/.6@14
f^30/.35 g~10/.8@8 M12/.6@12
h5/1.6 g18/.5@8
P14/.7 f50/.2@8 g16/.45@14
h9/1.1 N20/.4@8 1x1/1@4
g~20/.45 h9/.9@10 M18/.4@10
f120/.09 h12/.7@10 F20/.35@6
2x1/1 g30/.35@8
G4/2.2 h16/.55@8
h24/.45 g^1/1 N30/.28@10 M20/.3@14
G8/1.4 g44/.25@6 f~40/.2@12
1x5/3.2 h20/.45@6
3x1/1 h~14/.6@4 g50/.2@10
G14/.9 P24/.4@8 h24/.4@10
h50/.26 F40/.2@8 N30/.2@14
G20/.7 g90/.13@6 1x3/4@10
h~36/.32 G16/.7@10 M50/.16@6
2x2/11 1x5/2.5@6
G28/.5 h50/.24@6
3x2/8 G16/.6@6 N60/.14@8
h100/.14 G~14/.8@8
1x12/1.6 F60/.14@6 h40/.25@12
G44/.36 P40/.25@8
2x3/7 G24/.5@8 h~40/.24@10
g200/.07 h80/.16@8 3x1/1@4
1x16/1.2 G40/.35@8 M80/.12@6
3x4/5 2x2/8@6 h60/.2@8
4x1/1 1x8/2.2@16
G70/.24 h100/.12@8
2x5/4.5 G~30/.45@8 N100/.09@6
3x6/3.4 1x16/1@10
G90/.19 h160/.09@8
4x1/1 2x4/4.5@8 G40/.35@14
1x30/.7 G~50/.3@10 F120/.08@6
2x9/2.8 3x4/4.5@8
G140/.13 P90/.12@6 h~120/.12@10
3x12/2 2x4/5@10
4x2/14 1x20/.9@8 G50/.3@14
G~110/.17 1x26/.75@8
2x14/2 h200/.07@8
3x16/1.6 G120/.14@8
4x2/10 3x8/2.6@6 M160/.06@10
2x18/1.6 G~120/.14@8 1x24/.8@14
1x70/.36 h260/.06@6
4x3/9 2x10/2.6@6
3x26/1.1 G200/.09@8
4x3/8 2x16/1.7@6 1x40/.5@10
4x5/7 3x14/2@8 G160/.12@14
`.trim().split('\n');

export const parseRound = (line: string): Group[] => line.split(' ').map((g) => {
  const m = /^([a-hNMFPG1-4])([~^]*)x?(\d+)\/([\d.]+)(?:@([\d.]+))?$/.exec(g);
  if (!m) throw new Error(`Bad group "${g}" in "${line}"`);
  return { kind: LETTERS.indexOf(m[1]), mist: m[2].includes('~'), sprout: m[2].includes('^'), count: +m[3], gap: +m[4], at: +(m[5] ?? 0) };
});
const DESIGNED = ROUNDS.map(parseRound);

/** The groups in a round, counted from 1. Past the designed set they are made up from the round number alone. */
export function roundGroups(n: number): Group[] {
  if (n <= DESIGNED.length) return DESIGNED[n - 1];
  const rng = new Rng(n * 7919), over = n - DESIGNED.length, out: Group[] = [];
  let budget = 110000 * 1.06 ** over, t = 0;
  const menu = [16, 16, 14, 15, 13, 12, 12, 7];
  for (let i = 0; i < 4 && budget > 0; i++) {
    const kind = menu[rng.int(menu.length)], share = i === 3 ? budget : budget * rng.range(0.3, 0.6);
    const count = Math.max(1, Math.min(kind >= 13 ? 40 : 160, Math.round(share / TOTAL[kind])));
    out.push({ kind, mist: !KINDS[kind].boss && rng.next() < 0.35, sprout: false, count, gap: Math.max(0.06, Math.min(9, 26 / count)), at: t });
    budget -= share; t += rng.range(3, 7);
  }
  return out;
}
/** Airships grow tougher in free play. */
export const bossGrowth = (n: number): number => (n <= DESIGNED.length ? 1 : 1.05 ** (n - DESIGNED.length));
/** Late pops pay less, or the last rounds would drown the player in seeds. */
export const payRate = (n: number): number => (n <= 40 ? 1 : n <= 55 ? 0.55 : n <= 70 ? 0.25 : 0.12);
/** A word of warning before something new turns up. */
export const HINTS: Record<number, string> = {
  12: 'Some balloons carry a sprout. Leave them alone too long and they grow their layers back.',
  16: 'Balloons are coming through the mist. Only some defenders can see them: look for the eye.',
  18: 'Pea Pods burst into eight Lemons. Have something ready that hits a crowd.',
  20: 'An airship is on its way. It takes a lot of hits, and its hold is full.',
  22: 'Nutshells shrug off quills. Use a blast, frost or something heavy.',
  25: 'Mossy balloons soak up blasts. Quills go straight through the moss.',
  27: 'Frosted balloons do not feel the cold.',
  40: 'The Melon is coming. It carries three Marrows.',
  41: 'Gourds have a thick rind. Look for defenders that are good against tough targets.',
  45: 'The Aubergine brings a tailwind. Everything near it speeds up.',
  60: 'The Harvest Moon rises next. This is what you have been building for.',
};
