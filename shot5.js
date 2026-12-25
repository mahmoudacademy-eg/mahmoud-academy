const puppeteer = require('puppeteer-core');
const B = 'http://localhost:3000';
async function box(p){ const el = await p.$('#themeBtn'); if(!el) return 'missing'; const b = await el.boundingBox(); const vp = p.viewport(); return { x: Math.round(b.x), w: Math.round(b.width), inView: b.x >= 0 && b.x + b.width <= vp.width }; }
async function login(page, url, vals){ await page.goto(B+url,{waitUntil:'networkidle2'}); const ins = await page.$$('form input'); for(let i=0;i<vals.length&&i<ins.length;i++) await ins[i].type(vals[i]); await Promise.all([page.waitForNavigation({waitUntil:'networkidle2'}), page.click('form button[type=submit]')]); }
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await p.goto(B+'/',{waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,900));
  console.log('home dark btn', JSON.stringify(await box(p)));
  await p.screenshot({ path: '/downloads/p4-home-dark.png', fullPage: true });
  await p.screenshot({ path: '/downloads/p4-home-dark-top.png' });
  await p.click('#themeBtn'); await new Promise(r=>setTimeout(r,500));
  await p.screenshot({ path: '/downloads/p4-home-light.png', fullPage: true });
  await p.screenshot({ path: '/downloads/p4-home-light-top.png' });
  console.log('after toggle', await p.evaluate(()=>document.documentElement.getAttribute('data-theme')), 'btn', JSON.stringify(await box(p)));
  await p.evaluate(()=>localStorage.setItem('ma-theme','dark'));
  await p.goto(B+'/logout',{waitUntil:'networkidle2'});
  await login(p,'/login',['01099990001','another123']);
  await p.goto(B+'/app',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,700));
  console.log('student btn', JSON.stringify(await box(p)));
  await p.screenshot({ path: '/downloads/p4-student-dark.png' });
  console.log('errs', JSON.stringify(errs));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
