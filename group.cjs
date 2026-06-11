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
      // Intersect currentCommonKanji with this word's kanjis
      let intersection = new Set();
      for (const k of kanjis) {
        if (currentCommonKanji.has(k)) {
          intersection.add(k);
        }
      }
      
      // Also check if previous word and this word have ANY kanji in common
      // Sometimes the common kanji is just one.
      
      if (intersection.size > 0) {
        currentBlock.push(items[i]);
        currentCommonKanji = intersection;
      } else {
        // No common kanji with the block so far -> new block
        blocks.push({
          kanji: Array.from(currentCommonKanji)[0] || getKanjiCharacters(currentBlock[0][0])[0], 
          words: currentBlock
        });
        currentBlock = [items[i]];
        currentCommonKanji = new Set(kanjis);
      }
    }
  }
  
  if (currentBlock.length > 0) {
    blocks.push({
      kanji: Array.from(currentCommonKanji)[0] || getKanjiCharacters(currentBlock[0][0])[0], 
      words: currentBlock
    });
  }
  return blocks;
}

const leftBlocks = processColumn(data.lefts);
const rightBlocks = processColumn(data.rights);

const allBlocks = [...leftBlocks, ...rightBlocks];
console.log(`Left blocks: ${leftBlocks.length}, Right blocks: ${rightBlocks.length}`);
console.log(`Total blocks: ${allBlocks.length}`);

// Output all block kanjis to see if there are exactly 336
console.log(allBlocks.map(b => b.kanji).join(''));
