const https = require('https');
https.get("https://raw.githubusercontent.com/search?q=sou+matome+n3+kanji&type=code", (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log(data));
})
