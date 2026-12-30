const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const acorn = require('acorn');
test('all shipped JavaScript parses as ES5 and static payload stays small', () => {
  const root = path.join(__dirname,'../public');
  let bytes = 0;
  function walk(dir) {
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})) {
      const file = path.join(dir,entry.name);
      if(entry.isDirectory()) walk(file);
      else {
        const content = fs.readFileSync(file,'utf8'); bytes += Buffer.byteLength(content);
        if(file.endsWith('.js')) acorn.parse(content,{ecmaVersion:5});
      }
    }
  }
  walk(root);
  assert.ok(bytes < 100*1024, `Static payload ${bytes} exceeds 100 KiB budget`);
});
