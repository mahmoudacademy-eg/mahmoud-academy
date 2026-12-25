const puppeteer = require('puppeteer-core');
const B = 'http://localhost:3000';
const AP = 'p-9u8ejssafw9n';
async function login(page, url, vals){
  await page.goto(B+url,{waitUntil:'networkidle2'});
  const ins = await page.$$('form input');
  for(let i=0;i<vals.length&&i<ins.length;i++) await ins[i].type(vals[i]);
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle2'}), page.click('form button[type=submit]')]);
}
(async () => {
  const b = await puppeteer.launch({ executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true});

  // login as owner and upload the test photos through the real settings form
  await login(p,'/'+AP+'/login',['own@test.com','OwnerPass123']);
  await p.goto(B+'/'+AP+'/passcode',{waitUntil:'networkidle2'});
  const q = await p.$('form input');
  if(q){ await q.type('Secret99'); await Promise.all([p.waitForNavigation({waitUntil:'networkidle2'}), p.click('form button[type=submit]')]); }
  await p.goto(B+'/'+AP+'/settings',{waitUntil:'networkidle2'});
  const up = async (name, file) => {
    const input = await p.$('input[type=file][name="'+name+'"]');
    if (input) await input.uploadFile(file);
  };
  await up('hero','/downloads/test-portrait-1.png');
  await up('hero2','/downloads/test-portrait-2.png');
  await up('band1','/downloads/test-band-1.png');
  await up('band2','/downloads/test-band-2.png');
  await Promise.all([p.waitForNavigation({waitUntil:'networkidle2', timeout:60000}), p.click('form button[type=submit]')]);
  console.log('settings saved:', p.url());
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
