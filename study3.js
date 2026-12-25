const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true });
  await p.goto('https://mrmohamednasser.com/', { waitUntil: 'networkidle2', timeout: 90000 });
  await new Promise(r=>setTimeout(r,2000));
  const H = await p.evaluate(()=>document.body.scrollHeight);
  let y = 0, i = 0;
  while (y < H && i < 14) {
    await p.evaluate((yy)=>window.scrollTo(0, yy), y);
    await new Promise(r=>setTimeout(r,900));
    await p.screenshot({ path: '/downloads/ref2-s' + String(i).padStart(2,'0') + '.png' });
    y += 780; i++;
  }
  console.log('shots', i, 'height', H);
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
