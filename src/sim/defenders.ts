import { ANY, BLAST, CHILL, HEAVY, SHARP, STING } from './balloons.ts';

export type Mode = 'shot' | 'ring' | 'lob' | 'snipe' | 'pulse' | 'bees' | 'trap' | 'gust' | 'roll' | 'horn';
export interface Attack {
  mode: Mode; rate: number; dmg: number; pierce: number; type: number;
  shots: number; spread: number; speed: number; reach: number; radius: number;
  /** Extra damage to Gourds and airships. */ tough: number;
  freeze: number; slow: number; slowFor: number; stun: number; knock: number; burn: number;
  skip: number; scatter: number; look: number; shovesBoss: boolean;
}
export interface Aura { rate: number; range: number; dmg: number; pierce: number; keen: boolean; etch: boolean; thrift: number; bounty: number; chill: number; chillBoss: number }
export interface Stats { range: number; keen: boolean; attacks: Attack[]; aura: Aura; income: number; lives: number; ability: AbilityId | null }
export type AbilityId = 'unfurl' | 'midwinter' | 'stash' | 'overgrow' | 'sneeze' | 'avalanche';
export interface Ability { id: AbilityId; name: string; note: string; cooldown: number }
export const ABILITIES: Record<AbilityId, Ability> = {
  unfurl: { id: 'unfurl', name: 'Great Unfurling', note: 'Quills fly across the whole garden.', cooldown: 45 },
  midwinter: { id: 'midwinter', name: 'Midwinter', note: 'Freezes every balloon on the path.', cooldown: 55 },
  stash: { id: 'stash', name: 'Secret Stash', note: 'Digs up a pile of seeds.', cooldown: 70 },
  overgrow: { id: 'overgrow', name: 'Overgrowth', note: 'Neighbours attack more than twice as fast for ten seconds.', cooldown: 50 },
  sneeze: { id: 'sneeze', name: 'Big Sneeze', note: 'Blows every balloon a long way back.', cooldown: 50 },
  avalanche: { id: 'avalanche', name: 'Avalanche', note: 'A giant boulder rolls up every path.', cooldown: 60 },
};
export interface Upgrade { name: string; note: string; cost: number; apply: (s: Stats) => void }
export interface Defender {
  id: string; name: string; job: string; note: string; cost: number; key: string; water: boolean; r: number;
  /** Rounds cleared in total before it can be used. */ unlock: number;
  base: () => Stats; paths: [Upgrade[], Upgrade[]]; pathNames: [string, string];
}
const at = (mode: Mode, o: Partial<Attack>): Attack => ({
  mode, rate: 1, dmg: 1, pierce: 1, type: SHARP, shots: 1, spread: 0.2, speed: 430, reach: 0, radius: 0, tough: 0,
  freeze: 0, slow: 0, slowFor: 0, stun: 0, knock: 0, burn: 0, skip: 0, scatter: 0, look: 0, shovesBoss: false, ...o,
});
const noAura = (): Aura => ({ rate: 1, range: 1, dmg: 0, pierce: 0, keen: false, etch: false, thrift: 0, bounty: 0, chill: 0, chillBoss: 0 });
const st = (range: number, attacks: Attack[], o: Partial<Stats> = {}): Stats => ({ range, keen: false, attacks, aura: noAura(), income: 0, lives: 0, ability: null, ...o });
const u = (name: string, cost: number, note: string, apply: (s: Stats, a: Attack) => void): Upgrade => ({ name, cost, note, apply: (s) => apply(s, s.attacks[0]) });

export const DEFENDERS: Defender[] = [
  {
    id: 'hedgehog', name: 'Hedgehog', job: 'All-rounder', key: '1', cost: 200, water: false, r: 18, unlock: 0,
    note: 'Flicks quills at whatever comes along. Cheap, cheerful and good in a crowd.',
    base: () => st(104, [at('shot', { rate: 0.95, pierce: 2, look: 0 })]),
    pathNames: ['Bristle', 'Briar'],
    paths: [[
      u('Loose Quills', 150, 'Throws a quarter faster.', (_, a) => { a.rate *= 0.78; }),
      u('Double Handful', 300, 'Throws two quills at a time.', (_, a) => { a.shots = 2; }),
      u('Quill Fan', 950, 'Five quills in a wide fan, each through three balloons.', (_, a) => { a.shots = 5; a.pierce += 1; a.spread = 0.17; a.look = 1; }),
      u('Full Bristle', 5200, 'Nine stronger quills. Ability: Great Unfurling.', (s, a) => { a.shots = 9; a.dmg = 2; a.pierce += 1; a.rate *= 0.8; s.ability = 'unfurl'; }),
    ], [
      u('Keen Nose', 120, 'Reaches further, and quills go through one more balloon.', (s, a) => { s.range += 24; a.pierce += 1; }),
      u('Amber Goggles', 260, 'Sees balloons in the mist. A little more reach.', (s) => { s.keen = true; s.range += 14; }),
      u('Briar Bow', 1150, 'Heavy thorn bolts: 5 damage, through six balloons.', (s, a) => { a.dmg += 4; a.pierce += 3; a.speed = 640; a.rate *= 0.85; a.look = 2; s.range += 24; }),
      u('Grand Briar', 5400, 'Bolts for 14 damage, fired twice as fast.', (_, a) => { a.dmg += 9; a.pierce += 6; a.rate *= 0.5; a.tough = 6; }),
    ]],
  },
  {
    id: 'cactus', name: 'Cactus', job: 'Close-range burst', key: '2', cost: 300, water: false, r: 17, unlock: 0,
    note: 'Bursts spines in every direction. Best tucked into a bend.',
    base: () => st(70, [at('ring', { rate: 1.25, shots: 8, speed: 330, reach: 84, look: 3 })]),
    pathNames: ['Bloom', 'Scorch'],
    paths: [[
      u('More Spines', 220, 'Twelve spines in each burst.', (_, a) => { a.shots = 12; }),
      u('Fresh Pot', 340, 'Bursts a third more often.', (_, a) => { a.rate *= 0.7; }),
      u('Open Arms', 1200, 'Eighteen spines for 2 damage each.', (_, a) => { a.shots = 18; a.dmg += 1; a.rate *= 0.85; }),
      u('Desert Bloom', 5400, 'Twenty-eight spines, 4 damage, and more reach.', (s, a) => { a.shots = 28; a.dmg += 2; a.pierce += 1; s.range += 22; a.reach += 34; }),
    ], [
      u('Long Spines', 170, 'Reaches further.', (s, a) => { s.range += 14; a.reach += 18; }),
      u('Barbed Tips', 380, 'Each spine goes through one more balloon.', (_, a) => { a.pierce += 1; }),
      u('Chili Cactus', 1600, 'Swaps spines for a ring of heat that also cracks shells and burns.', (s, a) => { Object.assign(a, { mode: 'pulse', type: SHARP | BLAST, pierce: 45, dmg: a.dmg + 1, burn: 1, rate: a.rate * 0.95, look: 4 }); s.range += 6; }),
      u('Sunscorch', 6800, 'Burns without a pause, and hits airships hard.', (s, a) => { a.rate *= 0.42; a.dmg += 1; a.burn = 3; a.tough = 5; s.range += 14; }),
    ]],
  },
  {
    id: 'chestnut', name: 'Chestnut', job: 'Splash damage', key: '3', cost: 480, water: false, r: 18, unlock: 0,
    note: 'Lobs burrs over hedges and into the thick of it. Cracks nutshells.',
    base: () => st(122, [at('lob', { rate: 1.45, type: BLAST, pierce: 16, radius: 36, speed: 300, look: 5 })]),
    pathNames: ['Burr', 'Fuse'],
    paths: [[
      u('Bigger Burrs', 260, 'A wider burst that catches more balloons.', (_, a) => { a.radius += 10; a.pierce += 12; }),
      u('Heavy Husks', 480, 'Bursts do 2 damage.', (_, a) => { a.dmg += 1; }),
      u('Scatter Burr', 1900, 'Each burr splits into six more.', (_, a) => { a.scatter = 6; a.rate *= 0.9; }),
      u('Great Conker', 7800, 'Huge bursts for 6 damage that leave balloons dazed.', (_, a) => { a.dmg += 4; a.radius += 24; a.pierce += 40; a.stun = 0.5; a.look = 6; a.scatter = 8; }),
    ], [
      u('Quick Toss', 260, 'Throws a third more often.', (_, a) => { a.rate *= 0.74; }),
      u('Lantern Hat', 380, 'Throws further and sees balloons in the mist.', (s) => { s.range += 30; s.keen = true; }),
      u('Fuse Nuts', 1800, 'Packed with punch: 12 extra damage to Gourds and airships.', (_, a) => { a.tough = 12; a.dmg += 1; a.look = 7; }),
      u('Nut Mortar', 8400, 'Fires three times as fast, for 26 extra damage to tough targets.', (_, a) => { a.rate *= 0.36; a.tough = 26; }),
    ]],
  },
  {
    id: 'snowdrop', name: 'Snowdrop', job: 'Slows and freezes', key: '4', cost: 420, water: false, r: 17, unlock: 0,
    note: 'Breathes frost on everything close by, and holds balloons in place.',
    base: () => st(68, [at('pulse', { rate: 2.5, dmg: 0, type: CHILL, pierce: 40, freeze: 1.0 })]),
    pathNames: ['Frost', 'Icicle'],
    paths: [[
      u('Cold Snap', 210, 'Freezes for longer, over a wider patch.', (s, a) => { a.freeze += 0.5; s.range += 10; }),
      u('Long Winter', 360, 'Balloons stay slow for three seconds after they thaw.', (_, a) => { a.slow = 0.5; a.slowFor = 3; }),
      u('Hard Frost', 1800, 'Frost bites for 2 damage, more often, and further out.', (s, a) => { a.dmg += 2; a.rate *= 0.75; s.range += 16; a.pierce = 80; }),
      u('Midwinter', 6600, 'Bites for 5 and slows airships. Ability: freeze the whole garden.', (s, a) => { a.dmg += 3; a.freeze += 0.6; a.tough = 6; a.pierce = 200; s.aura.chillBoss = 0.25; s.ability = 'midwinter'; }),
    ], [
      u('Nipping Air', 240, 'Frost pops one layer. It cracks nutshells too.', (_, a) => { a.dmg += 1; }),
      u('Bitter Ground', 420, 'Balloons in reach always move a third slower.', (s) => { s.aura.chill = 0.34; s.range += 8; }),
      u('Icicles', 1900, 'Each breath also throws ten icicles.', (s) => { s.attacks.push(at('ring', { rate: 1.5, shots: 10, dmg: 2, pierce: 3, type: SHARP | CHILL, speed: 360, reach: 130, look: 9 })); }),
      u('Glacier Bloom', 7000, 'Icicles for 7 damage. Airships in reach crawl.', (s) => { const b = s.attacks[1]; b.dmg = 7; b.shots = 16; b.rate = 1.0; b.tough = 6; s.aura.chill = 0.5; s.aura.chillBoss = 0.35; s.range += 14; }),
    ]],
  },
  {
    id: 'mantis', name: 'Mantis', job: 'Long-range single target', key: '5', cost: 360, water: false, r: 17, unlock: 3,
    note: 'Hits one balloon at any distance, as long as nothing tall is in the way.',
    base: () => st(9999, [at('snipe', { rate: 1.55, dmg: 3, look: 0 })]),
    pathNames: ['Hunter', 'Quickreed'],
    paths: [[
      u('Sharper Thorn', 280, 'Hits for 5 damage.', (_, a) => { a.dmg += 2; }),
      u('Long Reed', 560, 'Hits for 9 and breaks through nutshells.', (_, a) => { a.dmg += 4; a.type |= HEAVY; }),
      u('Heartwood Dart', 2500, 'Hits for 26, and 14 more on tough targets.', (_, a) => { a.dmg += 17; a.tough = 14; a.look = 1; }),
      u('Skewer', 9200, 'Hits for 100 and stops airships for a moment.', (_, a) => { a.dmg += 74; a.tough = 60; a.stun = 0.35; }),
    ], [
      u('Nimble Arms', 260, 'Shoots a third more often.', (_, a) => { a.rate *= 0.74; }),
      u('Glow Antennae', 320, 'Sees balloons in the mist and shoots a bit faster.', (s, a) => { s.keen = true; a.rate *= 0.88; }),
      u('Skipping Dart', 2100, 'Each dart skips on to four more balloons.', (_, a) => { a.skip = 4; a.rate *= 0.8; a.dmg += 1; }),
      u('Twin Reeds', 8200, 'Fires four times as fast, for 3 more damage.', (_, a) => { a.rate *= 0.25; a.dmg += 3; a.skip = 5; }),
    ]],
  },
  {
    id: 'squirrel', name: 'Squirrel', job: 'Earns seeds', key: '6', cost: 800, water: false, r: 17, unlock: 6,
    note: 'Does not fight. Pays you seeds at the end of every round.',
    base: () => st(96, [], { income: 90 }),
    pathNames: ['Hoard', 'Market'],
    paths: [[
      u('Full Cheeks', 480, 'Pays 60 more each round.', (s) => { s.income += 60; }),
      u('Second Stash', 1000, 'Pays 130 more each round.', (s) => { s.income += 130; }),
      u('Nut Orchard', 3600, 'Pays 500 more each round.', (s) => { s.income += 500; }),
      u('Golden Acorn', 14000, 'Pays 2,200 more each round.', (s) => { s.income += 2200; }),
    ], [
      u('Berry Basket', 420, 'Brings back 2 lives each round, and 30 more seeds.', (s) => { s.lives += 2; s.income += 30; }),
      u('Market Stall', 850, 'Upgrades for defenders in reach cost 10% less.', (s) => { s.aura.thrift = 0.1; s.income += 30; }),
      u('Light Paws', 2600, 'Pops made by defenders in reach pay half as much again.', (s) => { s.aura.bounty = 0.5; }),
      u('Secret Stash', 7000, 'Ability: dig up 3,000 seeds.', (s) => { s.ability = 'stash'; s.lives += 3; }),
    ]],
  },
  {
    id: 'mole', name: 'Mole', job: 'Path traps', key: '7', cost: 600, water: false, r: 19, unlock: 10,
    note: 'Tosses thorn piles onto the path. Good for catching what slips past.',
    base: () => st(92, [at('trap', { rate: 4.2, pierce: 7, radius: 17, look: 15 })]),
    pathNames: ['Digger', 'Briar'],
    paths: [[
      u('Bigger Piles', 320, 'Each pile pops twelve.', (_, a) => { a.pierce += 5; }),
      u('Quick Paws', 600, 'Digs half as fast again.', (_, a) => { a.rate *= 0.64; }),
      u('Iron Caltrops', 2200, 'Piles do 2 damage to anything, nutshells included.', (_, a) => { a.dmg += 1; a.type = ANY; a.pierce += 6; a.look = 16; }),
      u('Ember Patch', 8800, 'Piles go off with a bang for 5 damage at every touch.', (_, a) => { a.dmg += 1; a.scatter = 1; a.pierce += 6; a.look = 17; a.tough = 6; }),
    ], [
      u('Long Tunnels', 240, 'Reaches more of the path.', (s) => { s.range += 34; }),
      u('Stubborn Thorns', 460, 'Piles pop eleven and slow what they touch.', (_, a) => { a.pierce += 4; a.slow = 0.4; a.slowFor = 1.5; }),
      u('Briar Heap', 2900, 'Great heaps that pop fifty.', (_, a) => { a.pierce += 39; a.dmg += 1; a.radius = 22; a.look = 18; a.rate *= 1.1; }),
      u('Briar Wall', 9800, 'Heaps pop a hundred and sixty, and tear at airships.', (_, a) => { a.pierce += 110; a.tough = 10; a.dmg += 1; a.type = ANY; }),
    ]],
  },
  {
    id: 'toadstool', name: 'Toadstool', job: 'Helps neighbours', key: '8', cost: 550, water: false, r: 18, unlock: 15,
    note: 'Its spores make every defender in reach attack faster.',
    base: () => { const s = st(82, []); s.aura.rate = 0.88; return s; },
    pathNames: ['Fairy ring', 'Glowcap'],
    paths: [[
      u('Wide Cap', 280, 'Covers more ground. Neighbours reach 10% further.', (s) => { s.range += 18; s.aura.range = 1.1; }),
      u('Merry Spores', 750, 'Neighbours attack a quarter faster.', (s) => { s.aura.rate = 0.79; }),
      u('Sharp Spores', 2700, 'Neighbours do 1 more damage to 1 more balloon.', (s) => { s.aura.dmg = 1; s.aura.pierce = 1; }),
      u('Fairy Ring', 10500, 'Neighbours attack almost twice as fast, for 2 more damage.', (s) => { s.aura.rate = 0.56; s.aura.dmg = 2; s.aura.pierce = 2; s.range += 14; }),
    ], [
      u('Glowcaps', 380, 'Neighbours can see balloons in the mist.', (s) => { s.aura.keen = true; }),
      u('Etching Spores', 900, 'Neighbours can hurt every kind of balloon.', (s) => { s.aura.etch = true; s.range += 8; }),
      u('Puffers', 2300, 'Puffs stinging spores at balloons in reach.', (s) => { s.attacks.push(at('pulse', { rate: 0.9, dmg: 2, type: STING, pierce: 30, look: 1 })); s.keen = true; }),
      u('Overgrowth', 7600, 'Stronger spores. Ability: neighbours go wild for ten seconds.', (s) => { s.attacks[0].dmg = 5; s.attacks[0].rate = 0.7; s.attacks[0].tough = 5; s.ability = 'overgrow'; }),
    ]],
  },
  {
    id: 'pufferfish', name: 'Pufferfish', job: 'Heavy hitter, water only', key: '9', cost: 560, water: true, r: 19, unlock: 21,
    note: 'Needs a pond. Fires bundles of spines with a long reach.',
    base: () => st(150, [at('shot', { rate: 0.85, shots: 3, pierce: 2, spread: 0.13, look: 21 })]),
    pathNames: ['Admiral', 'Coral'],
    paths: [[
      u('Deep Breath', 270, 'Reaches further, through one more balloon.', (s, a) => { s.range += 26; a.pierce += 1; }),
      u('Bubble Shells', 700, 'Swaps spines for bubbles that burst over a small patch.', (_, a) => { a.radius = 24; a.type = SHARP | BLAST; a.shots = 2; a.dmg += 1; a.pierce = 10; a.look = 19; }),
      u('Depth Nuts', 2700, 'Bigger bursts for 4 damage, and 8 more to tough targets.', (_, a) => { a.radius = 38; a.dmg += 2; a.tough = 8; a.pierce = 24; a.look = 20; }),
      u('Admiral', 10200, 'Four shells at a time, for 10 damage each.', (_, a) => { a.shots = 4; a.dmg += 6; a.tough = 22; a.rate *= 0.7; a.pierce = 40; }),
    ], [
      u('More Spines', 300, 'Five spines at a time.', (_, a) => { a.shots = 5; }),
      u('Big Puff', 620, 'Fires a third faster and sees through mist.', (s, a) => { a.rate *= 0.7; s.keen = true; }),
      u('Fire Coral', 2500, 'Nine spines for 2 damage each.', (_, a) => { a.shots = 9; a.dmg += 1; a.look = 4; a.spread = 0.12; }),
      u('Crown of Thorns', 9600, 'Sixteen spines, 4 damage, through five balloons.', (_, a) => { a.shots = 16; a.dmg += 2; a.pierce += 3; a.look = 22; a.tough = 2; a.spread = 0.1; }),
    ]],
  },
  {
    id: 'beehive', name: 'Beehive', job: 'Homing bees', key: '0', cost: 780, water: false, r: 18, unlock: 28,
    note: 'Bees chase balloons around corners and through mist.',
    base: () => st(132, [at('bees', { rate: 0.8, type: STING, pierce: 4, speed: 250, reach: 520, look: 8 })], { keen: true }),
    pathNames: ['Swarm', 'Honey'],
    paths: [[
      u('Busy Bees', 380, 'Each bee visits three more balloons.', (_, a) => { a.pierce += 3; }),
      u('Second Swarm', 820, 'Sends two bees at a time.', (_, a) => { a.shots = 2; a.spread = 0.8; }),
      u('Hornets', 3100, 'Three at a time, for 3 damage.', (_, a) => { a.shots = 3; a.dmg += 2; a.speed = 300; }),
      u('The Whole Nest', 11800, 'Six hornets at a time, for 6 damage.', (_, a) => { a.shots = 6; a.dmg += 3; a.rate *= 0.7; a.pierce += 3; a.tough = 3; }),
    ], [
      u('Honey Drizzle', 420, 'Stung balloons slow down by a third.', (_, a) => { a.slow = 0.35; a.slowFor = 2; }),
      u('Thick Honey', 720, 'Slows by half, for longer. Bees fly more often.', (_, a) => { a.slow = 0.5; a.slowFor = 3.5; a.rate *= 0.8; }),
      u('Queen’s Guard', 2900, 'Guards sting Gourds and airships for 12 extra damage.', (_, a) => { a.tough = 12; a.dmg += 1; a.rate *= 0.8; }),
      u('Royal Hive', 11500, 'The queen joins in: 45 extra damage to tough targets.', (_, a) => { a.tough = 45; a.shots = 2; a.dmg += 2; a.spread = 0.8; }),
    ]],
  },
  {
    id: 'dandelion', name: 'Dandelion', job: 'Blows balloons back', key: '-', cost: 850, water: false, r: 18, unlock: 36,
    note: 'Puffs balloons back up the path, which gives everyone a second go.',
    base: () => st(104, [at('gust', { rate: 2.3, dmg: 0, type: ANY, pierce: 10, speed: 300, radius: 26, knock: 62 })]),
    pathNames: ['Gale', 'Lion'],
    paths: [[
      u('Deep Puff', 360, 'Moves ten more balloons with each puff.', (_, a) => { a.pierce += 10; }),
      u('Weathervane', 600, 'Reaches further and sees through mist.', (s) => { s.range += 26; s.keen = true; }),
      u('Gale', 2600, 'Blows twice as far, and catches forty.', (_, a) => { a.knock = 130; a.pierce = 40; a.radius = 34; a.dmg += 1; }),
      u('Storm Cloud', 8800, 'Even airships drift back. Ability: Big Sneeze.', (s, a) => { a.shovesBoss = true; a.rate *= 0.72; a.pierce = 90; a.dmg += 3; a.tough = 14; s.ability = 'sneeze'; }),
    ], [
      u('Prickly Seeds', 340, 'Puffs pop one layer.', (_, a) => { a.dmg += 1; }),
      u('Parachutes', 700, 'Also sends out drifting seeds that find their own way.', (s) => { s.attacks.push(at('bees', { rate: 0.75, dmg: 1, type: SHARP | STING, pierce: 2, speed: 230, reach: 460, look: 10 })); }),
      u('Lion’s Mane', 2700, 'Three seeds at a time, for 4 damage.', (s) => { const b = s.attacks[1]; b.shots = 3; b.dmg = 4; b.pierce = 3; b.spread = 0.7; }),
      u('Roar', 9400, 'Six seeds for 10 damage, and puffs that sting.', (s, a) => { const b = s.attacks[1]; b.shots = 6; b.dmg = 10; b.tough = 8; b.type = ANY; a.dmg += 4; }),
    ]],
  },
  {
    id: 'beetle', name: 'Stag Beetle', job: 'Crushes the big ones', key: '=', cost: 1300, water: false, r: 19, unlock: 45,
    note: 'Rolls a ball up the path that flattens everything. Place it close to the path.',
    base: () => st(96, [at('roll', { rate: 3.4, dmg: 2, type: HEAVY, pierce: 34, speed: 150, reach: 300, radius: 17, look: 11 })]),
    pathNames: ['Boulder', 'Horns'],
    paths: [[
      u('Thorny Ball', 650, 'Flattens for 4 damage, and more of them.', (_, a) => { a.dmg += 2; a.pierce += 16; a.look = 12; }),
      u('Longer Roll', 1000, 'The ball is bigger and rolls twice as far.', (_, a) => { a.reach *= 2; a.radius += 4; a.pierce += 20; }),
      u('Boulder', 4200, 'Solid stone: 12 damage, 20 more to tough targets.', (_, a) => { a.dmg += 8; a.tough = 20; a.pierce += 50; a.look = 13; a.radius += 3; }),
      u('Meteor', 14500, 'Glowing rock for 34 damage. Ability: Avalanche.', (s, a) => { a.dmg += 22; a.tough = 90; a.pierce += 160; a.burn = 6; a.look = 14; s.ability = 'avalanche'; }),
    ], [
      u('Spotted Shell', 550, 'Rolls more often and reaches further.', (s, a) => { a.rate *= 0.8; s.range += 20; }),
      u('Sharp Horns', 1100, 'Also jabs the strongest balloon nearby for 14.', (s) => { s.attacks.push(at('horn', { rate: 1.5, dmg: 14, type: HEAVY })); s.keen = true; }),
      u('Clamp', 4400, 'Jabs for 60 and holds the target still.', (s) => { const b = s.attacks[1]; b.dmg = 60; b.stun = 0.45; b.rate = 1.3; s.range += 12; }),
      u('Giant’s Bane', 15500, 'Jabs for 320. Airships hate it.', (s) => { const b = s.attacks[1]; b.dmg = 320; b.rate = 1.05; b.stun = 0.5; s.range += 14; }),
    ]],
  },
];
export const byId = (id: string): number => DEFENDERS.findIndex((d) => d.id === id);
/** Going past step two on one path keeps the other at step two. */
export const canStep = (levels: readonly [number, number], path: 0 | 1): boolean => levels[path] < 4 && (levels[path] < 2 || levels[1 - path] <= 2);
