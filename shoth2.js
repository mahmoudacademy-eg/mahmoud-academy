const puppeteer = require('puppeteer-core');
const B = 'http://localhost:3000';
async function scrollAll(p){
  const h = await p.evaluate(()=>document.body.scrollHeight);
  for (let y=0; y<h; y+=600) { await p.evaluate(yy=>window.scrollTo(0,yy), y); await new Promise(r=>setTimeout(r,90)); }
  await p.evaluate(()=>window.scrollTo(0,0));
  await new Promise(r=>setTimeout(r,1200));
}
(async () => {
  const b = await puppeteer.launch({ executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
  await p.goto(B+'/',{waitUntil:'networkidle2'});
  await p.evaluate(()=>localStorage.setItem('ma-theme','dark'));
  await p.reload({waitUntil:'networkidle2'});
  await scrollAll(p);
  await p.screenshot({path:'/downloads/h2-home-dark.png', fullPage:true});

  const info = await p.evaluate(()=>{
    const q=s=>document.querySelector(s);
    const el=(s)=>q(s);
    return {
      heroImgs: document.querySelectorAll('.portrait img').length,
      heroClass: q('.portrait') ? q('.portrait').className : null,
      stats: Array.from(document.querySelectorAll('.stat')).map(x=>x.querySelector('b').textContent+' '+x.querySelector('span').textContent),
      whyCount: document.querySelectorAll('.why').length,
      accCount: document.querySelectorAll('.acc details').length,
      bands: Array.from(document.querySelectorAll('.band')).map(x=>({href: x.querySelector('a').getAttribute('href'), title: x.querySelector('h2').textContent})),
      free: q('a.free') ? q('a.free').href : null,
      wa: q('.support a') ? q('.support a').href : null,
      footWa: q('.foot-support a.wa') ? q('.foot-support a.wa').href : null,
      tel: q('.support a.ghost') ? q('.support a.ghost').href : null
    };
  });

  // accordion behaviour: open #1 then #2, check #1 closed
  const sums = await p.$$('.acc summary');
  await sums[0].click(); await new Promise(r=>setTimeout(r,400));
  const after1 = await p.evaluate(()=>Array.from(document.querySelectorAll('.acc details')).map(d=>d.open));
  await sums[1].click(); await new Promise(r=>setTimeout(r,400));
  const after2 = await p.evaluate(()=>Array.from(document.querySelectorAll('.acc details')).map(d=>d.open));

  // section screenshots (dark)
  const shot = async (sel, path) => {
    const el = await p.$(sel);
    if (!el) { console.log('missing', sel); return; }
    await el.scrollIntoView();
    await new Promise(r=>setTimeout(r,500));
    await el.screenshot({path});
  };
  await shot('#numbers','/downloads/h2-numbers-dark.png');
  await shot('#why','/downloads/h2-why-dark.png');
  await shot('#books','/downloads/h2-band1-dark.png');
  await shot('#notes','/downloads/h2-band2-dark.png');
  await shot('#faq','/downloads/h2-faq-dark.png');
  await shot('#contact','/downloads/h2-contact-dark.png');

  // light theme full page
  await p.evaluate(()=>localStorage.setItem('ma-theme','light'));
  await p.reload({waitUntil:'networkidle2'});
  await scrollAll(p);
  await p.screenshot({path:'/downloads/h2-home-light.png', fullPage:true});
  await shot('#numbers','/downloads/h2-numbers-light.png');
  await shot('#why','/downloads/h2-why-light.png');
  await shot('#books','/downloads/h2-band1-light.png');
  await shot('#notes','/downloads/h2-band2-light.png');
  await shot('#faq','/downloads/h2-faq-light.png');
  await shot('#contact','/downloads/h2-contact-light.png');

  console.log(JSON.stringify({errs, info, after1, after2}));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
