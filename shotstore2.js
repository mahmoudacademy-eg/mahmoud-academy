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
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await p.evaluateOnNewDocument(()=>{ try{ localStorage.setItem('ma-theme','dark'); }catch(e){} });

  await login(p, '/login', ['01099990001','another123']);
  await p.goto(B+'/store',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,400));
  await p.screenshot({ path: '/downloads/p5-store-student.png', fullPage: true });
  await p.screenshot({ path: '/downloads/p5-store-student-top.png' });
  const dl = await p.evaluate(async () => {
    const r = await fetch('/store/download/1');
    return { status: r.status, ct: r.headers.get('content-type'), cd: r.headers.get('content-disposition'), size: (await r.arrayBuffer()).byteLength };
  });
  await p.goto(B+'/store/orders',{waitUntil:'networkidle2'});
  await p.screenshot({ path: '/downloads/p5-my-orders.png', fullPage: true });

  await p.goto(B+'/logout',{waitUntil:'networkidle2'});
  await login(p, '/parent/login', ['01199990001','123456']);
  await p.goto(B+'/store',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,400));
  await p.screenshot({ path: '/downloads/p5-store-parent.png', fullPage: true });
  await p.goto(B+'/store/1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,400));
  await p.screenshot({ path: '/downloads/p5-product-parent.png', fullPage: true });
  await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}), p.click('form[action="/store/1/order"] button[type=submit]')]);
  const parentOrder = p.url();
  await p.screenshot({ path: '/downloads/p5-order-parent.png', fullPage: true });

  await p.goto(B+'/logout',{waitUntil:'networkidle2'});
  await login(p, '/'+AP+'/login', ['own@test.com','OwnerPass123']);
  await p.goto(B+'/'+AP+'/passcode',{waitUntil:'networkidle2'});
  const q = await p.$('form input'); if(q){ await q.type('Secret99'); await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}), p.click('form button[type=submit]')]); }
  await p.goto(B+'/'+AP+'/products',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,600));
  await p.screenshot({ path: '/downloads/p5-admin-products.png', fullPage: true });
  const tabInfo = await p.evaluate(()=>{ const a=document.querySelector('.tabs a.on'); return a? {text:a.textContent, x:Math.round(a.getBoundingClientRect().x), w:Math.round(a.getBoundingClientRect().width)} : null; });
  await p.goto(B+'/'+AP+'/orders',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,500));
  await p.screenshot({ path: '/downloads/p5-admin-orders.png', fullPage: true });
  const totals = await p.evaluate(()=>Array.from(document.querySelectorAll('.stat')).map(s=>s.innerText.replace(/\n/g,' ')));
  console.log(JSON.stringify({dl, parentOrder, tabInfo, totals, errs}));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
