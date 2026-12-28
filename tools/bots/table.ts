/** Measures every defender again and stores the result for the simulated players: npm run power */
import { writeFileSync } from 'node:fs';
import { table } from './power.ts';
writeFileSync('tools/bots/power.json', `${JSON.stringify(table()).replace(/\],/g, '],\n')}\n`);
