import { KANJI_DATASET } from './src/data.ts';
import fs from 'fs';
import kanjiDict from 'kanji';

const n3Kanjis = KANJI_DATASET.map(c => c.kanji);

const cMap = {};
for (const k of n3Kanjis) {
  try {
    const tree = kanjiDict.kanjiTree(k);
    let comps = [];
    const extract = (node) => {
      if (node.element && node.element !== k) comps.push(node.element);
      if (node.g) node.g.forEach(extract);
    };
    if (tree) {
        extract(tree);
    }
    cMap[k] = comps;
  } catch(e) {
    cMap[k] = [];
  }
}

// compute similar
const sim = {};
for (const k1 of n3Kanjis) {
  const sims = [];
  for (const k2 of n3Kanjis) {
    if (k1 === k2) continue;
    const comps1 = cMap[k1];
    const comps2 = cMap[k2];
    let shared = comps1.filter(c => comps2.includes(c) && !['一', '丨', '丶', '丿', '乙', '亅', '二', '亠', '人', '儿', '入', '八', '冂', '冖', '冫', '几', '凵', '刀', '力', '勹', '匕', '匚', '匸', '十', '卜', '卩', '厂', '厶', '又', '口', '囗', '土', '士', '夂', '夊', '夕', '大', '女', '子', '宀', '寸', '小', '尢', '尸', '屮', '山', '巛', '工', '己', '巾', '干', '幺', '广', '廴', '廾', '弋', '弓', '彐', '彡', '彳'].includes(c)); // filter basic radicals that are too common? Maybe filter if length < 1?
    
    // Also kanji themselves could be components!
    if (comps1.includes(k2) || comps2.includes(k1)) { // k1 is a part of k2 or vice versa
       if (!sims.includes(k2)) sims.push(k2);
    } else if (shared.length > 0) {
       // if they share a higher-level component (length of component itself)
       if (!sims.includes(k2)) sims.push(k2);
    }
  }
  sim[k1] = sims;
}

fs.writeFileSync('src/sim.json', JSON.stringify(sim, null, 2));
console.log('done')
