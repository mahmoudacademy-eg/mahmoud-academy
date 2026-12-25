const fs = require('fs');
const db = require('./src/db');
(async () => {
  await db.init();
  const existing = await db.one('select count(*)::int as n from products');
  if (existing.n > 0) { console.log('products already', existing.n); process.exit(0); }
  async function file(path, name, mime, pub) {
    const b64 = fs.readFileSync(path).toString('base64');
    const r = await db.one('insert into files (name, mime, size, data_b64, is_public) values ($1,$2,$3,$4,$5) returning id', [name, mime, fs.statSync(path).size, b64, pub]);
    return r.id;
  }
  const c1 = await file('/tmp/cover1.png', 'cover1.png', 'image/png', true);
  const c2 = await file('/tmp/cover2.png', 'cover2.png', 'image/png', true);
  const pdf = await file('/tmp/sheet.pdf', 'review.pdf', 'application/pdf', false);
  await db.all("insert into products (title, description, price, kind, cover_file_id, file_id, stock, active, sort) values ($1,$2,$3,'digital',$4,$5,null,true,1)",
    ['مطوية مراجعة الوحدة الأولى', 'ملف PDF فيه ملخص الوحدة الأولى وأسئلة الوزارة محلولة، جاهز للطباعة. الملف بيتفتح في حسابك بعد تأكيد الدفع.', 40, c1, pdf]);
  await db.all("insert into products (title, description, price, kind, cover_file_id, file_id, stock, active, sort) values ($1,$2,$3,'printed',$4,null,$5,true,2)",
    ['ملزمة الوحدة الأولى مطبوعة', 'نسخة مطبوعة من ملزمة الوحدة الأولى، بتتسلّم في الحصة. الكمية محدودة.', 120, c2, 15]);
  console.log('seeded');
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
