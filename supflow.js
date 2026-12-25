const puppeteer=require('puppeteer-core');
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});
 await p.goto('http://localhost:3000/login',{waitUntil:'networkidle2'});
 await p.type('input[name=phone]','01099990001'); await p.type('input[name=password]','another123');
 await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}),p.click('button[type=submit]')]);
 await p.click('#supBtn'); await new Promise(r=>setTimeout(r,300));
 await p.evaluate(()=>{document.querySelectorAll('.sup-opt input')[3].checked=true;});
 await p.type('.sup-form textarea','جربت أدفع بالفيزا ومشتغلتش');
 await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}),p.click('.sup-form button[type=submit]')]);
 const flash=await p.evaluate(()=>document.querySelector('.flash')?.textContent||'');
 await p.screenshot({path:'/downloads/sup-after.png'});
 // owner dashboard
 await p.goto('http://localhost:3000/logout',{waitUntil:'networkidle2'});
 await p.goto('http://localhost:3000/p-9u8ejssafw9n/login',{waitUntil:'networkidle2'});
 await p.type('input[name=email]','own@test.com'); await p.type('input[name=password]','OwnerPass123');
 await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}),p.click('button[type=submit]')]);
 await new Promise(r=>setTimeout(r,700));
 await p.screenshot({path:'/downloads/admin-support.png',fullPage:true});
 const sup=await p.evaluate(()=>{const t=[...document.querySelectorAll('h2')].find(h=>h.textContent.includes('الدعم'));return t?t.parentElement.innerText.slice(0,300):'NOT FOUND';});
 console.log(JSON.stringify({flash,sup}));
 await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
