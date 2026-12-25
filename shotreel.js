const puppeteer=require('puppeteer-core');
const B='https://mahmoud-academy.onrender.com';
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
 const out={};
 for(const t of ['dark','light']){
  await p.goto(B+'/',{waitUntil:'networkidle2',timeout:120000});
  await p.evaluate(x=>localStorage.setItem('ma-theme',x),t); await p.reload({waitUntil:'networkidle2',timeout:120000});
  await p.evaluate(()=>document.querySelector('#reel').scrollIntoView({block:'start'}));
  await new Promise(r=>setTimeout(r,2500));
  await p.screenshot({path:`/downloads/reel-${t}.png`});
  await p.screenshot({path:`/downloads/reel-${t}-full.png`,fullPage:false});
  if(t==='dark'){
    out.reel=await p.evaluate(()=>{const v=document.querySelector('.reel-v');return {src:(v.currentSrc||'').split('/').pop(),paused:v.paused,dur:Math.round((v.duration||0)*10)/10,w:v.videoWidth,h:v.videoHeight,poster:v.poster.split('/').pop()};});
    out.perf=await p.evaluate(()=>{const r=performance.getEntriesByType('resource').filter(x=>/reel/.test(x.name)).map(x=>[x.name.split('/').pop(),Math.round(x.transferSize/1024)]);return r;});
    out.grades=await p.evaluate(async()=>{const r=await fetch('/signup');const h=await r.text();return (h.match(/<option/g)||[]).length;});
  }
 }
 console.log(JSON.stringify({errs,out}));
 await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
