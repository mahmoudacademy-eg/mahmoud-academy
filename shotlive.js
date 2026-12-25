const puppeteer = require('puppeteer-core');
const B = 'https://mahmoud-academy.onrender.com';
async function shot(p, path){
  const h = await p.evaluate(()=>document.body.scrollHeight);
  for (let y=0; y<h; y+=700) { await p.evaluate(yy=>window.scrollTo(0,yy), y); await new Promise(r=>setTimeout(r,90)); }
  await p.evaluate(()=>window.scrollTo(0,0));
  await new Promise(r=>setTimeout(r,900));
  await p.screenshot({ path, fullPage:true });
}
(async () => {
  const b = await puppeteer.launch({ executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
  await p.goto(B+'/',{waitUntil:'networkidle2',timeout:90000});
  await p.evaluate(()=>localStorage.setItem('ma-theme','dark'));
  await p.reload({waitUntil:'networkidle2',timeout:90000});
  await new Promise(r=>setTimeout(r,1200));
  await p.screenshot({path:'/downloads/live-home-top-dark.png'});
  await shot(p,'/downloads/live-home-dark.png');
  await p.evaluate(()=>localStorage.setItem('ma-theme','light'));
  await p.reload({waitUntil:'networkidle2',timeout:90000});
  await new Promise(r=>setTimeout(r,1200));
  await p.screenshot({path:'/downloads/live-home-top-light.png'});
  await shot(p,'/downloads/live-home-light.png');
  await p.evaluate(()=>localStorage.setItem('ma-theme','dark'));
  await p.goto(B+'/store',{waitUntil:'networkidle2',timeout:90000});
  await shot(p,'/downloads/live-store-dark.png');
  await p.evaluate(()=>localStorage.setItem('ma-theme','light'));
  await p.reload({waitUntil:'networkidle2',timeout:90000});
  await shot(p,'/downloads/live-store-light.png');
  console.log(JSON.stringify({errs, url:p.url()}));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
