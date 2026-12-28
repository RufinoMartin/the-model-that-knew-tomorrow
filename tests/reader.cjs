const fs=require('node:fs'),assert=require('node:assert/strict');
assert.ok(fs.existsSync('index.html'),'Missing standalone reader');
const page=fs.readFileSync('index.html','utf8');
assert(page.includes('The Model That Knew Tomorrow'));
assert(!page.match(/<(?:script|img|iframe|source)[^>]*\bsrc\s*=|<link[^>]+https:|@@[A-Z]+@@/i));
assert.equal((page.match(/data:font\/woff2/g)||[]).length,3);
assert.equal((page.match(/SIL OPEN FONT LICENSE Version 1.1/g)||[]).length,3);
const sources=require('../data/sources.json');
for(const d of ['actions','panel','context','world','sources']) assert.deepEqual(JSON.parse(page.split(`id="${d}-data">`)[1].split('</script>')[0]),require(`../data/${d}.json`));
const {rows,countries}=require('../data/panel.json');
for(const r of rows)assert.equal(sources[r.src].date,r.date);
for(const a of require('../data/actions.json')){
 assert(a.cut<a.reported&&(sources[a.src].reported===a.reported||sources[a.src].url.includes(a.reported.replaceAll('-',''))));
 assert(rows.some(r=>r.fy===a.fy&&r.iso===a.iso));
}
assert.equal(new Set(rows.map(r=>r.src)).size,36);
assert(Object.values(sources).every(s=>s.url.startsWith('https://')));
console.log('PASS offline assets, font notices, action keys and all embedded datasets');