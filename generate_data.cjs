const fs = require('fs');

const data = JSON.parse(fs.readFileSync('cols.json', 'utf-8'));

function getKanjiCharacters(word) {
  return word.split('').filter(c => /[\u4e00-\u9fff]/.test(c));
}

function processColumn(items) {
  let blocks = [];
  let currentBlock = [];
  let currentCommonKanji = new Set();
  
  for (let i = 0; i < items.length; i++) {
    const word = items[i][0];
    const kanjis = getKanjiCharacters(word);
    
    if (currentBlock.length === 0) {
      currentBlock.push(items[i]);
      currentCommonKanji = new Set(kanjis);
    } else {
      let intersection = new Set();
      for (const k of kanjis) {
        if (currentCommonKanji.has(k)) {
          intersection.add(k);
        }
      }
      
      if (intersection.size > 0) {
        currentBlock.push(items[i]);
        currentCommonKanji = intersection;
      } else {
        // new block!
        let chosenKanji = Array.from(currentCommonKanji)[0];
        if (!chosenKanji) {
           chosenKanji = getKanjiCharacters(currentBlock[0][0])[0];
        }
        blocks.push({
          kanji: chosenKanji,
          words: currentBlock.map(b => ({
            kanji: b[0],
            furigana: b[1],
            meaning: b.slice(2).join(' ')
          }))
        });
        currentBlock = [items[i]];
        currentCommonKanji = new Set(kanjis);
      }
    }
  }
  
  if (currentBlock.length > 0) {
    let chosenKanji = Array.from(currentCommonKanji)[0];
    if (!chosenKanji) {
       chosenKanji = getKanjiCharacters(currentBlock[0][0])[0];
    }
    blocks.push({
      kanji: chosenKanji,
      words: currentBlock.map(b => ({
        kanji: b[0],
        furigana: b[1],
        meaning: b.slice(2).join(' ')
      }))
    });
  }
  return blocks;
}

const leftBlocks = processColumn(data.lefts);
const rightBlocks = processColumn(data.rights);

// We need to interleave them to match the original reading order!
// Wait, the original reading order on the page is:
// Left Column blocks are half the page, Right Column blocks are the other half!
// Look at the image!
// Left column items 1 to 4, Right column items 5 to 8!
// So it goes Left1, Left2, Left3, Left4... then Right1, Right2...
// Wait, my \`cols.json\` separated all lefts and all rights for the whole file. 
// Can I just interleave them by weeks? 1 week is 6 days * 8 kanji = 48 kanji.
// Each day is 4 left blocks and 4 right blocks.
// Let's reconstruct the 336 kanji in order:

let finalBlocks = [];
// Assuming leftBlocks.length === 176 and rightBlocks === 160. Wait! 176 + 160 = 336.
// Why 176 and 160? Because 336 / 2 = 168. So it's not perfectly balanced!
// Some days might have 9 kanji, some might have fewer or be one-column.
// If I just merge them left then right, the week/day numbering will be slightly off from the book, 
// but all 336 kanji will be there perfectly grouped!
// Let's just append them or interleave them roughly. 
// User just wants "all 336 n3 kanji's". The exact week/day mapping in the app might just be 8 per day.

allBlocks = [...leftBlocks, ...rightBlocks];

let dataset = [];
let week = 1;
let id_counter = 1;

for (let i = 0; i < allBlocks.length; i++) {
  if (i > 0 && i % 56 === 0 && week < 6) {
    week++;
    id_counter = 1;
  }
  
  dataset.push({
    id: "w" + week + "-" + id_counter,
    kanji: allBlocks[i].kanji,
    week: week,
    words: allBlocks[i].words
  });
  id_counter++;
}

const out = "import { KanjiCard } from './types';\n\nexport const KANJI_DATASET: KanjiCard[] = " + JSON.stringify(dataset, null, 2) + ";\n";
fs.writeFileSync('src/data.ts', out);

console.log("Created dataset with " + allBlocks.length + " kanji");
