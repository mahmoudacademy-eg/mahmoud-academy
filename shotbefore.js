const puppeteer = require('puppeteer-core');
const B = 'http://localhost:3000';
async function login(page, url, vals){
  await page.goto(B+url,{waitUntil:'networkidle2'});
  const ins = await page.$$('form input');
  for(let i=0;i<vals.length&&i<ins.length;i++) await ins[i].type(vals[i]);
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle2'}), page.click('form button[type=submit]')]);
}
async function shot(p, path){ await new Promise(r=>setTimeout(r,700)); await p.screenshot({ path, fullPage: true }); }
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await p.evaluateOnNewDocument(()=>{ try{ localStorage.setItem('ma-theme','dark'); }catch(e){} });
  await p.goto(B+'/',{waitUntil:'networkidle2'});
  await shot(p, '/downloads/before-home-dark.png');
  await p.evaluate(()=>localStorage.setItem('ma-theme','light')); await p.reload({waitUntil:'networkidle2'});
  await shot(p, '/downloads/before-home-light.png');
  await p.evaluate(()=>localStorage.setItem('ma-theme','dark')); await p.reload({waitUntil:'networkidle2'});
  await p.goto(B+'/store',{waitUntil:'networkidle2'});
  await shot(p, '/downloads/before-store-dark.png');
  await login(p, '/login', ['01099990001','another123']);
  await p.goto(B+'/store',{waitUntil:'networkidle2'});
  await shot(p, '/downloads/before-store-dark.png');
  await p.evaluate(()=>localStorage.setItem('ma-theme','light')); await p.reload({waitUntil:'networkidle2'});
  await shot(p, '/downloads/before-store-light.png');
  await p.evaluate(()=>localStorage.setItem('ma-theme','dark'));
  await p.goto(B+'/app',{waitUntil:'networkidle2'});
  await shot(p, '/downloads/before-app-dark.png');
  await p.evaluate(()=>localStorage.setItem('ma-theme','light')); await p.reload({waitUntil:'networkidle2'});
  await shot(p, '/downloads/before-app-light.png');
  console.log('before shots done');
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
