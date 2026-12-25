const puppeteer=require('puppeteer-core');
const U='https://mahmoud-academy.onrender.com/';
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 for(const [w,h] of [[1440,900],[900,800],[390,844]]){
  const p=await b.newPage(); await p.setViewport({width:w,height:h,isMobile:w<500});
  await p.goto(U,{waitUntil:'networkidle2',timeout:180000});
  await p.evaluate(()=>localStorage.setItem('ma-theme','dark'));
  await p.reload({waitUntil:'networkidle2',timeout:180000});
  const H=await p.evaluate(()=>document.body.scrollHeight);
  for(let y=0;y<H;y+=500){await p.evaluate(yy=>window.scrollTo(0,yy),y);await new Promise(r=>setTimeout(r,70));}
  await p.evaluate(()=>window.scrollTo(0,0)); await new Promise(r=>setTimeout(r,1200));
  const d=await p.evaluate(()=>{
    const box=e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.x),w:Math.round(r.width),h:Math.round(r.height)}};
    const cats=[].slice.call(document.querySelectorAll('.cat-card'));
    const exams=[].slice.call(document.querySelectorAll('.exam-card'));
    const q=[].slice.call(document.querySelectorAll('.q-card'));
    return {catCls:document.querySelector('.cat-grid').className, cats:cats.map(box), catRight:Math.round(Math.max(...cats.map(c=>c.getBoundingClientRect().right))), catLeft:Math.round(Math.min(...cats.map(c=>c.getBoundingClientRect().left))),
      examCls:document.querySelector('.exams-grid').className, examCols:new Set(exams.map(e=>Math.round(e.getBoundingClientRect().x))).size, examN:exams.length,
      qN:q.length, sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth};
  });
  console.log(w, JSON.stringify(d));
  await p.close();
 }
 const p=await b.newPage(); await p.setViewport({width:1440,height:900});
 await p.goto(U+'#packages',{waitUntil:'networkidle2',timeout:180000});
 await new Promise(r=>setTimeout(r,1500));
 const a=await p.evaluate(()=>{const sec=document.querySelector('#packages');const h2=sec.querySelector('h2');const head=document.querySelector('header');
  return {h2Top:Math.round(h2.getBoundingClientRect().top),headerBottom:Math.round(head.getBoundingClientRect().bottom)};});
 console.log('anchor', JSON.stringify(a));
 await p.screenshot({path:'/downloads/live-anchor-after.png'});
 await p.close();
 const p2=await b.newPage(); await p2.setViewport({width:1440,height:900,deviceScaleFactor:2});
 await p2.goto(U,{waitUntil:'networkidle2',timeout:180000});
 await p2.evaluate(()=>localStorage.setItem('ma-theme','dark'));
 await p2.reload({waitUntil:'networkidle2',timeout:180000});
 const H2=await p2.evaluate(()=>document.body.scrollHeight);
 for(let y=0;y<H2;y+=500){await p2.evaluate(yy=>window.scrollTo(0,yy),y);await new Promise(r=>setTimeout(r,70));}
 await p2.evaluate(()=>{document.querySelectorAll('.rv').forEach(e=>e.classList.add('in'));window.scrollTo(0,0);});
 await new Promise(r=>setTimeout(r,1000));
 const el=await p2.$('#packages'); await el.screenshot({path:'/downloads/live-packages-fixed-2x.png'});
 await p2.screenshot({path:'/downloads/live-home-1440-dark.png',fullPage:true});
 await p2.close();
 await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
