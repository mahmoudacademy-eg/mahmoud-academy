const puppeteer = require('puppeteer-core');
const B = 'https://mahmoud-academy.onrender.com';
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await p.goto(B+'/store', { waitUntil: 'networkidle2', timeout: 120000 });
  await new Promise(r=>setTimeout(r,800));
  await p.screenshot({ path: '/downloads/p5-live-store.png', fullPage: true });
  const h = await p.evaluate(()=>document.body.innerText.slice(0,200));
  // hidden panel path still 404 for strangers
  await p.goto(B+'/p-doesnotexist123', { waitUntil: 'networkidle2' });
  const nf = await p.evaluate(()=>document.body.innerText.slice(0,60));
  console.log(JSON.stringify({store: h, hidden: nf}));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
