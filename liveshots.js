const puppeteer = require('puppeteer-core');
const B='https://mahmoud-academy.onrender.com';
const SECTIONS=[['hero','body'],['numbers','#numbers'],['why','#why'],['reviews','#reviews'],['books','#books'],['notes','#notes'],['ancient','#ancient'],['english','#english'],['faq','#faq'],['contact','#contact']];
(async()=>{
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
  const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
  const out={};
  for (const theme of ['dark','light']){
    await p.goto(B+'/',{waitUntil:'networkidle2',timeout:120000});
    await p.evaluate(t=>localStorage.setItem('ma-theme',t), theme);
    await p.reload({waitUntil:'networkidle2',timeout:120000});
    await new Promise(r=>setTimeout(r,1200));
    for (const [name,sel] of SECTIONS){
      if (sel!=='body'){ await p.evaluate(s=>{const el=document.querySelector(s); if(el) el.scrollIntoView({block:'start'});}, sel); await new Promise(r=>setTimeout(r,1400)); }
      else { await p.evaluate(()=>window.scrollTo(0,0)); await new Promise(r=>setTimeout(r,900)); }
      await p.screenshot({path:`/downloads/live-${name}-${theme}.png`});
    }
    if (theme==='dark'){
      out.info = await p.evaluate(()=>({h1:document.querySelector('h1').textContent,
        chips:[...document.querySelectorAll('.chips span')].map(x=>x.textContent),
        stats:[...document.querySelectorAll('.stat b')].map(b=>b.textContent.trim()),
        faq:document.querySelectorAll('#faq details').length, why:document.querySelectorAll('.why').length,
        bands:[...document.querySelectorAll('.band img')].map(i=>i.getAttribute('src')),
        free:document.querySelector('a.btn.free')?.href, freeT:document.querySelector('a.btn.free')?.target}));
    }
  }
  out.errs=errs; console.log(JSON.stringify(out));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
