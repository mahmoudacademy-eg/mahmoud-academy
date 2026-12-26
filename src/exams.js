/* Electronic exams.
   The owner builds an exam in the panel: questions with their marks, the duration,
   the pass mark. The student takes it against a server-side deadline, the objective
   questions are graded the moment he submits, and essays wait for the owner's own
   marks. Nothing here is graded by approximation. */
const db = require('./db');
const ui = require('./ui');

const { esc, field, pill, layout } = ui;

function clean(v, max) {
  return String(v == null ? '' : v).trim().slice(0, max || 500);
}
function intOf(v, def, min, max) {
  const n = parseInt(String(v == null ? '' : v), 10);
  if (!Number.isFinite(n)) return def;
  if (min != null && n < min) return min;
  if (max != null && n > max) return max;
  return n;
}

const KIND = { mcq: 'اختيار من متعدد', tf: 'صح أو خطأ', essay: 'مقالي' };
const TF_LABELS = ['صح', 'خطأ'];
const LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

async function render(req, res, opts) {
  const s = await db.getSettings();
  const p2 = require('./phase2');
  res.send(layout({ title: opts.title, user: req.user, active: '/admin', body: p2.tabs(opts.active) + opts.body, s, query: req.query }));
}

async function recalc(examId) {
  await db.all(
    'update exams set total_marks = coalesce((select sum(marks) from exam_questions where exam_id = $1), 0) where id = $1',
    [examId]
  );
}
async function getExam(id) {
  return db.one('select * from exams where id = $1', [id]);
}
async function getQuestions(examId) {
  return db.all('select * from exam_questions where exam_id = $1 order by sort, id', [examId]);
}
function optionsOf(q) {
  return Array.isArray(q.options) ? q.options : [];
}
function marksOf(qs) {
  return qs.reduce(function (a, q) { return a + Number(q.marks || 0); }, 0);
}

/* An exam carries the grades it is for. No grades on the row means the exam is
   general and shows to every student; one or more means only those grades. */
function gradesOf(exam) {
  const g = exam && Array.isArray(exam.grades) ? exam.grades : [];
  return g.filter(function (x) { return ui.GRADES.indexOf(x) >= 0; });
}
function gradesFromBody(body) {
  if (body && body.all_grades) return [];
  let v = body ? body.grades : null;
  if (v == null) return [];
  if (!Array.isArray(v)) v = [v];
  return v.filter(function (x) { return ui.GRADES.indexOf(x) >= 0; });
}
function gradeText(exam) {
  const g = gradesOf(exam);
  if (!g.length) return 'كل الصفوف';
  if (g.length === 1) return g[0];
  if (g.length === 2) return g.join(' · ');
  return ui.ar(g.length) + ' صفوف';
}
function visibleTo(exam, grade) {
  const g = gradesOf(exam);
  if (!g.length) return true;
  return !!grade && g.indexOf(grade) >= 0;
}
function gradePicker(selected) {
  const sel = Array.isArray(selected) ? selected.filter(function (x) { return ui.GRADES.indexOf(x) >= 0; }) : [];
  const all = sel.length === 0;
  const boxes = ui.GRADES.map(function (g) {
    return (
      '<label class="gp-item"><input type="checkbox" name="grades" value="' + esc(g) + '"' +
      (sel.indexOf(g) >= 0 ? ' checked' : '') + (all ? ' disabled' : '') + '><span>' + esc(g) + '</span></label>'
    );
  }).join('');
  return `<div class="gp">
  <label class="f">الصفوف اللي الامتحان ليها</label>
  <label class="gp-all"><input type="checkbox" name="all_grades" value="1" id="gpAll"${all ? ' checked' : ''} onchange="var d=this.checked;document.querySelectorAll('.gp-item input').forEach(function(i){i.disabled=d;if(d)i.checked=false;});"><span>كل الصفوف (امتحان عام)</span></label>
  <div class="gp-grid">${boxes}</div>
  <div class="small muted" style="margin-top:6px">اختار صف واحد أو أكتر، أو سيب "كل الصفوف" عشان يظهر لكل الطلبة.</div>
</div>`;
}

/* ------------------------------ owner: list ------------------------------ */

async function adminList(req, res, next) {
  try {
    const exams = await db.all(`
      select e.*,
             (select count(*)::int from exam_questions q where q.exam_id = e.id) as qcount,
             (select count(*)::int from exam_attempts a where a.exam_id = e.id and a.submitted_at is not null) as subs,
             (select count(*)::int from exam_attempts a where a.exam_id = e.id and a.submitted_at is not null and a.graded_at is null) as pending,
             (select count(*)::int from exam_attempts a where a.exam_id = e.id and a.graded_at is not null) as graded
        from exams e order by e.id desc`);
    const rows = exams
      .map(function (e) {
        return `<tr>
          <td><b>${esc(e.title)}</b>${e.description ? '<div class="small muted">' + esc(e.description).slice(0, 90) + '</div>' : ''}</td>
          <td data-l="الصف">${esc(gradeText(e))}</td>
          <td data-l="أسئلة">${ui.ar(e.qcount)}</td>
          <td data-l="درجات">${ui.ar(e.total_marks)}</td>
          <td data-l="المدة">${ui.ar(e.duration_minutes)} دقيقة</td>
          <td data-l="النجاح">${ui.ar(e.pass_mark)}٪</td>
          <td data-l="تسليمات">${ui.ar(e.subs)}${e.pending ? ' ' + pill(ui.ar(e.pending) + ' بانتظار التصحيح', 'warn') : ''}</td>
          <td data-l="الحالة">${e.active ? pill('مفتوح', 'ok') : pill('مقفول', 'no')}</td>
          <td class="exm-ra"><div class="inline exm-acts">
            <a class="btn sm" href="/admin/exams/${e.id}">تعديل</a>
            <a class="btn ghost sm" href="/admin/exams/${e.id}/results">النتائج</a>
            <form method="post" action="/admin/exams/${e.id}/delete" onsubmit="return confirm('تحذف الامتحان وكل نتائجه؟')"><button class="btn danger sm" type="submit">حذف</button></form>
          </div></td>
        </tr>`;
      })
      .join('');
    const body = `
<h1>الامتحانات الإلكترونية</h1>
<p class="muted">اعمل امتحان، حدد درجات كل سؤال والمدة ودرجة النجاح. الطالب بيحله وبيشوف نتيجته على طول، والأسئلة المقالية بتصححها بنفسك من صفحة النتائج.</p>
<div class="card">
  <h2 style="margin-top:0">امتحان جديد</h2>
  <form class="stack" method="post" action="/admin/exams">
    ${field('اسم الامتحان', 'title', { required: true, placeholder: 'امتحان الوحدة الأولى' })}
    ${field('وصف قصير (اختياري)', 'description', { type: 'textarea', rows: 2 })}
    <div class="row2">
      ${field('المدة بالدقائق', 'duration_minutes', { type: 'number', value: 30, min: 1, required: true })}
      ${field('درجة النجاح ٪', 'pass_mark', { type: 'number', value: 50, min: 1, required: true })}
    </div>
    ${gradePicker([])}
    <button class="btn block" type="submit">أنشئ الامتحان وأضف الأسئلة</button>
  </form>
</div>
<div class="card">
  <h2 style="margin-top:0">امتحاناتك</h2>
  ${exams.length ? '<div class="tblwrap exm-rwrap"><table class="exm-rtable"><thead><tr><th>الامتحان</th><th>الصف</th><th>أسئلة</th><th>درجات</th><th>المدة</th><th>النجاح</th><th>تسليمات</th><th>الحالة</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">مفيش امتحانات لسه. ابدأ بامتحان جديد من الفورم فوق.</p>'}
</div>`;
    await render(req, res, { title: 'الامتحانات', active: '/admin/exams', body });
  } catch (e) {
    next(e);
  }
}

async function examCreate(req, res, next) {
  try {
    const title = clean(req.body.title, 120);
    if (!title) return res.redirect('/admin/exams?err=' + encodeURIComponent('اكتب اسم الامتحان'));
    const row = await db.one(
      'insert into exams (title, description, duration_minutes, pass_mark, active, grades) values ($1,$2,$3,$4,true,$5) returning id',
      [title, clean(req.body.description, 400), intOf(req.body.duration_minutes, 30, 1, 600), intOf(req.body.pass_mark, 50, 1, 100), gradesFromBody(req.body)]
    );
    res.redirect('/admin/exams/' + row.id + '?ok=' + encodeURIComponent('تم إنشاء الامتحان. ضيف الأسئلة دلوقتي.'));
  } catch (e) {
    next(e);
  }
}

async function examSave(req, res, next) {
  try {
    const id = Number(req.params.id);
    const exam = await getExam(id);
    if (!exam) return res.redirect('/admin/exams');
    await db.all(
      'update exams set title = $2, description = $3, duration_minutes = $4, pass_mark = $5, active = $6, lesson_id = $7, group_id = $8, grades = $9 where id = $1',
      [
        id,
        clean(req.body.title, 120) || exam.title,
        clean(req.body.description, 400),
        intOf(req.body.duration_minutes, exam.duration_minutes, 1, 600),
        intOf(req.body.pass_mark, exam.pass_mark, 1, 100),
        req.body.active ? true : false,
        req.body.lesson_id ? Number(req.body.lesson_id) : null,
        req.body.group_id ? Number(req.body.group_id) : null,
        gradesFromBody(req.body),
      ]
    );
    res.redirect('/admin/exams/' + id + '?ok=' + encodeURIComponent('تم الحفظ'));
  } catch (e) {
    next(e);
  }
}

async function examDelete(req, res, next) {
  try {
    await db.all('delete from exams where id = $1', [Number(req.params.id)]);
    res.redirect('/admin/exams?ok=' + encodeURIComponent('تم حذف الامتحان'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ owner: builder ------------------------------ */

function questionForm(examId, q, index) {
  const kind = String(q.kind || 'mcq');
  const opts = optionsOf(q);
  const isNew = !q.id;
  const action = isNew ? '/admin/exams/' + examId + '/questions' : '/admin/exams/' + examId + '/questions/' + q.id;
  const correctOpts = kind === 'tf'
    ? TF_LABELS.map(function (t, i) { return [i, t]; })
    : LETTERS.map(function (l, i) { return [i, 'الاختيار ' + l]; });
  return `<form class="card tight exm-qform" method="post" action="${action}">
  <div class="exm-qhead">
    <span class="exm-num">${isNew ? 'سؤال جديد' : ui.ar(index + 1)}</span>
    <span class="small muted">${isNew ? '' : KIND[kind] || kind}</span>
  </div>
  <div class="row2">
    ${field('نوع السؤال', 'kind', { type: 'select', value: kind, options: [['mcq', KIND.mcq], ['tf', KIND.tf], ['essay', KIND.essay]] })}
    ${field('درجته', 'marks', { type: 'number', value: q.marks != null ? q.marks : 1, min: 1, required: true })}
  </div>
  ${field('نص السؤال', 'text', { type: 'textarea', rows: 2, value: q.text || '', required: true })}
  ${kind === 'mcq'
    ? field('الاختيارات (كل اختيار في سطر)', 'options', { type: 'textarea', rows: 4, value: opts.join('\n'), hint: 'اكتب كل اختيار في سطر لوحده' })
    : ''}
  <div class="row2">
    ${kind === 'essay' ? '' : field('الإجابة الصحيحة', 'correct', { type: 'select', value: q.correct != null ? q.correct : 0, options: correctOpts })}
    ${field('الترتيب', 'sort', { type: 'number', value: q.sort != null ? q.sort : 0, min: 0 })}
  </div>
  <div class="navbtns">
    <button class="btn sm" type="submit">${isNew ? 'أضف السؤال' : 'حفظ السؤال'}</button>
    ${isNew ? '' : '<button class="btn danger sm" type="submit" formaction="' + action + '/delete" onclick="return confirm(\'تحذف السؤال؟\')">حذف</button>'}
  </div>
</form>`;
}

async function examBuilder(req, res, next) {
  try {
    const id = Number(req.params.id);
    const exam = await getExam(id);
    if (!exam) return res.redirect('/admin/exams');
    const qs = await getQuestions(id);
    const lessons = await db.all('select l.id, l.title, u.title as unit_title from lessons l join units u on u.id = l.unit_id order by u.sort, u.id, l.sort, l.id');
    const stats = await db.one(
      `select (select count(*)::int from exam_attempts a where a.exam_id = $1 and a.submitted_at is not null) as subs,
              (select count(*)::int from exam_attempts a where a.exam_id = $1 and a.submitted_at is not null and a.graded_at is null) as pending`,
      [id]
    );
    const total = marksOf(qs);
    const body = `
<h1>${esc(exam.title)}</h1>
<div class="navbtns" style="margin-bottom:10px">
  <a class="btn ghost sm" href="/admin/exams">كل الامتحانات</a>
  <a class="btn sm" href="/admin/exams/${exam.id}/results">نتائج الطلبة${stats.pending ? ' (' + ui.ar(stats.pending) + ' بانتظار تصحيح)' : ''}</a>
  <a class="btn ghost sm" href="/app/exam/${exam.id}" target="_blank">شوفه كطالب</a>
</div>
<div class="card">
  <h2 style="margin-top:0">إعدادات الامتحان</h2>
  <form class="stack" method="post" action="/admin/exams/${exam.id}">
    ${field('اسم الامتحان', 'title', { value: exam.title, required: true })}
    ${field('وصف قصير', 'description', { type: 'textarea', rows: 2, value: exam.description })}
    <div class="row2">
      ${field('المدة بالدقائق', 'duration_minutes', { type: 'number', value: exam.duration_minutes, min: 1, required: true })}
      ${field('درجة النجاح ٪', 'pass_mark', { type: 'number', value: exam.pass_mark, min: 1, required: true })}
    </div>
    ${gradePicker(exam.grades)}
    ${field('مرتبط بدرس (اختياري)', 'lesson_id', { type: 'select', value: exam.lesson_id || '', options: [['', 'من غير ربط بدرس']].concat(lessons.map(function (l) { return [l.id, l.title + ' — ' + l.unit_title]; })) })}
    ${field('المجموعة (للمرحلة الجاية)', 'group_id', { type: 'number', value: exam.group_id || '', hint: 'سيبه فاضي دلوقتي. الحقل موجود عشان امتحان المجموعة الخاص يجي من غير ما نعيد بناء الجدول.' })}
    <label class="opt"><input type="checkbox" name="active" value="1" ${exam.active ? 'checked' : ''}><span>الامتحان مفتوح للطلبة</span></label>
    <button class="btn block" type="submit">حفظ الإعدادات</button>
  </form>
</div>
<div class="card tight">
  <div class="exm-sum">
    <div><b>${ui.ar(qs.length)}</b><span>سؤال</span></div>
    <div><b>${ui.ar(total)}</b><span>درجة كلية</span></div>
    <div><b>${ui.ar(stats.subs)}</b><span>تسليم</span></div>
  </div>
  ${qs.some(function (q) { return q.kind === 'essay'; }) ? '<p class="small muted">فيه أسئلة مقالية: دي بتتصحح بإيدك من صفحة النتائج، مش تلقائي.</p>' : ''}
</div>
${qs.map(function (q, i) { return questionForm(exam.id, q, i); }).join('')}
${questionForm(exam.id, { kind: 'mcq', marks: 1, sort: qs.length + 1 }, qs.length)}
`;
    await render(req, res, { title: exam.title, active: '/admin/exams', body });
  } catch (e) {
    next(e);
  }
}

async function questionSave(req, res, next) {
  try {
    const examId = Number(req.params.id);
    const qid = req.params.qid ? Number(req.params.qid) : null;
    const exam = await getExam(examId);
    if (!exam) return res.redirect('/admin/exams');
    const kind = KIND[req.body.kind] ? String(req.body.kind) : 'mcq';
    const text = clean(req.body.text, 1000);
    if (!text) return res.redirect('/admin/exams/' + examId + '?err=' + encodeURIComponent('اكتب نص السؤال'));
    const marks = intOf(req.body.marks, 1, 1, 100);
    const sort = intOf(req.body.sort, 0, 0, 999);
    let options = null;
    let correct = null;
    if (kind === 'mcq') {
      options = String(req.body.options || '')
        .split('\n')
        .map(function (l) { return l.trim(); })
        .filter(Boolean)
        .slice(0, 6);
      if (options.length < 2) return res.redirect('/admin/exams/' + examId + '?err=' + encodeURIComponent('الاختيار من متعدد محتاج اختيارين على الأقل'));
      correct = intOf(req.body.correct, 0, 0, options.length - 1);
    } else if (kind === 'tf') {
      correct = intOf(req.body.correct, 0, 0, 1);
    }
    if (qid) {
      await db.all(
        'update exam_questions set kind = $3, text = $4, options = $5, correct = $6, marks = $7, sort = $8 where id = $2 and exam_id = $1',
        [examId, qid, kind, text, options ? JSON.stringify(options) : null, correct, marks, sort]
      );
    } else {
      await db.all(
        'insert into exam_questions (exam_id, kind, text, options, correct, marks, sort) values ($1,$2,$3,$4,$5,$6,$7)',
        [examId, kind, text, options ? JSON.stringify(options) : null, correct, marks, sort]
      );
    }
    await recalc(examId);
    res.redirect('/admin/exams/' + examId + '?ok=' + encodeURIComponent(qid ? 'تم حفظ السؤال' : 'تمت إضافة السؤال'));
  } catch (e) {
    next(e);
  }
}

async function questionDelete(req, res, next) {
  try {
    const examId = Number(req.params.id);
    await db.all('delete from exam_questions where id = $1 and exam_id = $2', [Number(req.params.qid), examId]);
    await recalc(examId);
    res.redirect('/admin/exams/' + examId + '?ok=' + encodeURIComponent('تم حذف السؤال'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ owner: results ------------------------------ */

async function examResults(req, res, next) {
  try {
    const id = Number(req.params.id);
    const exam = await getExam(id);
    if (!exam) return res.redirect('/admin/exams');
    const rows = await db.all(
      `select a.*, u.name as student, u.grade, u.phone,
              (select count(*)::int from exam_answers x join exam_questions q on q.id = x.question_id
                where x.attempt_id = a.id and q.kind = 'essay' and coalesce(x.answer,'') <> '') as essays
         from exam_attempts a join users u on u.id = a.student_id
        where a.exam_id = $1 order by a.submitted_at desc nulls last, a.id desc`,
      [id]
    );
    const gradesPresent = [];
    rows.forEach(function (r) { if (r.grade && gradesPresent.indexOf(r.grade) < 0) gradesPresent.push(r.grade); });
    gradesPresent.sort(function (a, b) { return ui.GRADES.indexOf(a) - ui.GRADES.indexOf(b); });
    const gFilter = ui.GRADES.indexOf(String(req.query.grade || '')) >= 0 ? String(req.query.grade) : '';
    const shown = gFilter ? rows.filter(function (r) { return r.grade === gFilter; }) : rows;
    const graded = shown.filter(function (r) { return r.graded_at; });
    const pct = function (r) {
      const t = Number(r.total_marks) || 0;
      if (!t) return null;
      return Math.round(((Number(r.auto_score) || 0) + (Number(r.manual_score) || 0)) * 100 / t);
    };
    const avg = graded.length
      ? Math.round(graded.reduce(function (a, r) { return a + (pct(r) || 0); }, 0) / graded.length)
      : null;
    const passed = graded.filter(function (r) { return (pct(r) || 0) >= Number(exam.pass_mark); }).length;
    const trs = shown
      .map(function (r) {
        const p = pct(r);
        const status = !r.submitted_at ? pill('بيحل دلوقتي', 'warn') : r.graded_at ? (p >= exam.pass_mark ? pill('ناجح', 'ok') : pill('راسب', 'bad')) : pill('بانتظار تصحيح المقالي', 'warn');
        return `<tr>
          <td>${esc(r.student)}<div class="small muted">${esc(r.phone || '')}</div></td>
          <td data-l="الصف">${esc(r.grade || '—')}</td>
          <td class="small" data-l="سلّم">${r.submitted_at ? esc(ui.fmtDate(r.submitted_at)) : '—'}</td>
          <td data-l="الدرجة التلقائية">${ui.ar(r.auto_score)}</td>
          <td data-l="مقالي">${r.manual_score == null ? '<span class="muted">—</span>' : ui.ar(r.manual_score)}</td>
          <td data-l="من">${ui.ar(r.total_marks)}</td>
          <td data-l="النسبة">${p == null ? '<span class="muted">—</span>' : '<b>' + ui.ar(p) + '٪</b>'}</td>
          <td data-l="الحالة">${status}</td>
          <td class="exm-ra">${r.submitted_at ? '<a class="btn ghost sm" href="/admin/exams/' + exam.id + '/attempts/' + r.id + '">' + (r.graded_at ? 'مراجعة' : 'صحّح') + '</a>' : ''}</td>
        </tr>`;
      })
      .join('');
    const body = `
<h1>نتائج: ${esc(exam.title)}</h1>
<div class="navbtns" style="margin-bottom:10px">
  <a class="btn ghost sm" href="/admin/exams/${exam.id}">تعديل الامتحان</a>
  <a class="btn ghost sm" href="/admin/exams">كل الامتحانات</a>
</div>
${gradesPresent.length > 1 ? `<form method="get" action="/admin/exams/${exam.id}/results" class="card tight" style="display:flex;gap:10px;align-items:end;flex-wrap:wrap">
  <div style="flex:1 1 220px">${field('اقرأ النتائج لصف', 'grade', { type: 'select', value: gFilter, options: [['', 'كل الصفوف (' + ui.ar(rows.length) + ')']].concat(gradesPresent.map(function (g) { return [g, g + ' (' + ui.ar(rows.filter(function (r) { return r.grade === g; }).length) + ')']; })) })}</div>
  <button class="btn sm" type="submit">اعرض</button>
</form>` : ''}
<div class="stats" style="margin:12px 0">
  <div class="stat"><b>${ui.ar(shown.filter(function (r) { return r.submitted_at; }).length)}</b><span>طالب سلّم</span></div>
  <div class="stat"><b>${avg == null ? '—' : ui.ar(avg) + '٪'}</b><span>${gFilter ? 'متوسط الصف' : 'متوسط الفصل'}</span></div>
  <div class="stat"><b>${ui.ar(passed)}</b><span>ناجح</span></div>
  <div class="stat"><b>${ui.ar(shown.filter(function (r) { return r.submitted_at && !r.graded_at; }).length)}</b><span>بانتظار تصحيحك</span></div>
</div>
<div class="card">
  ${shown.length ? '<div class="tblwrap exm-rwrap"><table class="exm-rtable"><thead><tr><th>الطالب</th><th>الصف</th><th>سلّم</th><th>الدرجة التلقائية</th><th>مقالي</th><th>من</th><th>النسبة</th><th>الحالة</th><th></th></tr></thead><tbody>' + trs + '</tbody></table></div>' : '<p class="muted">' + (rows.length ? 'مفيش طالب في الصف ده حل الامتحان.' : 'مفيش طالب حل الامتحان لسه.') + '</p>'}
</div>
<p class="small muted">المتوسط بيتحسب على النتائج المصححة كلها (تلقائي + مقالي). النسبة = الدرجة ÷ الدرجة الكلية × ١٠٠. الامتحان ده ${esc(gradeText(exam))}.</p>`;
    await render(req, res, { title: 'نتائج الامتحان', active: '/admin/exams', body });
  } catch (e) {
    next(e);
  }
}

async function attemptPage(req, res, next) {
  try {
    const examId = Number(req.params.id);
    const attemptId = Number(req.params.aid);
    const exam = await getExam(examId);
    if (!exam) return res.redirect('/admin/exams');
    const attempt = await db.one(
      'select a.*, u.name as student, u.grade from exam_attempts a join users u on u.id = a.student_id where a.id = $1 and a.exam_id = $2',
      [attemptId, examId]
    );
    if (!attempt) return res.redirect('/admin/exams/' + examId + '/results');
    const qs = await getQuestions(examId);
    const answers = await db.all('select * from exam_answers where attempt_id = $1', [attemptId]);
    const byQ = {};
    answers.forEach(function (a) { byQ[a.question_id] = a; });
    const essayQs = qs.filter(function (q) { return q.kind === 'essay'; });
    const essayForms = essayQs
      .map(function (q, i) {
        const a = byQ[q.id] || {};
        return `<div class="card tight exm-essay">
          <div class="exm-qhead"><span class="exm-num">مقالي ${ui.ar(i + 1)}</span><span class="small muted">من ${ui.ar(q.marks)}</span></div>
          <p><b>${esc(q.text)}</b></p>
          <div class="exm-answer">${a.answer ? esc(a.answer) : '<span class="muted">الطالب مسابها فاضية</span>'}</div>
          <div style="max-width:220px">${field('درجة السؤال', 'm_' + q.id, { type: 'number', value: a.awarded != null ? a.awarded : 0, min: 0, max: q.marks })}</div>
        </div>`;
      })
      .join('');
    const objective = qs
      .filter(function (q) { return q.kind !== 'essay'; })
      .map(function (q) {
        const a = byQ[q.id] || {};
        const right = q.kind === 'tf' ? TF_LABELS[Number(q.correct)] : optionsOf(q)[Number(q.correct)];
        const given = a.picked == null ? '—' : q.kind === 'tf' ? TF_LABELS[Number(a.picked)] : optionsOf(q)[Number(a.picked)];
        const ok = a.picked != null && Number(a.picked) === Number(q.correct);
        return `<tr><td>${esc(q.text)}</td><td data-l="إجابته">${esc(given)}</td><td data-l="الصح">${esc(right)}</td><td>${ok ? pill('صح', 'ok') : pill('غلط', 'bad')}</td><td data-l="درجة">${ui.ar(a.awarded || 0)}/${ui.ar(q.marks)}</td></tr>`;
      })
      .join('');
    const body = `
<h1>${esc(attempt.student)} — ${esc(exam.title)}</h1>
<div class="navbtns" style="margin-bottom:10px">
  <a class="btn ghost sm" href="/admin/exams/${exam.id}/results">رجوع للنتائج</a>
  <span class="small muted">سلّم ${attempt.submitted_at ? esc(ui.fmtDate(attempt.submitted_at)) : 'لسه'}</span>
</div>
<div class="stats" style="margin:12px 0">
  <div class="stat"><b>${ui.ar(attempt.auto_score)}</b><span>درجة التلقائي</span></div>
  <div class="stat"><b>${attempt.manual_score == null ? '—' : ui.ar(attempt.manual_score)}</b><span>درجة المقالي</span></div>
  <div class="stat"><b>${ui.ar(attempt.total_marks)}</b><span>الدرجة الكلية</span></div>
  <div class="stat"><b>${attempt.graded_at ? pill('مصحح', 'ok') : pill('بانتظارك', 'warn')}</b><span>الحالة</span></div>
</div>
${objective ? '<div class="card"><h2 style="margin-top:0">الأسئلة التلقائية</h2><div class="tblwrap exm-rwrap"><table class="exm-rtable"><thead><tr><th>السؤال</th><th>إجابته</th><th>الصح</th><th></th><th>درجة</th></tr></thead><tbody>' + objective + '</tbody></table></div></div>' : ''}
${essayQs.length ? `<form method="post" action="/admin/exams/${exam.id}/attempts/${attempt.id}">
  <h2>الأسئلة المقالية</h2>
  <p class="small muted">دي بتتصحح بإيدك انت. اكتب الدرجة لكل سؤال وبعدين احفظ.</p>
  ${essayForms}
  <button class="btn block" type="submit">حفظ درجات المقالي</button>
</form>` : '<div class="card"><p class="muted">الامتحان ده كله تلقائي، مفيش حاجة محتاجة تصحيح منك.</p></div>'}`;
    await render(req, res, { title: 'تصحيح', active: '/admin/exams', body });
  } catch (e) {
    next(e);
  }
}

async function attemptSave(req, res, next) {
  try {
    const examId = Number(req.params.id);
    const attemptId = Number(req.params.aid);
    const exam = await getExam(examId);
    if (!exam) return res.redirect('/admin/exams');
    const qs = await getQuestions(examId);
    let manual = 0;
    for (const q of qs) {
      if (q.kind !== 'essay') continue;
      const v = intOf(req.body['m_' + q.id], 0, 0, Number(q.marks));
      manual += v;
      await db.all('update exam_answers set awarded = $3 where attempt_id = $1 and question_id = $2', [attemptId, q.id, v]);
    }
    await db.all('update exam_attempts set manual_score = $2, graded_at = now(), graded_by = $3 where id = $1', [attemptId, manual, req.user.id]);
    res.redirect('/admin/exams/' + examId + '/results?ok=' + encodeURIComponent('تم حفظ درجات المقالي'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ student ------------------------------ */

function statusFor(row) {
  if (!row.attempt_id) return { label: 'لسه مابدأش', cls: 'no', href: '/app/exam/' + row.id, cta: 'ابدأ الامتحان' };
  if (!row.submitted_at) return { label: 'بدأ ومكملش', cls: 'warn', href: '/app/exam/' + row.id, cta: 'كمّل الامتحان' };
  if (!row.graded_at) return { label: 'بانتظار تصحيح المستر', cls: 'warn', href: '/app/exam/' + row.id + '/result', cta: 'شوف إجاباتك' };
  const p = row.total_marks ? Math.round(((Number(row.auto_score) || 0) + (Number(row.manual_score) || 0)) * 100 / Number(row.total_marks)) : 0;
  return { label: p + '٪', cls: p >= 50 ? 'ok' : 'bad', href: '/app/exam/' + row.id + '/result', cta: 'شوف النتيجة' };
}

async function studentExams(req, res, next) {
  try {
    const s = await db.getSettings();
    const rows = await db.all(
      `select e.*, a.id as attempt_id, a.submitted_at, a.graded_at, a.auto_score, a.manual_score, a.total_marks
         from exams e left join exam_attempts a on a.exam_id = e.id and a.student_id = $1
        where e.active = true and (cardinality(e.grades) = 0 or $2 = any(e.grades)) order by e.id desc`,
      [req.user.id, req.user.grade || '']
    );
    const cards = rows
      .map(function (e) {
        const st = statusFor(e);
        return `<article class="card exm-item">
          <div class="exm-itemtop"><h3>${esc(e.title)}</h3>${pill(st.label, st.cls)}</div>
          ${e.description ? '<p class="small muted">' + esc(e.description) + '</p>' : ''}
          <p class="cat-meta"><span>${ui.ar(e.duration_minutes)} دقيقة</span><span>${ui.ar(e.total_marks)} درجة</span><span>النجاح ${ui.ar(e.pass_mark)}٪</span></p>
          <a class="btn block sm" href="${st.href}">${st.cta}</a>
        </article>`;
      })
      .join('');
    const body = `
<h1>امتحاناتي</h1>
<p class="muted">امتحانات إلكترونية بتصحح على طول، وتشوف درجتك أول ما تسلّم.</p>
${cards || '<div class="card"><p class="muted">مفيش امتحانات متاحة دلوقتي.</p></div>'}`;
    res.send(layout({ title: 'امتحاناتي', user: req.user, active: '/app/exams', body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function examsBlockHtml(studentId) {
  const me = await db.one('select grade from users where id = $1', [studentId]);
  const grade = (me && me.grade) || '';
  const rows = await db.all(
    `select e.*, a.id as attempt_id, a.submitted_at, a.graded_at, a.auto_score, a.manual_score, a.total_marks
       from exams e left join exam_attempts a on a.exam_id = e.id and a.student_id = $1
      where e.active = true and (cardinality(e.grades) = 0 or $2 = any(e.grades)) order by e.id desc limit 3`,
    [studentId, grade]
  );
  if (!rows.length) return '';
  const items = rows
    .map(function (e) {
      const st = statusFor(e);
      return `<div class="exm-row">
        <div class="exm-rowmain"><b>${esc(e.title)}</b><span class="small muted">${ui.ar(e.duration_minutes)} دقيقة · ${ui.ar(e.total_marks)} درجة · النجاح ${ui.ar(e.pass_mark)}٪</span></div>
        ${pill(st.label, st.cls)}
        <a class="btn ghost sm" href="${st.href}">${st.cta}</a>
      </div>`;
    })
    .join('');
  return `<div class="card exm-block">
  <div class="exm-itemtop"><h2 style="margin:0">امتحانات إلكترونية</h2><a class="small" href="/app/exams">كل الامتحانات</a></div>
  ${items}
</div>`;
}

async function examPage(req, res, next) {
  try {
    const s = await db.getSettings();
    const id = Number(req.params.id);
    const exam = await db.one('select * from exams where id = $1 and active = true', [id]);
    if (!exam || !visibleTo(exam, req.user.grade)) return res.status(404).send(layout({ title: 'مش موجود', user: req.user, body: '<div class="card">الامتحان مش موجود.</div>', s }));
    const qs = await getQuestions(id);
    const total = marksOf(qs) || Number(exam.total_marks) || 0;
    let attempt = await db.one('select * from exam_attempts where exam_id = $1 and student_id = $2', [id, req.user.id]);
    if (attempt && attempt.submitted_at) return res.redirect('/app/exam/' + id + '/result');

    const seconds = Number(exam.duration_minutes) * 60;
    if (!attempt) {
      attempt = await db.one(
        'insert into exam_attempts (exam_id, student_id, total_marks) values ($1,$2,$3) returning *',
        [id, req.user.id, total]
      );
    }
    const elapsed = Math.floor((Date.now() - new Date(attempt.started_at).getTime()) / 1000);
    const remaining = Math.max(0, seconds - elapsed);
    if (remaining === 0) {
      /* The deadline passed while the page was closed. Nothing was saved, so the
         attempt is handed in as it stands rather than left open forever. */
      await db.all(
        'update exam_attempts set submitted_at = now(), auto_score = 0, manual_score = $2, graded_at = $3, total_marks = $4 where id = $1',
        [attempt.id, qs.some(function (q) { return q.kind === 'essay'; }) ? null : 0, qs.some(function (q) { return q.kind === 'essay'; }) ? null : new Date(), total]
      );
      return res.redirect('/app/exam/' + id + '/result?err=' + encodeURIComponent('الوقت خلص والامتحان اتسلّم لوحده'));
    }

    const qHtml = qs
      .map(function (q, i) {
        const opts = optionsOf(q);
        let input = '';
        if (q.kind === 'essay') {
          input = `<textarea name="q${q.id}" rows="4" placeholder="اكتب إجابتك هنا"></textarea>`;
        } else {
          const list = q.kind === 'tf' ? TF_LABELS : opts;
          input = list
            .map(function (label, oi) {
              return `<label class="opt"><input type="radio" name="q${q.id}" value="${oi}"><span>${esc(label)}</span></label>`;
            })
            .join('');
        }
        return `<div class="card exm-q" id="q${q.id}">
          <div class="exm-qhead">
            <span class="exm-num">${ui.ar(i + 1)}</span>
            <span class="small muted">${KIND[q.kind] || ''}</span>
            <span class="pill no">${ui.ar(q.marks)} درجة</span>
          </div>
          <p class="exm-qtext">${esc(q.text)}</p>
          ${input}
        </div>`;
      })
      .join('');

    const body = `
<div class="exm-bar">
  <div class="exm-barin">
    <div class="exm-clock"><span id="exmClock">--:--</span><span class="small">الوقت المتبقي</span></div>
    <div class="exm-barmeta small">${ui.ar(qs.length)} سؤال · ${ui.ar(total)} درجة · النجاح ${ui.ar(exam.pass_mark)}٪</div>
    <button class="btn sm" type="submit" form="exmForm">سلّم الامتحان</button>
  </div>
</div>
<div class="card">
  <p class="eyebrow2">امتحان إلكتروني</p>
  <h1 style="margin-top:4px">${esc(exam.title)}</h1>
  ${exam.description ? '<p class="muted">' + esc(exam.description) + '</p>' : ''}
  <p class="small muted">المدة ${ui.ar(exam.duration_minutes)} دقيقة من أول ما تفتح الصفحة. لو الوقت خلص، الامتحان بيتسلّم لوحده.</p>
</div>
<form method="post" action="/app/exam/${exam.id}" id="exmForm">
  ${qHtml || '<div class="card"><p class="muted">الامتحان لسه من غير أسئلة.</p></div>'}
  <button class="btn block" type="submit">سلّم الامتحان</button>
</form>
<script>(function(){
  var left=${remaining};
  var el=document.getElementById('exmClock');
  var f=document.getElementById('exmForm');
  var sent=false;
  var AR=['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  function ar(n){return String(n).replace(/\\d/g,function(d){return AR[+d]})}
  function pad(n){return (n<10?'0':'')+n}
  function paint(){var m=Math.floor(left/60),s=left%60;el.textContent=ar(pad(m))+':'+ar(pad(s));el.classList.toggle('low',left<=60)}
  function tick(){left--;if(left<=0){left=0;paint();if(!sent){sent=true;f.submit()}return}paint();setTimeout(tick,1000)}
  paint();setTimeout(tick,1000);
  if(f)f.addEventListener('submit',function(){sent=true});
})();</script>`;
    res.send(layout({ title: exam.title, user: req.user, active: '/app/exams', body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function examSubmit(req, res, next) {
  try {
    const id = Number(req.params.id);
    const exam = await db.one('select * from exams where id = $1', [id]);
    if (!exam || !visibleTo(exam, req.user.grade)) return res.redirect('/app/exams');
    const attempt = await db.one('select * from exam_attempts where exam_id = $1 and student_id = $2', [id, req.user.id]);
    if (!attempt) return res.redirect('/app/exam/' + id);
    if (attempt.submitted_at) return res.redirect('/app/exam/' + id + '/result');
    const qs = await getQuestions(id);
    let auto = 0;
    let hasEssay = false;
    for (const q of qs) {
      if (q.kind === 'essay') {
        hasEssay = true;
        const text = clean(req.body['q' + q.id], 4000);
        await db.all(
          `insert into exam_answers (attempt_id, question_id, answer) values ($1,$2,$3)
           on conflict (attempt_id, question_id) do update set answer = excluded.answer`,
          [attempt.id, q.id, text]
        );
        continue;
      }
      const raw = req.body['q' + q.id];
      const picked = raw === undefined || raw === '' ? null : intOf(raw, null);
      const ok = picked !== null && Number(picked) === Number(q.correct);
      const awarded = ok ? Number(q.marks) : 0;
      auto += awarded;
      await db.all(
        `insert into exam_answers (attempt_id, question_id, picked, awarded) values ($1,$2,$3,$4)
         on conflict (attempt_id, question_id) do update set picked = excluded.picked, awarded = excluded.awarded`,
        [attempt.id, q.id, picked, awarded]
      );
    }
    await db.all(
      'update exam_attempts set submitted_at = now(), auto_score = $2, manual_score = $3, graded_at = $4, total_marks = $5 where id = $1',
      [attempt.id, auto, hasEssay ? null : 0, hasEssay ? null : new Date(), marksOf(qs)]
    );
    res.redirect('/app/exam/' + id + '/result');
  } catch (e) {
    next(e);
  }
}

async function examResult(req, res, next) {
  try {
    const s = await db.getSettings();
    const id = Number(req.params.id);
    const exam = await db.one('select * from exams where id = $1', [id]);
    if (!exam || !visibleTo(exam, req.user.grade)) return res.redirect('/app/exams');
    const attempt = await db.one('select * from exam_attempts where exam_id = $1 and student_id = $2', [id, req.user.id]);
    if (!attempt) return res.redirect('/app/exam/' + id);
    const qs = await getQuestions(id);
    const answers = await db.all('select * from exam_answers where attempt_id = $1', [attempt.id]);
    const byQ = {};
    answers.forEach(function (a) { byQ[a.question_id] = a; });
    const total = Number(attempt.total_marks) || marksOf(qs);
    const earned = (Number(attempt.auto_score) || 0) + (Number(attempt.manual_score) || 0);
    const pct = total ? Math.round(earned * 100 / total) : 0;
    const graded = !!attempt.graded_at;
    const review = qs
      .map(function (q, i) {
        const a = byQ[q.id] || {};
        if (q.kind === 'essay') {
          return `<div class="card tight exm-q">
            <div class="exm-qhead"><span class="exm-num">${ui.ar(i + 1)}</span><span class="small muted">مقالي</span>${a.awarded == null ? pill('بانتظار تصحيح المستر', 'warn') : pill(ui.ar(a.awarded) + '/' + ui.ar(q.marks), 'ok')}</div>
            <p class="exm-qtext">${esc(q.text)}</p>
            <div class="exm-answer">${a.answer ? esc(a.answer) : '<span class="muted">سيبتها فاضية</span>'}</div>
          </div>`;
        }
        const opts = q.kind === 'tf' ? TF_LABELS : optionsOf(q);
        const rowsHtml = opts
          .map(function (label, oi) {
            let cls = 'opt';
            if (oi === Number(q.correct)) cls += ' correct';
            else if (a.picked != null && oi === Number(a.picked)) cls += ' wrong';
            return '<div class="' + cls + '"><span>' + esc(label) + '</span></div>';
          })
          .join('');
        const ok = a.picked != null && Number(a.picked) === Number(q.correct);
        return `<div class="card tight exm-q">
          <div class="exm-qhead"><span class="exm-num">${ui.ar(i + 1)}</span><span class="small muted">${KIND[q.kind] || ''}</span>${ok ? pill('صح', 'ok') : pill('غلط', 'bad')}<span class="pill no">${ui.ar(a.awarded || 0)}/${ui.ar(q.marks)}</span></div>
          <p class="exm-qtext">${esc(q.text)}</p>
          ${rowsHtml}
        </div>`;
      })
      .join('');
    const body = `
<div class="card exm-result ${graded ? (pct >= exam.pass_mark ? 'pass' : 'fail') : 'pending'}">
  <p class="eyebrow2">نتيجتك</p>
  <h1>${esc(exam.title)}</h1>
  <div class="exm-score"><b>${ui.ar(earned)}</b><span>من ${ui.ar(total)}</span></div>
  ${graded
    ? `<p class="exm-verdict">${pct >= exam.pass_mark ? 'ناجح' : 'محتاج تحاول تاني'} · ${ui.ar(pct)}٪ · النجاح ${ui.ar(exam.pass_mark)}٪</p>`
    : '<p class="exm-verdict">الأسئلة التلقائية اتصححت. المقالي بانتظار المستر، والدرجة النهائية بتظهر بعد تصحيحه.</p>'}
  <div class="navbtns" style="justify-content:center"><a class="btn ghost sm" href="/app/exams">كل الامتحانات</a><a class="btn ghost sm" href="/app">دروسي</a></div>
</div>
<h2>مراجعة الإجابات</h2>
${review}`;
    res.send(layout({ title: 'النتيجة', user: req.user, active: '/app/exams', body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  adminList,
  examCreate,
  examBuilder,
  examSave,
  examDelete,
  questionSave,
  questionDelete,
  examResults,
  attemptPage,
  attemptSave,
  studentExams,
  examsBlockHtml,
  examPage,
  examSubmit,
  examResult,
};
