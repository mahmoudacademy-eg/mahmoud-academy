const puppeteer=require('puppeteer-core');
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
 await p.goto('http://localhost:3000/p-9u8ejssafw9n/login',{waitUntil:'networkidle2'});
 await p.type('input[name=email]','own@test.com'); await p.type('input[name=password]','OwnerPass123');
 await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}),p.click('button[type=submit]')]);
 if(await p.$('input[name=passcode]')){ await p.type('input[name=passcode]','Secret99'); await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}),p.click('button[type=submit]')]); }
 await new Promise(r=>setTimeout(r,700));
 await p.screenshot({path:'/downloads/admin-support.png',fullPage:true});
 const sup=await p.evaluate(()=>{const h=[...document.querySelectorAll('h2')].find(x=>x.textContent.includes('الدعم'));return h?h.parentElement.innerText.slice(0,400):'NOT FOUND';});
 console.log(JSON.stringify({url:p.url(),sup}));
 await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
