const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  const out = {};
  // home packages
  for (const t of ['dark', 'light']) {
    await p.goto('http://localhost:3000/', { waitUntil: 'networkidle2' });
    await p.evaluate((x) => localStorage.setItem('ma-theme', x), t);
    await p.reload({ waitUntil: 'networkidle2' });
    await p.evaluate(() => document.querySelector('#packages').scrollIntoView({ block: 'start' }));
    await new Promise((r) => setTimeout(r, 800));
    await p.screenshot({ path: `/downloads/pkg-${t}.png` });
  }
  out.pkgs = await p.evaluate(() => [...document.querySelectorAll('.pkg')].map((c) => [c.className, c.querySelector('h3').textContent, c.querySelector('.price b').textContent]));
  // student gold booklets
  await p.goto('http://localhost:3000/login', { waitUntil: 'networkidle2' });
  await p.type('input[name=phone]', '01099990001');
  await p.type('input[name=password]', 'another123');
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle2' }), p.click('button[type=submit]')]);
  await p.goto('http://localhost:3000/app/booklets', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 700));
  await p.screenshot({ path: '/downloads/bk-gold.png', fullPage: true });
  out.bk = await p.evaluate(() => [...document.querySelectorAll('.bk')].map((c) => [c.querySelector('h3').textContent, c.querySelector('.bk-foot').innerText.replace(/\n/g, ' ')]));
  // admin packages
  await p.goto('http://localhost:3000/logout', { waitUntil: 'networkidle2' });
  await p.goto('http://localhost:3000/p-9u8ejssafw9n/login', { waitUntil: 'networkidle2' });
  await p.type('input[name=email]', 'own@test.com');
  await p.type('input[name=password]', 'OwnerPass123');
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle2' }), p.click('button[type=submit]')]);
  if (await p.$('input[name=passcode]')) {
    await p.type('input[name=passcode]', 'Secret99');
    await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle2' }), p.click('button[type=submit]')]);
  }
  await p.goto('http://localhost:3000/p-9u8ejssafw9n/packages', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 700));
  await p.screenshot({ path: '/downloads/admin-pkgs.png' });
  out.admin = await p.evaluate(() => [...document.querySelectorAll('.card')].slice(0, 3).map((c) => c.innerText.slice(0, 120)));
  console.log(JSON.stringify({ errs, out }));
  await b.close();
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
