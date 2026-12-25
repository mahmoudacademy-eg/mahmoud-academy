const puppeteer = require('puppeteer-core');
const B = 'http://localhost:3000';
async function login(page, url, vals){
  await page.goto(B+url,{waitUntil:'networkidle2'});
  const ins = await page.$$('form input');
  for(let i=0;i<vals.length&&i<ins.length;i++) await ins[i].type(vals[i]);
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle2'}), page.click('form button[type=submit]')]);
}
async function setTheme(p,t){ await p.evaluate(tt=>localStorage.setItem('ma-theme',tt), t); }
async function shot(p, path, full=true){
  const h = await p.evaluate(()=>document.body.scrollHeight);
  for (let y=0; y<h; y+=600) { await p.evaluate(yy=>window.scrollTo(0,yy), y); await new Promise(r=>setTimeout(r,60)); }
  await p.evaluate(()=>window.scrollTo(0,0));
  await new Promise(r=>setTimeout(r,700));
  await p.screenshot({ path, fullPage: full });
}
(async () => {
  const b = await puppeteer.launch({ executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({ width:390, height:844, deviceScaleFactor:2, isMobile:true });

  await login(p,'/login',['01099990001','another123']);
  // nav check on store
  await p.goto(B+'/store',{waitUntil:'networkidle2'});
  await shot(p,'/downloads/after-store-dark.png');
  await setTheme(p,'light'); await p.reload({waitUntil:'networkidle2'});
  await shot(p,'/downloads/after-store-light.png');
  // lesson page
  await setTheme(p,'dark');
  await p.goto(B+'/app/lesson/1',{waitUntil:'networkidle2'});
  await shot(p,'/downloads/after-lesson-dark.png');
  await setTheme(p,'light'); await p.reload({waitUntil:'networkidle2'});
  await shot(p,'/downloads/after-lesson-light.png');
  // student home light (nav check)
  await setTheme(p,'light');
  await p.goto(B+'/app',{waitUntil:'networkidle2'});
  await shot(p,'/downloads/after-app-light.png');
  console.log(JSON.stringify({errs}));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
