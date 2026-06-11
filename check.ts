import { KANJI_DATASET } from './src/data.ts';
const bad = KANJI_DATASET.filter(c => !c.kanji);
console.log('Bad kanjis:', bad);
const badWords = KANJI_DATASET.flatMap(c => c.words).filter(w => !w.kanji);
console.log('Bad words:', badWords);
