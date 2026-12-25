const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  for (const t of ['dark', 'light']) {
    await p.goto('http://localhost:3000/login', { waitUntil: 'networkidle2' });
    await p.evaluate((x) => localStorage.setItem('ma-theme', x), t);
    await p.goto('http://localhost:3000/login', { waitUntil: 'networkidle2' });
    await p.type('input[name=phone]', '01099990001');
    await p.type('input[name=password]', 'another123');
    await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle2' }), p.click('button[type=submit]')]);
    await p.goto('http://localhost:3000/app/booklets', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 900));
    await p.screenshot({ path: `/downloads/bk-${t}.png`, fullPage: true });
    if (t === 'dark') {
      const info = await p.evaluate(() => ({
        cards: [...document.querySelectorAll('.bk')].map((c) => [c.querySelector('h3').textContent, c.querySelector('.bk-foot').innerText.replace(/\n/g, ' ')]),
        nav: [...document.querySelectorAll('nav.top a')].map((a) => a.textContent),
      }));
      console.log(JSON.stringify(info));
    }
    await p.goto('http://localhost:3000/logout', { waitUntil: 'networkidle2' });
  }
  console.log('errs', JSON.stringify(errs));
  await b.close();
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
