const puppeteer = require('puppeteer-core');
const fs = require('fs');
const { watermark } = require('./src/watermark');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.setContent(`<html dir="rtl"><body style="font-family:sans-serif;padding:40px">
  <h1>مذكرة التاريخ — الصف الثاني الإعدادي</h1>
  <p>الوحدة الأولى: الحضارات القديمة في الشرق الأدنى.</p>
  <p>سؤال: اشرح أهمية نهر النيل في قيام الحضارة المصرية القديمة.</p>
  <p>الإجابة: قامت الحضارة المصرية على ضفاف النيل بسبب خصوبة التربة وانتظام الفيضان.</p>
  </body></html>`);
  const raw = await p.pdf({ format: 'A4' });
  await b.close();
  fs.writeFileSync('/tmp/raw.pdf', raw);
  const out = await watermark(raw, 'يوسف أحمد علي', '01012345678');
  fs.writeFileSync('/downloads/wm-test.pdf', out);
  console.log(JSON.stringify({ rawKB: Math.round(raw.length / 1024), outKB: Math.round(out.length / 1024) }));
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
