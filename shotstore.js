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

  // guest store
  await p.goto(B+'/store',{waitUntil:'networkidle2'});
  await p.screenshot({ path: '/downloads/p5-store-guest.png', fullPage: true });

  // student
  await login(p, '/login', ['01099990001','another123']);
  await p.goto(B+'/store',{waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,500));
  await p.screenshot({ path: '/downloads/p5-store-student.png', fullPage: true });
  await p.goto(B+'/store/1',{waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,400));
  await p.screenshot({ path: '/downloads/p5-product.png', fullPage: true });
  // order digital product
  await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}), p.click('form[action="/store/1/order"] button[type=submit]')]);
  const orderUrl = p.url();
  await new Promise(r=>setTimeout(r,400));
  await p.screenshot({ path: '/downloads/p5-order-pending.png', fullPage: true });
  // printed order too
  await p.goto(B+'/store/2',{waitUntil:'networkidle2'});
  await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}), p.click('form[action="/store/2/order"] button[type=submit]')]);
  const orderUrl2 = p.url();
  // download before approval should fail
  await p.goto(B+'/store/download/1',{waitUntil:'networkidle2'});
  const blocked = await p.evaluate(()=>document.body.innerText.slice(0,80));

  // owner
  await p.goto(B+'/logout',{waitUntil:'networkidle2'});
  await login(p, '/'+AP+'/login', ['own@test.com','OwnerPass123']);
  const pi = await p.$('form input');
  if (pi && (await p.url()).includes('passcode')) { await pi.type('Secret99'); await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}), p.click('form button[type=submit]')]); }
  if (!(await p.url()).includes('/passcode')) { await p.goto(B+'/'+AP+'/passcode',{waitUntil:'networkidle2'}); const q = await p.$('form input'); if(q){ await q.type('Secret99'); await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}), p.click('form button[type=submit]')]); } }
  await p.goto(B+'/'+AP+'/products',{waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,500));
  await p.screenshot({ path: '/downloads/p5-admin-products.png', fullPage: true });
  await p.goto(B+'/'+AP+'/orders',{waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,500));
  await p.screenshot({ path: '/downloads/p5-admin-orders-pending.png', fullPage: true });
  // approve order 1 (digital) and order 2 (printed)
  for (const id of [1,2]) {
    await p.goto(B+'/'+AP+'/orders',{waitUntil:'networkidle2'});
    const sel = 'form[action="/' + AP + '/orders/' + id + '/approve"] button';
    const el = await p.$(sel);
    if (el) await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}), el.click()]);
  }
  await p.goto(B+'/'+AP+'/orders',{waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,400));
  await p.screenshot({ path: '/downloads/p5-admin-orders-approved.png', fullPage: true });
  // deliver printed order
  const del = await p.$('form[action="/' + AP + '/orders/2/deliver"] button');
  if (del) await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}), del.click()]);
  await p.screenshot({ path: '/downloads/p5-admin-orders-delivered.png', fullPage: true });

  // student sees unlocked file
  await p.goto(B+'/logout',{waitUntil:'networkidle2'});
  await login(p, '/login', ['01099990001','another123']);
  await p.goto(B+'/store/orders',{waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,400));
  await p.screenshot({ path: '/downloads/p5-my-orders.png', fullPage: true });
  await p.goto(B+'/store/order/1',{waitUntil:'networkidle2'});
  await p.screenshot({ path: '/downloads/p5-order-unlocked.png', fullPage: true });
  // download
  const resp = await p.goto(B+'/store/download/1',{waitUntil:'domcontentloaded'});
  const ct = resp.headers()['content-type'], cd = resp.headers()['content-disposition'], st = resp.status();

  // parent flow
  await p.goto(B+'/logout',{waitUntil:'networkidle2'});
  await login(p, '/parent/login', ['01199990001','123456']);
  await p.goto(B+'/store/3',{waitUntil:'networkidle2'}).catch(()=>{});
  await p.goto(B+'/store',{waitUntil:'networkidle2'});
  await p.screenshot({ path: '/downloads/p5-store-parent.png', fullPage: true });

  console.log(JSON.stringify({orderUrl, orderUrl2, blocked, dl: {st, ct, cd}, errs}));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
