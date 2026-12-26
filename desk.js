const puppeteer=require('puppeteer-core');
const U='https://mahmoud-academy.onrender.com/';
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage(); await p.setViewport({width:1440,height:900});
 const cdp=await p.target().createCDPSession(); await cdp.send('Network.enable');
 const med=[]; const reqs=new Map();
 cdp.on('Network.requestWillBeSent',e=>{reqs.set(e.requestId,e.request.url)});
 cdp.on('Network.loadingFinished',e=>{const u=reqs.get(e.requestId)||'';if(/mp4|poster/.test(u))med.push((e.encodedDataLength/1024).toFixed(1)+'KB '+u.replace(U,''));});
 await p.goto(U,{waitUntil:'networkidle2',timeout:180000});
 for(const t of [3,6,10]){await new Promise(r=>setTimeout(r,3000));
  const s=await p.evaluate(()=>{const v=document.querySelector('.scene-cut.is-video');const r=document.querySelector('.reel-v');
   return {hero:{src:!!v.currentSrc,rs:v.readyState,ns:v.networkState,paused:v.paused,ct:+v.currentTime.toFixed(2)},reel:{src:!!r.currentSrc,rs:r.readyState,ns:r.networkState,ct:+r.currentTime.toFixed(2)}};});
  console.log('t+',t,JSON.stringify(s));}
 console.log('media',JSON.stringify(med));
 await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
