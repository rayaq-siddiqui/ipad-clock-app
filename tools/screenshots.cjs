'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {browser} = require('../tests/helpers.cjs');
const root = path.resolve(__dirname,'../public');
const forecast = require('../tests/forecast.cjs');
const scenes = require('../public/js/scenes.js');
const output = path.resolve(__dirname,'../docs/images');
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png'};
const server = http.createServer((req,res) => {
  const pathname = new URL(req.url,'http://localhost').pathname;
  if(pathname === '/weather.json') { res.setHeader('Content-Type','application/json'); res.end(JSON.stringify(forecast())); return; }
  const file = path.resolve(root,'.'+(pathname === '/' ? '/index.html' : pathname));
  if(!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); res.end(); return;
  }
  res.setHeader('Content-Type',types[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
// A drawn landscape stands in for a family photo.
const scene = `<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="1024" height="768" viewBox="0 0 1024 768" preserveAspectRatio="none">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b93c4"/><stop offset=".55" stop-color="#f3c9a0"/></linearGradient>
<linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9a98c"/><stop offset="1" stop-color="#2b5470"/></linearGradient></defs>
<rect width="1024" height="768" fill="url(#sky)"/><circle cx="742" cy="318" r="46" fill="#fff0cf"/>
<path d="M0 420L150 250L262 352L412 170L590 380L700 300L860 392L1024 270V520H0Z" fill="#7d8fa8"/>
<path d="M412 170L352 243L398 262L424 236L462 268L484 255Z" fill="#f4f1ec"/>
<path d="M0 470L190 372L372 452L560 392L770 462L1024 380V560H0Z" fill="#4c6b73"/>
<rect y="520" width="1024" height="248" fill="url(#lake)"/>
<path d="M0 520Q200 486 420 524T1024 506V548Q600 566 0 548Z" fill="#2f4a48"/></svg>`;

(async () => {
  let b;
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    b = await browser();
    fs.mkdirSync(output,{recursive:true});
    const easel = await b.newPage({viewport:{width:1024,height:768}});
    await easel.setContent(scene);
    const photo = {name:'landscape.jpg',mimeType:'image/jpeg',buffer:await easel.screenshot({type:'jpeg',quality:92})};
    const errors=[];
    const open = async (width,height,time) => {
      const page = await b.newPage({viewport:{width,height},deviceScaleFactor:1,timezoneId:'America/Toronto'});
      page.on('pageerror',error=>errors.push(error.message));
      await page.addInitScript(()=>{Math.random=()=>0.11;}); // The same drawn scene every time.
      await page.clock.install({time:new Date(time)});
      await page.goto('http://127.0.0.1:'+server.address().port);
      await page.waitForFunction(()=>document.getElementById('photo-count').textContent==='0 of 99 photos');
      await page.locator('#open-weather').waitFor();
      return page;
    };
    const save = (page,name) => page.screenshot({path:path.join(output,name+'.png')});
    const addPhoto = async page => {
      await page.locator('#open-settings').click();
      await page.setInputFiles('#photo-input',photo);
      await page.waitForFunction(()=>document.getElementById('photo-count').textContent==='1 of 99 photos');
      await page.waitForFunction(()=>{const node=document.querySelector('.photo[style*="blob:"]');return node&&getComputedStyle(node).opacity==='1';});
      await page.clock.runFor(1500); // The fade has ended, so the old background goes.
      await page.locator('#settings').evaluate(node=>Promise.all(node.getAnimations().map(item=>item.finished)));
    };
    const morning = '2026-12-30T15:08:00Z', evening = '2026-12-31T03:08:00Z';
    let page = await open(1024,768,morning);
    await save(page,'drawn');
    await addPhoto(page);
    await save(page,'settings');
    await page.locator('#close-settings').click();
    await save(page,'digital');
    await page.locator('#open-weather').click();
    await save(page,'weather');
    await page.locator('#close-weather').click();
    await page.locator('#open-settings').click();
    await page.getByRole('radio',{name:'Analog'}).check();
    await page.locator('#close-settings').click();
    await save(page,'analog');
    await save(await open(1024,768,evening),'night');
    page = await open(768,1024,morning);
    await addPhoto(page);
    await page.locator('#close-settings').click();
    await save(page,'portrait');
    await page.locator('#open-weather').click();
    await save(page,'weather-portrait');
    const sheet = await b.newPage({viewport:{width:1200,height:900}});
    await sheet.setContent('<body style="margin:0;font-size:0">'+Array.from({length:scenes.count},(_,n)=>
      '<img width="120" height="90" src="data:image/svg+xml,'+encodeURIComponent(scenes.svg(n)).replace(/'/g,'%27')+'">').join(''));
    await save(sheet,'scenes');
    if(errors.length) throw Error(errors.join('\n'));
    console.log('Rendered nine views in docs/images/.');
  } finally {
    if(b) await b.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
