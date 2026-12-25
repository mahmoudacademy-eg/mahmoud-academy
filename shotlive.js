const puppeteer = require('puppeteer-core');
const B = 'https://mahmoud-academy.onrender.com';
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await p.goto(B+'/', { waitUntil: 'networkidle2', timeout: 120000 });
  await p.evaluate(()=>localStorage.setItem('ma-theme','dark'));
  await p.reload({ waitUntil: 'networkidle2', timeout: 120000 });
  await new Promise(r=>setTimeout(r,1500));
  const info = await p.evaluate(() => ({
    theme: document.documentElement.getAttribute('data-theme'),
    btn: !!document.getElementById('themeBtn'),
    sunVisible: getComputedStyle(document.querySelector('.i-sun')).display,
    moonVisible: getComputedStyle(document.querySelector('.i-moon')).display,
    pkgs: document.querySelectorAll('.pkg').length,
    units: document.querySelectorAll('.unit-card').length,
    h: document.body.scrollHeight
  }));
  await p.screenshot({ path: '/downloads/p4-live-home-dark.png', fullPage: true });
  await p.screenshot({ path: '/downloads/p4-live-top-dark.png' });
  await p.click('#themeBtn');
  await new Promise(r=>setTimeout(r,700));
  const after = await p.evaluate(()=>({ theme: document.documentElement.getAttribute('data-theme'), stored: localStorage.getItem('ma-theme'), sunVisible: getComputedStyle(document.querySelector('.i-sun')).display, moonVisible: getComputedStyle(document.querySelector('.i-moon')).display }));
  await p.screenshot({ path: '/downloads/p4-live-home-light.png', fullPage: true });
  await p.screenshot({ path: '/downloads/p4-live-top-light.png' });
  await p.reload({ waitUntil: 'networkidle2' });
  const persisted = await p.evaluate(()=>document.documentElement.getAttribute('data-theme'));
  console.log(JSON.stringify({info, after, persisted, errs}));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
