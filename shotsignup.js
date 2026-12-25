const puppeteer=require('puppeteer-core');
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();
 await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
 for(const t of ['dark','light']){
  await p.goto('https://mahmoud-academy.onrender.com/signup',{waitUntil:'networkidle2',timeout:120000});
  await p.evaluate(x=>localStorage.setItem('ma-theme',x),t); await p.reload({waitUntil:'networkidle2',timeout:120000});
  await new Promise(r=>setTimeout(r,800));
  await p.screenshot({path:`/downloads/signup-${t}.png`,fullPage:true});
 }
 console.log(JSON.stringify(await p.evaluate(()=>({opts:[...document.querySelectorAll('select[name=grade] option')].length, name:document.querySelector('label[for=f_name]').textContent}))));
 await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
