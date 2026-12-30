const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const acorn = require('acorn');
test('all shipped JavaScript parses as ES5 and static payload stays small', () => {
  const root = path.join(__dirname,'../public');
  let bytes = 0;
  function walk(dir) {
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})) {
      const file = path.join(dir,entry.name);
      if(entry.isDirectory()) walk(file);
      else {
        const content = fs.readFileSync(file); bytes += content.length;
        if(file.endsWith('.js')) acorn.parse(content.toString('utf8'),{ecmaVersion:5});
      }
    }
  }
  walk(root);
  assert.ok(bytes < 100*1024, `Static payload ${bytes} exceeds 100 KiB budget`);
});

test('offline manifest lists every shipped file and changes with their contents', () => {
  const root = path.join(__dirname,'../public');
  const built = execFileSync('python3',['-c','import sys; sys.path.insert(0,"tools"); import offline; print(offline.build(),end="")'],
    {cwd:path.join(__dirname,'..'),encoding:'utf8',env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}});
  assert.equal(fs.readFileSync(path.join(root,'offline.appcache'),'utf8'),built,'run: npm run offline');
  assert.match(fs.readFileSync(path.join(root,'index.html'),'utf8'),/<html[^>]* manifest="offline.appcache"/);
});
