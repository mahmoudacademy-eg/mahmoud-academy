const puppeteer = require('puppeteer-core');

const BASE = process.env.BASE || 'http://localhost:3000';
const OUT = '/downloads';

async function shot(page, path, file) {
  await page.goto(BASE + path, { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise((r) => setTimeout(r, 700));
  await page.screenshot({ path: OUT + '/' + file, fullPage: false });
  console.log('shot', file, path);
}

async function login(page, url, body) {
  await page.goto(BASE + url, { waitUntil: 'networkidle2' });
  const inputs = await page.$$('form input');
  const values = Object.values(body);
  for (let i = 0; i < inputs.length && i < values.length; i++) {
    await inputs[i].type(values[i]);
  }
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle2' }), page.click('form button[type=submit]')]);
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  // 1. reset flow (public)
  await shot(page, '/forgot', 'p2-forgot.png');
  await shot(page, '/reset-code', 'p2-reset-code.png');

  // 2. owner: attendance + requests + student page
  await login(page, '/owner/login', { email: 'own@test.com', password: 'OwnerPass123' });
  await shot(page, '/admin/attendance?date=2026-12-22', 'p2-attendance.png');
  await shot(page, '/admin/requests', 'p2-requests.png');

  // 3. parent report
  await page.goto(BASE + '/logout', { waitUntil: 'networkidle2' });
  await login(page, '/parent/login', { phone: '01199990001', password: '123456' });
  await shot(page, '/parent/report/2', 'p2-report.png');
  await shot(page, '/parent', 'p2-parent.png');

  // 4. student view
  await page.goto(BASE + '/logout', { waitUntil: 'networkidle2' });
  await login(page, '/login', { phone: '01099990001', password: 'another123' });
  await shot(page, '/app', 'p2-student.png');

  await browser.close();
  console.log('done');
})().catch((e) => {
  console.error('FAILED', e.message);
  process.exit(1);
});
