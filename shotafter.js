const puppeteer = require('puppeteer-core');
const B = 'http://localhost:3000';
async function login(page, url, vals){
  await page.goto(B+url,{waitUntil:'networkidle2'});
  const ins = await page.$$('form input');
  for(let i=0;i<vals.length&&i<ins.length;i++) await ins[i].type(vals[i]);
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle2'}), page.click('form button[type=submit]')]);
}
async function shot(p, path, scroll){
  if (scroll) { const h = await p.evaluate(()=>document.body.scrollHeight); for (let y=0; y<h; y+=600) { await p.evaluate(yy=>window.scrollTo(0,yy), y); await new Promise(r=>setTimeout(r,80)); } await p.evaluate(()=>window.scrollTo(0,0)); }
  await new Promise(r=>setTimeout(r,800));
  await p.screenshot({ path, fullPage: true });
}
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await p.evaluateOnNewDocument(()=>{ try{ localStorage.setItem('ma-theme','dark'); }catch(e){} });
  await p.goto(B+'/',{waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,1200));
  await p.screenshot({ path: '/downloads/after-home-top-dark.png' });
  await shot(p, '/downloads/after-home-dark.png', true);
  await p.evaluate(()=>localStorage.setItem('ma-theme','light')); await p.reload({waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,900));
  await p.screenshot({ path: '/downloads/after-home-top-light.png' });
  await shot(p, '/downloads/after-home-light.png', true);
  await p.evaluate(()=>localStorage.setItem('ma-theme','dark')); await p.reload({waitUntil:'networkidle2'});
  await login(p, '/login', ['01099990001','another123']);
  await p.goto(B+'/store',{waitUntil:'networkidle2'});
  await shot(p, '/downloads/after-store-dark.png', true);
  await p.evaluate(()=>localStorage.setItem('ma-theme','light')); await p.reload({waitUntil:'networkidle2'});
  await shot(p, '/downloads/after-store-light.png', true);
  await p.evaluate(()=>localStorage.setItem('ma-theme','dark'));
  await p.goto(B+'/app',{waitUntil:'networkidle2'});
  await shot(p, '/downloads/after-app-dark.png', true);
  await p.evaluate(()=>localStorage.setItem('ma-theme','light')); await p.reload({waitUntil:'networkidle2'});
  await shot(p, '/downloads/after-app-light.png', true);
  console.log(JSON.stringify({errs}));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
