import { KANJI_DATASET } from './src/data.ts';
let singleCount = 0;
let multiCount = 0;
let singles = [];
for (const k of KANJI_DATASET) {
  if (k.words.length === 1) {
    singleCount++;
    singles.push(k.kanji);
  } else {
    multiCount++;
  }
}
console.log('Singles:', singleCount, 'Multi:', multiCount);
console.log('Sample singles:', singles.slice(0, 30).join(' '));
