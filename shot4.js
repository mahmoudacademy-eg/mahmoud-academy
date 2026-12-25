const puppeteer = require('puppeteer-core');
const B = 'http://localhost:3000';
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await p.goto(B + '/', { waitUntil: 'networkidle2' });
  await new Promise(r=>setTimeout(r,1200));
  await p.screenshot({ path: '/downloads/p4-home-dark.png', fullPage: true });
  // toggle via the icon button
  await p.click('#themeBtn');
  await new Promise(r=>setTimeout(r,600));
  const theme = await p.evaluate(() => document.documentElement.getAttribute('data-theme'));
  const ls = await p.evaluate(() => localStorage.getItem('ma-theme'));
  await p.screenshot({ path: '/downloads/p4-home-light.png', fullPage: true });
  // persist check: reload
  await p.reload({ waitUntil: 'networkidle2' });
  const theme2 = await p.evaluate(() => document.documentElement.getAttribute('data-theme'));
  console.log(JSON.stringify({ afterToggle: theme, stored: ls, afterReload: theme2, errs }, null, 1));
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
