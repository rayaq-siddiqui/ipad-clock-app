'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {browser} = require('./helpers.cjs');
const publicDir = path.join(__dirname,'../public');

async function fixture(options = {}) {
  const b = await browser();
  const context = await b.newContext({viewport:{width:1024,height:768},timezoneId:'America/Toronto'});
  const page = await context.newPage(), errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if(url.pathname === '/weather.json') {
      const answer = options.weather ? options.weather() : null;
      return answer === null ? route.abort() : route.fulfill({contentType:'application/json',body:JSON.stringify(answer)});
    }
    requests.push(url.href);
    if(url.hostname !== 'still.test') throw Error('Unexpected network request '+url.href);
    const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
    const mime = pathname.endsWith('.js') ? 'text/javascript' : pathname.endsWith('.css') ? 'text/css' : pathname.endsWith('.svg') ? 'image/svg+xml' : pathname.endsWith('.png') ? 'image/png' : 'text/html';
    route.fulfill({contentType:mime,body:fs.readFileSync(path.join(publicDir,pathname))});
  });
  if(options.init) await page.addInitScript(options.init);
  await page.clock.install({time:new Date(options.time || '2026-06-15T14:59:30Z')});
  await page.goto('http://still.test/');
  return {b,page,errors,requests};
}
async function photo(page, color, name) {
  const data = await page.evaluate(color => {
    const c = document.createElement('canvas'); c.width=1600; c.height=1200;
    const ctx=c.getContext('2d'); ctx.fillStyle=color; ctx.fillRect(0,0,1600,1200);
    return c.toDataURL('image/png').split(',')[1];
  },color);
  return {name,mimeType:'image/png',buffer:Buffer.from(data,'base64')};
}
async function openSettings(page) { await page.getByRole('button',{name:'Settings',exact:false}).click(); }
async function imported(page, count) {
  await page.waitForFunction(count => document.getElementById('photo-count').textContent === count+' of 99 photos',count);
}
async function savedImages(page) {
  return page.evaluate(() => new Promise((resolve,reject) => {
    const req=indexedDB.open('still.photos',1);
    req.onsuccess=() => {
      const db=req.result, rows=[], tx=db.transaction('images'), cursor=tx.objectStore('images').openCursor();
      cursor.onsuccess=() => { const row=cursor.result; if(row){rows.push(Array.from(new Uint8Array(row.value)));row.continue();} };
      tx.oncomplete=() => {db.close();resolve(rows);}; tx.onabort=() => reject(tx.error);
    };
  }));
}

test('picker imports resized photos, rotates without network, persists, and removes copies', async () => {
  const {b,page,errors,requests}=await fixture();
  try {
    await openSettings(page); await imported(page,0);
    const red=await photo(page,'#c06040','red.png'), blue=await photo(page,'#406080','blue.png');
    await page.setInputFiles('#photo-input',[red,blue]);
    await imported(page,2);
    await page.waitForFunction(() => document.querySelector('.photo[style*="blob:"]'));
    await page.clock.runFor(1500);
    const rows=await savedImages(page);
    assert.equal(rows.length,2);
    const dimensions=await page.evaluate(bytes => new Promise(resolve => {
      const img=new Image();img.onload=()=>resolve([img.naturalWidth,img.naturalHeight]);
      img.src=URL.createObjectURL(new Blob([new Uint8Array(bytes)]));
    }),rows[0]);
    assert.deepEqual(dimensions,[1024,768]);
   
    await page.getByRole('button',{name:'Close settings'}).click();
    const before=await page.locator('.photo').evaluateAll(nodes=>nodes.map(n=>n.style.backgroundImage));
    const requestCount=requests.length;
    await page.clock.runFor(10*60000+100);
    await page.waitForFunction(() => document.querySelector('.drawn[style*="data:image"][style*="opacity: 1"]'));
    const after=await page.locator('.photo').evaluateAll(nodes=>nodes.map(n=>n.style.backgroundImage));
    assert.notDeepEqual(before,after);
    assert.equal(requests.length,requestCount,'slideshow must not make network requests');
    assert.equal(await page.locator('#digits').textContent(),'11:09');
    await page.clock.runFor(1500);
    assert.equal(await page.locator('.photo').evaluateAll(nodes=>nodes.filter(n=>n.style.backgroundImage).length),1,'old image released after fade');
    await openSettings(page); await page.getByRole('radio',{name:'Analog'}).check();
    await page.reload(); await imported(page,2);
    assert.equal(await page.locator('#analog').isVisible(),true,'the chosen face is remembered');
    await openSettings(page);
    page.once('dialog',dialog=>dialog.dismiss());
    await page.getByRole('button',{name:'Remove all photos'}).click(); await imported(page,2);
    page.once('dialog',dialog=>dialog.accept());
    await page.getByRole('button',{name:'Remove all photos'}).click(); await imported(page,0);
    assert.equal((await savedImages(page)).length,0);
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
});

test('the slideshow frees each photo it is finished with',async()=>{
  const {b,page,errors}=await fixture({init:()=>{
    window.liveUrls=new Set(); const make=URL.createObjectURL, free=URL.revokeObjectURL;
    URL.createObjectURL=blob=>{const url=make.call(URL,blob);window.liveUrls.add(url);return url;};
    URL.revokeObjectURL=url=>{window.liveUrls.delete(url);free.call(URL,url);};
  }});
  try {
    await openSettings(page); await imported(page,0);
    await page.setInputFiles('#photo-input',[await photo(page,'#305050','one.png'),await photo(page,'#505030','two.png'),await photo(page,'#503050','three.png')]);
    await imported(page,3);
    const shown=()=>page.locator('.photo').evaluateAll(nodes=>nodes.map(n=>n.style.backgroundImage).join(''));
    await page.waitForFunction(()=>document.querySelectorAll('.photo[style*="blob:"]').length===1);
    await page.clock.runFor(1500);
    for(let i=0;i<7;i++) {
      const before=await shown();
      await page.clock.runFor(10*60000+100);
      await page.waitForFunction(old=>Array.from(document.querySelectorAll('.photo')).map(n=>n.style.backgroundImage).join('')!==old,before);
      await page.clock.runFor(1500);
      assert.equal(await page.evaluate(()=>window.liveUrls.size),i%2,'photos and drawn scenes take turns');
    }
    page.once('dialog',dialog=>dialog.accept());
    await page.getByRole('button',{name:'Remove all photos'}).click(); await imported(page,0);
    assert.equal(await page.evaluate(()=>window.liveUrls.size),0);
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
});

test('hidden pages pause clock and slideshow; returning refreshes immediately',async()=>{
  const {b,page,errors}=await fixture();
  try {
    await openSettings(page); await imported(page,0);
    await page.setInputFiles('#photo-input',[await photo(page,'#305050','one.png'),await photo(page,'#505030','two.png')]);
    await imported(page,2);
    await page.getByRole('button',{name:'Close settings'}).click();
    await page.evaluate(()=>{
      window.testHidden=true; Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.testHidden});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const old=await page.locator('#digits').textContent();
    const images=await page.locator('.photo').evaluateAll(nodes=>nodes.map(n=>n.style.backgroundImage));
    await page.clock.runFor(2*60*60*1000);
    assert.equal(await page.locator('#digits').textContent(),old);
    assert.deepEqual(await page.locator('.photo').evaluateAll(nodes=>nodes.map(n=>n.style.backgroundImage)),images);
    await page.evaluate(()=>{window.testHidden=false;document.dispatchEvent(new Event('visibilitychange'));});
    assert.equal(await page.locator('#digits').textContent(),'12:59');
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
});

test('failed imports preserve photos and storage failure leaves a working clock',async()=>{
  const first=await fixture();
  try {
    const {page}=first; await openSettings(page); await imported(page,0);
    await page.setInputFiles('#photo-input',[await photo(page,'#506050','keep.png')]); await imported(page,1);
    await page.setInputFiles('#photo-input',[{name:'broken.png',mimeType:'image/png',buffer:Buffer.from('invalid')}]);
    await page.waitForFunction(()=>document.getElementById('photo-message').textContent.indexOf('skipped')>=0);
    await imported(page,1); assert.equal((await savedImages(page)).length,1);
    await page.setInputFiles('#photo-input',[]); await imported(page,1);
    assert.deepEqual(first.errors,[]);
  } finally {await first.b.close();}
  // Also crosses the spring clock change, at night.
  const second=await fixture({time:'2026-03-08T06:59:30Z',init:()=>{
    Object.defineProperty(window,'indexedDB',{get(){throw new Error('Storage blocked');}});
    Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage blocked');}});
  }});
  try {
    const {page}=second; await openSettings(page);
    await page.waitForFunction(()=>document.getElementById('photo-message').textContent.indexOf('clock still works')>=0);
    assert.equal(await page.locator('#photo-input').isDisabled(),true);
    await page.getByRole('radio',{name:'Analog'}).check();
    await page.getByRole('button',{name:'Close settings'}).click();
    assert.equal(await page.locator('#analog').isVisible(),true);
    await page.clock.runFor(60000);
    assert.equal(await page.locator('#analog').getAttribute('aria-label'),'3:00 AM');
    assert.deepEqual(second.errors,[]);
  } finally {await second.b.close();}
});

test('layouts fit both iPad orientations and settings contain keyboard focus',async()=>{
  const {b,page,errors}=await fixture();
  try {
    for(const size of [{width:1024,height:768},{width:768,height:1024},{width:375,height:667}]) {
      await page.setViewportSize(size);
      for(const face of ['digital','analog']) {
        await openSettings(page); await page.getByRole('radio',{name:face==='digital'?'Digital':'Analog'}).check();
        await page.getByRole('button',{name:'Close settings'}).click();
        const box=await page.locator(face==='digital'?'#digits':'#analog').boundingBox();
        assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=size.width&&box.y+box.height<=size.height);
      }
    }
    await openSettings(page); await page.locator('#clock-analog').focus(); await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'photo-input');
    await page.keyboard.press('Tab'); assert.equal(await page.evaluate(()=>document.activeElement.id),'close-settings');
    await page.keyboard.press('Shift+Tab'); assert.equal(await page.evaluate(()=>document.activeElement.id),'photo-input');
    await page.keyboard.press('Escape'); assert.equal(await page.evaluate(()=>document.activeElement.id),'open-settings');
    const outline=()=>page.locator('#open-settings').evaluate(node=>getComputedStyle(node).outlineStyle);
    assert.equal(await outline(),'solid','keyboard users still see where they are');
    await openSettings(page); await page.getByRole('button',{name:'Close settings'}).click();
    assert.equal(await outline(),'none','no box is left on the clock after a tap');
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
});

test('settings say whether the app itself is saved for use without Wi-Fi',async()=>{
  const plain=await fixture({init:()=>{Object.defineProperty(window,'applicationCache',{configurable:true,value:undefined});}});
  try {assert.match(await plain.page.locator('#offline-status').textContent(),/cannot save Still/);}
  finally {await plain.b.close();}
  // Chromium has removed this API, so this checks the messages, not iOS 9's cache itself.
  const old=await fixture({init:()=>{
    const cache=new EventTarget(); cache.status=0;
    Object.defineProperty(window,'applicationCache',{configurable:true,value:cache});
  }});
  try {
    const say=(status,name)=>old.page.evaluate(([status,name])=>{
      window.applicationCache.status=status; window.applicationCache.dispatchEvent(new Event(name));
      return document.getElementById('offline-status').textContent;
    },[status,name]);
    assert.match(await old.page.locator('#offline-status').textContent(),/Not saved/);
    assert.match(await say(3,'downloading'),/Saving/);
    assert.match(await say(1,'cached'),/opens without Wi-Fi/);
    assert.match(await say(1,'error'),/opens without Wi-Fi/);
    assert.match(await say(0,'error'),/Not saved/);
    assert.deepEqual(old.errors,[]);
  } finally {await old.b.close();}
});

test('the clock style can be chosen by touch and by keyboard and is remembered',async()=>{
  const {b,page,errors}=await fixture();
  try {
    await openSettings(page); await page.locator('.tile').nth(1).click({force:true});
    assert.equal(await page.locator('#analog').isVisible(),true);
    await page.locator('#clock-analog').focus(); await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('#digital').isVisible(),true);
    await page.keyboard.press('ArrowRight'); await page.reload();
    assert.equal(await page.locator('#analog').isVisible(),true);
    assert.equal(await page.locator('#clock-analog').isChecked(),true);
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
});

test('nights are black without photos, and photos return at seven',async()=>{
  const {b,page,errors}=await fixture({time:'2026-06-16T00:58:30Z'}); // 8:58 PM
  try {
    const loaded=()=>page.locator('.photo').evaluateAll(nodes=>nodes.filter(n=>n.style.backgroundImage).length);
    const colour=()=>page.locator('#background').evaluate(n=>getComputedStyle(n).backgroundColor+getComputedStyle(n).backgroundImage);
    await openSettings(page); await imported(page,0);
    await page.setInputFiles('#photo-input',[await photo(page,'#305050','one.png'),await photo(page,'#505030','two.png')]);
    await imported(page,2); await page.waitForFunction(()=>document.querySelector('.photo[style*="blob:"]'));
    await page.clock.runFor(60000); assert.equal(await loaded(),1,'8:59 PM');
    await page.clock.runFor(31000);
    assert.equal(await loaded(),0,'9 PM'); assert.equal(await colour(),'rgb(0, 0, 0)none');
    assert.equal(await page.locator('#digits').isVisible(),true);
    await page.setInputFiles('#photo-input',[await photo(page,'#503050','three.png')]); await imported(page,3);
    assert.match(await page.locator('#photo-message').textContent(),/7 AM to 9 PM/);
    await page.reload(); await imported(page,3);
    await page.clock.runFor(30*60000); assert.equal(await loaded(),0,'opened during the night');
    await page.clock.runFor(9.5*60*60000);
    await page.waitForFunction(()=>document.querySelector('.photo[style*="blob:"]'));
    assert.equal(await page.locator('#display').getAttribute('class'),'digital');
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
});

test('photos change every ten minutes and each appears once per round',async()=>{
  const {b,page,errors}=await fixture({init:()=>{
    window.seen=[]; const get=IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get=function(key){if(this.name==='images')window.seen.push(key);return get.call(this,key);};
  }});
  try {
    await openSettings(page); await imported(page,0);
    const files=[]; for(const c of ['#305050','#505030','#503050','#203040']) files.push(await photo(page,c,c+'.png'));
    await page.setInputFiles('#photo-input',files); await imported(page,4);
    const count=n=>page.waitForFunction(n=>window.seen.length===n&&document.querySelectorAll('.photo[style*="blob:"]').length===1,n);
    await count(1); await page.clock.runFor(1500);
    const drawn=()=>page.locator('.drawn[style*="data:image"]').count();
    for(let i=2;i<=12;i++) {
      // Ten minutes of a drawn scene, then the next photo.
      await page.clock.runFor(10*60000-3000); assert.equal(await drawn(),0);
      await page.clock.runFor(3000); assert.equal(await drawn(),1);
      await page.clock.runFor(10*60000-3000); assert.equal(await page.evaluate(()=>window.seen.length),i-1);
      await page.clock.runFor(3000); await page.waitForFunction(()=>document.querySelector('.photo[style*="blob:"][style*="opacity: 1"]'));
      await page.clock.runFor(1500); await count(i);
    }
    const seen=await page.evaluate(()=>window.seen);
    for(let i=0;i<12;i+=4) assert.equal(new Set(seen.slice(i,i+4)).size,4);
    for(let i=1;i<12;i++) assert.notEqual(seen[i],seen[i-1]);
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
});

test('the time fills the width without clipping, even with wide digits',async()=>{
  for(const time of ['2026-06-15T14:08:00Z','2026-06-15T13:08:00Z']) {
    const {b,page}=await fixture({time});
    try {
      for(const size of [{width:1024,height:768},{width:768,height:1024}]) {
        await page.setViewportSize(size);
        // The refit follows the resize event; this times out if it never happens.
        await page.waitForFunction(()=>{const w=document.getElementById('digits').getBoundingClientRect().width;return w>innerWidth*.7&&document.getElementById('digits').getBoundingClientRect().right<=innerWidth-16;});
        const long=time.includes('T14');
        for(const text of long?['12:00','10:08','20:08','00:00']:['9:08','8:00']) {
          const box=await page.evaluate(text=>{
            const [h,m]=text.split(':'); document.getElementById('hours').textContent=h; document.getElementById('minutes').textContent=m;
            const r=document.getElementById('digits').getBoundingClientRect(), l=document.getElementById('line').getBoundingClientRect();
            return {left:r.left,right:r.right,top:r.top,bottom:l.bottom};
          },text);
          assert.ok(box.left>=16&&box.right<=size.width-16&&box.top>=0&&box.bottom<=size.height,text+JSON.stringify(box));
        }
      }
    } finally {await b.close();}
  }
});

test('without photos all 100 drawn scenes appear before any repeats, and nights stay black',async()=>{
  const {b,page,errors,requests}=await fixture({time:'2026-06-15T11:00:30Z'}); // 7 AM
  try {
    await page.waitForFunction(()=>document.querySelector('.drawn[style*="data:image"]'));
    const current=()=>page.evaluate(()=>Array.from(document.querySelectorAll('.photo')).filter(n=>n.style.opacity==='1').map(n=>n.style.backgroundImage).join());
    const count=requests.length, seen=[await current()];
    while(seen.length<80) {await page.clock.runFor(10*60000);seen.push(await current());} // until 8:10 PM
    assert.equal(new Set(seen).size,80);
    await page.clock.runFor(60*60000); assert.equal(await current(),'','black after 9 PM');
    await page.clock.runFor(10*60*60000);
    for(let i=0;i<8;i++) {const next=await current();assert.ok(next&&!seen.includes(next));seen.push(next);await page.clock.runFor(10*60000);}
    assert.equal(requests.length,count); assert.deepEqual(errors,[]);
  } finally {await b.close();}
});

test('photos can be added and removed where a transaction cannot span two stores, as in Safari 9',async()=>{
  // https://bugs.webkit.org/show_bug.cgi?id=136937
  const {b,page,errors}=await fixture({init:()=>{
    const transaction=IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction=function(stores,mode){
      if(Array.isArray(stores)&&stores.length>1) throw new DOMException('An operation failed because the requested database object could not be found.','NotFoundError');
      return transaction.call(this,stores,mode);
    };
  }});
  try {
    await openSettings(page); await imported(page,0);
    await page.setInputFiles('#photo-input',[await photo(page,'#305050','one.png'),await photo(page,'#505030','two.png')]);
    await page.waitForFunction(()=>/added/.test(document.getElementById('photo-message').textContent));
    assert.equal(await page.locator('#photo-message').textContent(),'2 added.');
    await page.reload(); await imported(page,2);
    await page.waitForFunction(()=>document.querySelector('.photo[style*="blob:"]'));
    await openSettings(page); page.once('dialog',dialog=>dialog.accept());
    await page.getByRole('button',{name:'Remove all photos'}).click(); await imported(page,0);
    assert.equal((await savedImages(page)).length,0); assert.deepEqual(errors,[]);
  } finally {await b.close();}
});

const forecast = require('./forecast.cjs');
test('weather sits in the corner, refreshes, opens the forecast and leaves when it gets old',async()=>{
  let answer={now:null}, asked=0;
  const {b,page,errors}=await fixture({weather:()=>{asked++;return answer;}});
  try {
    const corner=page.locator('#open-weather');
    await page.waitForLoadState('networkidle');
    assert.equal(await corner.isVisible(),false,'nothing in the corner without weather');
    answer=forecast({temp:-7,icon:'snow'});
    await page.clock.runFor(31000); await corner.waitFor();
    assert.equal(await corner.textContent(),'\u22127°'); assert.equal(asked,2);
    answer=forecast({temp:3,icon:'cloud',sky:'<b>Overcast</b>'});
    await page.clock.runFor(29*60000); assert.equal(asked,2);
    await page.clock.runFor(61000); await page.waitForFunction(()=>document.getElementById('open-weather').textContent==='3°');
    await corner.click();
    assert.equal(await page.locator('#weather .weather-sky').textContent(),'<b>Overcast</b>');
    assert.equal(await page.locator('.weather-hour').count(),24); assert.equal(await page.locator('.weather-day').count(),7);
    assert.match(await page.locator('#weather').textContent(),/Weather data by Open-Meteo\.com/);
    assert.ok(await page.evaluate(()=>document.querySelector('.weather-now use').getBoundingClientRect().width>50),'icons are drawn');
    answer=null; // Wi-Fi is gone.
    await page.clock.runFor(125*60000);
    await page.locator('.weather-none').waitFor(); // Once the last failed request has come back.
    await page.getByRole('button',{name:'Back to clock'}).click();
    assert.equal(await corner.isVisible(),false); assert.equal(await page.locator('#digits').isVisible(),true);
    answer=forecast({temp:4,age:5*3600});
    await page.clock.runFor(31*60000); await corner.click();
    assert.match(await page.locator('#weather-updated').textContent(),/^Last updated 5 hours ago/);
    const count=asked;
    await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
    await page.clock.runFor(60*60000); assert.equal(asked,count,'no requests while hidden');
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
});

test('the weather fits beside the clock and its page fits the iPad without scrolling',async()=>{
  const {b,page}=await fixture({time:'2026-09-30T14:08:00Z',weather:()=>forecast({temp:-30})});
  try {
    await page.locator('#open-weather').waitFor();
    for(const [width,height] of [[1024,768],[768,1024],[375,667]]) for(const face of ['digital','analog']) {
      await page.setViewportSize({width,height}); await openSettings(page);
      await page.locator('#clock-'+face).check(); await page.getByRole('button',{name:'Close settings'}).click();
      const boxes=await page.evaluate(()=>['#open-weather','#open-settings','#date','#'+(document.getElementById('digital').className?'analog':'digits')].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];}));
      for(let i=0;i<2;i++) for(let j=i+1;j<4;j++) {
        const [a,c]=[boxes[i],boxes[j]];
        // The round face leaves its box's corners empty.
        if(j===3&&face==='analog') continue;
        assert.ok(a[2]<=c[0]||c[2]<=a[0]||a[3]<=c[1]||c[3]<=a[1],[width,height,face,i,j].join());
      }
      await page.locator('#open-weather').click();
      const scroll=await page.evaluate(()=>{const n=document.getElementById('weather');return [n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight];});
      assert.equal(scroll[0],0); if(width>=768) assert.equal(scroll[1],0,width+'x'+height);
      await page.keyboard.press('Escape');
    }
  } finally {await b.close();}
});

test('a reading leaves the corner two hours after it was measured, not after it arrived',async()=>{
  let answer=forecast({temp:3,age:50*60});
  const {b,page}=await fixture({weather:()=>answer});
  try {
    const corner=page.locator('#open-weather'); await corner.waitFor(); answer=null;
    await page.clock.runFor(68*60000); assert.equal(await corner.isVisible(),true);
    await page.clock.runFor(3*60000); assert.equal(await corner.isVisible(),false);
  } finally {await b.close();}
});

test('the forecast credit is a link the keyboard reaches and a double tap on the corner misses',async()=>{
  const {b,page}=await fixture({weather:()=>forecast()});
  try {
    for(const [width,height] of [[1024,768],[768,1024],[375,667]]) {
      await page.setViewportSize({width,height});
      const corner=page.locator('#open-weather'), credit=page.locator('#weather-credit');
      await corner.waitFor(); const c=await corner.boundingBox(); await corner.click();
      assert.equal(await credit.getAttribute('href'),'https://open-meteo.com/');
      const r=await credit.boundingBox();
      assert.ok(r.x+r.width<=c.x||r.y>=c.y+c.height||r.y+r.height<=c.y,width+'x'+height);
      await page.keyboard.press('Tab'); assert.equal(await page.evaluate(()=>document.activeElement.id),'weather-credit');
      await page.keyboard.press('Tab'); assert.equal(await page.evaluate(()=>document.activeElement.id),'close-weather');
      await page.keyboard.press('Escape');
    }
  } finally {await b.close();}
});
