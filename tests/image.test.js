'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {inspect} = require('../public/js/image');

function png(w, h) {
  const b = new ArrayBuffer(24), v = new DataView(b);
  v.setUint32(0, 0x89504e47); v.setUint32(4, 0x0d0a1a0a); v.setUint32(16, w); v.setUint32(20, h);
  return b;
}
test('inspect bounds image dimensions before browser decoding', () => {
  assert.equal(inspect(png(4000, 3000)).width, 4000);
  assert.throws(() => inspect(png(8000, 6000)), /too large/);
  assert.throws(() => inspect(png(1, 14000)), /too large/);
  assert.throws(() => inspect(new ArrayBuffer(0)), /JPEG or PNG/);
  assert.throws(() => inspect(png(0, 1)), /JPEG or PNG/);
});
test('JPEG orientation is read and normalized before decoding', () => {
  for (const little of [false, true]) {
    const b = new ArrayBuffer(54), v = new DataView(b);
    v.setUint16(0, 0xffd8); v.setUint16(2, 0xffe1); v.setUint16(4, 34);
    v.setUint32(6, 0x45786966); v.setUint16(12, little ? 0x4949 : 0x4d4d);
    v.setUint16(14, 42, little); v.setUint32(16, 8, little); v.setUint16(20, 1, little);
    v.setUint16(22, 274, little); v.setUint16(24, 3, little); v.setUint32(26, 1, little);
    v.setUint16(30, 6, little);
    v.setUint16(38, 0xffc0); v.setUint16(40, 11); v.setUint8(42, 8);
    v.setUint16(43, 3000); v.setUint16(45, 4000);
    const info = inspect(b);
    assert.equal(info.orientation, 6); assert.equal(info.height, 3000);
    assert.equal(v.getUint16(30, little), 1);
  }
});
