const puppeteer = require('puppeteer-core');
const sites = ['https://mohabsalama.com/', 'https://mrmohamednasser.com/'];
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  for (const url of sites) {
    const p = await b.newPage();
    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
    try {
      await p.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
    } catch (e) { console.log(url, 'nav warn', e.message); }
    await new Promise(r=>setTimeout(r,2500));
    const name = url.includes('mohabsalama') ? 'ref1' : 'ref2';
    await p.screenshot({ path: '/downloads/' + name + '-top.png' });
    await p.screenshot({ path: '/downloads/' + name + '-full.png', fullPage: true });
    const info = await p.evaluate(() => {
      const cs = (el, props) => { if (!el) return null; const c = getComputedStyle(el); const o = {}; props.forEach(k => o[k] = c[k]); return o; };
      const pick = (sel) => document.querySelector(sel);
      const body = cs(document.body, ['fontFamily','fontSize','lineHeight','backgroundColor','color']);
      const h1 = cs(pick('h1'), ['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','marginBottom']);
      const h2 = cs(pick('h2'), ['fontFamily','fontSize','fontWeight','lineHeight','color']);
      const btn = cs(pick('a[class*=btn], button[class*=btn], a[class*=button], button[class*=button]'), ['fontFamily','fontSize','fontWeight','padding','borderRadius','backgroundColor','color','boxShadow','height']);
      const card = cs(pick('[class*=card], [class*=package], [class*=plan]'), ['borderRadius','backgroundColor','boxShadow','border','padding']);
      const fonts = Array.from(document.fonts || []).map(f => f.family + ' ' + f.weight).slice(0,20);
      const sections = Array.from(document.querySelectorAll('section, div[class*=section]')).slice(0,18).map(s => (s.className||'').toString().slice(0,40) + ' :: ' + (s.innerText||'').trim().slice(0,50).replace(/\n/g,' '));
      const links = Array.from(document.querySelectorAll('link[rel=stylesheet], style')).length;
      const imgs = Array.from(document.images).slice(0,6).map(i => i.currentSrc || i.src).filter(Boolean);
      return { body, h1, h2, btn, card, fonts, sections, stylesheets: links, imgs, height: document.body.scrollHeight };
    });
    console.log('=====', url, JSON.stringify(info, null, 1).slice(0, 3500));
    await p.close();
  }
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
