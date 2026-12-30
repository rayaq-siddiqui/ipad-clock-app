const {test} = require('node:test');
const assert = require('node:assert/strict');
const {browser} = require('./helpers.cjs');
const fs = require('node:fs');
const path = require('node:path');

test('photo database preserves atomic writes, enforces caps, and removes copies', async () => {
  const b = await browser();
  try {
    const p = await b.newPage();
    await p.route('http://still.test/**', route => route.fulfill({contentType:'text/html',body:'<!doctype html><title>Storage test</title>'}));
    await p.goto('http://still.test/');
    await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'../public/js/storage.js'),'utf8')});
    const result = await p.evaluate(async () => {
      const db = await new Promise((resolve,reject) => {
        const instance = StillStorage(error => error ? reject(error) : resolve(instance));
      });
      const call = (name,...args) => new Promise((resolve,reject) => db[name](...args,(error,value) => error ? reject(error) : resolve(value)));
      const id = await call('add',{name:'first',data:new Uint8Array([255,216,7]).buffer});
      const saved = Array.from(new Uint8Array(await call('get',id)));
      const counted = (await call('list'))[0].bytes;
      await call('remove',id);
      const removed = await call('get',id);
      for(let i=0;i<99;i++) await call('add',{name:'photo '+i,data:new ArrayBuffer(4)});
      let cap = false;
      try { await call('add',{name:'overflow',data:new ArrayBuffer(4)}); } catch(e) { cap = /99/.test(e.message); }
      const count = (await call('list')).length;
      await call('clear');
      let budget = false;
      try { await call('add',{name:'too big',data:new ArrayBuffer(33*1024*1024)}); } catch(e) { budget = /budget/.test(e.message); }
      const empty = (await call('list')).length;
      const originalAdd=IDBObjectStore.prototype.add;
      let callbacks=0;
      IDBObjectStore.prototype.add=function(...args) {
        if(this.name==='images') throw new DOMException('Write failed','DataCloneError');
        return originalAdd.apply(this,args);
      };
      await new Promise(resolve=>db.add({name:'partial',data:new ArrayBuffer(4)},error=>{callbacks++;resolve(error);}));
      IDBObjectStore.prototype.add=originalAdd;
      const atomic=(await call('list')).length===0;
      return {saved,counted,removed,cap,count,budget,empty,atomic,callbacks};
    });
    assert.deepEqual(result,{saved:[255,216,7],counted:3,removed:null,cap:true,count:99,budget:true,empty:0,atomic:true,callbacks:1});
  } finally { await b.close(); }
});
