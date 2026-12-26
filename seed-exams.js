/* PREVIEW/TEST DATA ONLY. Refuses any database whose name does not contain "test".
   Seeds two exams with questions and a handful of submitted attempts so the exam
   screens can be designed and reviewed. Never run against the live database. */
const { neon } = require('@neondatabase/serverless');
const { hashPassword } = require('./src/auth');
const fs = require('fs');
const url = fs.readFileSync('/tmp/dbtest.txt', 'utf8').trim();
const dbName = (url.match(/\/([^/?\s]+)(\?|$)/) || [])[1] || '';
if (!/test/i.test(dbName)) { console.error('refusing: not a test database:', dbName); process.exit(1); }
const sql = neon(url);

const EXAM1 = {
  title: 'امتحان شامل — الحضارات القديمة',
  grades: ['الصف الأول الإعدادي'],
  description: 'امتحان على الوحدة الأولى: الحضارة المصرية وبلاد الرافدين. الأسئلة التلقائية بتتصحح على طول، والمقالي بيصححه المستر.',
  duration: 20,
  pass: 60,
  questions: [
    { kind: 'mcq', marks: 3, text: 'ما أهم عامل قامت عليه الحضارة المصرية القديمة؟', options: ['نهر النيل', 'البحر الأحمر', 'الصحراء الغربية', 'البحر المتوسط'], correct: 0 },
    { kind: 'mcq', marks: 3, text: 'أين قامت حضارة بلاد الرافدين؟', options: ['بين النيل والفرات', 'بين دجلة والفرات', 'على ساحل البحر المتوسط', 'في شبه الجزيرة العربية'], correct: 1 },
    { kind: 'mcq', marks: 3, text: 'أي مما يلي يعد من موارد إفريقيا الطبيعية؟', options: ['الثلج', 'البترول والذهب', 'الأنهار الجليدية', 'الغابات الصنوبرية'], correct: 1 },
    { kind: 'tf', marks: 2, text: 'نهر النيل يمر بالسودان ومصر قبل ما يصب في البحر المتوسط.', correct: 0 },
    { kind: 'tf', marks: 2, text: 'الحضارة المصرية القديمة قامت على ضفاف نهر دجلة.', correct: 1 },
    { kind: 'essay', marks: 7, text: 'اشرح في سطرين ازاي نهر النيل ساعد على قيام الحضارة المصرية القديمة.' },
  ],
};
const EXAM2 = {
  title: 'امتحان سريع — الجغرافيا',
  grades: ['الصف الرابع الابتدائي'],
  description: 'مراجعة سريعة على درس قارة إفريقيا: الموقع والأهمية.',
  duration: 10,
  pass: 50,
  questions: [
    { kind: 'mcq', marks: 2, text: 'ماذا نعني بالموقع الفلكي؟', options: ['موقع المكان بالنسبة للبحار', 'موقع المكان بدوائر العرض وخطوط الطول', 'موقع المكان بالنسبة للدول المجاورة', 'ارتفاع المكان عن سطح البحر'], correct: 1 },
    { kind: 'mcq', marks: 2, text: 'أي الدول التالية يمر بها نهر النيل؟', options: ['السودان', 'المغرب', 'الجزائر', 'ليبيا'], correct: 0 },
    { kind: 'mcq', marks: 2, text: 'أكبر قارة من حيث عدد السكان بعد آسيا هي:', options: ['أوروبا', 'إفريقيا', 'أمريكا الشمالية', 'أستراليا'], correct: 1 },
  ],
};

const STUDENTS = [
  { name: 'أحمد محمود', phone: '01091000001', grade: 'الصف الأول الإعدادي' },
  { name: 'مريم سيد', phone: '01091000002', grade: 'الصف الأول الإعدادي' },
  { name: 'يوسف عبد الرحمن', phone: '01091000003', grade: 'الصف الأول الإعدادي' },
  { name: 'سلمى إبراهيم', phone: '01091000004', grade: 'الصف الأول الإعدادي' },
  { name: 'كريم فتحي', phone: '01091000005', grade: 'الصف الأول الإعدادي' },
  { name: 'سارة خالد', phone: '01091000006', grade: 'الصف الرابع الابتدائي' },
];
/* how each student did: correct-out-of-objective + essay mark (null = not marked yet) */
const RESULTS = [
  { student: 0, right: [true, true, true, true, true], essay: 'نهر النيل وفّر المياه والطمي للأرض الزراعية، فساعد المصري القديم على الزراعة والاستقرار وبناء حضارة مستقرة على ضفتيه.', essayMark: 6, days: 3 },
  { student: 1, right: [true, true, false, true, true], essay: 'النيل كان بيوفر المية والطمي عشان يزرعوا، والزراعة خلّتهم يستقروا.', essayMark: 5, days: 2 },
  { student: 2, right: [true, false, true, false, true], essay: 'النيل ساعدهم في الزراعة والملاحة والتجارة.', essayMark: null, days: 1 },
  { student: 3, right: [true, true, true, true, false], essay: 'الطمي جعل الأرض خصبة والمياه ساعدت على الزراعة والتنقل.', essayMark: 7, days: 1 },
];

(async () => {
  await sql`delete from exams`;
  await sql`delete from users where role = 'student' and phone in ('01091000001','01091000002','01091000003','01091000004','01091000005','01091000006')`;

  async function makeExam(def) {
    const [e] = await sql`insert into exams (title, description, duration_minutes, pass_mark, active, grades)
      values (${def.title}, ${def.description}, ${def.duration}, ${def.pass}, true, ${def.grades || []}) returning id`;
    let sort = 0;
    const ids = [];
    let total = 0;
    for (const q of def.questions) {
      sort++;
      total += q.marks;
      const [row] = await sql`insert into exam_questions (exam_id, kind, text, options, correct, marks, sort)
        values (${e.id}, ${q.kind}, ${q.text}, ${q.options ? JSON.stringify(q.options) : null}::jsonb, ${q.correct == null ? null : q.correct}, ${q.marks}, ${sort}) returning id`;
      ids.push({ ...q, id: row.id });
    }
    await sql`update exams set total_marks = ${total} where id = ${e.id}`;
    return { id: e.id, questions: ids, total };
  }

  const exam1 = await makeExam(EXAM1);
  const exam2 = await makeExam(EXAM2);
  console.log('exam1', exam1.id, 'total', exam1.total, '| exam2', exam2.id, 'total', exam2.total);

  const studentIds = [];
  for (const st of STUDENTS) {
    const [u] = await sql`insert into users (role, name, phone, grade, password_hash)
      values ('student', ${st.name}, ${st.phone}, ${st.grade}, ${hashPassword('sample-' + st.phone)}) returning id`;
    studentIds.push(u.id);
  }

  const objective = exam1.questions.filter((q) => q.kind !== 'essay');
  const essay = exam1.questions.find((q) => q.kind === 'essay');
  for (const r of RESULTS) {
    const sid = studentIds[r.student];
    const started = new Date(Date.now() - r.days * 86400000);
    const submitted = new Date(started.getTime() + 17 * 60000);
    let auto = 0;
    const [att] = await sql`insert into exam_attempts (exam_id, student_id, started_at, submitted_at, auto_score, manual_score, total_marks, graded_at)
      values (${exam1.id}, ${sid}, ${started.toISOString()}, ${submitted.toISOString()}, 0, ${r.essayMark}, ${exam1.total}, ${r.essayMark == null ? null : submitted.toISOString()}) returning id`;
    for (let i = 0; i < objective.length; i++) {
      const q = objective[i];
      const ok = r.right[i];
      const picked = ok ? q.correct : (Number(q.correct) + 1) % (q.kind === 'tf' ? 2 : (q.options || []).length);
      const awarded = ok ? q.marks : 0;
      auto += awarded;
      await sql`insert into exam_answers (attempt_id, question_id, picked, awarded) values (${att.id}, ${q.id}, ${picked}, ${awarded})`;
    }
    await sql`insert into exam_answers (attempt_id, question_id, answer, awarded) values (${att.id}, ${essay.id}, ${r.essay}, ${r.essayMark})`;
    await sql`update exam_attempts set auto_score = ${auto} where id = ${att.id}`;
  }
  console.log('seeded attempts', RESULTS.length, 'students', studentIds.length);
  const counts = await sql`select (select count(*)::int from exams) exams, (select count(*)::int from exam_questions) questions, (select count(*)::int from exam_attempts) attempts`;
  console.log('SEEDED', JSON.stringify(counts[0]));
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
