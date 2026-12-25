const puppeteer = require('puppeteer-core');
const B = 'http://localhost:3000';
const AP = 'p-9u8ejssafw9n';
async function login(page, url, vals){
  await page.goto(B+url,{waitUntil:'networkidle2'});
  const ins = await page.$$('form input');
  for(let i=0;i<vals.length&&i<ins.length;i++) await ins[i].type(vals[i]);
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle2'}), page.click('form button[type=submit]')]);
}
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await p.evaluateOnNewDocument(()=>{ try{ localStorage.setItem('ma-theme','dark'); }catch(e){} });
  await login(p, '/login', ['01099990001','another123']);
  await p.goto(B+'/store',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,500));
  await p.screenshot({ path: '/downloads/p5-store-student-top.png' });
  await p.screenshot({ path: '/downloads/p5-store-student.png', fullPage: true });
  // light theme store
  await p.click('#themeBtn'); await new Promise(r=>setTimeout(r,600));
  await p.screenshot({ path: '/downloads/p5-store-student-light.png', fullPage: true });
  await p.evaluate(()=>localStorage.setItem('ma-theme','dark'));
  const nav = await p.evaluate(()=>{ const a=document.querySelector('nav.top a.on'); const r=a.getBoundingClientRect(); return {t:a.textContent, x:Math.round(r.x), right:Math.round(r.right), vw:innerWidth}; });
  console.log(JSON.stringify({nav}));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
