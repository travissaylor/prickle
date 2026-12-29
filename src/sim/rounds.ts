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
c~10/.8 d24/.4@6 e8/.8@12
d^18/.6 e14/.6@8
P3/3 c40/.2@4 e14/.5@10
e24/.5 d~12/.6@8
1x1/1 d30/.3@6
e30/.38 f6/1@10
N4/2 e24/.4@6 d^14/.5@12
f14/.6 e30/.3@8
e~15/.6 f12/.5@8 P3/2@6
M5/1.6 f16/.45@8 c60/.1@10
N8/1.2 f20/.4@8
F7/1.2 e^24/.35@6 f16/.4@14
f40/.28 P5/1.4@8
N9/1 M7/1.1@8 f~9/.7@14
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
G14/.9 P25/.384@8 h25/.384@10
h53/.245 F43/.186@8 N32/.188@14
G22/.636 g99/.118@6 1x3/4@10
h~41/.281 G18/.622@10 M57/.14@6
2x2/11.0 1x6/2.083@6
G34/.412 h60/.2@6
3x2/8 G20/.48@6 N74/.114@8
h127/.11 G~18/.622@8
1x16/1.2 F78/.108@6 h52/.192@12
G59/.268 P54/.185@8
2x4/5.25 G33/.364@8 h~55/.175@10
g282/.05 h113/.113@8 3x1/1@4
1x23/.835 G58/.241@8 M115/.083@6
3x6/3.333 2x3/5.333@6 h89/.135@8
4x2/.5 1x12/1.467@16
G108/.156 h154/.078@8
2x8/2.812 G~47/.287@8 N158/.057@6
3x10/2.04 1x26/.615@10
G148/.116 h263/.055@8
4x2/.5 2x7/2.571@8 G67/.209@14
1x51/.412 G~86/.174@10 F206/.047@6
2x16/1.575 3x7/2.571@8
G249/.073 P160/.067@6 h~214/.067@10
3x22/1.091 2x7/2.857@10
4x4/7 1x37/.486@8 G92/.163@14
G~207/.09 1x49/.398@8
2x27/1.037 h384/.036@8
3x31/.826 G234/.072@8
4x4/5 3x16/1.3@6 M318/.03@10
2x36/.8 G~242/.069@8 1x48/.4@14
1x144/.175 h534/.029@6
4x6/4.5 2x21/1.238@6
3x55/.52 G424/.042@8
4x6/4 2x34/.8@6 1x86/.233@10
4x11/3.182 3x31/.903@8 G350/.055@14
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
/** The first airships are small ones. They reach full size at round 40 and grow without end in free play. */
export const bossGrowth = (n: number): number => (n < 30 ? 0.45 : n < 40 ? 0.6 : n < 45 ? 0.75 : 1 + 0.02 * Math.max(0, Math.min(n, DESIGNED.length) - 50)) * 1.05 ** Math.max(0, n - DESIGNED.length);
/** Late pops pay less, or the last rounds would drown the player in seeds. */
export const payRate = (n: number): number => (n <= 40 ? 1 : n <= 50 ? 0.45 : n <= 60 ? 0.25 : n <= 70 ? 0.14 : 0.08);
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
