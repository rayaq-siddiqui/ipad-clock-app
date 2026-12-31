const {test} = require('node:test');
const assert = require('node:assert/strict');
const scenes = require('../public/js/scenes.js');
function light(hex) {
  const [r,g,b] = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(v => v <= .03928 ? v/12.92 : ((v+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
test('there are 100 different scenes and each number always draws the same one', () => {
  const all = Array.from({length:scenes.count},(_,n) => scenes.svg(n));
  assert.equal(all.length,100); assert.equal(new Set(all).size,100);
  assert.equal(scenes.svg(42),all[42]);
  for(const svg of all) assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
});
test('white digits keep at least 3:1 contrast on every scene colour behind them', () => {
  for(const [sky,,far,near,ground] of scenes.palettes) for(const colour of [sky,far,near,ground])
    assert.ok(1.05/(light(colour)+.05) >= 3,colour);
});
