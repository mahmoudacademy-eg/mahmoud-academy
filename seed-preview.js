/* PREVIEW/TEST DATA ONLY. Refuses to run against any database whose name does not
   contain "test". Never run this against the live academy database. */
const { neon } = require('@neondatabase/serverless');
const fs = require('fs');
const url = fs.readFileSync('/tmp/dbtest.txt', 'utf8').trim();
const dbName = (url.match(/\/([^/?\s]+)(\?|$)/) || [])[1] || '';
if (!/test/i.test(dbName)) { console.error('refusing: not a test database:', dbName); process.exit(1); }
const sql = neon(url);

const UNITS = [
  { title: 'تاريخ — أولى إعدادي — الترم الأول', lessons: [
    'الوحدة الأولى: الحضارات القديمة في العالم',
    'الحضارة المصرية القديمة وأهم إنجازاتها',
    'حضارة بلاد الرافدين',
    'حضارة شبه الجزيرة العربية',
    'حضارة بلاد الشام والعراق القديم',
  ]},
  { title: 'جغرافيا — أولى إعدادي — الترم الأول', lessons: [
    'الوحدة الأولى: الموقع والمساحة',
    'قارة إفريقيا: الموقع والأهمية',
    'التضاريس والمناخ في إفريقيا',
    'الموارد الطبيعية والكشف الجغرافي',
    'السكان والأنشطة الاقتصادية',
  ]},
  { title: 'دراسات اجتماعية — أولى إعدادي', lessons: [
    'الوحدة الأولى: المجتمع المصري القديم',
    'النيل وقيام الحضارة',
    'الحياة اليومية عند المصري القديم',
    'الزراعة والصناعة في مصر القديمة',
    'التجارة والعلاقات الخارجية',
  ]},
  { title: 'Social Studies in English — Grade 7', lessons: [
    'Unit 1: Ancient Civilizations',
    'The Nile and the Rise of Egypt',
    'Mesopotamia: Land Between Rivers',
    'Trade Routes of the Ancient World',
    'Geography Skills: Reading Maps',
  ]},
];
const SUMMARIES = [
  'شرح مبسط للدرس مع ملخص في صفحة واحدة وأسئلة الوزارة محلولة.',
  'أهم النقاط والأسباب والنتائج، مع خرائط وجداول توضيحية.',
  'درس مصور بيشرح الفكرة من الأول، ومعه مطوية مراجعة PDF.',
  'مقارنة بين الحضارات وأهم ما يميز كل واحدة، وأسئلة متوقعة.',
  'تدريبات على الدرس وامتحان قصير بتصحيح فوري بعد الفيديو.',
];
const QS = [
  { text: 'ما أهم عامل قامت عليه الحضارة المصرية القديمة؟', options: ['نهر النيل','البحر الأحمر','الصحراء الغربية','البحر المتوسط'], correct: 0, explain: 'نهر النيل هو العامل الأساسي في قيام الحضارة المصرية.' },
  { text: 'أين قامت حضارة بلاد الرافدين؟', options: ['بين النيل والفرات','بين دجلة والفرات','على ساحل البحر المتوسط','في شبه الجزيرة العربية'], correct: 1, explain: 'بلاد الرافدين بين نهري دجلة والفرات.' },
  { text: 'أي مما يلي يعد من موارد إفريقيا الطبيعية؟', options: ['الثلج','البترول والذهب','الأنهار الجليدية','الغابات الصنوبرية'], correct: 1, explain: 'إفريقيا غنية بالبترول والذهب والمعادن.' },
  { text: 'ماذا نعني بالموقع الفلكي؟', options: ['موقع المكان بالنسبة للبحار','موقع المكان بالنسبة لدوائر العرض وخطوط الطول','موقع المكان بالنسبة للدول المجاورة','ارتفاع المكان عن سطح البحر'], correct: 1, explain: 'الموقع الفلكي يحدد بدوائر العرض وخطوط الطول.' },
  { text: 'What is a delta?', options: ['A mountain range','A fan-shaped area at a river mouth','A desert plain','A type of climate'], correct: 1, explain: 'A delta forms where a river meets the sea.' },
];

(async () => {
  await sql`delete from questions`;
  await sql`delete from package_lessons`;
  await sql`delete from lessons`;
  await sql`delete from units`;
  await sql`delete from products`;
  await sql`delete from packages`;

  let unitSort = 0;
  for (const u of UNITS) {
    unitSort++;
    const [unit] = await sql`insert into units (title, sort) values (${u.title}, ${unitSort}) returning id`;
    let sort = 0;
    for (const title of u.lessons) {
      sort++;
      const [lesson] = await sql`insert into lessons (unit_id, title, summary, sort)
        values (${unit.id}, ${title}, ${SUMMARIES[(sort - 1) % SUMMARIES.length]}, ${sort}) returning id`;
      for (let k = 0; k < 3; k++) {
        const q = QS[(sort + k) % QS.length];
        await sql`insert into questions (lesson_id, text, options, correct, explain, sort)
          values (${lesson.id}, ${q.text}, ${JSON.stringify(q.options)}::jsonb, ${q.correct}, ${q.explain}, ${k + 1})`;
      }
    }
  }
  /* Link each package to its own subject's lessons so a card's lesson count matches
     what its name and price promise: full term = everything, single subject = its unit. */
  const unitRows = await sql`select id, title from units order by sort`;
  const lessonsByUnit = {};
  for (const u of unitRows) lessonsByUnit[u.id] = await sql`select id from lessons where unit_id = ${u.id} order by sort`;
  const allLessons = await sql`select id from lessons order by id`;
  function unitFor(keyword) {
    const u = unitRows.find(function (x) { return String(x.title).includes(keyword); });
    return u ? lessonsByUnit[u.id] : [];
  }
  const PKGS = [
    { name: 'باقة الترم الأول الكاملة — أولى إعدادي', price: 450, days: 120, tier: 'gold', booklets: true, set: allLessons },
    { name: 'باقة التاريخ — الترم الأول', price: 200, days: 90, tier: 'silver', booklets: false, set: unitFor('تاريخ') },
    { name: 'باقة الجغرافيا — الترم الأول', price: 200, days: 90, tier: 'silver', booklets: false, set: unitFor('جغرافيا') },
    { name: 'باقة الدراسات الاجتماعية — الترم الأول', price: 250, days: 90, tier: 'silver', booklets: false, set: unitFor('دراسات اجتماعية') },
  ];
  for (const p of PKGS) {
    const [row] = await sql`insert into packages (name, price, days, active, tier, includes_booklets)
      values (${p.name}, ${p.price}, ${p.days}, true, ${p.tier}, ${p.booklets}) returning id`;
    for (const l of p.set) await sql`insert into package_lessons (package_id, lesson_id) values (${row.id}, ${l.id})`;
    console.log('package ->', p.set.length, 'lessons:', p.name);
  }
  const PRODUCTS = [
    { title: 'مذكرة التاريخ — أولى إعدادي — الترم الأول', price: 60, kind: 'digital', desc: 'مذكرة كاملة للترم الأول، تفتح PDF في حسابك على طول.' },
    { title: 'مطوية مراجعة — الجغرافيا', price: 40, kind: 'digital', desc: 'ملخص في صفحة واحدة لكل درس، جاهزة للطباعة.' },
    { title: 'مراجعة نهائية — الدراسات الاجتماعية', price: 45, kind: 'digital', desc: 'أسئلة الوزارة محلولة ومراجعة مركزة قبل الامتحان.' },
    { title: 'Social Studies Workbook — Grade 7', price: 75, kind: 'digital', desc: 'Worksheets and revision sheets in English.' },
    { title: 'ملزمة الدراسات الاجتماعية مطبوعة', price: 120, kind: 'printed', desc: 'نسخة مطبوعة بتتسلّم في الحصة، الكمية محدودة.' },
    { title: 'مطوية المراجعة النهائية مطبوعة', price: 90, kind: 'printed', desc: 'مطوية مطبوعة ملونة، تستلمها قبل الامتحان.' },
  ];
  let sort = 0;
  for (const p of PRODUCTS) {
    sort++;
    await sql`insert into products (title, description, price, kind, active, sort, grade, stock)
      values (${p.title}, ${p.desc}, ${p.price}, ${p.kind}, true, ${sort}, ${''}, ${p.kind === 'printed' ? 20 : null})`;
  }
  const counts = await sql`select
    (select count(*)::int from units) units,
    (select count(*)::int from lessons) lessons,
    (select count(*)::int from questions) questions,
    (select count(*)::int from packages) packages,
    (select count(*)::int from products) products`;
  console.log('SEEDED', JSON.stringify(counts[0]));
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
