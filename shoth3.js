const puppeteer = require('puppeteer-core');
const B='http://localhost:3000';
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
 const prep=async(t)=>{
   await p.goto(B+'/',{waitUntil:'networkidle2'});
   await p.evaluate(tt=>localStorage.setItem('ma-theme',tt),t);
   await p.reload({waitUntil:'networkidle2'});
   const h=await p.evaluate(()=>document.body.scrollHeight);
   for(let y=0;y<h;y+=600){await p.evaluate(yy=>window.scrollTo(0,yy),y);await new Promise(r=>setTimeout(r,80));}
   await p.evaluate(()=>window.scrollTo(0,0)); await new Promise(r=>setTimeout(r,900));
 };
 const shot=async(sel,path)=>{const el=await p.$(sel); if(!el){console.log('missing',sel);return;} await el.scrollIntoView(); await new Promise(r=>setTimeout(r,450)); await el.screenshot({path});};
 for (const t of ['dark','light']) {
   await prep(t);
   await p.screenshot({path:'/downloads/h3-home-'+t+'.png', fullPage:true});
   for (const [sel,name] of [['#reviews','reviews'],['#books','books'],['#notes','notes'],['#ancient','ancient'],['#english','english']]) {
     await shot(sel,'/downloads/h3-'+name+'-'+t+'.png');
   }
   await shot('#numbers','/downloads/h3-numbers-'+t+'.png');
   await shot('#why','/downloads/h3-why-'+t+'.png');
   await shot('#faq','/downloads/h3-faq-'+t+'.png');
   await shot('#contact','/downloads/h3-contact-'+t+'.png');
 }
 const info=await p.evaluate(()=>({logo:document.querySelector('.brand img')?.getAttribute('src'), footerImg:document.querySelector('footer img')?.getAttribute('src'), bands:document.querySelectorAll('.band').length, poster:document.querySelector('.poster')?.getAttribute('src')}));
 console.log(JSON.stringify({errs,info}));
 await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
