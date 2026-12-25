const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
  await p.goto('http://localhost:3000/',{waitUntil:'networkidle2'});
  await p.evaluate(()=>localStorage.setItem('ma-theme','dark'));
  await p.reload({waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,900));
  await p.screenshot({path:'/downloads/chk-home-top-dark.png'});
  const nav = await p.evaluate(()=>Array.from(document.querySelectorAll('nav.top a')).filter(a=>getComputedStyle(a).display!=='none').map(a=>a.textContent));
  console.log(JSON.stringify({nav}));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
