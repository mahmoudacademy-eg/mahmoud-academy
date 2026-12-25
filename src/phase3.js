const db = require('./db');
const ui = require('./ui');
const lib = require('./lib');

const { esc, fmtDay, fmtDate, layout, field, pill } = ui;
const clean = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 500);
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

/* ---------- automatic attendance ---------- */

async function recordAuto(studentId, lessonId) {
  await db.all(
    `insert into attendance (student_id, session_date, lesson_id, status, source, seen_at, last_seen)
     values ($1, (now() at time zone 'Africa/Cairo')::date, $2, 'present', 'auto', now(), now())
     on conflict (student_id, session_date, lesson_id) where lesson_id is not null
     do update set last_seen = now()`,
    [studentId, lessonId]
  );
}

/* ---------- summaries for student / parent / report ---------- */

async function attendanceSummary(studentId, limit) {
  const days = await db.all(
    `select a.session_date,
            array_agg(distinct l.title order by l.title) filter (where l.title is not null) as lessons,
            count(*)::int as opens,
            min(a.seen_at) as first_seen,
            max(a.last_seen) as last_seen
       from attendance a
       left join lessons l on l.id = a.lesson_id
      where a.student_id = $1 and a.source = 'auto'
      group by a.session_date
      order by a.session_date desc
      limit $2`,
    [studentId, limit || 12]
  );
  const manual = await db.all(
    `select session_date, status, note from attendance
      where student_id = $1 and source = 'manual'
      order by session_date desc limit 20`,
    [studentId]
  );
  const autoDays = await db.one(
    "select count(distinct session_date)::int as n from attendance where student_id = $1 and source = 'auto'",
    [studentId]
  );
  const counts = { present: (autoDays && autoDays.n) || 0, absent: 0, late: 0, excused: 0 };
  manual.forEach((m) => {
    if (counts[m.status] != null) counts[m.status] += 1;
  });
  return { days, manual, counts };
}

function attendanceStats(counts) {
  return (
    '<div class="stats" style="margin:8px 0">' +
    '<div class="stat"><b>' + ui.ar(counts.present) + '</b><span>يوم حضور</span></div>' +
    '<div class="stat"><b>' + ui.ar(counts.absent) + '</b><span>غياب</span></div>' +
    '<div class="stat"><b>' + ui.ar(counts.late) + '</b><span>تأخير</span></div>' +
    '<div class="stat"><b>' + ui.ar(counts.excused) + '</b><span>بعذر</span></div>' +
    '</div>'
  );
}

function attendanceDays(days, manual, opts) {
  const o = opts || {};
  const manualByDate = {};
  (manual || []).forEach((m) => (manualByDate[String(m.session_date).slice(0, 10)] = m));
  if (!days.length && !(manual || []).length) return '<p class="muted small">مفيش حضور مسجل لسه.</p>';
  const rows = days
    .map(function (d) {
      const key = String(d.session_date).slice(0, 10);
      const m = manualByDate[key];
      const status = m ? lib.ATT_LABEL[m.status] : 'حاضر';
      const kind = m ? lib.ATT_PILL[m.status] : 'ok';
      const lessons = (d.lessons || []).slice(0, 3).join(' · ') + ((d.lessons || []).length > 3 ? ' +' + ui.ar(d.lessons.length - 3) : '');
      return (
        '<li><div><b>' + esc(fmtDay(d.session_date)) + '</b>' +
        '<div class="small muted">' + esc(lessons || '') + '</div>' +
        (m && m.note ? '<div class="small muted">' + esc(m.note) + '</div>' : '') +
        (o.showTime && d.first_seen ? '<div class="small muted" dir="ltr">' + esc(fmtDate(d.first_seen).split('،').pop().trim()) + '</div>' : '') +
        '</div><div>' + pill(status, kind) + '</div></li>'
      );
    })
    .join('');
  return '<ul class="list-plain">' + rows + '</ul>';
}

async function attendanceHtml(studentId) {
  const s = await attendanceSummary(studentId, 8);
  return '<div class="card"><h2 style="margin-top:0">الحضور والغياب</h2>' + attendanceStats(s.counts) + attendanceDays(s.days, s.manual) + '</div>';
}

/* ---------- admin screen ---------- */

async function adminAttendancePage(req, res, next, render) {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '') ? req.query.date : today();
    const perLesson = await db.all(
      `select l.id, l.title,
              count(a.id)::int as n,
              min(a.seen_at) as first_seen, max(a.last_seen) as last_seen
         from attendance a join lessons l on l.id = a.lesson_id
        where a.session_date = $1 and a.source = 'auto'
        group by l.id, l.title
        order by n desc`,
      [date]
    );
    const detail = await db.all(
      `select a.id, a.lesson_id, u.name, a.seen_at, a.last_seen
         from attendance a join users u on u.id = a.student_id
        where a.session_date = $1 and a.source = 'auto'
        order by a.seen_at asc
        limit 400`,
      [date]
    );
    const byLesson = {};
    detail.forEach((d) => {
      (byLesson[d.lesson_id] = byLesson[d.lesson_id] || []).push(d);
    });
    const students = await db.all("select id, name, grade from users where role = 'student' order by name");
    const manual = await db.all("select student_id, status, note from attendance where session_date = $1 and source = 'manual'", [date]);
    const manualMap = {};
    manual.forEach((m) => (manualMap[m.student_id] = m));
    const totalStudents = students.length;
    const attended = new Set(detail.map((d) => d.name));

    const lessonCards = perLesson
      .map(function (l) {
        const list = (byLesson[l.id] || []).slice(0, 40);
        const names = list
          .map(
            (d) =>
              '<li><span>' + esc(d.name) + '</span><span class="small muted" dir="ltr">' +
              esc(new Date(d.seen_at).toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })) +
              '</span></li>'
          )
          .join('');
        const more = (byLesson[l.id] || []).length - list.length;
        return (
          '<div class="card tight"><b>' + esc(l.title) + '</b> <span class="small muted">' + ui.ar(l.n) + ' طالب</span>' +
          '<ul class="list-plain" style="margin-top:6px">' + names + (more > 0 ? '<li class="muted small">و ' + ui.ar(more) + ' كمان</li>' : '') + '</ul></div>'
        );
      })
      .join('');

    const manualRows = students
      .slice(0, 300)
      .map(function (st) {
        const cur = manualMap[st.id] ? manualMap[st.id].status : '';
        const opts = ['present', 'absent', 'late', 'excused']
          .map(
            (k) =>
              '<label class="opt" style="border:0;padding:3px 5px;margin:0"><input type="radio" name="att_' + st.id + '" value="' + k + '"' +
              (cur === k ? ' checked' : '') + '><span class="small">' + lib.ATT_LABEL[k] + '</span></label>'
          )
          .join('');
        const auto = attended.has(st.name) ? ' ' + pill('تلقائي', 'ok') : '';
        return (
          '<div class="att-row"><div class="att-name"><b>' + esc(st.name) + '</b>' + auto + '</div>' +
          '<div class="inline">' + opts + '</div>' +
          '<input name="note_' + st.id + '" value="' + esc(manualMap[st.id] ? manualMap[st.id].note : '') + '" placeholder="ملاحظة" class="att-note">' +
          '</div>'
        );
      })
      .join('');

    const body = `
<h1>الحضور والغياب</h1>
<p class="muted">الحضور بيتسجل لوحده أول ما الطالب يفتح درس. تحت تقدر تصحح أو تسجل حصة يدوي.</p>
<form method="get" action="" class="card">
  ${field('تاريخ اليوم', 'date', { type: 'date', value: date })}
  <div class="navbtns"><button class="btn sm" type="submit">اعرض اليوم</button></div>
</form>
<div class="stats" style="margin:10px 0">
  <div class="stat"><b>${ui.ar(totalStudents)}</b><span>طالب مسجل</span></div>
  <div class="stat"><b>${ui.ar(attended.size)}</b><span>فتحوا درس النهارده</span></div>
  <div class="stat"><b>${ui.ar(perLesson.length)}</b><span>درس اتفتح</span></div>
  <div class="stat"><b>${ui.ar(manual.length)}</b><span>تسجيل يدوي</span></div>
</div>
${lessonCards || '<div class="card"><p class="muted">محدش فتح درس في اليوم ده.</p></div>'}
<form method="post" action="attendance" class="stack" style="margin-top:14px">
  <input type="hidden" name="session_date" value="${esc(date)}">
  <div class="card">
    <h2 style="margin-top:0">تصحيح أو تسجيل يدوي</h2>
    <p class="small muted">ده بيتغلب على التسجيل التلقائي في التقارير.</p>
    <div class="att-list">${manualRows || '<p class="muted">مفيش طلبة لسه.</p>'}</div>
    ${students.length ? '<button class="btn block" type="submit">حفظ التسجيل اليدوي</button>' : ''}
  </div>
</form>`;
    await render(req, res, { title: 'الحضور', active: 'attendance', body });
  } catch (e) {
    next(e);
  }
}

async function saveManual(req, res, next, base) {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.body.session_date || '') ? req.body.session_date : today();
    const students = await db.all("select id from users where role = 'student'");
    let saved = 0;
    for (const st of students) {
      const status = req.body['att_' + st.id];
      const note = clean(req.body['note_' + st.id], 200);
      if (!status && !note) continue;
      if (!status) continue;
      await db.all(
        `insert into attendance (student_id, session_date, status, note, source)
         values ($1,$2,$3,$4,'manual')
         on conflict (student_id, session_date) where lesson_id is null
         do update set status = excluded.status, note = excluded.note`,
        [st.id, date, status, note]
      );
      saved++;
    }
    res.redirect(base + '/attendance?date=' + date + '&ok=' + encodeURIComponent('تم حفظ ' + saved + ' تسجيل يدوي'));
  } catch (e) {
    next(e);
  }
}

async function deleteRow(req, res, next, base) {
  try {
    const id = Number(req.params.id);
    const row = await db.one('select session_date from attendance where id = $1', [id]);
    await db.all('delete from attendance where id = $1', [id]);
    const d = row && row.session_date ? String(row.session_date).slice(0, 10) : today();
    res.redirect(base + '/attendance?date=' + d + '&ok=' + encodeURIComponent('تم حذف التسجيل'));
  } catch (e) {
    next(e);
  }
}

module.exports = { recordAuto, attendanceSummary, attendanceHtml, attendanceStats, attendanceDays, adminAttendancePage, saveManual, deleteRow, today };
