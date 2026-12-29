// What to render from each model. Defender sheets: 9 looks (base, A1-A4, B1-B4) by 3 turns by 2 poses.
const YAWS = [0.35, 1.25, 2.5];
const LOOKS = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [0, 2], [0, 3], [0, 4]];
const defender = (o = {}) => ({
  w: 160, span: 3.2, cy: 0.78, cols: 6, ...o,
  jobs: LOOKS.flatMap(([uA, uB]) => YAWS.flatMap((uYaw) => [0, 1].map((uAtk) => ({ u: { uA, uB, uYaw, uAtk } })))),
  preview: [...LOOKS.map(([uA, uB]) => ({ u: { uA, uB, uYaw: 0.35 } })), { u: { uYaw: 1.25, uAtk: 1 } }, { u: { uYaw: 2.5 } }, { u: { uA: 4, uYaw: 1.25, uAtk: 1 } }], previewCols: 6,
});
// Airships: 5 turns (towards the camera to away from it) by 4 damage stages.
const boss = (uVar, w, span) => ({ glsl: 'boss', w, span, cy: 0.85, cols: 5, ink: 2.4, inner: 1, jobs: [0, 1, 2, 3].flatMap((uA) => [0, 0.785, 1.57, 2.356, 3.1416].map((uYaw) => ({ u: { uVar, uA, uYaw } }))) });
const kinds = (n, o) => ({ ...o, jobs: [...Array(n).keys()].map((uVar) => ({ u: { uVar } })) });
export const MODELS = {
  marrow: boss(0, 200, 3.1), melon: boss(1, 240, 3.1), aubergine: boss(2, 224, 3.1), moon: boss(3, 336, 3.1),
  prop: kinds(27, { split: true, w: 176, span: 2.9, cy: 0.8, cols: 7, ink: 2.2 }),
  shot: kinds(23, { w: 64, span: 3.1, cy: 0, pitch: 1.15, cols: 6, ink: 2, inner: 0.6 }),
  icon: kinds(7, { w: 128, span: 2.4, cy: 0, pitch: 0.12, cols: 4, ink: 3.2 }),
  hedgehog: defender({ span: 3.4, cy: 0.86 }),
  cactus: defender({ span: 2.9, cy: 0.88 }),
  chestnut: defender({ span: 3.3, cy: 0.84 }),
  snowdrop: defender({ span: 2.9, cy: 1 }),
  mantis: defender({ span: 3.4, cy: 0.8 }),
  mole: defender({ span: 3.2, cy: 0.72 }),
  squirrel: defender({ span: 3, cy: 0.92 }),
  toadstool: defender({ span: 3.2, cy: 0.92 }),
  pufferfish: defender({ span: 3.2, cy: 0.72 }),
  beehive: defender({ span: 3.2, cy: 0.82 }),
  dandelion: defender({ span: 3.3, cy: 1.02 }),
  beetle: defender({ span: 3.5, cy: 0.72 }),
  // One big hedgehog for the title screen, and the app icon.
  hero: { glsl: 'hedgehog', w: 560, ss: 2, span: 2.75, cy: 0.86, cols: 1, ink: 5, inner: 1.6, jobs: [{ u: { uYaw: 0.3, uA: 0, uAtk: 1 } }] },
  balloon: { w: 112, h: 128, span: 2.3, cy: 1.02, pitch: 0.25, ink: 2.3, cols: 5, jobs: [...Array(13).keys(), 12, 12].map((uVar, i) => ({ u: { uVar, uYaw: 0.25, uA: i > 12 ? i - 12 : 0 } })) },
};
