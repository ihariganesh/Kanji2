const fs = require('fs');

const text = fs.readFileSync('parse_kanji.cjs', 'utf-8');
const linesText = text.split('const text = `')[1].split('`;')[0];
const lines = linesText.trim().split('\n');

function isJapanese(str) {
  return /[\u3000-\u303f\u3040-\u309f\u30a0-\u30ff\uff00-\uff9f\u4e00-\u9faf\u3400-\u4dbf]/.test(str);
}

const leftItems = [];
const rightItems = [];

for (let line of lines) {
  line = line.trim();
  if (!line) continue;
  
  const tokens = line.split(" ");
  let leftTokens = [];
  let rightTokens = [];
  
  let inRight = false;
  
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (i > 0 && isJapanese(t) && !isJapanese(tokens[i-1])) {
       // Transition from English to Japanese!
       // But wait, what if the meaning had parentheses with Japanese? e.g. "this ○○"
       if (t.includes('(') || tokens[i-1].includes('(')) {
           // might be false positive, keep checking
       } else {
           inRight = true;
       }
    }
    if (inRight) {
      rightTokens.push(t);
    } else {
      leftTokens.push(t);
    }
  }
  
  if (leftTokens.length) leftItems.push(leftTokens);
  if (rightTokens.length) rightItems.push(rightTokens);
}

fs.writeFileSync('cols.json', JSON.stringify({lefts: leftItems, rights: rightItems}, null, 2));
console.log(`Parsed ${leftItems.length} left items and ${rightItems.length} right items.`);
