import fs from 'fs';
const sim = JSON.parse(fs.readFileSync('src/sim.json', 'utf8'));

fs.writeFileSync('src/simData.ts', `export const SIMILAR_KANJI_MAP: Record<string, string[]> = ${JSON.stringify(sim, null, 2)};\n`);
console.log('done');
