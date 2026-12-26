const db = require('./db');
const { hashPassword } = require('./auth');
const ui = require('./ui');
const pages = require('./pages');

const { esc, GRADES, fmtDate, money, layout, field, pill } = ui;
const clean = pages.clean;
const digits = pages.digits;

function tabs(active) {
  return require('./phase2').tabs(active);
}

function tabsOld(active) {
  const items = [
    ['/admin', 'الرئيسية'],
    ['/admin/units', 'الوحدات'],
    ['/admin/lessons', 'الدروس'],
    ['/admin/packages', 'الباقات'],
    ['/admin/codes', 'الأكواد'],
    ['/admin/students', 'الطلبة'],
    ['/admin/settings', 'الإعدادات'],
  ];
  return (
    '<div class="tabs">' +
    items
      .map(function (i) {
        return '<a href="' + i[0] + '" class="' + (active === i[0] ? 'on' : '') + '">' + esc(i[1]) + '</a>';
      })
      .join('') +
    '</div>'
  );
}

async function render(req, res, opts) {
  const s = await db.getSettings();
  const body = tabs(opts.active) + opts.body;
  res.send(layout({ title: opts.title, user: req.user, active: '/admin', body, s, query: req.query }));
}

async function saveFile(file, isPublic) {
  if (!file || !file.buffer) return null;
  const row = await db.one(
    'insert into files (name, mime, size, data_b64, is_public) values ($1,$2,$3,$4,$5) returning id',
    [file.originalname || 'file', file.mimetype || 'application/octet-stream', file.size || file.buffer.length, file.buffer.toString('base64'), !!isPublic]
  );
  return row.id;
}

/* ------------------------------ dashboard ------------------------------ */

async function dashboard(req, res, next) {
  try {
    const stats = await db.one(`
      select
        (select count(*) from users where role = 'student') as students,
        (select count(*) from lessons) as lessons,
        (select count(*) from packages where active = true) as packages,
        (select count(*) from codes where revoked = false and used_count < max_uses) as codes,
        (select count(*) from attempts) as attempts,
        (select count(*) from progress where opened_at is not null) as opens
    `);
    const recent = await db.all(`
      select p.last_at, u.name as student, l.title as lesson, p.completed_at,
             (select max(score) from attempts a where a.student_id = p.student_id and a.lesson_id = p.lesson_id) as score,
             (select count(*) from questions q where q.lesson_id = p.lesson_id) as qcount
        from progress p
        join users u on u.id = p.student_id
        join lessons l on l.id = p.lesson_id
       where p.opened_at is not null
       order by p.last_at desc nulls last
       limit 12`);
    const sup = await db.all(`select name, phone, topic, note, created_at from support_requests order by created_at desc limit 15`);
    const supRows = sup
      .map(function (r) {
        return '<tr><td>' + esc(r.name || '') + (r.phone ? '<div class="small muted" dir="ltr">' + esc(r.phone) + '</div>' : '') + '</td><td>' + esc(r.topic) + '</td><td class="small">' + esc(r.note || '—') + '</td><td class="small">' + esc(fmtDate(r.created_at)) + '</td></tr>';
      })
      .join('');
    const rows = recent
      .map(function (r) {
        return (
          '<tr><td>' + esc(r.student) + '</td><td>' + esc(r.lesson) + '</td><td>' +
          (r.score != null ? esc(r.score + '/' + r.qcount) : '—') + '</td><td class="small">' + esc(fmtDate(r.last_at)) + '</td></tr>'
        );
      })
      .join('');
    const body = `
<h1>لوحة التحكم</h1>
<p class="muted">كل حاجة في المنصة من هنا: الدروس، الباقات، الأكواد، والطلبة.</p>
<div class="stats" style="margin:12px 0">
  <div class="stat"><b>${ui.ar(stats.students)}</b><span>طالب مسجل</span></div>
  <div class="stat"><b>${ui.ar(stats.lessons)}</b><span>درس</span></div>
  <div class="stat"><b>${ui.ar(stats.packages)}</b><span>باقة شغالة</span></div>
  <div class="stat"><b>${ui.ar(stats.codes)}</b><span>كود متاح</span></div>
</div>
<div class="card">
  <h2 style="margin-top:0">آخر نشاط</h2>
  ${recent.length ? '<div class="tblwrap"><table><thead><tr><th>الطالب</th><th>الدرس</th><th>الدرجة</th><th>آخر فتح</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">لسه مفيش نشاط. لما طالب يفتح درس هيظهر هنا.</p>'}
</div>
<div class="card">
  <h2 style="margin-top:0">طلبات الدعم الفني</h2>
  ${supRows.length ? '<div class="tblwrap"><table><thead><tr><th>الطالب</th><th>الموضوع</th><th>التفاصيل</th><th>التاريخ</th></tr></thead><tbody>' + supRows + '</tbody></table></div>' : '<p class="muted">مفيش طلبات دعم لسه. الطلبة بيبعتوها من زرار الدعم في صفحاتهم.</p>'}
</div>
<div class="card">
  <h2 style="margin-top:0">ابدأ بسرعة</h2>
  <div class="navbtns">
    <a class="btn sm" href="/admin/lessons/new">إضافة درس</a>
    <a class="btn ghost sm" href="/admin/packages">إضافة باقة</a>
    <a class="btn ghost sm" href="/admin/codes">توليد كود</a>
    <a class="btn ghost sm" href="/admin/students">الطلبة</a>
  </div>
</div>`;
    await render(req, res, { title: 'لوحة التحكم', active: '/admin', body });
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ units ------------------------------ */

async function unitsPage(req, res, next) {
  try {
    const units = await db.all('select u.*, (select count(*) from lessons l where l.unit_id = u.id) as n from units u order by sort, id');
    const list = units
      .map(function (u) {
        return `<li>
          <form method="post" action="/admin/units/${u.id}" class="inline" style="flex:1">
            <input name="title" value="${esc(u.title)}" style="flex:1;min-width:140px">
            <input name="sort" value="${esc(u.sort)}" type="number" style="width:70px">
            <button class="btn sm" type="submit">حفظ</button>
          </form>
          <span class="muted small">${ui.ar(u.n)} درس</span>
          <form method="post" action="/admin/units/${u.id}/delete" onsubmit="return confirm('تحذف الوحدة وكل دروسها؟')"><button class="btn danger sm" type="submit">حذف</button></form>
        </li>`;
      })
      .join('');
    const body = `
<h1>الوحدات</h1>
<div class="card">
  <ul class="list-plain">${list || '<li class="muted">مفيش وحدات</li>'}</ul>
</div>
<div class="card">
  <h2 style="margin-top:0">إضافة وحدة</h2>
  <form class="stack" method="post" action="/admin/units">
    ${field('اسم الوحدة', 'title', { required: true, placeholder: 'الوحدة الثانية: نماذج من الحضارات القديمة' })}
    ${field('الترتيب', 'sort', { type: 'number', value: 1 })}
    <button class="btn block" type="submit">إضافة</button>
  </form>
</div>`;
    await render(req, res, { title: 'الوحدات', active: '/admin/units', body });
  } catch (e) {
    next(e);
  }
}

async function unitCreate(req, res, next) {
  try {
    const title = clean(req.body.title, 120);
    if (!title) return res.redirect('/admin/units?err=' + encodeURIComponent('اكتب اسم الوحدة'));
    await db.all('insert into units (title, sort) values ($1,$2)', [title, Number(req.body.sort) || 0]);
    res.redirect('/admin/units?ok=' + encodeURIComponent('تمت إضافة الوحدة'));
  } catch (e) {
    next(e);
  }
}

async function unitUpdate(req, res, next) {
  try {
    const title = clean(req.body.title, 120);
    await db.all('update units set title = $1, sort = $2 where id = $3', [title, Number(req.body.sort) || 0, Number(req.params.id)]);
    res.redirect('/admin/units?ok=' + encodeURIComponent('تم الحفظ'));
  } catch (e) {
    next(e);
  }
}

async function unitDelete(req, res, next) {
  try {
    await db.all('delete from units where id = $1', [Number(req.params.id)]);
    res.redirect('/admin/units?ok=' + encodeURIComponent('تم الحذف'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ lessons ------------------------------ */

async function lessonsPage(req, res, next) {
  try {
    const rows = await db.all(`
      select l.*, u.title as unit_title,
             (select count(*) from questions q where q.lesson_id = l.id) as qcount,
             (select count(*) from progress p where p.lesson_id = l.id) as opens
        from lessons l join units u on u.id = l.unit_id
       order by u.sort, u.id, l.sort, l.id`);
    const list = rows
      .map(function (l) {
        return `<li>
          <div style="flex:1">
            <b>${esc(l.title)}</b>
            <div class="small muted">${esc(l.unit_title)} · ${ui.ar(l.qcount)} أسئلة · ${l.file_id ? 'فيه PDF' : 'مفيش PDF'} · ${l.video_url ? 'فيه فيديو' : 'مفيش فيديو'} · ${ui.ar(l.opens)} فتح</div>
          </div>
          <a class="btn sm ghost" href="/admin/lessons/${l.id}">تعديل</a>
        </li>`;
      })
      .join('');
    const body = `
<h1>الدروس</h1>
<div class="card">
  <ul class="list-plain">${list || '<li class="muted">مفيش دروس. ابدأ بإضافة درس.</li>'}</ul>
</div>
<a class="btn block" href="/admin/lessons/new">+ إضافة درس جديد</a>`;
    await render(req, res, { title: 'الدروس', active: '/admin/lessons', body });
  } catch (e) {
    next(e);
  }
}

function questionBlocks(questions) {
  const qs = questions || [];
  let out = '<h2>أسئلة الامتحان</h2><p class="small muted">سيبها فاضية لو الدرس من غير امتحان.</p>';
  for (let i = 0; i < 3; i++) {
    const q = qs[i] || {};
    const opts = Array.isArray(q.options) ? q.options : ['', '', '', ''];
    out +=
      '<div class="card tight">' +
      '<label class="f">سؤال ' + ui.ar(i + 1) + '</label>' +
      '<input name="q_text_' + (i + 1) + '" value="' + esc(q.text || '') + '" placeholder="نص السؤال">' +
      '<div class="row2" style="margin-top:8px">' +
      [0, 1, 2, 3]
        .map(function (oi) {
          return '<input name="q_opt_' + (i + 1) + '_' + (oi + 1) + '" value="' + esc(opts[oi] || '') + '" placeholder="اختيار ' + ui.ar(oi + 1) + '">';
        })
        .join('') +
      '</div>' +
      '<div class="row2" style="margin-top:8px">' +
      '<select name="q_correct_' + (i + 1) + '">' +
      [0, 1, 2, 3]
        .map(function (oi) {
          return '<option value="' + oi + '"' + (Number(q.correct) === oi ? ' selected' : '') + '>الصح: اختيار ' + ui.ar(oi + 1) + '</option>';
        })
        .join('') +
      '</select>' +
      '<input name="q_explain_' + (i + 1) + '" value="' + esc(q.explain || '') + '" placeholder="تعليق يظهر بعد التصحيح">' +
      '</div></div>';
  }
  return out;
}

async function lessonForm(req, res, next) {
  try {
    const id = req.params.id ? Number(req.params.id) : null;
    const units = await db.all('select * from units order by sort, id');
    if (!units.length) {
      return res.redirect('/admin/units?err=' + encodeURIComponent('اعمل وحدة الأول'));
    }
    const lesson = id ? await db.one('select * from lessons where id = $1', [id]) : null;
    const questions = id ? await db.all('select * from questions where lesson_id = $1 order by sort, id', [id]) : [];
    if (id && !lesson) return res.status(404).send('مش موجود');
    const unitOptions = units.map(function (u) {
      return [u.id, u.title];
    });
    const body = `
<h1>${id ? 'تعديل درس' : 'إضافة درس'}</h1>
<form class="stack" method="post" action="${id ? '/admin/lessons/' + id : '/admin/lessons'}" enctype="multipart/form-data">
  <div class="card">
    ${field('الوحدة', 'unit_id', { type: 'select', value: lesson ? lesson.unit_id : units[0].id, options: unitOptions })}
    ${field('عنوان الدرس', 'title', { required: true, value: lesson ? lesson.title : '' })}
    ${field('ملخص قصير', 'summary', { type: 'textarea', rows: 3, value: lesson ? lesson.summary : '' })}
    ${field('لينك الفيديو (يوتيوب أو mp4)', 'video_url', { value: lesson && lesson.video_url ? lesson.video_url : '', dir: 'ltr', placeholder: 'https://youtu.be/...' })}
    <div>
      <label class="f">مطوية الدرس PDF</label>
      <input type="file" name="pdf" accept="application/pdf">
      ${lesson && lesson.file_id ? '<div class="small muted" style="margin-top:4px">فيه ملف مرفوع بالفعل · <a href="/file/' + lesson.file_id + '" target="_blank">افتحه</a></div>' : ''}
    </div>
    ${field('الترتيب داخل الوحدة', 'sort', { type: 'number', value: lesson ? lesson.sort : 1 })}
  </div>
  <div class="card">${questionBlocks(questions)}</div>
  <button class="btn block" type="submit">${id ? 'حفظ التعديلات' : 'إضافة الدرس'}</button>
</form>
${id ? '<form method="post" action="/admin/lessons/' + id + '/delete" onsubmit="return confirm(\'تحذف الدرس؟\')"><button class="btn danger block" type="submit">حذف الدرس</button></form>' : ''}`;
    await render(req, res, { title: id ? 'تعديل درس' : 'إضافة درس', active: '/admin/lessons', body });
  } catch (e) {
    next(e);
  }
}

async function saveQuestions(lessonId, body) {
  await db.all('delete from questions where lesson_id = $1', [lessonId]);
  for (let i = 1; i <= 3; i++) {
    const text = clean(body['q_text_' + i], 300);
    if (!text) continue;
    const options = [1, 2, 3, 4].map(function (n) {
      return clean(body['q_opt_' + i + '_' + n], 200);
    });
    if (options.filter(Boolean).length < 2) continue;
    const correct = Math.min(3, Math.max(0, Number(body['q_correct_' + i]) || 0));
    await db.all('insert into questions (lesson_id, text, options, correct, explain, sort) values ($1,$2,$3,$4,$5,$6)', [
      lessonId,
      text,
      JSON.stringify(options),
      correct,
      clean(body['q_explain_' + i], 300),
      i,
    ]);
  }
}

async function lessonCreate(req, res, next) {
  try {
    const title = clean(req.body.title, 160);
    const unitId = Number(req.body.unit_id);
    if (!title || !unitId) return res.redirect('/admin/lessons/new?err=' + encodeURIComponent('اكتب عنوان الدرس واختار الوحدة'));
    const fileId = await saveFile(req.file, false);
    const row = await db.one(
      'insert into lessons (unit_id, title, summary, video_url, file_id, sort) values ($1,$2,$3,$4,$5,$6) returning id',
      [unitId, title, clean(req.body.summary, 800), clean(req.body.video_url, 500), fileId, Number(req.body.sort) || 0]
    );
    await saveQuestions(row.id, req.body);
    res.redirect('/admin/lessons?ok=' + encodeURIComponent('تمت إضافة الدرس: ' + title));
  } catch (e) {
    next(e);
  }
}

async function lessonUpdate(req, res, next) {
  try {
    const id = Number(req.params.id);
    const title = clean(req.body.title, 160);
    const fileId = await saveFile(req.file, false);
    if (fileId) {
      await db.all('update lessons set unit_id=$1, title=$2, summary=$3, video_url=$4, file_id=$5, sort=$6 where id=$7', [
        Number(req.body.unit_id),
        title,
        clean(req.body.summary, 800),
        clean(req.body.video_url, 500),
        fileId,
        Number(req.body.sort) || 0,
        id,
      ]);
    } else {
      await db.all('update lessons set unit_id=$1, title=$2, summary=$3, video_url=$4, sort=$5 where id=$6', [
        Number(req.body.unit_id),
        title,
        clean(req.body.summary, 800),
        clean(req.body.video_url, 500),
        Number(req.body.sort) || 0,
        id,
      ]);
    }
    await saveQuestions(id, req.body);
    res.redirect('/admin/lessons?ok=' + encodeURIComponent('تم حفظ الدرس'));
  } catch (e) {
    next(e);
  }
}

async function lessonDelete(req, res, next) {
  try {
    await db.all('delete from lessons where id = $1', [Number(req.params.id)]);
    res.redirect('/admin/lessons?ok=' + encodeURIComponent('تم حذف الدرس'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ packages ------------------------------ */

async function packagesPage(req, res, next) {
  try {
    const packages = await db.all('select * from packages order by id');
    const lessons = await db.all('select l.id, l.title, u.title as unit_title from lessons l join units u on u.id=l.unit_id order by u.sort, u.id, l.sort, l.id');
    const links = await db.all('select package_id, lesson_id from package_lessons');
    const byPkg = {};
    links.forEach(function (l) {
      (byPkg[l.package_id] = byPkg[l.package_id] || []).push(l.lesson_id);
    });
    const cards = packages
      .map(function (p) {
        const included = byPkg[p.id] || [];
        const boxes = lessons
          .map(function (l) {
            return (
              '<label class="opt"><input type="checkbox" name="lessons" value="' + l.id + '"' + (included.indexOf(l.id) >= 0 ? ' checked' : '') +
              '><span>' + esc(l.title) + ' <span class="small muted">(' + esc(l.unit_title) + ')</span></span></label>'
            );
          })
          .join('');
        return `<div class="card">
  <div class="row-between" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
    <b>${esc(p.name)}</b>
    <span class="pill ${p.tier === 'gold' ? 'ok' : 'no'}">${p.tier === 'gold' ? 'ذهبية' : 'فضية'}</span>
  </div>
  <form class="stack" method="post" action="/admin/packages/${p.id}">
    <div class="row3">
      <div>${field('اسم الباقة', 'name', { value: p.name })}</div>
      <div>${field('السعر (جنيه)', 'price', { type: 'number', value: p.price })}</div>
      <div>${field('المدة (يوم)', 'days', { type: 'number', value: p.days })}</div>
    </div>
    <div class="row3">
      <div>${field('الفئة', 'tier', { type: 'select', options: [['silver', 'فضية'], ['gold', 'ذهبية']], value: p.tier || 'silver' })}</div>
      <div>${field('الصف', 'grade', { type: 'select', options: [['', 'كل الصفوف']].concat(require('./ui').GRADES), value: p.grade || '' })}</div>
      <div style="display:flex;align-items:flex-end"><label class="opt" style="border:0;padding:0"><input type="checkbox" name="includes_booklets" value="1" ${p.includes_booklets ? 'checked' : ''}><span>المذكرات داخلة مجانًا</span></label></div>
    </div>
    <label class="opt" style="border:0;padding:0"><input type="checkbox" name="active" value="1" ${p.active ? 'checked' : ''}><span>الباقة متاحة للطلبة</span></label>
    <div><label class="f">الدروس اللي بتفتحها</label>${boxes || '<p class="muted small">مفيش دروس لسه</p>'}</div>
    <button class="btn sm" type="submit">حفظ الباقة</button>
  </form>
  <form method="post" action="/admin/packages/${p.id}/delete" onsubmit="return confirm('تحذف الباقة؟')" style="margin-top:8px"><button class="btn danger sm" type="submit">حذف الباقة</button></form>
</div>`;
      })
      .join('');
    const body = `
<h1>الباقات</h1>
<p class="muted">الباقة بتفتح كل دروسها للطالب لمدة محددة.</p>
${cards || '<div class="card"><p class="muted">مفيش باقات. اعمل واحدة.</p></div>'}
<div class="card">
  <h2 style="margin-top:0">باقة جديدة</h2>
  <form class="stack" method="post" action="/admin/packages">
    <div class="row3">
      <div>${field('الاسم', 'name', { required: true, placeholder: 'باقة الترم الأول' })}</div>
      <div>${field('السعر', 'price', { type: 'number', value: 150 })}</div>
      <div>${field('المدة بالأيام', 'days', { type: 'number', value: 90 })}</div>
    </div>
    <div><label class="f">الدروس</label>${lessons
      .map(function (l) {
        return '<label class="opt"><input type="checkbox" name="lessons" value="' + l.id + '"><span>' + esc(l.title) + ' <span class="small muted">(' + esc(l.unit_title) + ')</span></span></label>';
      })
      .join('') || '<p class="muted small">مفيش دروس لسه</p>'}</div>
    <button class="btn block" type="submit">إضافة الباقة</button>
  </form>
</div>`;
    await render(req, res, { title: 'الباقات', active: '/admin/packages', body });
  } catch (e) {
    next(e);
  }
}

function asArray(v) {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

async function setPackageLessons(packageId, lessons) {
  await db.all('delete from package_lessons where package_id = $1', [packageId]);
  for (const lid of asArray(lessons)) {
    await db.all('insert into package_lessons (package_id, lesson_id) values ($1,$2) on conflict do nothing', [packageId, Number(lid)]);
  }
}

async function packageCreate(req, res, next) {
  try {
    const name = clean(req.body.name, 100);
    if (!name) return res.redirect('/admin/packages?err=' + encodeURIComponent('اكتب اسم الباقة'));
    const row = await db.one('insert into packages (name, price, days, active, tier, includes_booklets, grade) values ($1,$2,$3,true,$4,$5,$6) returning id', [
      name,
      Number(req.body.price) || 0,
      Number(req.body.days) || 30,
      req.body.tier === 'gold' ? 'gold' : 'silver',
      req.body.includes_booklets === '1',
      clean(req.body.grade, 60),
    ]);
    await setPackageLessons(row.id, req.body.lessons);
    res.redirect('/admin/packages?ok=' + encodeURIComponent('تمت إضافة الباقة'));
  } catch (e) {
    next(e);
  }
}

async function packageUpdate(req, res, next) {
  try {
    const id = Number(req.params.id);
    await db.all('update packages set name=$1, price=$2, days=$3, active=$4, tier=$5, includes_booklets=$6, grade=$7 where id=$8', [
      clean(req.body.name, 100),
      Number(req.body.price) || 0,
      Number(req.body.days) || 30,
      !!req.body.active,
      req.body.tier === 'gold' ? 'gold' : 'silver',
      req.body.includes_booklets === '1',
      clean(req.body.grade, 60),
      id,
    ]);
    await setPackageLessons(id, req.body.lessons);
    res.redirect('/admin/packages?ok=' + encodeURIComponent('تم حفظ الباقة'));
  } catch (e) {
    next(e);
  }
}

async function packageDelete(req, res, next) {
  try {
    await db.all('delete from packages where id = $1', [Number(req.params.id)]);
    res.redirect('/admin/packages?ok=' + encodeURIComponent('تم حذف الباقة'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ codes ------------------------------ */

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function randomCode() {
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    if (i === 3) out += '-';
  }
  return 'MA-' + out;
}

async function codesPage(req, res, next) {
  try {
    const lessons = await db.all('select l.id, l.title, u.title as unit_title from lessons l join units u on u.id=l.unit_id order by u.sort, u.id, l.sort, l.id');
    const codes = await db.all(`
      select c.*, l.title as lesson_title,
             (select string_agg(u.name, '، ') from access a join users u on u.id = a.student_id where a.code_id = c.id) as used_by
        from codes c join lessons l on l.id = c.lesson_id
       order by c.id desc limit 100`);
    const rows = codes
      .map(function (c) {
        const spent = c.used_count >= c.max_uses;
        return `<tr>
          <td><span class="code">${esc(c.code)}</span></td>
          <td>${esc(c.lesson_title)}</td>
          <td>${c.single_watch ? 'مشاهدة واحدة' : 'وصول كامل'}</td>
          <td>${ui.ar(c.used_count)}/${ui.ar(c.max_uses)}${spent ? ' ' + pill('خلص', 'no') : ' ' + pill('متاح', 'ok')}</td>
          <td class="small">${esc(c.used_by || '')}</td>
          <td>${c.revoked ? pill('ملغي', 'bad') : '<form method="post" action="/admin/codes/' + c.id + '/revoke"><button class="btn danger sm" type="submit">إلغاء</button></form>'}</td>
        </tr>`;
      })
      .join('');
    const body = `
<h1>أكواد الدروس</h1>
<p class="muted">ولّد كود لدرس، واديه للطالب يكتبه في صفحته فيفتح الدرس.</p>
<div class="card">
  <h2 style="margin-top:0">توليد أكواد</h2>
  <form class="stack" method="post" action="/admin/codes">
    ${field('الدرس', 'lesson_id', { type: 'select', options: lessons.map(function (l) { return [l.id, l.title + ' — ' + l.unit_title]; }) })}
    <div class="row2">
      ${field('عدد الأكواد', 'count', { type: 'number', value: 1, min: 1 })}
      ${field('أقصى عدد طلبة للكود', 'max_uses', { type: 'number', value: 1, min: 1 })}
    </div>
    <label class="opt"><input type="checkbox" name="single_watch" value="1"><span>مشاهدة واحدة لكل طالب (الكود بيتصرف بعد أول فتح)</span></label>
    ${field('ملاحظة (اسم الطالب مثلاً)', 'note', {})}
    <button class="btn block" type="submit">توليد</button>
  </form>
</div>
<div class="card">
  <h2 style="margin-top:0">الأكواد</h2>
  ${codes.length ? '<div class="tblwrap"><table><thead><tr><th>الكود</th><th>الدرس</th><th>النوع</th><th>الاستخدام</th><th>الطلبة</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">مفيش أكواد لسه.</p>'}
</div>`;
    await render(req, res, { title: 'الأكواد', active: '/admin/codes', body });
  } catch (e) {
    next(e);
  }
}

async function codeCreate(req, res, next) {
  try {
    const lessonId = Number(req.body.lesson_id);
    const count = Math.min(20, Math.max(1, Number(req.body.count) || 1));
    const maxUses = Math.max(1, Number(req.body.max_uses) || 1);
    if (!lessonId) return res.redirect('/admin/codes?err=' + encodeURIComponent('اختار الدرس'));
    const made = [];
    for (let i = 0; i < count; i++) {
      let code = randomCode();
      let tries = 0;
      while (tries < 5) {
        const clash = await db.one('select id from codes where code = $1', [code]);
        if (!clash) break;
        code = randomCode();
        tries++;
      }
      await db.all('insert into codes (code, lesson_id, single_watch, max_uses, note) values ($1,$2,$3,$4,$5)', [
        code,
        lessonId,
        !!req.body.single_watch,
        maxUses,
        clean(req.body.note, 120),
      ]);
      made.push(code);
    }
    res.redirect('/admin/codes?ok=' + encodeURIComponent('تم توليد: ' + made.join(' , ')));
  } catch (e) {
    next(e);
  }
}

async function codeRevoke(req, res, next) {
  try {
    await db.all('update codes set revoked = true where id = $1', [Number(req.params.id)]);
    res.redirect('/admin/codes?ok=' + encodeURIComponent('تم إلغاء الكود'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ students ------------------------------ */

async function studentsPage(req, res, next) {
  try {
    const students = await db.all(`
      select u.*,
        (select count(*) from progress p where p.student_id = u.id and p.opened_at is not null) as opens,
        (select max(a.score) from attempts a where a.student_id = u.id) as best
       from users u where u.role = 'student' order by u.id desc`);
    const rows = students
      .map(function (s) {
        return `<tr>
          <td><a href="/admin/students/${s.id}">${esc(s.name)}</a><div class="small muted" dir="ltr">${esc(s.phone)}</div></td>
          <td>${esc(s.grade || '')}</td>
          <td>${ui.ar(s.opens)}</td>
          <td>${s.active ? pill('مفعّل', 'ok') : pill('موقوف', 'bad')}</td>
          <td>
            <form method="post" action="/admin/students/${s.id}/toggle"><button class="btn sm ghost" type="submit">${s.active ? 'إيقاف' : 'تفعيل'}</button></form>
          </td>
        </tr>`;
      })
      .join('');
    const body = `
<h1>الطلبة</h1>
<p class="muted">${ui.ar(students.length)} طالب مسجل. اضغط على الاسم تشوف تقدمه وتفتحله دروس.</p>
<div class="card">
  ${students.length ? '<div class="tblwrap"><table><thead><tr><th>الطالب</th><th>الصف</th><th>دروس فتحها</th><th>الحساب</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">لسه مفيش طلبة.</p>'}
</div>`;
    await render(req, res, { title: 'الطلبة', active: '/admin/students', body });
  } catch (e) {
    next(e);
  }
}

async function studentDetail(req, res, next) {
  try {
    const id = Number(req.params.id);
    const student = await db.one("select * from users where id = $1 and role = 'student'", [id]);
    if (!student) return res.status(404).send('مش موجود');
    const list = await pages.lessonsFor(id);
    const packages = await db.all('select * from packages order by id');
    const rows = list
      .map(function (l) {
        return `<tr>
          <td>${esc(l.title)}</td>
          <td>${l.has_access ? pill('مفتوح', 'ok') : pill('مقفول', 'no')}</td>
          <td>${l.opened_at ? pill('فتحه', 'warn') : '—'}</td>
          <td>${l.best_score != null ? esc(l.best_score + '/' + l.qcount) : '—'}</td>
        </tr>`;
      })
      .join('');
    const body = `
<h1>${esc(student.name)}</h1>
<p class="muted">${esc(student.grade || '')} · <span dir="ltr">${esc(student.phone)}</span> · ولي الأمر <span dir="ltr">${esc(student.parent_phone || '')}</span></p>
<div class="navbtns">
  <form method="post" action="/admin/students/${id}/toggle"><button class="btn sm ${student.active ? 'danger' : ''}" type="submit">${student.active ? 'إيقاف الحساب' : 'تفعيل الحساب'}</button></form>
</div>
<div class="card">
  <h2 style="margin-top:0">تقدمه</h2>
  <div class="tblwrap"><table><thead><tr><th>الدرس</th><th>الوصول</th><th>فتح</th><th>أعلى درجة</th></tr></thead><tbody>${rows}</tbody></table></div>
</div>
<div class="card">
  <h2 style="margin-top:0">فتح باقة</h2>
  <form class="stack" method="post" action="/admin/students/${id}/grant">
    ${field('الباقة', 'package_id', { type: 'select', options: packages.map(function (p) { return [p.id, p.name + ' — ' + money(p.price) + ' — ' + p.days + ' يوم']; }) })}
    <button class="btn sm" type="submit">فعّل الباقة للطالب</button>
  </form>
</div>
<div class="card">
  <h2 style="margin-top:0">فتح درس واحد</h2>
  <form class="stack" method="post" action="/admin/students/${id}/unlock">
    ${field('الدرس', 'lesson_id', { type: 'select', options: list.map(function (l) { return [l.id, l.title]; }) })}
    <button class="btn sm ghost" type="submit">افتح الدرس للطالب</button>
  </form>
</div>
<div class="card">
  <h2 style="margin-top:0">الإيميل واستعادة كلمة السر</h2>
  <form class="stack" method="post" action="/admin/students/${id}/email">
    ${field('إيميل الطالب (اختياري)', 'email', { type: 'email', dir: 'ltr', value: student.email || '' })}
    <button class="btn sm" type="submit">حفظ الإيميل</button>
  </form>
  <form method="post" action="/admin/students/${id}/reset" style="margin-top:10px">
    <button class="btn ghost sm" type="submit">طلع كود استعادة كلمة سر</button>
  </form>
  <p class="small muted" style="margin-top:6px">الكود يطلعلك في رسالة فوق، واديه للطالب وهو يدخله من صفحة "كود الاستعادة".</p>
</div>
<div class="card">
  <h2 style="margin-top:0">تقييمك للطالب</h2>
  <form class="stack" method="post" action="/admin/students/${id}/evaluation">
    ${field('التقييم (بيظهر لولي الأمر)', 'body', { type: 'textarea', rows: 3, placeholder: 'طالب مجتهد، مستواه بيتحسن، محتاج يركز في...' })}
    <button class="btn sm" type="submit">حفظ التقييم</button>
  </form>
</div>
<div class="card">
  <h2 style="margin-top:0">شهادة أو جايزة</h2>
  <form class="stack" method="post" action="/admin/students/${id}/certificate">
    ${field('النوع', 'kind', { type: 'select', options: [['certificate', 'شهادة تقدير'], ['prize', 'جايزة']] })}
    ${field('العنوان', 'title', { required: true, placeholder: 'شهادة إتمام الوحدة الثانية' })}
    ${field('ملاحظة', 'note', {})}
    ${field('التاريخ', 'awarded_on', { type: 'date' })}
    <button class="btn sm" type="submit">إصدار</button>
  </form>
</div>
${await require('./phase2').studentExtrasHtml(id)}`;
    await render(req, res, { title: student.name, active: '/admin/students', body });
  } catch (e) {
    next(e);
  }
}

async function studentToggle(req, res, next) {
  try {
    await db.all('update users set active = not active where id = $1 and role = $2', [Number(req.params.id), 'student']);
    res.redirect('/admin/students?ok=' + encodeURIComponent('تم تحديث حالة الطالب'));
  } catch (e) {
    next(e);
  }
}

async function studentGrant(req, res, next) {
  try {
    const studentId = Number(req.params.id);
    const packageId = Number(req.body.package_id);
    const pkg = await db.one('select * from packages where id = $1', [packageId]);
    if (!pkg) return res.redirect('/admin/students/' + studentId + '?err=' + encodeURIComponent('الباقة مش موجودة'));
    const lessons = await db.all('select lesson_id from package_lessons where package_id = $1', [packageId]);
    for (const l of lessons) {
      await db.all(
        `insert into access (student_id, lesson_id, source, expires_at) values ($1,$2,'package', now() + ($3 || ' days')::interval)`,
        [studentId, l.lesson_id, String(pkg.days)]
      );
    }
    res.redirect('/admin/students/' + studentId + '?ok=' + encodeURIComponent('تم تفعيل الباقة (' + lessons.length + ' درس)'));
  } catch (e) {
    next(e);
  }
}

async function studentUnlock(req, res, next) {
  try {
    const studentId = Number(req.params.id);
    const lessonId = Number(req.body.lesson_id);
    await db.all(`insert into access (student_id, lesson_id, source) values ($1,$2,'manual')`, [studentId, lessonId]);
    res.redirect('/admin/students/' + studentId + '?ok=' + encodeURIComponent('تم فتح الدرس'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ settings ------------------------------ */

async function settingsPage(req, res, next) {
  try {
    const s = await db.getSettings();
    const body = `
<h1>إعدادات الموقع</h1>
<div class="card">
  <h2 style="margin-top:0">لوحة التحكم المخفية</h2>
  <p class="small muted">مفيش أي لينك للوحة التحكم في الموقع. العنوان اللي تحت هو بابك انت بس — احفظه في المفضلة.</p>
  <div class="kv"><span>عنوانك الحالي</span><span dir="ltr">/${esc(s.admin_path || '')}</span></div>
  <div class="kv"><span>كود الحماية</span><span>${s.admin_passcode_hash ? 'مفعّل' : 'مش مفعّل'}</span></div>
  <form class="stack" method="post" action="/admin/settings" style="margin-top:10px">
    ${field('غيّر العنوان (حروف إنجليزي صغيرة وأرقام وشرطات، ٨ على الأقل)', 'admin_path', { value: s.admin_path || '', dir: 'ltr' })}
    ${field('كود حماية جديد (سيبه فاضي لو مش عايز تغيّره)', 'admin_passcode', { type: 'password', dir: 'ltr', hint: 'لو ظبطته، هيتطلب بعد الإيميل وكلمة السر' })}
    <label class="opt" style="border:0;padding:0"><input type="checkbox" name="remove_passcode" value="1"><span>شيل كود الحماية</span></label>
    <button class="btn sm" type="submit">حفظ إعدادات الدخول</button>
  </form>
</div>
<p class="muted">النصوص والألوان والشعار من هنا، من غير كود.</p>
<form class="stack" method="post" action="/admin/settings" enctype="multipart/form-data">
  <div class="card">
    <h2 style="margin-top:0">الهوية</h2>
    ${field('اسم المنصة', 'brand', { value: s.brand })}
    ${field('الاسم تحت الشعار', 'brand_sub', { value: s.brand_sub })}
    <div>
      <label class="f">الشعار (صورة)</label>
      <input type="file" name="logo" accept="image/*">
      ${s.logo_file_id ? '<div class="small muted" style="margin-top:4px">فيه شعار مرفوع · <a href="/file/' + s.logo_file_id + '" target="_blank">شوفه</a></div>' : ''}
    </div>
  </div>
  <div class="card">
    <h2 style="margin-top:0">الصفحة الرئيسية</h2>
    ${field('العنوان الكبير', 'hero_title', { value: s.hero_title })}
    ${field('السطر اللي تحته', 'hero_sub', { type: 'textarea', rows: 2, value: s.hero_sub })}
    ${field('سطر إضافي', 'hero_note', { type: 'textarea', rows: 2, value: s.hero_note })}
    ${field('نبذة عني', 'about', { type: 'textarea', rows: 4, value: s.about })}
    <div>
      <label class="f">البوستر الرسمي (صورة الصفحة الرئيسية والمشاركة على واتساب وفيسبوك)</label>
      <input type="file" name="poster" accept="image/*">
      <div class="small muted" style="margin-top:4px">${s.poster_file_id ? 'مرفوع · <a href="/file/' + s.poster_file_id + '" target="_blank">شوفه</a>' : 'مفيش بوستر مرفوع، بنستخدم البوستر الرسمي الجاهز.'} · لو رفعت بوستر جديد بيظهر في الهيرو وفي صورة المشاركة.</div>
    </div>
    ${field('شرائط الخدمات في الهيرو (سطر لكل شريط)', 'chips_items', { type: 'textarea', rows: 6, value: s.chips_items, hint: 'مثال: شرح مميز / بنك أسئلة شامل / امتحانات وتدريبات' })}
    <div>
      <label class="f">صورتك في الصفحة الرئيسية (تستخدم في البانرات)</label>
      <input type="file" name="hero" accept="image/*">
      ${s.hero_file_id ? '<div class="small muted" style="margin-top:4px">فيه صورة مرفوعة · <a href="/file/' + s.hero_file_id + '" target="_blank">شوفها</a></div>' : ''}
    </div>
    <div>
      <label class="f">صورة تانية (اختياري)</label>
      <input type="file" name="hero2" accept="image/*">
      <div class="small muted" style="margin-top:4px">لو رفعت صورة تانية أو تالتة، الصور بتتبدل لوحدها في الصفحة الرئيسية.</div>
    </div>
    <div>
      <label class="f">صورة تالتة (اختياري)</label>
      <input type="file" name="hero3" accept="image/*">
    </div>
    <div>
      <label class="f">صورة بانر «كتب المايسترو»</label>
      <input type="file" name="band1" accept="image/*">
      ${s.band1_file_id ? '<div class="small muted" style="margin-top:4px">مرفوعة · <a href="/file/' + s.band1_file_id + '" target="_blank">شوفها</a></div>' : '<div class="small muted" style="margin-top:4px">لو سبتها فاضية، بنستخدم صورتك الأساسية بقص مختلف.</div>'}
    </div>
    <div>
      <label class="f">صورة بانر «المراجعات»</label>
      <input type="file" name="band3" accept="image/*">
      <div class="small muted" style="margin-top:4px">${s.band3_file_id ? 'مرفوعة' : 'مفيش صورة مرفوعة، بنستخدم بوستر المراجعات الجاهز.'}</div>
    </div>
    <div>
      <label class="f">صورة بانر «التاريخ المصري القديم»</label>
      <input type="file" name="band4" accept="image/*">
      <div class="small muted" style="margin-top:4px">${s.band4_file_id ? 'مرفوعة' : 'مفيش صورة مرفوعة، بنستخدم صورة الفرعون الجاهزة.'}</div>
    </div>
    <div>
      <label class="f">صورة بانر «دراسات اجتماعية بالإنجليزي»</label>
      <input type="file" name="band5" accept="image/*">
      <div class="small muted" style="margin-top:4px">${s.band5_file_id ? 'مرفوعة' : 'مفيش صورة مرفوعة، بنستخدم بوستر Social Studies الجاهز.'}</div>
    </div>
    <div>
      <label class="f">صورة بانر «المذكرات والمطويات»</label>
      <input type="file" name="band2" accept="image/*">
      ${s.band2_file_id ? '<div class="small muted" style="margin-top:4px">مرفوعة · <a href="/file/' + s.band2_file_id + '" target="_blank">شوفها</a></div>' : '<div class="small muted" style="margin-top:4px">لو سبتها فاضية، بنستخدم صورتك الأساسية بقص مختلف.</div>'}
    </div>
    <div class="row2">
      ${field('سنين الخبرة', 'years_experience', { value: s.years_experience, dir: 'ltr' })}
      ${field('عدد الامتحانات', 'exams_count', { value: s.exams_count, dir: 'ltr', hint: 'لو سبتها فاضية، بنحسبها من عدد الامتحانات المرفوعة.' })}
    </div>
    ${field('لينك فيديو شرح المنصة (يوتيوب) — بيظهر للطالب أول دخول', 'tour_video_url', { value: s.tour_video_url, dir: 'ltr', hint: 'أي لينك يوتيوب عادي. سيبته فاضي؟ الكارت بيظهر من غير فيديو لحد ما تحطه.' })}
    <div>
      <label class="f" for="f_reel_file_id">الصورة المتحركة في الرئيسية (MP4)</label>
      <input id="f_reel_file_id" name="reel_file" type="file" accept="video/mp4">
      <div class="small muted" style="margin-top:4px">${s.reel_file_id ? 'مرفوعة · <a href="/file/' + s.reel_file_id + '" target="_blank">شوفها</a>' : 'مفيش مرفوعة، بنستخدم خمس صور جاهزة بتتبدل لوحدها في الرئيسية.'} · غيّر الصور من هنا لو حبيت.</div>
    </div>
    <div>
      <label class="f" for="f_reel_poster_file_id">صورة الغلاف للفيديو (JPG)</label>
      <input id="f_reel_poster_file_id" name="reel_poster" type="file" accept="image/jpeg,image/png">
      <div class="small muted" style="margin-top:4px">${s.reel_poster_file_id ? 'مرفوعة · <a href="/file/' + s.reel_poster_file_id + '" target="_blank">شوفها</a>' : 'بنستخدم أول صورة من الخمس.'}</div>
    </div>
    ${field('لينك قناتك على يوتيوب', 'youtube_url', { value: s.youtube_url, dir: 'ltr', hint: 'زرار «ابدأ حصة مجانية» بيفتح اللينك ده في تاب جديد.' })}
    ${field('ليه تختار المنصة (سطر لكل ميزة: العنوان | الشرح)', 'why_items', { type: 'textarea', rows: 7, value: s.why_items, hint: 'لو سبتها فاضية، بنستخدم الستة الجاهزين.' })}
    ${field('الأسئلة الشائعة (سطر لكل سؤال: السؤال | الجواب)', 'faq_items', { type: 'textarea', rows: 9, value: s.faq_items, hint: 'لو سبتها فاضية، بنستخدم الأسئلة الجاهزة.' })}
    <div>
      <label class="f">كود QR للتواصل</label>
      <input type="file" name="qr" accept="image/*">
    </div>
  </div>
  <div class="card">
    <h2 style="margin-top:0">التواصل</h2>
    ${field('رقم التليفون', 'phone', { value: s.phone, dir: 'ltr' })}
    ${field('رقم واتساب', 'whatsapp', { value: s.whatsapp, dir: 'ltr' })}
  </div>
  <div class="card">
    <h2 style="margin-top:0">الألوان</h2>
    <div class="row2">
      ${field('الكحلي', 'color_navy', { value: s.color_navy, dir: 'ltr' })}
      ${field('الدهبي', 'color_gold', { value: s.color_gold, dir: 'ltr' })}
    </div>
  </div>
  <div class="card">
    <h2 style="margin-top:0">الدفع</h2>
    <p class="small muted">الأرقام دي بتظهر لولي الأمر لما يطلب باقة، وهو بيحوّلك ويستنى تأكيدك.</p>
    ${field('رقم إنستاباي', 'instapay', { value: s.instapay, dir: 'ltr', placeholder: '01000000000 أو your@instapay' })}
    ${field('رقم فودافون كاش', 'vodafone_cash', { value: s.vodafone_cash, dir: 'ltr' })}
    ${field('ملاحظات الدفع', 'payment_notes', { type: 'textarea', rows: 2, value: s.payment_notes, hint: 'مثال: ابعت صورة التحويل على واتساب وبعدها الباقة تتفعّل' })}
  </div>
  <button class="btn block" type="submit">حفظ الإعدادات</button>
</form>`;
    await render(req, res, { title: 'الإعدادات', active: '/admin/settings', body });
  } catch (e) {
    next(e);
  }
}

async function settingsSave(req, res, next) {
  try {
    const patch = {};
    ['brand', 'brand_sub', 'hero_title', 'hero_sub', 'hero_note', 'about', 'phone', 'whatsapp', 'color_navy', 'color_gold', 'instapay', 'vodafone_cash', 'payment_notes', 'youtube_url', 'tour_video_url', 'years_experience', 'exams_count'].forEach(function (k) {
      if (req.body[k] != null) patch[k] = clean(req.body[k], 1200);
    });
    ['why_items', 'faq_items', 'chips_items'].forEach(function (k) {
      if (req.body[k] != null) patch[k] = String(req.body[k]).replace(/\r/g, '').slice(0, 4000).trim();
    });
    let pathChanged = null;
    if (req.body.admin_path != null && String(req.body.admin_path).trim()) {
      const np = String(req.body.admin_path).trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
      if (np.length >= 8) {
        patch.admin_path = np;
        pathChanged = np;
      }
    }
    if (req.body.admin_passcode) patch.admin_passcode_hash = hashPassword(String(req.body.admin_passcode).trim().slice(0, 60));
    if (req.body.remove_passcode === '1') patch.admin_passcode_hash = '';
    const files = req.files || {};
    if (files.logo && files.logo[0]) patch.logo_file_id = await saveFile(files.logo[0], true);
    if (files.hero && files.hero[0]) patch.hero_file_id = await saveFile(files.hero[0], true);
    if (files.qr && files.qr[0]) patch.qr_file_id = await saveFile(files.qr[0], true);
    if (files.hero2 && files.hero2[0]) patch.hero2_file_id = await saveFile(files.hero2[0], true);
    if (files.hero3 && files.hero3[0]) patch.hero3_file_id = await saveFile(files.hero3[0], true);
    if (files.poster && files.poster[0]) patch.poster_file_id = await saveFile(files.poster[0], true);
    if (files.reel_file && files.reel_file[0]) patch.reel_file_id = await saveFile(files.reel_file[0], true);
    if (files.reel_poster && files.reel_poster[0]) patch.reel_poster_file_id = await saveFile(files.reel_poster[0], true);
    if (files.band1 && files.band1[0]) patch.band1_file_id = await saveFile(files.band1[0], true);
    if (files.band2 && files.band2[0]) patch.band2_file_id = await saveFile(files.band2[0], true);
    if (files.band3 && files.band3[0]) patch.band3_file_id = await saveFile(files.band3[0], true);
    if (files.band4 && files.band4[0]) patch.band4_file_id = await saveFile(files.band4[0], true);
    if (files.band5 && files.band5[0]) patch.band5_file_id = await saveFile(files.band5[0], true);
    await db.setSettings(patch);
    if (pathChanged) {
      const ui2 = require('./ui');
      const s2 = await db.getSettings();
      const body = `<div class="card"><h1>تم تغيير العنوان</h1>
        <p class="muted">عنوان لوحة التحكم بقى:</p>
        <p><a class="btn" dir="ltr" href="/${esc(pathChanged)}">/${esc(pathChanged)}</a></p>
        <p class="small muted">احفظه في المفضلة. اللينك القديم بقى صفحة مش موجودة.</p></div>`;
      return res.send(ui2.layout({ title: 'تم', user: req.user, body, s: s2 }));
    }
    res.redirect('/admin/settings?ok=' + encodeURIComponent('تم حفظ الإعدادات'));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  dashboard,
  unitsPage,
  unitCreate,
  unitUpdate,
  unitDelete,
  lessonsPage,
  lessonForm,
  lessonCreate,
  lessonUpdate,
  lessonDelete,
  packagesPage,
  packageCreate,
  packageUpdate,
  packageDelete,
  codesPage,
  codeCreate,
  codeRevoke,
  studentsPage,
  studentDetail,
  studentToggle,
  studentGrant,
  studentUnlock,
  settingsPage,
  settingsSave,
};
