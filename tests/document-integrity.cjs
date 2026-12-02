// node tests/document-integrity.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const h=fs.readFileSync('index.html','utf8');
const scripts=[...h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
assert(scripts.length===2,'Expected JSON data and one executable script');
assert((h.match(/<\/html>/g)||[]).length===1,'Single HTML document');
assert(h.trim().endsWith('</html>'),'No leaked source after HTML');
assert(h.split('function uiChrome(){').length===2,'Single UI implementation');
JSON.parse(scripts[0][1]);new Function(scripts[1][1]);
console.log('HTML integrity and entire JavaScript syntax passed');
