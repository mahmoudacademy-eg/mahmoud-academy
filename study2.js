const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
  await p.goto('https://mohabsalama.com/', { waitUntil: 'load', timeout: 90000 });
  await new Promise(r=>setTimeout(r,9000));
  await p.screenshot({ path: '/downloads/ref1-top.png' });
  await p.screenshot({ path: '/downloads/ref1-full.png', fullPage: true });
  const info = await p.evaluate(() => {
    const cs=(el,ps)=>{if(!el)return null;const c=getComputedStyle(el);const o={};ps.forEach(k=>o[k]=c[k]);return o;};
    const h1=document.querySelector('h1'), h2=document.querySelector('h2');
    const cards=Array.from(document.querySelectorAll('[class*=card],[class*=package],[class*=plan],[class*=feature]')).slice(0,4).map(e=>cs(e,['borderRadius','backgroundColor','boxShadow','border','padding']));
    const btns=Array.from(document.querySelectorAll('a[class*=btn],button,[class*=button]')).slice(0,4).map(e=>({t:(e.innerText||'').slice(0,20), ...cs(e,['borderRadius','backgroundColor','color','padding','fontSize','fontWeight','boxShadow'])}));
    return { h1: cs(h1,['fontFamily','fontSize','fontWeight','lineHeight','color']), h2: cs(h2,['fontFamily','fontSize','fontWeight','lineHeight']), body: cs(document.body,['fontFamily','fontSize','backgroundColor','color']), cards, btns, height: document.body.scrollHeight, fonts: Array.from(document.fonts).map(f=>f.family+' '+f.weight).slice(0,12) };
  });
  console.log(JSON.stringify(info,null,1).slice(0,3000));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
