const db = require('./db');
const ui = require('./ui');
const lib = require('./lib');
const mail = require('./mail');

const { esc, fmtDay, fmtDate, money, layout, field, pill } = ui;
const clean = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 500);
const digits = (v) => String(v == null ? '' : v).replace(/[^\d]/g, '');
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

function tabs(active) {
  const items = [
    ['/admin', 'الرئيسية'],
    ['/admin/lessons', 'الدروس'],
    ['/admin/attendance', 'الحضور'],
    ['/admin/homework', 'الواجب'],
    ['/admin/requests', 'طلبات الباقات'],
    ['/admin/packages', 'الباقات'],
    ['/admin/codes', 'الأكواد'],
    ['/admin/students', 'الطلبة'],
    ['/admin/settings', 'الإعدادات'],
  ];
  return (
    '<div class="tabs">' +
    items.map((i) => '<a href="' + i[0] + '" class="' + (active === i[0] ? 'on' : '') + '">' + esc(i[1]) + '</a>').join('') +
    '</div>'
  );
}

async function adminRender(req, res, opts) {
  const s = await db.getSettings();
  res.send(
    layout({ title: opts.title, user: req.user, active: '/admin', body: tabs(opts.active) + opts.body, s, query: req.query })
  );
}

/* ------------------------------ attendance ------------------------------ */

async function attendancePage(req, res, next) {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '') ? req.query.date : today();
    const students = await db.all("select id, name, grade from users where role = 'student' order by name");
    const rows = await db.all('select student_id, status, note from attendance where session_date = $1', [date]);
    const map = {};
    rows.forEach((r) => (map[r.student_id] = r));
    const list = students
      .map(function (st) {
        const cur = map[st.id] ? map[st.id].status : '';
        const opts = ['present', 'absent', 'late', 'excused']
          .map(function (k) {
            return (
              '<label class="opt" style="border:0;padding:4px 6px;margin:0"><input type="radio" name="att_' + st.id + '" value="' + k + '"' +
              (cur === k ? ' checked' : '') + '><span>' + lib.ATT_LABEL[k] + '</span></label>'
            );
          })
          .join('');
        return (
          '<div class="card tight"><b>' + esc(st.name) + '</b> <span class="small muted">' + esc(st.grade || '') + '</span>' +
          '<div class="inline" style="margin-top:6px;flex-wrap:wrap">' + opts + '</div>' +
          '<input name="note_' + st.id + '" value="' + esc(map[st.id] ? map[st.id].note : '') + '" placeholder="ملاحظة (اختياري)" style="margin-top:6px">' +
          '</div>'
        );
      })
      .join('');
    const body = `
<h1>الحضور والغياب</h1>
<form method="post" action="/admin/attendance" class="stack">
  <div class="card">
    ${field('تاريخ الحصة', 'session_date', { type: 'date', value: date })}
    <div class="navbtns"><button class="btn sm" type="submit">حفظ الحضور</button></div>
  </div>
  ${list || '<div class="card"><p class="muted">مفيش طلبة مسجلين لسه.</p></div>'}
  ${students.length ? '<button class="btn block" type="submit">حفظ الحضور</button>' : ''}
</form>`;
    await adminRender(req, res, { title: 'الحضور', active: '/admin/attendance', body });
  } catch (e) {
    next(e);
  }
}

async function attendanceSave(req, res, next) {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.body.session_date || '') ? req.body.session_date : today();
    const students = await db.all("select id from users where role = 'student'");
    let saved = 0;
    for (const st of students) {
      const status = req.body['att_' + st.id];
      if (!status) continue;
      const note = clean(req.body['note_' + st.id], 200);
      await db.all(
        `insert into attendance (student_id, session_date, status, note) values ($1,$2,$3,$4)
         on conflict (student_id, session_date) do update set status = excluded.status, note = excluded.note`,
        [st.id, date, status, note]
      );
      saved++;
    }
    res.redirect('/admin/attendance?date=' + date + '&ok=' + encodeURIComponent('تم حفظ حضور ' + saved + ' طالب'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ homework ------------------------------ */

async function homeworkPage(req, res, next) {
  try {
    const list = await db.all(`
      select h.*, l.title as lesson_title,
             (select count(*) from homework_grades g where g.homework_id = h.id and g.grade is not null) as graded,
             (select count(*) from users u where u.role = 'student') as total
        from homework h left join lessons l on l.id = h.lesson_id
       order by h.id desc`);
    const lessons = await db.all('select l.id, l.title from lessons l join units u on u.id = l.unit_id order by u.sort, u.id, l.sort, l.id');
    const rows = list
      .map(function (h) {
        return `<li>
          <div style="flex:1"><b>${esc(h.title)}</b>
          <div class="small muted">${h.lesson_title ? esc(h.lesson_title) + ' · ' : ''}${h.due_date ? 'التسليم ' + esc(fmtDay(h.due_date)) : 'من غير تاريخ'} · ${ui.ar(h.graded)}/${ui.ar(h.total)} مصحح</div></div>
          <a class="btn sm ghost" href="/admin/homework/${h.id}">تصحيح</a>
        </li>`;
      })
      .join('');
    const body = `
<h1>الواجب</h1>
<div class="card"><ul class="list-plain">${rows || '<li class="muted">مفيش واجب لسه.</li>'}</ul></div>
<div class="card">
  <h2 style="margin-top:0">واجب جديد</h2>
  <form class="stack" method="post" action="/admin/homework">
    ${field('عنوان الواجب', 'title', { required: true, placeholder: 'حل أسئلة الدرس الثاني' })}
    ${field('تفاصيل', 'details', { type: 'textarea', rows: 3 })}
    ${field('الدرس (اختياري)', 'lesson_id', { type: 'select', options: [['', 'من غير درس محدد']].concat(lessons.map((l) => [l.id, l.title])) })}
    ${field('آخر ميعاد للتسليم', 'due_date', { type: 'date', value: today() })}
    <button class="btn block" type="submit">إضافة الواجب</button>
  </form>
</div>`;
    await adminRender(req, res, { title: 'الواجب', active: '/admin/homework', body });
  } catch (e) {
    next(e);
  }
}

async function homeworkCreate(req, res, next) {
  try {
    const title = clean(req.body.title, 160);
    if (!title) return res.redirect('/admin/homework?err=' + encodeURIComponent('اكتب عنوان الواجب'));
    await db.all('insert into homework (lesson_id, title, details, due_date) values ($1,$2,$3,$4)', [
      req.body.lesson_id ? Number(req.body.lesson_id) : null,
      title,
      clean(req.body.details, 1000),
      /^\d{4}-\d{2}-\d{2}$/.test(req.body.due_date || '') ? req.body.due_date : null,
    ]);
    res.redirect('/admin/homework?ok=' + encodeURIComponent('تم إضافة الواجب'));
  } catch (e) {
    next(e);
  }
}

async function homeworkDetail(req, res, next) {
  try {
    const id = Number(req.params.id);
    const hw = await db.one('select * from homework where id = $1', [id]);
    if (!hw) return res.status(404).send('مش موجود');
    const students = await db.all("select id, name, grade from users where role = 'student' order by name");
    const grades = await db.all('select student_id, grade, note from homework_grades where homework_id = $1', [id]);
    const map = {};
    grades.forEach((g) => (map[g.student_id] = g));
    const rows = students
      .map(function (st) {
        const g = map[st.id] || {};
        return `<div class="card tight">
          <b>${esc(st.name)}</b> <span class="small muted">${esc(st.grade || '')}</span>
          <div class="row2" style="margin-top:6px">
            <input name="grade_${st.id}" type="number" min="0" max="100" value="${g.grade != null ? esc(g.grade) : ''}" placeholder="الدرجة من ١٠٠">
            <input name="note_${st.id}" value="${esc(g.note || '')}" placeholder="ملاحظة قصيرة">
          </div>
        </div>`;
      })
      .join('');
    const body = `
<h1>${esc(hw.title)}</h1>
<p class="muted">${hw.due_date ? 'التسليم ' + esc(fmtDay(hw.due_date)) : ''}</p>
<form method="post" action="/admin/homework/${id}" class="stack">
  ${rows || '<div class="card"><p class="muted">مفيش طلبة لسه.</p></div>'}
  ${students.length ? '<button class="btn block" type="submit">حفظ الدرجات</button>' : ''}
</form>
<a class="btn ghost block" href="/admin/homework" style="margin-top:10px">رجوع</a>`;
    await adminRender(req, res, { title: hw.title, active: '/admin/homework', body });
  } catch (e) {
    next(e);
  }
}

async function homeworkGradeSave(req, res, next) {
  try {
    const id = Number(req.params.id);
    const students = await db.all("select id from users where role = 'student'");
    let n = 0;
    for (const st of students) {
      const raw = req.body['grade_' + st.id];
      const note = clean(req.body['note_' + st.id], 200);
      if (raw === '' || raw == null) continue;
      const grade = Math.max(0, Math.min(100, Number(raw) || 0));
      await db.all(
        `insert into homework_grades (homework_id, student_id, grade, note, graded_at) values ($1,$2,$3,$4,now())
         on conflict (homework_id, student_id) do update set grade = excluded.grade, note = excluded.note, graded_at = now()`,
        [id, st.id, grade, note]
      );
      n++;
    }
    res.redirect('/admin/homework/' + id + '?ok=' + encodeURIComponent('تم حفظ ' + n + ' درجة'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ package requests ------------------------------ */

async function requestsPage(req, res, next) {
  try {
    const rows = await db.all(`
      select r.*, p.name as package_name, p.price, p.days, u.name as student_name, u.grade,
             pu.name as parent_name, pu.phone as parent_phone
        from package_requests r
        join packages p on p.id = r.package_id
        join users u on u.id = r.student_id
        left join users pu on pu.id = r.parent_id
       order by case when r.status = 'pending' then 0 else 1 end, r.id desc
       limit 100`);
    const list = rows
      .map(function (r) {
        const status = r.status === 'pending' ? pill('منتظر', 'warn') : r.status === 'approved' ? pill('متفعّل', 'ok') : pill('مرفوض', 'bad');
        const actions =
          r.status === 'pending'
            ? '<form method="post" action="/admin/requests/' + r.id + '/approve" style="display:inline"><button class="btn sm" type="submit">موافقة وتفعيل</button></form> ' +
              '<form method="post" action="/admin/requests/' + r.id + '/reject" style="display:inline"><button class="btn danger sm" type="submit">رفض</button></form>'
            : '';
        return `<li>
          <div style="flex:1">
            <b>${esc(r.student_name)}</b> <span class="small muted">${esc(r.grade || '')}</span>
            <div class="small muted">${esc(r.package_name)} · ${esc(money(r.price))} · ${ui.ar(r.days)} يوم · ${esc(fmtDate(r.created_at))}</div>
            <div class="small muted">ولي الأمر: ${esc(r.parent_name || '')} ${r.parent_phone ? '· ' + esc(r.parent_phone) : ''}</div>
          </div>
          <div style="text-align:left">${status}<div style="margin-top:6px">${actions}</div></div>
        </li>`;
      })
      .join('');
    const body = `
<h1>طلبات الباقات</h1>
<p class="muted">ولي الأمر بيطلب الباقة من بوابته، وانت بتأكد الدفع وتفعّلها من هنا.</p>
<div class="card"><ul class="list-plain">${list || '<li class="muted">مفيش طلبات لسه.</li>'}</ul></div>`;
    await adminRender(req, res, { title: 'طلبات الباقات', active: '/admin/requests', body });
  } catch (e) {
    next(e);
  }
}

async function requestDecide(req, res, next) {
  try {
    const id = Number(req.params.id);
    const action = req.params.action;
    const r = await db.one('select * from package_requests where id = $1', [id]);
    if (!r) return res.redirect('/admin/requests?err=' + encodeURIComponent('الطلب مش موجود'));
    if (action === 'approve') {
      const n = await lib.grantPackage(r.student_id, r.package_id);
      await db.all("update package_requests set status = 'approved', decided_at = now() where id = $1", [id]);
      res.redirect('/admin/requests?ok=' + encodeURIComponent('تم تفعيل الباقة (' + n + ' درس)'));
    } else {
      await db.all("update package_requests set status = 'rejected', decided_at = now() where id = $1", [id]);
      res.redirect('/admin/requests?ok=' + encodeURIComponent('تم رفض الطلب'));
    }
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ owner actions on a student ------------------------------ */

async function saveEvaluation(req, res, next) {
  try {
    const id = Number(req.params.id);
    const body = clean(req.body.body, 1500);
    if (body) await db.all('insert into evaluations (student_id, body) values ($1,$2)', [id, body]);
    res.redirect('/admin/students/' + id + '?ok=' + encodeURIComponent('تم حفظ التقييم'));
  } catch (e) {
    next(e);
  }
}

async function addCertificate(req, res, next) {
  try {
    const id = Number(req.params.id);
    const title = clean(req.body.title, 160);
    if (!title) return res.redirect('/admin/students/' + id + '?err=' + encodeURIComponent('اكتب اسم الشهادة'));
    await db.all(
      'insert into certificates (student_id, kind, title, note, awarded_on, code) values ($1,$2,$3,$4,$5,$6)',
      [id, req.body.kind === 'prize' ? 'prize' : 'certificate', title, clean(req.body.note, 300), /^\d{4}-\d{2}-\d{2}$/.test(req.body.awarded_on || '') ? req.body.awarded_on : today(), lib.randomCode(6)]
    );
    res.redirect('/admin/students/' + id + '?ok=' + encodeURIComponent('تم إضافة الشهادة'));
  } catch (e) {
    next(e);
  }
}

async function saveStudentEmail(req, res, next) {
  try {
    const id = Number(req.params.id);
    const email = clean(req.body.email, 120).toLowerCase();
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return res.redirect('/admin/students/' + id + '?err=' + encodeURIComponent('الإيميل مش صح'));
    }
    const clash = email ? await db.one('select id from users where lower(email) = $1 and id <> $2', [email, id]) : null;
    if (clash) return res.redirect('/admin/students/' + id + '?err=' + encodeURIComponent('الإيميل ده مستخدم لحساب تاني'));
    await db.all('update users set email = $1 where id = $2', [email || null, id]);
    res.redirect('/admin/students/' + id + '?ok=' + encodeURIComponent('تم حفظ الإيميل'));
  } catch (e) {
    next(e);
  }
}

async function makeReset(req, res, next) {
  try {
    const id = Number(req.params.id);
    const user = await db.one('select * from users where id = $1', [id]);
    if (!user) return res.redirect('/admin/students?err=' + encodeURIComponent('الطالب مش موجود'));
    const code = lib.numericCode();
    const tk = lib.token();
    await db.all(
      "insert into password_resets (user_id, token, code, expires_at) values ($1,$2,$3, now() + interval '24 hours')",
      [id, tk, code]
    );
    res.redirect('/admin/students/' + id + '?ok=' + encodeURIComponent('كود الاستعادة: ' + code + ' (صالح ٢٤ ساعة)'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ student / parent views ------------------------------ */

async function studentExtras(studentId) {
  const att = await db.all(
    "select status, count(*)::int as n from attendance where student_id = $1 group by status",
    [studentId]
  );
  const last = await db.all(
    'select session_date, status, note from attendance where student_id = $1 order by session_date desc limit 6',
    [studentId]
  );
  const hw = await db.all(
    `select h.id, h.title, h.due_date, g.grade, g.note, g.graded_at
       from homework h
       left join homework_grades g on g.homework_id = h.id and g.student_id = $1
      order by (h.due_date is null), h.due_date desc, h.id desc
      limit 8`,
    [studentId]
  );
  const certs = await db.all('select * from certificates where student_id = $1 order by awarded_on desc, id desc', [studentId]);
  const evals = await db.all('select * from evaluations where student_id = $1 order by id desc limit 3', [studentId]);
  return { att, last, hw, certs, evals };
}

function attSummary(att) {
  const get = (k) => {
    const r = att.find((a) => a.status === k);
    return r ? r.n : 0;
  };
  return (
    '<div class="stats" style="margin:8px 0">' +
    '<div class="stat"><b>' + ui.ar(get('present')) + '</b><span>حاضر</span></div>' +
    '<div class="stat"><b>' + ui.ar(get('absent')) + '</b><span>غايب</span></div>' +
    '<div class="stat"><b>' + ui.ar(get('late')) + '</b><span>متأخر</span></div>' +
    '<div class="stat"><b>' + ui.ar(get('excused')) + '</b><span>بعذر</span></div>' +
    '</div>'
  );
}

function attList(last) {
  if (!last.length) return '<p class="muted small">مفيش حضور مسجل لسه.</p>';
  return (
    '<ul class="list-plain">' +
    last
      .map(
        (a) =>
          '<li><span>' + esc(fmtDay(a.session_date)) + '</span><span>' +
          pill(lib.ATT_LABEL[a.status] || a.status, lib.ATT_PILL[a.status] || 'no') +
          (a.note ? ' <span class="small muted">' + esc(a.note) + '</span>' : '') +
          '</span></li>'
      )
      .join('') +
    '</ul>'
  );
}

function hwList(hw) {
  if (!hw.length) return '<p class="muted small">مفيش واجب لسه.</p>';
  return (
    '<ul class="list-plain">' +
    hw
      .map(function (h) {
        const due = h.due_date ? fmtDay(h.due_date) : '';
        const grade = h.grade != null ? pill('الدرجة ' + ui.ar(h.grade) + '/١٠٠', 'ok') : pill('لسه مصححش', 'no');
        return (
          '<li><div><b>' + esc(h.title) + '</b>' +
          (due ? '<div class="small muted">التسليم ' + esc(due) + '</div>' : '') +
          (h.note ? '<div class="small muted">' + esc(h.note) + '</div>' : '') +
          '</div><div>' + grade + '</div></li>'
        );
      })
      .join('') +
    '</ul>'
  );
}

function certList(certs) {
  if (!certs.length) return '';
  return (
    '<h3 style="margin-top:12px">الشهادات والجوايز</h3><ul class="list-plain">' +
    certs
      .map(
        (c) =>
          '<li><span>' + (c.kind === 'prize' ? '🏆 ' : '🎖️ ') + esc(c.title) + '</span><span class="small muted">' + esc(fmtDay(c.awarded_on)) + '</span></li>'
      )
      .join('') +
    '</ul>'
  );
}

function evalBlock(evals) {
  if (!evals.length) return '';
  return (
    '<h3 style="margin-top:12px">تقييم المستر</h3>' +
    evals
      .map((e) => '<div class="qa"><p>' + esc(e.body) + '</p><div class="small muted">' + esc(fmtDate(e.created_at)) + '</div></div>')
      .join('')
  );
}

async function studentExtrasHtml(studentId) {
  const x = await studentExtras(studentId);
  return (
    '<div class="card"><h2 style="margin-top:0">الحضور والغياب</h2>' + attSummary(x.att) + attList(x.last) + '</div>' +
    '<div class="card"><h2 style="margin-top:0">الواجب</h2>' + hwList(x.hw) + '</div>' +
    (x.certs.length ? '<div class="card">' + certList(x.certs) + '</div>' : '')
  );
}

async function parentChildBlock(child, s, packages) {
  const x = await studentExtras(child.id);
  const reqs = await db.all(
    `select r.*, p.name as package_name from package_requests r join packages p on p.id = r.package_id
      where r.student_id = $1 order by r.id desc limit 3`,
    [child.id]
  );
  const reqRows = reqs
    .map(
      (r) =>
        '<li><span>' + esc(r.package_name) + '</span><span>' +
        (r.status === 'pending' ? pill('منتظر موافقة المستر', 'warn') : r.status === 'approved' ? pill('متفعّل', 'ok') : pill('مرفوض', 'bad')) +
        '</span></li>'
    )
    .join('');
  const pkgButtons = packages
    .map(
      (p) =>
        '<form method="post" action="/parent/request" style="margin:6px 0">' +
        '<input type="hidden" name="student_id" value="' + child.id + '">' +
        '<input type="hidden" name="package_id" value="' + p.id + '">' +
        '<button class="btn ghost block" type="submit">اطلب ' + esc(p.name) + ' — ' + esc(money(p.price)) + '</button></form>'
    )
    .join('');
  return `
<div class="card">
  <h2 style="margin-top:0">${esc(child.name)}</h2>
  <p class="muted">${esc(child.grade || '')}${child.active ? '' : ' · الحساب موقوف'}</p>
  <div class="navbtns">
    <a class="btn sm" href="/parent/report/${child.id}">تقرير كامل للطباعة</a>
  </div>
</div>
<div class="card"><h2 style="margin-top:0">الحضور والغياب</h2>${attSummary(x.att)}${attList(x.last)}</div>
<div class="card"><h2 style="margin-top:0">الواجب</h2>${hwList(x.hw)}</div>
${evalBlock(x.evals)}
${x.certs.length ? '<div class="card">' + certList(x.certs) + '</div>' : ''}
<div class="card">
  <h2 style="margin-top:0">الباقات</h2>
  ${reqRows ? '<ul class="list-plain">' + reqRows + '</ul>' : ''}
  ${pkgButtons || '<p class="muted small">مفيش باقات متاحة دلوقتي.</p>'}
  ${s.instapay || s.vodafone_cash || s.payment_notes ? '<div class="small muted" style="margin-top:10px">' + paymentInstructions(s) + '</div>' : ''}
</div>`;
}

function paymentInstructions(s) {
  const parts = [];
  if (s.instapay) parts.push('إنستاباي: <b dir="ltr">' + esc(s.instapay) + '</b>');
  if (s.vodafone_cash) parts.push('فودافون كاش: <b dir="ltr">' + esc(s.vodafone_cash) + '</b>');
  if (s.payment_notes) parts.push(esc(s.payment_notes));
  return parts.join('<br>');
}

/* ------------------------------ printable report ------------------------------ */

async function reportPage(req, res, next) {
  try {
    const s = await db.getSettings();
    const id = Number(req.params.id);
    const child = await db.one("select * from users where id = $1 and role = 'student'", [id]);
    if (!child) return res.status(404).send(layout({ title: 'مش موجود', user: req.user, body: '<div class="card">الطالب مش موجود.</div>', s }));
    const isParent = req.user && req.user.role === 'parent' && req.user.phone === child.parent_phone;
    const isOwner = req.user && req.user.role === 'owner';
    if (!isParent && !isOwner) return res.status(403).send(layout({ title: 'مش مسموح', user: req.user, body: '<div class="card">الصفحة دي لولي الأمر.</div>', s }));

    const x = await studentExtras(id);
    const attempts = await db.all(
      `select a.lesson_id, max(a.score) as score, (select count(*) from questions q where q.lesson_id = a.lesson_id) as total, l.title
         from attempts a join lessons l on l.id = a.lesson_id
        where a.student_id = $1 group by a.lesson_id, l.title, l.sort order by l.sort`,
      [id]
    );
    const examRows = attempts
      .map((a) => '<tr><td>' + esc(a.title) + '</td><td>' + ui.ar(a.score) + '/' + ui.ar(a.total) + '</td></tr>')
      .join('');
    const hwRows = x.hw
      .map(
        (h) =>
          '<tr><td>' + esc(h.title) + '</td><td>' + (h.due_date ? esc(fmtDay(h.due_date)) : '—') + '</td><td>' +
          (h.grade != null ? ui.ar(h.grade) + '/١٠٠' : '—') + '</td><td>' + esc(h.note || '') + '</td></tr>'
      )
      .join('');
    const attRows = x.last
      .map((a) => '<tr><td>' + esc(fmtDay(a.session_date)) + '</td><td>' + esc(lib.ATT_LABEL[a.status] || a.status) + '</td><td>' + esc(a.note || '') + '</td></tr>')
      .join('');
    const certRows = x.certs
      .map((c) => '<li>' + (c.kind === 'prize' ? '🏆 ' : '🎖️ ') + esc(c.title) + ' — ' + esc(fmtDay(c.awarded_on)) + (c.note ? ' — ' + esc(c.note) : '') + '</li>')
      .join('');

    const body = `
<div class="report">
  <div class="report-head">
    <h1>تقرير الطالب</h1>
    <div class="muted">${esc(s.brand)} · <span dir="ltr">${esc(today())}</span></div>
  </div>
  <div class="card">
    <div class="kv"><span>الاسم</span><span>${esc(child.name)}</span></div>
    <div class="kv"><span>الصف</span><span>${esc(child.grade || '')}</span></div>
    <div class="kv"><span>تليفون الطالب</span><span dir="ltr">${esc(child.phone || '')}</span></div>
  </div>
  <div class="card">
    <h2 style="margin-top:0">الحضور</h2>
    ${attSummary(x.att)}
    ${attRows ? '<div class="tblwrap"><table><thead><tr><th>التاريخ</th><th>الحالة</th><th>ملاحظة</th></tr></thead><tbody>' + attRows + '</tbody></table></div>' : '<p class="muted small">مفيش حضور مسجل.</p>'}
  </div>
  <div class="card">
    <h2 style="margin-top:0">درجات الامتحانات</h2>
    ${examRows ? '<div class="tblwrap"><table><thead><tr><th>الدرس</th><th>أعلى درجة</th></tr></thead><tbody>' + examRows + '</tbody></table></div>' : '<p class="muted small">مفيش امتحانات محلولة.</p>'}
  </div>
  <div class="card">
    <h2 style="margin-top:0">الواجب</h2>
    ${hwRows ? '<div class="tblwrap"><table><thead><tr><th>الواجب</th><th>التسليم</th><th>الدرجة</th><th>ملاحظة</th></tr></thead><tbody>' + hwRows + '</tbody></table></div>' : '<p class="muted small">مفيش واجب.</p>'}
  </div>
  ${evalBlock(x.evals)}
  ${x.certs.length ? '<div class="card"><h2 style="margin-top:0">الشهادات والجوايز</h2><ul>' + certRows + '</ul></div>' : ''}
  <p class="small muted center">تقرير من ${esc(s.brand)} · ${esc(s.phone || '')}</p>
</div>
<div class="navbtns no-print"><button class="btn" onclick="window.print()">طباعة / حفظ PDF</button><a class="btn ghost" href="/parent">رجوع</a></div>`;
    res.send(layout({ title: 'تقرير ' + child.name, user: req.user, active: '/parent', body, s }));
  } catch (e) {
    next(e);
  }
}

async function parentRequest(req, res, next) {
  try {
    const studentId = Number(req.body.student_id);
    const packageId = Number(req.body.package_id);
    const child = await db.one("select * from users where id = $1 and role = 'student'", [studentId]);
    if (!child || child.parent_phone !== req.user.phone) {
      return res.redirect('/parent?err=' + encodeURIComponent('مش مسموح'));
    }
    const existing = await db.one(
      "select id from package_requests where student_id = $1 and package_id = $2 and status = 'pending'",
      [studentId, packageId]
    );
    if (!existing) {
      await db.all('insert into package_requests (student_id, package_id, parent_id) values ($1,$2,$3)', [studentId, packageId, req.user.id]);
    }
    res.redirect('/parent?ok=' + encodeURIComponent('تم إرسال الطلب للمستر. هيتفعّل بعد تأكيد الدفع'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ password recovery ------------------------------ */

async function forgotForm(req, res, next) {
  try {
    const s = await db.getSettings();
    const body = `
<div class="card">
  <h1>نسيت كلمة السر</h1>
  <p class="muted">اكتب رقم تليفونك أو إيميلك، ولو عندك إيميل مسجل هيوصلك رابط لتعمل كلمة سر جديدة.</p>
  <form class="stack" method="post" action="/forgot">
    ${field('رقم التليفون أو الإيميل', 'who', { required: true, dir: 'ltr' })}
    <button class="btn block" type="submit">ابعتلي رابط الاستعادة</button>
  </form>
  <p class="small muted" style="margin-top:12px">لو معندكش إيميل على حسابك، كلّم المستر وهو هيطلعلك كود استعادة من لوحة التحكم.</p>
  <p class="small muted">عندك كود استعادة؟ <a href="/reset-code">ادخله من هنا</a></p>
</div>`;
    res.send(layout({ title: 'نسيت كلمة السر', user: null, body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function forgotSubmit(req, res, next) {
  try {
    const s = await db.getSettings();
    const who = clean(req.body.who, 120).toLowerCase();
    const phone = digits(who);
    let user = null;
    if (who.indexOf('@') > 0) {
      user = await db.one('select * from users where lower(email) = $1 and role <> $2', [who, 'owner']);
    } else if (phone.length >= 9) {
      user = await db.one("select * from users where phone = $1 and role <> 'owner' order by id limit 1", [phone]);
    }
    let sent = false;
    if (user && user.email) {
      const tk = lib.token();
      await db.all("insert into password_resets (user_id, token, expires_at) values ($1,$2, now() + interval '1 hour')", [user.id, tk]);
      const base = process.env.PUBLIC_URL || ((req.headers['x-forwarded-proto'] || 'https') + '://' + req.headers.host);
      const link = base + '/reset/' + tk;
      const m = mail.resetEmail(user.name, link, s.brand || 'MAHMOUD ACADEMY');
      const r = await mail.send(user.email, 'استعادة كلمة السر - ' + (s.brand || 'MAHMOUD ACADEMY'), m.text, m.html);
      sent = r.sent;
    }
    const msg = sent
      ? 'بعتنالك إيميل فيه رابط استعادة كلمة السر. بص على الإنبوكس (والسبام).'
      : 'لو الحساب موجود وعليه إيميل، الإيميل هيكون وصل. لو معندكش إيميل، كلّم المستر عشان يطلعلك كود استعادة.';
    res.redirect('/forgot?ok=' + encodeURIComponent(msg));
  } catch (e) {
    next(e);
  }
}

async function resetForm(req, res, next) {
  try {
    const s = await db.getSettings();
    const tk = String(req.params.token || '');
    const row = await db.one(
      'select r.*, u.name from password_resets r join users u on u.id = r.user_id where r.token = $1 and r.used_at is null and r.expires_at > now()',
      [tk]
    );
    if (!row) {
      return res.status(400).send(
        layout({
          title: 'رابط مش صالح',
          user: null,
          s,
          body: '<div class="card"><h1>الرابط مش صالح</h1><p class="muted">الرابط استخدم قبل كده أو انتهت صلاحيته.</p><p><a class="btn" href="/forgot">اطلب رابط جديد</a></p></div>',
        })
      );
    }
    const body = `
<div class="card">
  <h1>كلمة سر جديدة</h1>
  <p class="muted">أهلاً ${esc(row.name)}، اختار كلمة سر جديدة.</p>
  <form class="stack" method="post" action="/reset/${esc(tk)}">
    ${field('كلمة السر الجديدة', 'password', { type: 'password', required: true, hint: '٦ حروف أو أرقام على الأقل' })}
    ${field('كلمة السر مرة تانية', 'password2', { type: 'password', required: true })}
    <button class="btn block" type="submit">حفظ ودخول</button>
  </form>
</div>`;
    res.send(layout({ title: 'كلمة سر جديدة', user: null, body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function resetSubmit(req, res, next) {
  try {
    const s = await db.getSettings();
    const tk = String(req.params.token || '');
    const row = await db.one(
      'select r.*, u.id as uid, u.role from password_resets r join users u on u.id = r.user_id where r.token = $1 and r.used_at is null and r.expires_at > now()',
      [tk]
    );
    if (!row) return res.redirect('/forgot?err=' + encodeURIComponent('الرابط مش صالح'));
    const pw = String(req.body.password || '');
    if (pw.length < 6) return res.redirect('/reset/' + tk + '?err=' + encodeURIComponent('كلمة السر قصيرة'));
    if (pw !== String(req.body.password2 || '')) return res.redirect('/reset/' + tk + '?err=' + encodeURIComponent('كلمتين السر مش زي بعض'));
    const { hashPassword } = require('./auth');
    await db.all('update users set password_hash = $1 where id = $2', [hashPassword(pw), row.uid]);
    await db.all('update password_resets set used_at = now() where id = $1', [row.id]);
    res.redirect('/login?ok=' + encodeURIComponent('تم تغيير كلمة السر. ادخل بيها'));
  } catch (e) {
    next(e);
  }
}

async function resetCodeForm(req, res, next) {
  try {
    const s = await db.getSettings();
    const body = `
<div class="card">
  <h1>كود الاستعادة</h1>
  <p class="muted">اكتب رقم تليفونك والكود اللي المستر أداهولك، واختار كلمة سر جديدة.</p>
  <form class="stack" method="post" action="/reset-code">
    ${field('رقم التليفون', 'phone', { required: true, dir: 'ltr' })}
    ${field('الكود (٦ أرقام)', 'code', { required: true, dir: 'ltr' })}
    ${field('كلمة السر الجديدة', 'password', { type: 'password', required: true })}
    <button class="btn block" type="submit">حفظ ودخول</button>
  </form>
</div>`;
    res.send(layout({ title: 'كود الاستعادة', user: null, body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function resetCodeSubmit(req, res, next) {
  try {
    const phone = digits(req.body.phone);
    const code = digits(req.body.code);
    const pw = String(req.body.password || '');
    const user = await db.one("select * from users where phone = $1 and role <> 'owner' order by id limit 1", [phone]);
    if (!user) return res.redirect('/reset-code?err=' + encodeURIComponent('الرقم مش موجود'));
    const row = await db.one(
      'select * from password_resets where user_id = $1 and code = $2 and used_at is null and expires_at > now() order by id desc limit 1',
      [user.id, code]
    );
    if (!row) return res.redirect('/reset-code?err=' + encodeURIComponent('الكود مش صح أو انتهت صلاحيته'));
    if (pw.length < 6) return res.redirect('/reset-code?err=' + encodeURIComponent('كلمة السر قصيرة'));
    const { hashPassword } = require('./auth');
    await db.all('update users set password_hash = $1 where id = $2', [hashPassword(pw), user.id]);
    await db.all('update password_resets set used_at = now() where id = $1', [row.id]);
    res.redirect('/login?ok=' + encodeURIComponent('تم تغيير كلمة السر. ادخل بيها'));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  tabs,
  attendancePage,
  attendanceSave,
  homeworkPage,
  homeworkCreate,
  homeworkDetail,
  homeworkGradeSave,
  requestsPage,
  requestDecide,
  saveEvaluation,
  addCertificate,
  saveStudentEmail,
  makeReset,
  studentExtrasHtml,
  parentChildBlock,
  reportPage,
  parentRequest,
  forgotForm,
  forgotSubmit,
  resetForm,
  resetSubmit,
  resetCodeForm,
  resetCodeSubmit,
  paymentInstructions,
  today,
};
