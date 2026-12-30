import { FROSTED, KINDS, MARROW, MOSSY, NUTSHELL, PLUM, POD, TOTAL } from './balloons.ts';
import { DEFENDERS } from './defenders.ts';
import type { Level, Rules } from './game.ts';
import { growGarden } from './grow.ts';
import { MAPS, type GardenMap, type Theme } from './maps.ts';
import { Rng } from './rng.ts';
import { payRate, roundGroups, type Group } from './rounds.ts';

/**
 * The garden trail: stops without end, each a choice of two gardens. It sets out through the six gardens drawn by hand.
 * After them come gardens nobody has laid out before, each with a twist that spoils the usual plan. Winning earns stars,
 * and stars buy boons that last for good.
 */
export const LEG = 5;
/** Stops at the start with gardens drawn by hand, two to a stop, in the order of `MAPS`. */
export const HOME = MAPS.length / 2;
/** Counts the stops after home. Ids, layouts and twists of grown gardens all hang on this number, so it must never shift. */
const past = (stop: number): number => stop - HOME;
/** Each stretch of five stops past home crosses one kind of country. After the last it starts over, harder. */
export const LANDS: { name: string; theme: Theme }[] = [
  { name: 'Lavender Rise', theme: 'lavender' }, { name: 'The Water Meadows', theme: 'pond' }, { name: 'Saltgrass Shore', theme: 'shore' },
  { name: 'Windfall Wood', theme: 'autumn' }, { name: 'Ember Heath', theme: 'dusk' }, { name: 'Frostmere', theme: 'winter' },
  { name: 'The Old Estate', theme: 'formal' }, { name: 'Clover Common', theme: 'spring' }, { name: 'Moonlit Moor', theme: 'night' },
];
export const landOf = (stop: number): { name: string; theme: Theme } => (stop <= HOME ? { name: 'Home Gardens', theme: 'spring' } : LANDS[Math.floor((past(stop) - 1) / LEG) % LANDS.length]);
/** Every stop of the stretch this one is in. */
export function stretchOf(stop: number): number[] { const first = stop <= HOME ? 1 : stop - ((past(stop) - 1) % LEG); return Array.from({ length: stop <= HOME ? HOME : LEG }, (_, i) => first + i); }
/** The last stop of each stretch past home is a big one. Its stars count double. */
export const isBig = (stop: number): boolean => stop > HOME && past(stop) % LEG === 0;

// ---- Twists ----

export type TwistId = 'nuts' | 'moss' | 'pods' | 'fair' | 'sprout' | 'plot' | 'gale' | 'mist' | 'cold' | 'young' | 'away' | 'lean' | 'parade' | 'thin';
export interface Twist { id: TwistId; name: string; note: string; /** First stop past home it can turn up at. */ from: number; rules?: (r: Rules, at: Stop) => void; wave?: (g: Group[], round: number) => Group[] }
/** Swaps every fourth crowd for another kind that takes as many pops. Each twist has its own `off`, so two never take the same crowd. */
const swap = (kind: number, off: number) => (g: Group[], round: number): Group[] => g.map((q, i) => {
  if ((i + round + off) % 4 || KINDS[q.kind].boss) return q;
  const count = Math.max(1, Math.round((q.count * TOTAL[q.kind]) / TOTAL[kind])); return { ...q, kind, count, gap: Math.max(0.12, (q.gap * q.count) / count) };
});
export const TWISTS: Twist[] = [
  { id: 'nuts', name: 'Nut Harvest', note: 'Nutshells turn up early and often. Quills bounce off them.', from: 1, wave: swap(NUTSHELL, 0) },
  { id: 'moss', name: 'Damp Ground', note: 'Mossy balloons turn up early and often. Blasts do nothing to them.', from: 1, wave: swap(MOSSY, 1) },
  { id: 'pods', name: 'Pea Season', note: 'Many crowds arrive packed into Pea Pods.', from: 1, wave: swap(POD, 2) },
  { id: 'fair', name: 'Balloon Fair', note: 'Every crowd is half as big again. The extra ones pay too.', from: 1, wave: (g) => g.map((q) => (KINDS[q.kind].boss ? q : { ...q, count: Math.ceil(q.count * 1.5), gap: q.gap / 1.5 })) },
  { id: 'sprout', name: 'Growing Season', note: 'Every plain balloon has a sprout and grows its layers back.', from: 1, wave: (g) => g.map((q) => (q.kind <= PLUM + 2 ? { ...q, sprout: true } : q)) },
  { id: 'plot', name: 'Small Plot', note: 'There is only room for ten defenders. Make each one count.', from: 1, rules: (r) => { r.room = 10; } },
  { id: 'gale', name: 'Stiff Breeze', note: 'Balloons drift a fifth faster.', from: 1, rules: (r) => { r.speed *= 1.2; } },
  { id: 'mist', name: 'Morning Mist', note: 'Every third crowd hides in the mist. Bring keen eyes.', from: 3, wave: (g, round) => g.map((q, i) => ((i + round) % 3 || KINDS[q.kind].boss ? q : { ...q, mist: true })) },
  { id: 'cold', name: 'Cold Morning', note: 'Frosted balloons turn up often. Nothing slows them down.', from: 3, wave: swap(FROSTED, 3) },
  { id: 'young', name: 'Young Garden', note: 'Nobody here grows past the third step.', from: 3, rules: (r) => { r.steps = 3; } },
  { id: 'away', name: 'Day Off', note: 'Three defenders have the day off.', from: 4, rules: (r, at) => { r.away = daysOff(at); } },
  { id: 'lean', name: 'Lean Year', note: 'Finished rounds pay nothing. Seeds only come from pops.', from: 5, rules: (r) => { r.bonus = 0; r.cash += 700; } },
  { id: 'parade', name: 'Airship Parade', note: 'Marrows fly along in every fourth round.', from: 5, wave: (g, round) => (round % 4 ? g : [...g, { kind: MARROW, mist: false, sprout: false, count: 1 + Math.floor(round / 12), gap: 3, at: 3 }]) },
  { id: 'thin', name: 'Thin Rind', note: 'The pumpkin has 20 lives, whatever you brought along.', from: 6, rules: (r) => { r.lives = 20; } },
];
/** Three who stay at home. Chestnut and Snowdrop never go together, or early on nobody could crack a nutshell. */
function daysOff({ stop, side }: Stop): number[] {
  const rng = new Rng(past(stop) * 911 + side);
  const can = DEFENDERS.map((_, i) => i).filter((i) => !DEFENDERS[i].water), out: number[] = [];
  while (out.length < 3) { const i = can.splice(rng.int(can.length), 1)[0]; if (!(['chestnut', 'snowdrop'].includes(DEFENDERS[i].id) && out.some((o) => ['chestnut', 'snowdrop'].includes(DEFENDERS[o].id)))) out.push(i); }
  return out.sort((a, b) => a - b);
}
export const twistNote = (t: Twist, at: Stop): string => (t.id === 'away' ? `${daysOff(at).map((i) => DEFENDERS[i].name).join(', ').replace(/, ([^,]*)$/, ' and $1')} have the day off.` : t.note);
const hand = (stop: number): number => (isBig(stop) || past(stop) > 15 ? 2 : 1);
/** Deals from one shuffled deck over three stops, so a twist does not come back straight away. The gardens at home have none. */
export function twistsOf(stop: number, side: number): Twist[] {
  if (stop <= HOME) return [];
  const first = stop - ((past(stop) - 1) % 3), deck = TWISTS.filter((t) => t.from <= past(first)), rng = new Rng(past(first) * 4241);
  for (let i = deck.length - 1; i > 0; i--) { const j = rng.int(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  let at = side * hand(stop); for (let s = first; s < stop; s++) at += 2 * hand(s);
  return deck.slice(at, at + hand(stop));
}

// ---- Boons ----

export type BoonId = 'pockets' | 'rind' | 'haggle' | 'compost' | 'reach' | 'brisk' | 'points' | 'dew';
export type Boons = Partial<Record<BoonId, number>>;
export interface Boon { id: BoonId; name: string; note: string; /** Stars for each step. */ costs: number[]; /** What `n` steps add up to. */ sum: (n: number) => string; apply: (r: Rules, n: number) => void }
const FIVE = [1, 2, 3, 4, 5];
export const BOONS: Boon[] = [
  { id: 'pockets', name: 'Deep Pockets', note: 'Bring more seeds to every stop.', costs: FIVE, sum: (n) => `${n * 10}% more seeds to start`, apply: (r, n) => { r.cash = Math.round((r.cash * (1 + n * 0.1)) / 10) * 10; } },
  { id: 'rind', name: 'Thick Rind', note: 'The pumpkin shrugs off more leaks.', costs: FIVE, sum: (n) => `${n * 10} more lives`, apply: (r, n) => { r.lives += n * 10; } },
  { id: 'haggle', name: 'Fair Prices', note: 'Defenders and upgrades cost less.', costs: FIVE, sum: (n) => `Everything costs ${n * 2}% less`, apply: (r, n) => { r.price *= 1 - n * 0.02; } },
  { id: 'compost', name: 'Good Compost', note: 'Every finished round pays more.', costs: FIVE, sum: (n) => `${n * 20} more seeds a round`, apply: (r, n) => { r.bonus += n * 20; } },
  { id: 'reach', name: 'Long Shadows', note: 'Every defender reaches further.', costs: FIVE, sum: (n) => `${n * 3}% more reach`, apply: (r, n) => { r.reach = 1 + n * 0.03; } },
  { id: 'brisk', name: 'Fresh Air', note: 'Every defender attacks faster.', costs: FIVE, sum: (n) => `${n * 3}% faster attacks`, apply: (r, n) => { r.rate = 1 / (1 + n * 0.03); } },
  { id: 'dew', name: 'Morning Dew', note: 'Abilities come back sooner.', costs: FIVE, sum: (n) => `Abilities ready ${n * 8}% sooner`, apply: (r, n) => { r.dew = 1 - n * 0.08; } },
  { id: 'points', name: 'Whetstone', note: 'Every shot, burst and pile catches more balloons.', costs: [5, 10], sum: (n) => `${n} more ${n > 1 ? 'balloons' : 'balloon'} for every shot`, apply: (r, n) => { r.pierce = n; } },
];
export const boonCost = (b: Boon, step: number): number => b.costs[step] ?? Infinity;

// ---- Stars ----

export interface Stop { stop: number; side: number }
export const trailId = (stop: number, side: number): string => (stop <= HOME ? MAPS[(stop - 1) * 2 + side].id : `trail-${past(stop)}-${side}`);
/** Where a garden is on the trail. An id nobody knows leads to the first one. */
export function stopOf(id: string): Stop {
  const m = /^trail-([1-9]\d*)-([01])$/.exec(id); if (m) return { stop: +m[1] + HOME, side: +m[2] };
  const i = Math.max(0, MAPS.findIndex((q) => q.id === id)); return { stop: Math.floor(i / 2) + 1, side: i % 2 };
}
type Medals = Record<string, Partial<Record<Level, number>>>;
const WORTH: [Level, number][] = [['hard', 3], ['medium', 2], ['easy', 1]];
/** Stars for winning a stop: one on Easy, two on Medium, three on Hard, and twice that at a big one. */
export const starsFor = (stop: number, level: Level): number => WORTH.find(([l]) => l === level)![1] * (isBig(stop) ? 2 : 1);
/** The best win at a stop, whichever of its gardens it was in. */
export function starsAt(medals: Medals, stop: number): number {
  const won = WORTH.find(([l]) => [0, 1].some((side) => medals[trailId(stop, side)]?.[l])); return won ? starsFor(stop, won[0]) : 0;
}
/** What a player has won and bought. `gift` and `opened` are what they brought along from before the six gardens joined the trail. */
export interface Haul { medals: Medals; boons: Boons; gift: number; opened: number }
/** The furthest stop that is open: the one after the last win. */
export const reached = ({ medals, opened }: Pick<Haul, 'medals' | 'opened'>): number => Object.keys(medals).reduce((n, id) => { const { stop } = stopOf(id); return starsAt(medals, stop) ? Math.max(n, stop + 1) : n; }, opened);
/** The six gardens used to pay a star for every medal, and the stops after them were open from the start. Nobody loses either. */
export function settle(medals: Medals, games: number): Pick<Haul, 'gift' | 'opened'> {
  let gift = 0; for (const m of MAPS) gift += Object.values(medals[m.id] ?? {}).filter(Boolean).length;
  for (let s = 1; s <= HOME; s++) gift -= starsAt(medals, s);
  return { gift: Math.max(0, gift), opened: games ? HOME + 1 : 1 };
}
/** Stars still to spend. Worked out from what was won and bought, so it can never drift. */
export function starsLeft({ medals, boons, gift, opened }: Haul): number {
  let n = gift; for (let s = reached({ medals, opened }) - 1; s > 0; s--) n += starsAt(medals, s);
  for (const b of BOONS) for (let i = 0; i < (boons[b.id] ?? 0); i++) n -= boonCost(b, i);
  return n;
}

// ---- A stop ----

const grown = new Map<string, GardenMap>();
/** Any garden by its id. */
export function gardenOf(id: string): GardenMap {
  let m = grown.get(id);
  if (!m) { const { stop, side } = stopOf(id), n = past(stop); m = n < 1 ? MAPS[(stop - 1) * 2 + side] : growGarden(id, n * 2 + side, landOf(stop).theme, n > 2); grown.set(id, m); }
  return m;
}
/** Seeds a careful player would have earned by now, had they played the rounds that are skipped. */
function purse(from: number): number { let n = 0; for (let r = 1; r <= from; r++) n += roundGroups(r).reduce((s, g) => s + g.count * TOTAL[g.kind], 0) * payRate(r) + 100 + r; return n; }
/** Where each level starts out past home, and what the far end of the trail adds to it. At home, `from` climbs up to that. */
const RAMP: Record<Level, { from: [number, number]; stride: [number, number]; win: [number, number] }> = {
  easy: { from: [2, 16], stride: [1, 0.15], win: [20, 6] },
  medium: { from: [4, 24], stride: [1, 0.3], win: [25, 6] },
  hard: { from: [8, 20], stride: [1.2, 0.35], win: [28, 6] },
};
/** Which of the designed rounds a round stands for. */
export const depthOf = (r: Pick<Rules, 'from' | 'stride'>, round: number): number => r.from + Math.round(round * r.stride);
/** Stops get harder quickly at first and then level off, so none is ever out of reach. */
export function trailRules({ stop, side }: Stop, level: Level, base: Rules, boons: Boons): Rules {
  const q = 1 - 0.93 ** Math.max(0, past(stop) - 1), ramp = RAMP[level], at = ([a, b]: [number, number]) => a + b * q, from = Math.round(at(ramp.from) * Math.min(1, (stop - 1) / HOME));
  const r: Rules = { ...base, from, stride: at(ramp.stride), win: Math.round(at(ramp.win)), price: base.price * (1 + 0.1 * q), speed: base.speed * (1 + 0.06 * q), cash: Math.round((base.cash + purse(from)) / 50) * 50 };
  for (const b of BOONS) { const n = Math.min(boons[b.id] ?? 0, b.costs.length); if (n > 0) b.apply(r, n); }
  // Twists have the last word.
  for (const t of twistsOf(stop, side)) t.rules?.(r, { stop, side });
  return r;
}
export function trailWave({ stop, side }: Stop, rules: Rules): (round: number) => Group[] {
  const ts = twistsOf(stop, side); return (round) => ts.reduce((g, t) => t.wave?.(g, round) ?? g, roundGroups(depthOf(rules, round)));
}
