const puppeteer=require('puppeteer-core');
const U='https://mahmoud-academy.onrender.com/';
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 for(const [w,h,tag] of [[390,844,'phone'],[1440,900,'desktop']]){
  const p=await b.newPage();
  await p.setViewport({width:w,height:h,isMobile:w<500,deviceScaleFactor:2});
  if(tag==='phone') await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');
  const cdp=await p.target().createCDPSession(); await cdp.send('Network.enable');
  const reqs=new Map(), done=[];
  cdp.on('Network.requestWillBeSent',e=>reqs.set(e.requestId,{url:e.request.url,type:e.type}));
  cdp.on('Network.responseReceived',e=>{const r=reqs.get(e.requestId); if(r){r.status=e.response.status;}});
  cdp.on('Network.loadingFinished',e=>{const r=reqs.get(e.requestId); if(r){r.bytes=e.encodedDataLength;done.push(r);}});
  await p.goto(U,{waitUntil:'networkidle2',timeout:180000});
  await new Promise(r=>setTimeout(r,7000));
  const before=done.slice();
  const total=before.reduce((a,r)=>a+r.bytes,0);
  const media=before.filter(r=>/\.mp4|\.webp|\.jpg|\.png/.test(r.url));
  const state=await p.evaluate(()=>{const v=document.querySelector('.scene-cut.is-video');
    const sl=[].slice.call(document.querySelectorAll('.reel-slide'));
    return {hero:{src:(v.currentSrc||'').split('/').pop(),paused:v.paused,ct:+v.currentTime.toFixed(2),poster:(v.getAttribute('poster')||'').split('/').pop()},
      slides:sl.length, slidesLoaded:sl.filter(x=>x.getAttribute('src')).length};});
  console.log('==',tag,'first load total',(total/1024).toFixed(1)+'KB','requests',before.length);
  console.log('   media:',JSON.stringify(media.map(r=>((r.bytes/1024).toFixed(1)+'KB '+r.url.split('/').pop()))));
  console.log('   state',JSON.stringify(state));
  await p.evaluate(()=>{const r=document.getElementById('reel');window.scrollTo(0,r.getBoundingClientRect().top+window.scrollY-100);});
  await new Promise(r=>setTimeout(r,4000));
  const after=done.filter(r=>!before.includes(r));
  console.log('   after scroll: +',(after.reduce((a,r)=>a+r.bytes,0)/1024).toFixed(1)+'KB',JSON.stringify(after.map(r=>(r.bytes/1024).toFixed(1)+'KB '+r.url.split('/').pop())));
  const st2=await p.evaluate(()=>{const sl=[].slice.call(document.querySelectorAll('.reel-slide'));return {loaded:sl.filter(x=>x.getAttribute('src')).length,on:sl.findIndex(x=>x.classList.contains('on'))};});
  console.log('   reel state',JSON.stringify(st2));
  await p.evaluate(()=>window.scrollTo(0,0)); await new Promise(r=>setTimeout(r,800));
  await p.screenshot({path:'/downloads/new-'+tag+'-hero.png'});
  await p.evaluate(()=>{const r=document.getElementById('reel');window.scrollTo(0,r.getBoundingClientRect().top+window.scrollY-90);});
  await new Promise(r=>setTimeout(r,1500));
  await p.screenshot({path:'/downloads/new-'+tag+'-reel.png'});
  await p.close();
 }
 await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
