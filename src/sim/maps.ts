import { Path, type Pt } from './path.ts';

/** The garden is 720 by 480 units. A phone held upright shows it with x and y swapped. */
export const W = 720, H = 480, ROAD = 20;
export type Theme = 'spring' | 'pond' | 'formal' | 'autumn' | 'winter' | 'night' | 'lavender' | 'shore' | 'dusk';
/** Props come from the `prop` sheet. `block` stops placing there, `tall` also stops straight shots. */
export interface Thing { p: number; x: number; y: number; s: number; block?: number; tall?: boolean }
export interface Pool { x: number; y: number; rx: number; ry: number }
export interface GardenMap {
  id: string; name: string; tier: 0 | 1 | 2; theme: Theme; blurb: string;
  /** Evens out long and short paths: balloons drift slower on short ones. */ pace: number;
  paths: Path[]; end: Pt; pools: Pool[]; things: Thing[];
}
const P = (s: string): Pt[] => s.split(' ').map((q) => { const [x, y] = q.split(',').map(Number); return { x, y }; });
const T = (s: string): Thing[] => s.trim().split(/\s+/).filter(Boolean).map((q) => {
  const [p, x, y, s2, block, tall] = q.split(',').map(Number);
  return { p, x, y, s: s2 ?? 1, ...(block ? { block } : {}), ...(tall ? { tall: true } : {}) };
});
interface Raw { id: string; name: string; tier: 0 | 1 | 2; theme: Theme; blurb: string; routes: string[]; tension?: number; pace?: number; pools?: Pool[]; things: string }

const RAW: Raw[] = [
  {
    id: 'kitchen', name: 'Kitchen Garden', tier: 0, theme: 'spring', blurb: 'One long, lazy path past the vegetable beds.',
    routes: ['-30,96 110,92 196,140 176,232 88,296 104,398 214,424 304,366 296,250 288,140 366,66 478,82 512,176 446,262 440,362 520,424 610,396 640,300'],
    things: '14,382,176,.9,20 13,232,300,.8 13,238,330,.8 15,30,210,.9,18 6,604,60,1,24 12,560,250,.8 12,30,440,.8 13,376,420,.8 13,350,438,.8 9,612,170,1,24',
  },
  {
    id: 'lily', name: 'Lily Pond', tier: 0, theme: 'pond', blurb: 'The path winds twice around the water. Pufferfish feel at home.', pace: 1.12,
    routes: ['-30,60 150,48 330,42 510,46 638,96 668,220 640,350 540,430 380,440 210,436 84,392 50,280 90,168 210,124 370,120 510,144 566,234 520,330 400,356 262,352'],
    pools: [{ x: 336, y: 240, rx: 142, ry: 62 }],
    things: '18,250,250,.7 18,420,215,.6 17,212,228,.8 17,468,262,.8 6,46,104,.9,22 0,34,440,1.1,22 12,600,40,.8 12,150,310,.8 16,130,240,.8',
  },
  {
    id: 'topiary', name: 'Topiary Walk', tier: 1, theme: 'formal', blurb: 'Clipped trees stand in the way. Straight shots cannot pass them.', tension: 0.18, pace: 1.18,
    routes: ['-30,76 246,76 246,404 84,404 84,240 640,240 640,76 436,76 436,404 640,404'],
    things: '8,164,158,1,26,1 8,340,158,1,26,1 8,340,324,1,26,1 8,540,158,1,26,1 8,164,322,.8,20,1 8,540,322,1,26,1 16,40,150,.8 16,40,330,.8 12,340,36,.7 12,340,446,.7',
  },
  {
    id: 'orchard', name: 'Two-Gate Orchard', tier: 1, theme: 'autumn', blurb: 'Balloons take turns between two gates and meet in the middle.',
    routes: ['-30,84 116,78 206,130 176,226 86,296 118,402 226,412 276,300 288,170 360,96 360,200 360,300 360,404', '750,84 604,78 514,130 544,226 634,296 602,402 494,412 444,300 432,170 360,96 360,200 360,300 360,404'],
    things: '2,46,190,1.1,22,1 2,674,190,1.1,22,1 14,220,240,.8,18 14,500,240,.8,18 1,186,330,.9,20,1 1,534,330,.9,20,1 12,360,36,.8 4,40,440,1,20 4,680,440,1,20',
  },
  {
    id: 'glasshouse', name: 'Frosty Glasshouse', tier: 2, theme: 'winter', blurb: 'A short path around a glasshouse that hides the balloons.', pace: 0.92,
    routes: ['-30,250 96,252 176,184 226,92 350,64 500,72 604,132 610,244 524,316 392,350 270,388 130,396'],
    pools: [{ x: 612, y: 404, rx: 66, ry: 42 }],
    things: '19,390,196,1.35,50,1 5,60,60,1.1,22,1 5,120,110,.9,18,1 22,280,266,.9,18,1 7,690,60,1,22 10,470,430,.9,22 7,40,440,.9,22 5,690,270,1,20,1',
  },
  {
    id: 'rockery', name: 'Moonlit Rockery', tier: 2, theme: 'night', blurb: 'Two short paths, tall stones and a well. Bring a plan.', pace: 0.7,
    routes: ['-30,84 96,88 182,160 144,276 176,386 292,410 392,340 440,226 548,170 650,236 628,372', '750,60 610,56 460,58 330,92 286,196 330,290 450,352 540,392 628,372'],
    pools: [{ x: 62, y: 400, rx: 48, ry: 56 }],
    things: '25,236,300,1,28,1 11,372,206,1.1,28,1 11,540,280,1,26,1 11,66,200,.9,22,1 23,240,40,.9 23,480,130,.9 24,380,430,.9 24,690,150,.9 4,690,450,1,20,1 24,212,110,.7',
  },
];

export const MAPS: GardenMap[] = RAW.map(({ routes, things, pools, tension, pace, ...m }) => {
  const paths = routes.map((r) => new Path(P(r), tension ?? 0.5)), last = P(routes[0]).at(-1)!;
  return { ...m, pace: pace ?? 1, paths, end: last, pools: pools ?? [], things: T(things) };
});
export const mapById = (id: string): GardenMap => MAPS.find((m) => m.id === id) ?? MAPS[0];
