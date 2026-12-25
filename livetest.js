const puppeteer = require('puppeteer-core');
const B='https://mahmoud-academy.onrender.com';
(async()=>{
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
  const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
  await p.goto(B+'/',{waitUntil:'networkidle2',timeout:120000});
  const info=await p.evaluate(()=>{
    const q=s=>document.querySelector(s);
    const og=[...document.querySelectorAll('meta[property^="og:"],meta[name^="twitter:"]')].map(m=>[m.getAttribute('property')||m.getAttribute('name'),m.getAttribute('content')]);
    const h=Array.from(document.querySelectorAll('h2')).map(x=>x.textContent.trim());
    return {title:document.title, og, fav:q('link[rel="icon"]')?.getAttribute('href'), apple:q('link[rel="apple-touch-icon"]')?.getAttribute('href'),
      manifest:q('link[rel="manifest"]')?.getAttribute('href'), theme:q('meta[name="theme-color"]')?.getAttribute('content'),
      header:q('header img')?.getAttribute('src'), footerImg:q('footer img')?.getAttribute('src'),
      poster:q('.hero-poster img,.poster')?.getAttribute('src'), free:q('a.btn.free')?.href, freeTarget:q('a.btn.free')?.target,
      bands:[...document.querySelectorAll('.band img')].map(i=>i.getAttribute('src')),
      bandLinks:[...document.querySelectorAll('.band a')].map(a=>a.getAttribute('href')),
      wa:[...document.querySelectorAll('a[href^="https://wa.me"]')].map(a=>a.href),
      tel:[...document.querySelectorAll('a[href^="tel:"]')].map(a=>a.href),
      h2s:h, stats:[...document.querySelectorAll('.stat b')].map(b=>b.textContent.trim()),
      why:document.querySelectorAll('.why').length, faq:document.querySelectorAll('#faq details').length,
      imgs:[...document.images].map(i=>[i.currentSrc.split('/').pop(), i.naturalWidth, Math.round(i.currentSrc.length?0:0)]),
      bytes:performance.getEntriesByType('resource').filter(r=>r.initiatorType==='img').map(r=>[r.name.split('/').pop(), Math.round(r.transferSize/1024)])
    };
  });
  console.log(JSON.stringify({errs,info},null,1));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
