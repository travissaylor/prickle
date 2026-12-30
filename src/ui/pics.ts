import type { BoonId, TwistId } from '../sim/trail.ts';
import { cellUrl, defenderCell, type Art, type SheetName } from '../render/art.ts';

const TWIST: Record<TwistId, [SheetName, number]> = {
  nuts: ['balloon', 8], moss: ['balloon', 9], cold: ['balloon', 10], pods: ['balloon', 11], fair: ['balloon', 0], sprout: ['prop', 13], plot: ['prop', 26], gale: ['dandelion', 0],
  mist: ['hedgehog', defenderCell([0, 2], 0, false)], young: ['prop', 16], away: ['prop', 21], lean: ['icon', 0], parade: ['marrow', 1], thin: ['icon', 1],
};
const BOON: Record<BoonId, [SheetName, number]> = { pockets: ['squirrel', 0], rind: ['prop', 20], haggle: ['icon', 0], compost: ['prop', 13], reach: ['mantis', 0], brisk: ['toadstool', 0], points: ['hedgehog', 0], dew: ['prop', 15] };
export const twistPic = (art: Art, id: TwistId): string => cellUrl(art, ...TWIST[id]);
export const boonPic = (art: Art, id: BoonId): string => cellUrl(art, ...BOON[id]);
