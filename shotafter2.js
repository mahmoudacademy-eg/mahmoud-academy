const puppeteer = require('puppeteer-core');
const B = 'http://localhost:3000';
const AP = 'p-9u8ejssafw9n';
async function login(page, url, vals){
  await page.goto(B+url,{waitUntil:'networkidle2'});
  const ins = await page.$$('form input');
  for(let i=0;i<vals.length&&i<ins.length;i++) await ins[i].type(vals[i]);
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle2'}), page.click('form button[type=submit]')]);
}
async function setTheme(p, t){ await p.evaluate((tt)=>localStorage.setItem('ma-theme',tt), t); }
async function shot(p, path){
  const h = await p.evaluate(()=>document.body.scrollHeight);
  for (let y=0; y<h; y+=600) { await p.evaluate(yy=>window.scrollTo(0,yy), y); await new Promise(r=>setTimeout(r,80)); }
  await p.evaluate(()=>window.scrollTo(0,0));
  await new Promise(r=>setTimeout(r,800));
  await p.screenshot({ path, fullPage: true });
}
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });

  // HOME dark / light
  await p.goto(B+'/',{waitUntil:'networkidle2'});
  await setTheme(p,'dark'); await p.reload({waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,1000));
  await p.screenshot({ path: '/downloads/after-home-top-dark.png' });
  await shot(p, '/downloads/after-home-dark.png');
  await setTheme(p,'light'); await p.reload({waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,1000));
  await p.screenshot({ path: '/downloads/after-home-top-light.png' });
  await shot(p, '/downloads/after-home-light.png');

  // STUDENT
  await setTheme(p,'dark');
  await login(p, '/login', ['01099990001','another123']);
  await p.goto(B+'/store',{waitUntil:'networkidle2'});
  await shot(p, '/downloads/after-store-dark.png');
  await setTheme(p,'light'); await p.reload({waitUntil:'networkidle2'});
  await shot(p, '/downloads/after-store-light.png');
  await setTheme(p,'dark'); await p.reload({waitUntil:'networkidle2'});
  await p.goto(B+'/app',{waitUntil:'networkidle2'});
  await shot(p, '/downloads/after-app-dark.png');
  await setTheme(p,'light'); await p.reload({waitUntil:'networkidle2'});
  await shot(p, '/downloads/after-app-light.png');

  // OWNER panel
  await setTheme(p,'dark');
  await p.goto(B+'/logout',{waitUntil:'networkidle2'});
  await login(p, '/'+AP+'/login', ['own@test.com','OwnerPass123']);
  await p.goto(B+'/'+AP+'/passcode',{waitUntil:'networkidle2'});
  const q = await p.$('form input'); if(q){ await q.type('Secret99'); await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}), p.click('form button[type=submit]')]); }
  await p.goto(B+'/'+AP,{waitUntil:'networkidle2'});
  await shot(p, '/downloads/after-admin-dark.png');
  await p.goto(B+'/'+AP+'/orders',{waitUntil:'networkidle2'});
  await shot(p, '/downloads/after-admin-orders-dark.png');
  await p.goto(B+'/'+AP+'/products',{waitUntil:'networkidle2'});
  await shot(p, '/downloads/after-admin-products-dark.png');
  await setTheme(p,'light');
  await p.goto(B+'/'+AP+'/orders',{waitUntil:'networkidle2'});
  await shot(p, '/downloads/after-admin-orders-light.png');
  console.log(JSON.stringify({errs}));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
