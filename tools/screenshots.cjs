'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {browser} = require('../tests/helpers.cjs');
const root = path.resolve(__dirname,'../public');
const output = path.resolve(__dirname,'../docs/images');
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png'};
const server = http.createServer((req,res) => {
  const pathname = new URL(req.url,'http://localhost').pathname;
  const file = path.resolve(root,'.'+(pathname === '/' ? '/index.html' : pathname));
  if(!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); res.end(); return;
  }
  res.setHeader('Content-Type',types[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
(async () => {
  let b;
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    b = await browser();
    const page = await b.newPage({viewport:{width:1024,height:768},deviceScaleFactor:1,timezoneId:'America/Toronto'});
    const errors=[]; page.on('pageerror',error=>errors.push(error.message));
    await page.clock.install({time:new Date('2026-12-30T15:08:00Z')});
    await page.goto('http://127.0.0.1:'+server.address().port);
    await page.waitForFunction(()=>document.getElementById('photo-count').textContent==='0 of 99 photos');
    fs.mkdirSync(output,{recursive:true});
    await page.screenshot({path:path.join(output,'digital.png')});
    await page.locator('#open-settings').click();
    await page.locator('#settings').evaluate(node=>Promise.all(node.getAnimations().map(item=>item.finished)));
    await page.screenshot({path:path.join(output,'settings.png')});
    await page.getByRole('radio',{name:'Analog'}).check();
    await page.locator('#close-settings').click();
    await page.screenshot({path:path.join(output,'analog.png')});
    if(errors.length) throw Error(errors.join('\n'));
    console.log('Rendered digital, analog, and settings at 1024 × 768 in docs/images/.');
  } finally {
    if(b) await b.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
