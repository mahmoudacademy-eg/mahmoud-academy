const puppeteer = require('puppeteer-core');
const B = 'http://localhost:3000';
const AP = process.env.AP;

async function login(page, url, vals) {
  await page.goto(B + url, { waitUntil: 'networkidle2' });
  const ins = await page.$$('form input');
  for (let i = 0; i < vals.length && i < ins.length; i++) await ins[i].type(vals[i]);
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle2' }), page.click('form button[type=submit]')]);
}

(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await login(p, '/' + AP + '/login', ['own@test.com', 'OwnerPass123']);
  await p.goto(B + '/' + AP + '/passcode', { waitUntil: 'networkidle2' });
  const pi = await p.$('form input'); if (pi) { await pi.type('Secret99'); await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}), p.click('form button[type=submit]')]); }
  await p.goto(B + '/' + AP + '/attendance', { waitUntil: 'networkidle2' });
  await new Promise(r=>setTimeout(r,600));
  await p.screenshot({ path: '/downloads/p3-attendance-dark.png' });
  console.log('dark attendance');
  await p.evaluate(() => localStorage.setItem('ma-theme','light'));
  await p.reload({ waitUntil: 'networkidle2' });
  await new Promise(r=>setTimeout(r,600));
  await p.screenshot({ path: '/downloads/p3-attendance-light.png' });
  console.log('light attendance');
  await p.goto(B + '/', { waitUntil: 'networkidle2' });
  await new Promise(r=>setTimeout(r,900));
  await p.screenshot({ path: '/downloads/p3-home-light.png' });
  console.log('light home');
  await p.goto(B + '/logout', { waitUntil: 'networkidle2' });
  await login(p, '/login', ['01099990001', 'another123']);
  await p.goto(B + '/app', { waitUntil: 'networkidle2' });
  await new Promise(r=>setTimeout(r,700));
  await p.screenshot({ path: '/downloads/p3-student-light.png' });
  console.log('light student');
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
