const fs = require('fs');
const path = require('path');
const db = require('../src/db');

const ASSETS = process.env.ASSETS_DIR || '/tmp/site/assets';

async function insertFile(name, mime, isPublic) {
  const full = path.join(ASSETS, name);
  const buf = fs.readFileSync(full);
  const row = await db.one(
    'insert into files (name, mime, size, data_b64, is_public) values ($1,$2,$3,$4,$5) returning id',
    [name, mime, buf.length, buf.toString('base64'), !!isPublic]
  );
  console.log('file', name, buf.length, 'bytes -> id', row.id);
  return row.id;
}

const LESSONS = [
  {
    title: 'نماذج للحضارات القديمة بالشرق الأدنى',
    summary:
      'عوامل قيام الحضارات في آسيا، وحضارات بلاد العراق القديم، والحضارة الفينيقية، وصلتها بمصر.',
    pdf: 'lesson1-trifold.pdf',
    q: [
      { t: 'ما عاصمة الحضارة السومرية في جنوب العراق؟', o: ['أور', 'أكاد', 'بابل', 'آشور'], a: 0, e: 'السومرية: جنوب العراق على ضفاف الفرات وعاصمتها أور.' },
      { t: 'من الذين أسسوا أول مملكة موحدة في عهد سرجون الأول؟', o: ['الآشوريون', 'الأكاديون', 'الفينيقيون', 'السومريون'], a: 1, e: 'الأكاديون أسسوا أول مملكة موحدة وعاصمتهم أكاد.' },
      { t: 'ابتكر الفينيقيون أبجدية من كم حرفًا؟', o: ['٢٢ حرفًا', '٢٩ حرفًا', '٢٤ حرفًا', '٣٠ حرفًا'], a: 0, e: 'أبجدية من ٢٢ حرفًا انتقلت إلى الإغريق ثم أوروبا.' },
    ],
  },
  {
    title: 'نماذج لحضارات بلاد اليمن القديم',
    summary: 'عوامل قيام حضارات اليمن القديم: معين وسبأ وحمير، وملامحها وتواصلها مع مصر ونهايتها.',
    pdf: 'lesson2-trifold.pdf',
    q: [
      { t: 'ما عاصمة مملكة سبأ؟', o: ['قرناو', 'مأرب', 'ريدان', 'ظفار'], a: 1, e: 'سبأ اتخذت من مأرب عاصمة لها، وبنت السدود مثل سد مأرب.' },
      { t: 'كم حرفًا في الخط المسند (الأبجدية الحميرية)؟', o: ['٢٢ حرفًا', '٢٦ حرفًا', '٢٩ حرفًا', '٣٢ حرفًا'], a: 2, e: 'الأبجدية الحميرية المعروفة بالخط المسند من ٢٩ حرفًا.' },
      { t: 'ماذا كانت دولة معين تصدّر لمصر؟', o: ['الكتان والذهب', 'القمح والشعير', 'الأخشاب', 'البخور والمر'], a: 3, e: 'صدّرت معين البخور والمر، واستوردت من مصر الكتان والذهب.' },
    ],
  },
  {
    title: 'نماذج للحضارات القديمة بالشرق الأقصى',
    summary: 'الحضارة الهندية على وادي نهر السند، والحضارة الصينية على نهر هوانج هو، وإنجازاتهما.',
    pdf: 'lesson3-trifold.pdf',
    q: [
      { t: 'في أي وادٍ نشأت الحضارة الصينية القديمة؟', o: ['وادي نهر السند', 'وادي نهر هوانج هو', 'وادي النيل', 'وادي الفرات'], a: 1, e: 'نشأت الحضارة الصينية في وادي نهر هوانج هو.' },
      { t: 'أي أسرة وحّدت الدويلات المتنازعة تحت سلطة مركزية واحدة؟', o: ['أسرة تشين', 'أسرة سبأ', 'الأكاديون', 'الأمويون'], a: 0, e: 'استطاعت أسرة تشين توحيد الدويلات تحت سلطة مركزية.' },
      { t: 'أي مما يلي من اختراعات الصينيين القدماء؟', o: ['الزقورات', 'الخط المسند', 'البوصلة', 'الكتابة المسمارية'], a: 2, e: 'الورق وفن الطباعة والبوصلة والبارود.' },
    ],
  },
  {
    title: 'الحضارة الإسلامية',
    summary: 'عوامل قيام الحضارة الإسلامية، ونظام الخلافة (الراشدة والأموية والعباسية)، وملامحها وتواصلها.',
    pdf: 'lesson4-trifold.pdf',
    q: [
      { t: 'ما عاصمة الدولة الأموية؟', o: ['بغداد', 'المدينة', 'دمشق', 'القاهرة'], a: 2, e: 'معاوية بن أبي سفيان أسس الدولة الأموية وجعل دمشق عاصمتها.' },
      { t: 'من الخليفة العباسي الذي أسس بيت الحكمة في بغداد؟', o: ['هارون الرشيد', 'معاوية بن أبي سفيان', 'أبو بكر الصديق', 'سيف بن ذي يزن'], a: 0, e: 'بيت الحكمة أسسه الخليفة العباسي هارون الرشيد.' },
      { t: 'ما أول دستور مكتوب وضعه الرسول ﷺ في المدينة؟', o: ['شريعة حمورابي', 'صحيفة المدينة', 'الخط المسند', 'جدول الضرب'], a: 1, e: 'صحيفة المدينة نظمت العلاقة بين المسلمين وغيرهم من سكان المدينة.' },
    ],
  },
];

async function main() {
  await db.init();
  const count = await db.one('select count(*)::int as n from units');
  if (count.n > 0) {
    console.log('Seed skipped: units already exist (' + count.n + ')');
    return;
  }

  const heroId = await insertFile('teacher-hero.jpg', 'image/jpeg', true);
  const logoId = await insertFile('logo.jpg', 'image/jpeg', true);
  const qrId = await insertFile('qr.jpg', 'image/jpeg', true);
  await db.setSettings({
    hero_file_id: String(heroId),
    logo_file_id: String(logoId),
    qr_file_id: String(qrId),
  });

  const unit = await db.one('insert into units (title, sort) values ($1,$2) returning id', [
    'الوحدة الثانية: نماذج من الحضارات القديمة',
    1,
  ]);
  console.log('unit', unit.id);

  let sort = 1;
  for (const lesson of LESSONS) {
    let fileId = null;
    try {
      fileId = await insertFile(lesson.pdf, 'application/pdf', false);
    } catch (e) {
      console.log('missing pdf', lesson.pdf);
    }
    const row = await db.one(
      'insert into lessons (unit_id, title, summary, video_url, file_id, sort) values ($1,$2,$3,$4,$5,$6) returning id',
      [unit.id, lesson.title, lesson.summary, null, fileId, sort++]
    );
    let qs = 1;
    for (const q of lesson.q) {
      await db.all('insert into questions (lesson_id, text, options, correct, explain, sort) values ($1,$2,$3,$4,$5,$6)', [
        row.id,
        q.t,
        JSON.stringify(q.o),
        q.a,
        q.e,
        qs++,
      ]);
    }
    console.log('lesson', row.id, lesson.title);
  }

  const pkg = await db.one('insert into packages (name, price, days, active) values ($1,$2,$3,true) returning id', [
    'باقة الوحدة الثانية — الترم الأول',
    150,
    90,
  ]);
  const lessons = await db.all('select id from lessons order by sort, id');
  for (const l of lessons) {
    await db.all('insert into package_lessons (package_id, lesson_id) values ($1,$2) on conflict do nothing', [pkg.id, l.id]);
  }
  console.log('package', pkg.id, 'with', lessons.length, 'lessons');
  console.log('DONE');
}

main().catch(function (e) {
  console.error('SEED FAILED', e);
  process.exit(1);
});
