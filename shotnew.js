const puppeteer=require('puppeteer-core');
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
 const out={};
 for(const t of ['dark','light']){
  await p.goto('http://localhost:3000/',{waitUntil:'networkidle2'});
  await p.evaluate(x=>localStorage.setItem('ma-theme',x),t); await p.reload({waitUntil:'networkidle2'});
  await p.evaluate(()=>document.querySelector('#reel').scrollIntoView({block:'start'}));
  await new Promise(r=>setTimeout(r,1800));
  await p.screenshot({path:`/downloads/new-reel-${t}.png`});
  if(t==='dark') out.reel=await p.evaluate(()=>{const v=document.querySelector('.reel-v');return {src:(v.currentSrc||v.querySelector('source').src).split('/').pop(), paused:v.paused, dur:Math.round((v.duration||0)*10)/10, w:v.videoWidth, h:v.videoHeight};});
 }
 await p.goto('http://localhost:3000/signup',{waitUntil:'networkidle2'});
 await p.screenshot({path:'/downloads/new-signup.png',fullPage:true});
 out.grades=await p.evaluate(()=>[...document.querySelectorAll('select[name=grade] option')].map(o=>o.value));
 await p.goto('http://localhost:3000/login',{waitUntil:'networkidle2'});
 await p.type('input[name=phone]','01099990001'); await p.type('input[name=password]','another123');
 await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}),p.click('button[type=submit]')]);
 await new Promise(r=>setTimeout(r,900));
 await p.screenshot({path:'/downloads/new-student.png'});
 out.student=await p.evaluate(()=>({url:location.pathname, tour:!!document.querySelector('#tour'), sup:!!document.querySelector('#supBtn')}));
 await p.click('#supBtn'); await new Promise(r=>setTimeout(r,500));
 await p.screenshot({path:'/downloads/new-support.png'});
 out.supOpts=await p.evaluate(()=>[...document.querySelectorAll('.sup-opt span')].map(x=>x.textContent));
 console.log(JSON.stringify({errs,out}));
 await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
