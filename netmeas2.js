const puppeteer=require('puppeteer-core');
const U='https://mahmoud-academy.onrender.com/';
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 for(const [w,h,tag] of [[390,844,'390'],[1440,900,'1440']]){
  const p=await b.newPage();
  await p.setViewport({width:w,height:h,isMobile:w<500,deviceScaleFactor:2});
  const cdp=await p.target().createCDPSession(); await cdp.send('Network.enable');
  const reqs=new Map(); const done=[];
  cdp.on('Network.requestWillBeSent',e=>reqs.set(e.requestId,{url:e.request.url,type:e.type}));
  cdp.on('Network.responseReceived',e=>{const r=reqs.get(e.requestId); if(r){r.mime=e.response.mimeType;r.status=e.response.status;}});
  cdp.on('Network.loadingFinished',e=>{const r=reqs.get(e.requestId); if(r){r.bytes=e.encodedDataLength;done.push(r);}});
  await p.goto(U,{waitUntil:'networkidle2',timeout:180000});
  await new Promise(r=>setTimeout(r,6000));
  const sizes=await p.evaluate(()=>{
    const v=document.querySelector('.scene-cut.is-video'); const rv=document.querySelector('.reel-v');
    const g=e=>{const r=e.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height),vw:v.videoWidth,vh:v.videoHeight};};
    return {hero:{...g(v),vw:v.videoWidth,vh:v.videoHeight}, reel:{w:Math.round(rv.getBoundingClientRect().width),h:Math.round(rv.getBoundingClientRect().height),vw:rv.videoWidth,vh:rv.videoHeight}};
  });
  const byType={}; done.forEach(r=>{byType[r.type]=(byType[r.type]||0)+r.bytes;});
  const top=done.slice().sort((a,b)=>b.bytes-a.bytes).slice(0,10).map(r=>((r.bytes/1024).toFixed(1)+'KB '+r.type+' '+r.url.replace(U,'/')));
  console.log('==',tag,'total',(done.reduce((a,r)=>a+r.bytes,0)/1024).toFixed(1)+'KB','requests',done.length);
  console.log('  byType',JSON.stringify(Object.fromEntries(Object.entries(byType).map(([k,v])=>[k,Math.round(v/1024)+'KB']))));
  console.log('  top:',JSON.stringify(top,null,0));
  console.log('  rendered',JSON.stringify(sizes));
  await p.close();
 }
 await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
