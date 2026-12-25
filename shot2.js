const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await p.goto('http://localhost:3000/parent/login', { waitUntil: 'networkidle2' });
  const ins = await p.$$('form input');
  await ins[0].type('01199990001'); await ins[1].type('123456');
  await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}), p.click('form button[type=submit]')]);
  await p.goto('http://localhost:3000/parent/report/2', { waitUntil: 'networkidle2' });
  await new Promise(r=>setTimeout(r,600));
  await p.screenshot({ path: '/downloads/p2-report.png' });
  console.log('report reshot');
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
