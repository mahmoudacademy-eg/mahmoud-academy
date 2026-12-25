const db = require('./db');
const { hashPassword, verifyPassword, setSessionCookie, clearSessionCookie, signSession, readSession, parseCookies } = require('./auth');
const ui = require('./ui');

const { esc, GRADES, fmtDate, money, layout, field, pill } = ui;

function clean(v, max) {
  return String(v == null ? '' : v).trim().slice(0, max || 500);
}
function digits(v) {
  return String(v == null ? '' : v).replace(/[^\d]/g, '');
}
function clip(v, n) {
  const t = String(v == null ? '' : v).trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  const sp = cut.lastIndexOf(' ');
  return (sp > n * 0.6 ? cut.slice(0, sp) : cut).trim() + '…';
}

function videoEmbed(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  let id = '';
  let m = u.match(/(?:youtube\.com\/watch\?(?:.*&)?v=)([\w-]{6,})/);
  if (m) id = m[1];
  if (!id) {
    m = u.match(/youtu\.be\/([\w-]{6,})/);
    if (m) id = m[1];
  }
  if (!id) {
    m = u.match(/youtube\.com\/embed\/([\w-]{6,})/);
    if (m) id = m[1];
  }
  if (id) {
    return '<div class="video"><iframe src="https://www.youtube.com/embed/' + esc(id) + '" allowfullscreen loading="lazy" title="فيديو الدرس"></iframe></div>';
  }
  if (/\.(mp4|webm|ogg)(\?|$)/i.test(u)) {
    return '<div class="video"><video src="' + esc(u) + '" controls playsinline style="position:absolute;inset:0;width:100%;height:100%"></video></div>';
  }
  return '<p><a class="btn ghost sm" href="' + esc(u) + '" target="_blank" rel="noopener">فتح فيديو الدرس</a></p>';
}

/* ------------------------------ access ------------------------------ */

const ACCESS_SQL = `
  exists(
    select 1 from access a
    left join progress p2 on p2.student_id = a.student_id and p2.lesson_id = a.lesson_id
    where a.student_id = $1 and a.lesson_id = l.id
      and (a.expires_at is null or a.expires_at > now())
      and (a.remaining is null or a.remaining > 0 or p2.opened_at is not null)
  )`;

async function lessonsFor(studentId) {
  return await db.all(
    `select l.id, l.title, l.summary, l.video_url, l.file_id, l.unit_id, u.title as unit_title, u.sort as unit_sort, l.sort,
            ${ACCESS_SQL} as has_access,
            p.opened_at, p.completed_at,
            (select max(score) from attempts at where at.student_id = $1 and at.lesson_id = l.id) as best_score,
            (select count(*) from questions q where q.lesson_id = l.id) as qcount
       from lessons l
       join units u on u.id = l.unit_id
       left join progress p on p.student_id = $1 and p.lesson_id = l.id
      order by u.sort, u.id, l.sort, l.id`,
    [studentId]
  );
}

async function hasAccess(studentId, lessonId) {
  const row = await db.one(
    `select l.id from lessons l where l.id = $2 and ${ACCESS_SQL} limit 1`,
    [studentId, lessonId]
  );
  return !!row;
}

async function recordOpen(studentId, lessonId) {
  try {
    await require('./phase3').recordAuto(studentId, lessonId);
  } catch (e) {
    console.error('auto attendance failed', e && e.message);
  }
  await db.all(
    `insert into progress (student_id, lesson_id, opened_at, last_at)
     values ($1,$2,now(),now())
     on conflict (student_id, lesson_id)
     do update set last_at = now(), opened_at = coalesce(progress.opened_at, now())`,
    [studentId, lessonId]
  );
  await db.all(
    `update access set remaining = 0
      where id = (
        select id from access
         where student_id = $1 and lesson_id = $2 and remaining is not null and remaining > 0
         order by id limit 1)`,
    [studentId, lessonId]
  );
}

/* ------------------------------ landing ------------------------------ */

async function home(req, res, next) {
  try {
    const s = await db.getSettings();
    const heroImg = s.hero_file_id ? '/file/' + s.hero_file_id : '';
    const qr = s.qr_file_id ? '<img src="/file/' + s.qr_file_id + '" alt="كود QR" width="120" height="120" style="border-radius:12px">' : '';

    const packages = await db.all(`
      select p.id, p.name, p.price, p.days,
             count(pl.lesson_id)::int as lesson_count,
             array_agg(l.title order by l.sort) filter (where l.title is not null) as lesson_titles
        from packages p
        left join package_lessons pl on pl.package_id = p.id
        left join lessons l on l.id = pl.lesson_id
       where p.active = true
       group by p.id
       order by p.price asc, p.id asc
       limit 6`);

    const units = await db.all(`
      select u.id, u.title, count(l.id)::int as n
        from units u left join lessons l on l.unit_id = u.id
       group by u.id order by u.sort, u.id`);

    const lessons = await db.all(`
      select l.id, l.unit_id, l.title, l.summary,
             (l.file_id is not null) as has_pdf,
             (select count(*)::int from questions q where q.lesson_id = l.id) as qs
        from lessons l order by l.sort, l.id`);

    const totals = await db.one(`
      select (select count(*)::int from lessons) as lessons,
             (select count(*)::int from units) as units,
             (select count(*)::int from packages where active = true) as packages,
             (select count(*)::int from questions) as questions`);

    const shop = await db.all('select id, title, price, kind, cover_file_id, stock from products where active = true order by sort, id limit 4');

    const isParent = req.user && req.user.role === 'parent';
    const ctaHref = isParent ? '/parent' : '/parent/login';

    const pkgCards = packages
      .map(function (p) {
        const titles = (p.lesson_titles || []).slice(0, 4);
        const more = (p.lesson_titles || []).length - titles.length;
        return `<article class="pkg">
          <div class="pkg-top"><h3>${esc(p.name)}</h3><div class="price"><b>${ui.ar(p.price)}</b><span>جنيه</span></div></div>
          <div class="pkg-meta">${ui.ar(p.days)} يوم · ${ui.ar(p.lesson_count)} درس</div>
          <ul class="pkg-list">${titles.map((t) => '<li>' + esc(t) + '</li>').join('')}${more > 0 ? '<li class="muted">و ' + ui.ar(more) + ' درس كمان</li>' : ''}</ul>
          <a class="btn block" href="${ctaHref}">اطلب الباقة</a>
        </article>`;
      })
      .join('');

    const unitCards = units
      .map(function (u) {
        const list = lessons
          .filter((l) => l.unit_id === u.id)
          .map(function (l) {
            return `<li class="lesson-row">
              <div class="lr-main"><b>${esc(l.title)}</b><span class="small muted">${esc(clip(l.summary, 90))}</span></div>
              <div class="lr-tags">
                ${l.qs ? '<span class="pill ok">' + ui.ar(l.qs) + ' أسئلة</span>' : ''}
                ${l.has_pdf ? '<span class="pill warn">PDF</span>' : ''}
              </div>
            </li>`;
          })
          .join('');
        return `<div class="card unit-card">
          <div class="unit-head"><h3>${esc(u.title)}</h3><span class="pill no">${ui.ar(u.n)} درس</span></div>
          <ul class="lesson-list">${list || '<li class="muted small">الدروس بتتضاف قريب.</li>'}</ul>
        </div>`;
      })
      .join('');

    const faq = [
      ['المنصة دي بتعمل إيه؟', 'بتجمع دروس التاريخ والدراسات الاجتماعية مرتبة بالوحدات: ملخص لكل درس، ومطوية مراجعة PDF، وامتحان قصير بتصحيح فوري ودرجة، وولي الأمر يتابع تقدم ابنه من بوابته.'],
      ['أعمل حساب إزاي؟', 'اضغط «إنشاء حساب جديد»، واكتب اسمك ورقم تليفونك ورقم ولي الأمر واختار صفك. بعد كده الاشتراك أو كود الدرس هو اللي بيفتح الدروس.'],
      ['الاشتراك بيشتغل إزاي؟', 'فيه طريقتين: باقة الترم بتفتح كل دروسها لمدة محددة، أو كود لدرس واحد بتكتبه في صفحة الدرس.'],
      ['ولي الأمر يتابع إزاي؟', 'من بوابة ولي الأمر، بيدخل برقم تليفونه وكلمة سر بيعملها أول مرة، ويشوف الدروس والحضور والواجب ودرجات ابنه.'],
      ['الدفع إزاي؟', 'ولي الأمر بيطلب الباقة من بوابته، ويحوّل على إنستاباي أو فودافون كاش، والمستر بيفعّلها له.'],
    ]
      .map((f) => '<article class="qa"><h3>' + esc(f[0]) + '</h3><p>' + esc(f[1]) + '</p></article>')
      .join('');

    const body = `
<section class="hero${heroImg ? '' : ' no-media'}">
  ${heroImg ? `<div class="hero-media">
    <span class="glow" aria-hidden="true"></span>
    <div class="frame">
      <figure class="portrait">
        ${heroImg ? '<img src="' + esc(heroImg) + '" alt="' + esc(s.hero_title) + '" width="720" height="900" decoding="async">' : ''}
        <span class="sheen" aria-hidden="true"></span>
      </figure>
    </div>
  </div>` : ''}
  <div class="hero-copy">
    <p class="eyebrow">منصة تعليمية · تاريخ ودراسات اجتماعية</p>
    <h1>${esc(s.hero_title)}</h1>
    <p class="hero-sub">${esc(s.hero_sub)}</p>
    <p class="hero-note muted">${esc(s.hero_note)}</p>
    <div class="cta">
      <a class="btn" href="/signup">إنشاء حساب جديد</a>
      <a class="btn ghost" href="/login">دخول الطالب</a>
    </div>
    <div class="hero-badges">
      <span>${ui.ar(totals.lessons)} درس</span>
      <span>${ui.ar(totals.units)} وحدة</span>
      <span>${ui.ar(totals.questions)} سؤال</span>
      <span>متابعة ولي الأمر</span>
    </div>
  </div>
</section>

<section class="sec-block rv" id="packages">
  <p class="eyebrow2">الاشتراك</p>
  <div class="sec-head"><h2>الباقات</h2><span class="muted small">اختار الباقة اللي تناسبك</span></div>
  <div class="pkg-grid">${pkgCards || '<div class="card"><p class="muted">الباقات بتتضاف قريب.</p></div>'}</div>
  <p class="small muted center">الطلب بيوصل للمستر، وبعد تأكيد الدفع بتتفعّل الدروس على طول.</p>
</section>

<section class="sec-block rv" id="lessons">
  <p class="eyebrow2">المحتوى</p>
  <div class="sec-head"><h2>الوحدات والدروس</h2><span class="muted small">${ui.ar(totals.lessons)} درس جاهز</span></div>
  ${unitCards || '<div class="card"><p class="muted">الدروس بتتضاف قريب.</p></div>'}
</section>

${shop.length ? `<section class="sec-block rv" id="store">
  <p class="eyebrow2">المتجر</p>
  <div class="sec-head"><h2>مذكرات وملازم</h2><a class="small" href="/store">شوف كل المنتجات</a></div>
  <div class="prod-grid">${shop
    .map(function (p) {
      return `<article class="prod">
        ${p.cover_file_id ? '<img class="cover" src="/file/' + esc(p.cover_file_id) + '" alt="' + esc(p.title) + '" loading="lazy">' : ''}
        <div class="prod-body">
          <div class="prod-top"><h3>${esc(p.title)}</h3><div class="price"><b>${ui.ar(p.price)}</b><span>جنيه</span></div></div>
          <div class="small muted">${p.kind === 'printed' ? 'نسخة مطبوعة' : 'منتج رقمي'}</div>
          <a class="btn block" href="/store/${p.id}">شوف المنتج</a>
        </div>
      </article>`;
    })
    .join('')}</div>
</section>` : ''}

<section class="sec-block rv">
  <p class="eyebrow2">الطريقة</p>
  <h2>المنصة بتشتغل إزاي</h2>
  <ol class="steps">
    <li><span class="n">١</span><b>سجّل</b><p class="muted">اكتب اسمك ورقم تليفونك ورقم ولي الأمر واختار صفك.</p></li>
    <li><span class="n">٢</span><b>افتح الدرس</b><p class="muted">بباقة الترم أو بكود الدرس، وتشوف الفيديو والملخص والمطوية.</p></li>
    <li><span class="n">٣</span><b>حل الامتحان</b><p class="muted">٣ أسئلة بتصحيح فوري ودرجة، وولي الأمر بيشوف النتيجة.</p></li>
  </ol>
</section>

<section class="sec-block rv">
  <p class="eyebrow2">عن المستر</p>
  <h2>نبذة عني</h2>
  <div class="card"><p>${esc(s.about)}</p></div>
  <div class="feat">
    <div>فيديو لكل درس</div>
    <div>مطوية PDF للتحميل</div>
    <div>اختبار فوري بدرجة</div>
    <div>متابعة ولي الأمر</div>
  </div>
</section>

<section class="sec-block rv">
  <p class="eyebrow2">أسئلة</p>
  <h2>أسئلة شائعة</h2>
  ${faq}
</section>

<section class="sec-block rv" id="contact">
  <p class="eyebrow2">تواصل</p>
  <h2>تواصل معايا</h2>
  <div class="card inline">
    ${qr}
    <div>
      <b>للحجز والاستفسار</b>
      <div dir="ltr" style="font-size:20px;color:var(--gold)"><a href="tel:+20${esc(digits(s.phone).replace(/^0/, ''))}">${esc(s.phone)}</a></div>
      <div class="small muted">امسح الكود أو اضغط الرقم للتواصل مباشرة</div>
    </div>
  </div>
</section>`;

    const parallax = `<script>
(function(){var m=document.querySelector('.hero-media');if(!m)return;
 var r=window.matchMedia('(prefers-reduced-motion: reduce)'),raf=null,on=false;
 function apply(){raf=null;var y=Math.min(window.scrollY||0,600);m.style.transform='translate3d(0,'+(y*0.06).toFixed(1)+'px,0)';}
 function onScroll(){if(!on||r.matches)return;if(raf===null)raf=requestAnimationFrame(apply);}
 function set(v){on=v;if(!on)m.style.transform='';}
 if(window.IntersectionObserver){new IntersectionObserver(function(e){set(e[0].isIntersecting)},{rootMargin:'140px'}).observe(m);}else{set(true);}
 addEventListener('scroll',onScroll,{passive:true});
 if(r.addEventListener)r.addEventListener('change',function(){if(r.matches)m.style.transform='';});
})();
</script>`;

    res.send(layout({ title: 'الرئيسية', user: req.user, active: '/', body: body + parallax, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ auth pages ------------------------------ */

async function signupForm(req, res, next) {
  try {
    const s = await db.getSettings();
    const preset = req.query.grade ? GRADES[Number(req.query.grade) - 1] : '';
    const body = `
<div class="card">
  <h1>إنشاء حساب جديد</h1>
  <p class="muted">سجّل بياناتك مرة واحدة، وبعد كده افتح الدروس بالباقة أو بكود الدرس.</p>
  <form class="stack" method="post" action="/signup">
    ${field('الاسم بالكامل', 'name', { required: true, placeholder: 'مثال: يوسف أحمد علي' })}
    ${field('رقم تليفون الطالب', 'phone', { required: true, dir: 'ltr', placeholder: '01xxxxxxxxx' })}
    ${field('رقم تليفون ولي الأمر', 'parent_phone', { required: true, dir: 'ltr', placeholder: '01xxxxxxxxx' })}
    ${field('إيميلك (اختياري)', 'email', { type: 'email', dir: 'ltr', hint: 'لو كتبته، تقدر تستعيد كلمة السر لو نسيتها' })}
    ${field('الصف', 'grade', { type: 'select', value: preset, options: GRADES })}
    ${field('كلمة السر', 'password', { type: 'password', required: true, hint: '٦ حروف أو أرقام على الأقل' })}
    ${field('كلمة السر مرة تانية', 'password2', { type: 'password', required: true })}
    <button class="btn block" type="submit">إنشاء الحساب</button>
  </form>
  <p class="small muted" style="margin-top:12px">عندك حساب؟ <a href="/login">دخول الطالب</a></p>
</div>`;
    res.send(layout({ title: 'حساب جديد', user: req.user, body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function signup(req, res, next) {
  try {
    const name = clean(req.body.name, 80);
    const phone = digits(req.body.phone).slice(0, 15);
    const parentPhone = digits(req.body.parent_phone).slice(0, 15);
    const grade = clean(req.body.grade, 60);
    const password = String(req.body.password || '');
    const email = clean(req.body.email, 120).toLowerCase();
    const s = await db.getSettings();
    const fail = async (msg) => {
      const body = `<div class="card"><h1>إنشاء حساب جديد</h1><div class="flash err">${esc(msg)}</div><p><a href="/signup">رجوع للفورم</a></p></div>`;
      res.status(400).send(layout({ title: 'حساب جديد', user: null, body, s }));
    };
    if (name.length < 3) return fail('اكتب الاسم بالكامل');
    if (phone.length < 9) return fail('رقم تليفون الطالب مش صح');
    if (parentPhone.length < 9) return fail('رقم تليفون ولي الأمر مش صح');
    if (GRADES.indexOf(grade) < 0) return fail('اختار الصف');
    if (password.length < 6) return fail('كلمة السر لازم ٦ حروف على الأقل');
    if (password !== String(req.body.password2 || '')) return fail('كلمتين السر مش زي بعض');
    if (email) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('الإيميل مش صح');
      const clash = await db.one('select id from users where lower(email) = $1', [email]);
      if (clash) return fail('الإيميل ده مستخدم في حساب تاني');
    }
    const exists = await db.one('select id from users where phone = $1 and role = $2', [phone, 'student']);
    if (exists) return fail('الرقم ده متسجل قبل كده. جرّب تدخل بحسابك');
    const row = await db.one(
      `insert into users (role, name, phone, grade, parent_phone, email, password_hash)
       values ('student', $1, $2, $3, $4, $5, $6) returning id, role`,
      [name, phone, grade, parentPhone, email || null, hashPassword(password)]
    );
    setSessionCookie(res, row);
    res.redirect('/app?ok=' + encodeURIComponent('تم إنشاء الحساب. أهلاً بيك يا ' + name));
  } catch (e) {
    next(e);
  }
}

async function loginForm(req, res, next) {
  try {
    const s = await db.getSettings();
    const body = `
<div class="card">
  <h1>دخول الطالب</h1>
  <form class="stack" method="post" action="/login">
    ${field('رقم التليفون', 'phone', { required: true, dir: 'ltr', placeholder: '01xxxxxxxxx' })}
    ${field('كلمة السر', 'password', { type: 'password', required: true })}
    <button class="btn block" type="submit">دخول</button>
  </form>
  <p class="small muted" style="margin-top:12px"><a href="/forgot">نسيت كلمة السر؟</a></p>
  <p class="small muted">مالكش حساب؟ <a href="/signup">سجّل جديد</a> · <a href="/parent/login">ولي أمر</a></p>
</div>`;
    res.send(layout({ title: 'دخول الطالب', user: req.user, body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function login(req, res, next) {
  try {
    const phone = digits(req.body.phone).slice(0, 15);
    const password = String(req.body.password || '');
    const user = await db.one("select * from users where phone = $1 and role = 'student'", [phone]);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.redirect('/login?err=' + encodeURIComponent('الرقم أو كلمة السر مش صح'));
    }
    if (!user.active) {
      return res.redirect('/login?err=' + encodeURIComponent('حسابك موقوف. كلّم المستر'));
    }
    setSessionCookie(res, user);
    res.redirect('/app');
  } catch (e) {
    next(e);
  }
}

async function ownerLoginForm(req, res, next) {
  try {
    const s = await db.getSettings();
    const owner = await db.one("select id from users where role = 'owner' limit 1");
    if (!owner) return res.redirect('/admin/setup');
    const body = `
<div class="card">
  <h1>دخول لوحة التحكم</h1>
  <form class="stack" method="post" action="/admin/login">
    ${field('الإيميل', 'email', { type: 'email', required: true, dir: 'ltr' })}
    ${field('كلمة السر', 'password', { type: 'password', required: true })}
    <button class="btn block" type="submit">دخول</button>
  </form>
</div>`;
    res.send(layout({ title: 'دخول لوحة التحكم', user: null, body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function ownerLogin(req, res, next) {
  try {
    const s = await db.getSettings();
    const email = clean(req.body.email, 120).toLowerCase();
    const password = String(req.body.password || '');
    const user = await db.one("select * from users where lower(email) = $1 and role = 'owner'", [email]);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.redirect('/admin/login?err=' + encodeURIComponent('الإيميل أو كلمة السر مش صح'));
    }
    if (s.admin_passcode_hash) {
      const pending = signSession({ uid: user.id, role: 'owner', exp: Date.now() + 10 * 60 * 1000, stage: 'passcode' });
      const secure = process.env.VERCEL ? '; Secure' : '';
      res.setHeader('Set-Cookie', 'ma_pending=' + pending + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=600' + secure);
      return res.redirect('/admin/passcode');
    }
    setSessionCookie(res, user);
    res.redirect('/admin');
  } catch (e) {
    next(e);
  }
}

async function passcodeForm(req, res, next) {
  try {
    const s = await db.getSettings();
    const body = `
<div class="card">
  <h1>كود الحماية</h1>
  <p class="muted">اكتب كود الحماية اللي ظبطته للوحة التحكم.</p>
  <form class="stack" method="post" action="/admin/passcode">
    ${field('كود الحماية', 'passcode', { type: 'password', required: true, dir: 'ltr' })}
    <button class="btn block" type="submit">دخول</button>
  </form>
</div>`;
    res.send(layout({ title: 'كود الحماية', user: null, body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function passcodeCheck(req, res, next) {
  try {
    const s = await db.getSettings();
    const cookies = parseCookies(req);
    const pending = readSession(cookies.ma_pending);
    if (!pending || pending.stage !== 'passcode') return res.redirect('/admin/login');
    const user = await db.one("select * from users where id = $1 and role = 'owner'", [pending.uid]);
    if (!user) return res.redirect('/admin/login');
    if (!verifyPassword(String(req.body.passcode || ''), s.admin_passcode_hash)) {
      return res.redirect('/admin/passcode?err=' + encodeURIComponent('الكود مش صح'));
    }
    res.setHeader('Set-Cookie', 'ma_pending=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    setSessionCookie(res, user);
    res.redirect('/admin');
  } catch (e) {
    next(e);
  }
}

async function setupForm(req, res, next) {
  try {
    const s = await db.getSettings();
    const owner = await db.one("select id from users where role = 'owner' limit 1");
    if (owner) return res.redirect('/admin/login');
    const body = `
<div class="card">
  <h1>إعداد حساب المدرس</h1>
  <p class="muted">دي أول مرة المنصة تتفتح. اكتب إيميلك وكلمة السر اللي تفتح بيها لوحة التحكم — مفيش حد غيرك يعرفها.</p>
  <form class="stack" method="post" action="/admin/setup">
    ${field('اسمك', 'name', { required: true, value: 'مستر محمود حمدي' })}
    ${field('الإيميل', 'email', { type: 'email', required: true, dir: 'ltr', placeholder: 'you@example.com' })}
    ${field('كلمة السر', 'password', { type: 'password', required: true, hint: '٨ حروف أو أرقام على الأقل' })}
    ${field('كلمة السر مرة تانية', 'password2', { type: 'password', required: true })}
    <button class="btn block" type="submit">تم — افتح لوحة التحكم</button>
  </form>
</div>`;
    res.send(layout({ title: 'إعداد الحساب', user: null, body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function setup(req, res, next) {
  try {
    const s = await db.getSettings();
    const owner = await db.one("select id from users where role = 'owner' limit 1");
    if (owner) return res.redirect('/admin/login');
    const name = clean(req.body.name, 80) || 'المدرس';
    const email = clean(req.body.email, 120).toLowerCase();
    const password = String(req.body.password || '');
    const fail = async (msg) => {
      const body = `<div class="card"><h1>إعداد حساب المدرس</h1><div class="flash err">${esc(msg)}</div><p><a href="/admin/setup">رجوع</a></p></div>`;
      res.status(400).send(layout({ title: 'إعداد الحساب', user: null, body, s }));
    };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('اكتب إيميل صحيح');
    if (password.length < 8) return fail('كلمة السر لازم ٨ حروف على الأقل');
    if (password !== String(req.body.password2 || '')) return fail('كلمتين السر مش زي بعض');
    const row = await db.one(
      `insert into users (role, name, email, password_hash) values ('owner', $1, $2, $3) returning id, role`,
      [name, email, hashPassword(password)]
    );
    setSessionCookie(res, row);
    res.redirect('/admin?ok=' + encodeURIComponent('تم إنشاء حسابك. دي لوحة التحكم بتاعتك'));
  } catch (e) {
    next(e);
  }
}

function logout(req, res) {
  clearSessionCookie(res);
  res.setHeader('Set-Cookie', ['ma_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0', 'ma_pending=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0']);
  res.redirect('/');
}

/* ------------------------------ student ------------------------------ */

async function studentHome(req, res, next) {
  try {
    const s = await db.getSettings();
    const list = await lessonsFor(req.user.id);
    const total = list.length;
    const opened = list.filter((l) => l.opened_at).length;
    const scores = list.filter((l) => l.best_score != null).map((l) => Number(l.best_score));
    const avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : '—';

    const byUnit = [];
    const index = {};
    list.forEach(function (l) {
      if (!index[l.unit_id]) {
        index[l.unit_id] = { title: l.unit_title, items: [] };
        byUnit.push(index[l.unit_id]);
      }
      index[l.unit_id].items.push(l);
    });

    const blocks = byUnit
      .map(function (u) {
        const items = u.items
          .map(function (l) {
            const locked = !l.has_access;
            let status = pill('مقفول', 'no');
            if (!locked && l.completed_at) status = pill('تم + امتحان', 'ok');
            else if (!locked && l.opened_at) status = pill('مفتوح', 'warn');
            else if (!locked) status = pill('متاح', 'warn');
            return (
              '<div class="lesson ' + (locked ? 'locked' : '') + '">' +
              '<div class="num">' + esc(ui.ar(l.id)) + '</div>' +
              '<div class="body"><h3>' + esc(l.title) + '</h3>' +
              '<p>' + esc(l.summary).slice(0, 120) + '</p>' +
              status +
              (l.best_score != null ? ' ' + pill('الدرجة ' + l.best_score + '/' + l.qcount, 'ok') : '') +
              '<div style="margin-top:8px"><a class="btn sm ' + (locked ? 'ghost' : '') + '" href="/app/lesson/' + l.id + '">' + (locked ? 'عايز أفتح' : 'افتح الدرس') + '</a></div>' +
              '</div></div>'
            );
          })
          .join('');
        return '<div class="rv"><h2>' + esc(u.title) + '</h2>' + items + '</div>';
      })
      .join('');

    const body = `
<div class="card">
  <p class="eyebrow2">دروسي</p>
  <h1>أهلاً ${esc(req.user.name)}</h1>
  <p class="muted">${esc(req.user.grade || '')} · تليفونك ${esc(req.user.phone || '')}</p>
  <div class="stats" style="margin-top:12px">
    <div class="stat"><b>${ui.ar(total)}</b><span>دروس متاحة</span></div>
    <div class="stat"><b>${ui.ar(opened)}</b><span>دروس فتحتها</span></div>
    <div class="stat"><b>${ui.ar(avg)}</b><span>متوسط درجاتك</span></div>
    <div class="stat"><b>${ui.ar(scores.length)}</b><span>امتحانات محلولة</span></div>
  </div>
  <div class="navbtns"><a class="btn ghost sm" href="/app/redeem">عندي كود درس</a><a class="btn ghost sm" href="/store">المتجر</a><a class="btn ghost sm" href="/store/orders">طلباتي</a></div>
</div>
${blocks || '<div class="card"><p class="muted">لسه مفيش دروس مضافة.</p></div>'}
${await require('./phase2').studentExtrasHtml(req.user.id)}`;

    res.send(layout({ title: 'دروسي', user: req.user, active: '/app', body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function lessonPage(req, res, next) {
  try {
    const s = await db.getSettings();
    const id = Number(req.params.id);
    const lesson = await db.one(
      'select l.*, u.title as unit_title from lessons l join units u on u.id = l.unit_id where l.id = $1',
      [id]
    );
    if (!lesson) return res.status(404).send(layout({ title: 'مش موجود', user: req.user, body: '<div class="card">الدرس مش موجود.</div>', s }));

    const allowed = await hasAccess(req.user.id, id);
    const questions = await db.all('select * from questions where lesson_id = $1 order by sort, id', [id]);
    const prog = await db.one('select * from progress where student_id = $1 and lesson_id = $2', [req.user.id, id]);
    const best = await db.one('select max(score) as s from attempts where student_id = $1 and lesson_id = $2', [req.user.id, id]);

    if (!allowed) {
      const packages = await db.all('select * from packages where active = true order by id');
      const pkgs = packages
        .map(function (p) {
          return '<li><b>' + esc(p.name) + '</b><span class="muted">' + esc(money(p.price)) + ' · ' + ui.ar(p.days) + ' يوم</span></li>';
        })
        .join('');
      const body = `
<div class="card">
  <h1>${esc(lesson.title)}</h1>
  <p class="muted">${esc(lesson.unit_title)}</p>
  <div class="flash err">الدرس ده مقفول. عشان تفتحه محتاج باقة الترم أو كود الدرس.</div>
  <form class="stack" method="post" action="/app/redeem">
    <input type="hidden" name="lesson_id" value="${lesson.id}">
    ${field('عندك كود؟ اكتبه هنا', 'code', { required: true, placeholder: 'MA-XXXX-XXXX', dir: 'ltr' })}
    <button class="btn block" type="submit">افتح الدرس بالكود</button>
  </form>
  ${pkgs ? '<h2>الباقات المتاحة</h2><ul class="list-plain">' + pkgs + '</ul><p class="small muted">كلّم المستر على ' + esc(s.phone) + ' عشان تفعّل الباقة.</p>' : ''}
</div>`;
      return res.send(layout({ title: lesson.title, user: req.user, active: '/app', body, s, query: req.query }));
    }

    await recordOpen(req.user.id, id);

    const quiz = questions.length
      ? '<form method="post" action="/app/lesson/' + lesson.id + '/quiz">' +
        questions
          .map(function (q, qi) {
            const opts = (Array.isArray(q.options) ? q.options : [])
              .map(function (o, oi) {
                return (
                  '<label class="opt"><input type="radio" name="q' + q.id + '" value="' + oi + '" required><span>' + esc(o) + '</span></label>'
                );
              })
              .join('');
            return '<div class="q"><div class="qt">' + ui.ar(qi + 1) + '. ' + esc(q.text) + '</div>' + opts + '</div>';
          })
          .join('') +
        '<button class="btn block" type="submit">صحّح الامتحان</button></form>'
      : '<div class="card"><p class="muted">الامتحان بيتضاف من لوحة المدرس.</p></div>';

    const body = `
<div class="card">
  <p class="muted">${esc(lesson.unit_title)}</p>
  <h1>${esc(lesson.title)}</h1>
  <p>${esc(lesson.summary)}</p>
  <div class="navbtns">
    ${lesson.file_id ? '<a class="btn ghost sm" href="/file/' + lesson.file_id + '" target="_blank">مطوية الدرس PDF</a>' : ''}
    <a class="btn ghost sm" href="/app">رجوع للدروس</a>
  </div>
  ${best && best.s != null ? '<p style="margin-top:10px">' + pill('أعلى درجة ' + best.s + '/' + questions.length, 'ok') + (prog && prog.completed_at ? ' ' + pill('خلصت الدرس', 'ok') : '') + '</p>' : ''}
</div>
${lesson.video_url ? '<div class="card"><h2>فيديو الدرس</h2>' + videoEmbed(lesson.video_url) + '</div>' : ''}
<div class="card"><h2>امتحان الدرس</h2>${quiz}</div>`;

    res.send(layout({ title: lesson.title, user: req.user, active: '/app', body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function quizSubmit(req, res, next) {
  try {
    const s = await db.getSettings();
    const id = Number(req.params.id);
    const lesson = await db.one('select * from lessons where id = $1', [id]);
    if (!lesson) return res.status(404).send(layout({ title: 'مش موجود', user: req.user, body: '<div class="card">الدرس مش موجود.</div>', s }));
    const allowed = await hasAccess(req.user.id, id);
    if (!allowed) return res.redirect('/app/lesson/' + id);

    const questions = await db.all('select * from questions where lesson_id = $1 order by sort, id', [id]);
    let score = 0;
    const answers = {};
    const review = questions
      .map(function (q, qi) {
        const picked = Number(req.body['q' + q.id]);
        const ok = picked === Number(q.correct);
        if (ok) score += 1;
        answers[q.id] = picked;
        const opts = (Array.isArray(q.options) ? q.options : [])
          .map(function (o, oi) {
            let cls = 'opt';
            if (oi === Number(q.correct)) cls += ' correct';
            else if (oi === picked) cls += ' wrong';
            return '<div class="' + cls + '"><span>' + esc(o) + '</span></div>';
          })
          .join('');
        return (
          '<div class="q"><div class="qt">' + ui.ar(qi + 1) + '. ' + esc(q.text) + ' ' + (ok ? pill('صح', 'ok') : pill('غلط', 'bad')) + '</div>' +
          opts +
          (q.explain ? '<p class="small muted" style="margin-top:6px">' + esc(q.explain) + '</p>' : '') +
          '</div>'
        );
      })
      .join('');

    await db.all('insert into attempts (student_id, lesson_id, score, total, answers) values ($1,$2,$3,$4,$5)', [
      req.user.id,
      id,
      score,
      questions.length,
      JSON.stringify(answers),
    ]);
    await db.all(
      `insert into progress (student_id, lesson_id, opened_at, completed_at, last_at)
       values ($1,$2,now(),now(),now())
       on conflict (student_id, lesson_id) do update set completed_at = now(), last_at = now()`,
      [req.user.id, id]
    );

    const pct = questions.length ? Math.round((score / questions.length) * 100) : 0;
    const body = `
<div class="card center">
  <p class="muted">${esc(lesson.title)}</p>
  <h1>درجتك ${ui.ar(score)} من ${ui.ar(questions.length)}</h1>
  <p class="muted">${pct >= 100 ? 'ممتاز! كل الإجابات صح' : pct >= 67 ? 'كويس جدًا، راجع الغلط' : 'راجع الدرس تاني وجرّب مرة كمان'}</p>
  <div class="navbtns" style="justify-content:center">
    <a class="btn" href="/app/lesson/${id}">رجوع للدرس</a>
    <a class="btn ghost" href="/app">كل الدروس</a>
  </div>
</div>
${review}`;
    res.send(layout({ title: 'نتيجة الامتحان', user: req.user, active: '/app', body, s }));
  } catch (e) {
    next(e);
  }
}

async function redeemForm(req, res, next) {
  try {
    const s = await db.getSettings();
    const body = `
<div class="card">
  <h1>عندي كود درس</h1>
  <p class="muted">اكتب الكود اللي المستر أداهولك، وهيفتح الدرس على طول.</p>
  <form class="stack" method="post" action="/app/redeem">
    ${field('الكود', 'code', { required: true, dir: 'ltr', placeholder: 'MA-XXXX-XXXX' })}
    <button class="btn block" type="submit">افتح الدرس</button>
  </form>
</div>`;
    res.send(layout({ title: 'كود درس', user: req.user, active: '/app/redeem', body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function redeem(req, res, next) {
  try {
    const code = clean(req.body.code, 40).toUpperCase().replace(/\s+/g, '');
    const row = await db.one('select * from codes where code = $1', [code]);
    if (!row) return res.redirect('/app/redeem?err=' + encodeURIComponent('الكود مش موجود'));
    if (row.revoked) return res.redirect('/app/redeem?err=' + encodeURIComponent('الكود ده ملغي'));
    if (row.used_count >= row.max_uses) return res.redirect('/app/redeem?err=' + encodeURIComponent('الكود ده خلص'));
    const already = await db.one('select id from access where student_id = $1 and lesson_id = $2 and code_id = $3', [
      req.user.id,
      row.lesson_id,
      row.id,
    ]);
    if (already) return res.redirect('/app/lesson/' + row.lesson_id);
    await db.all(
      `insert into access (student_id, lesson_id, source, code_id, remaining) values ($1,$2,'code',$3,$4)`,
      [req.user.id, row.lesson_id, row.id, row.single_watch ? 1 : null]
    );
    await db.all('update codes set used_count = used_count + 1 where id = $1', [row.id]);
    res.redirect('/app/lesson/' + row.lesson_id + '?ok=' + encodeURIComponent('تم فتح الدرس بالكود'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ parent ------------------------------ */

async function parentLoginForm(req, res, next) {
  try {
    const s = await db.getSettings();
    const body = `
<div class="card">
  <h1>بوابة ولي الأمر</h1>
  <p class="muted">بيدخل برقم تليفون ولي الأمر اللي كتبه الطالب وقت التسجيل، وتشوف تقدم ابنك ودرجاته.</p>
  <form class="stack" method="post" action="/parent/login">
    ${field('رقم تليفون ولي الأمر', 'phone', { required: true, dir: 'ltr', placeholder: '01xxxxxxxxx' })}
    ${field('كلمة السر', 'password', { type: 'password', required: true })}
    <button class="btn block" type="submit">دخول</button>
  </form>
  <p class="small muted" style="margin-top:12px">أول مرة؟ <a href="/parent/claim">فعّل حساب ولي الأمر</a> · <a href="/forgot">نسيت كلمة السر؟</a></p>
</div>`;
    res.send(layout({ title: 'بوابة ولي الأمر', user: req.user, body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function parentLogin(req, res, next) {
  try {
    const phone = digits(req.body.phone).slice(0, 15);
    const password = String(req.body.password || '');
    const user = await db.one("select * from users where phone = $1 and role = 'parent'", [phone]);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.redirect('/parent/login?err=' + encodeURIComponent('الرقم أو كلمة السر مش صح. أول مرة؟ فعّل حسابك'));
    }
    setSessionCookie(res, user);
    res.redirect('/parent');
  } catch (e) {
    next(e);
  }
}

async function parentClaimForm(req, res, next) {
  try {
    const s = await db.getSettings();
    const body = `
<div class="card">
  <h1>تفعيل حساب ولي الأمر</h1>
  <p class="muted">اكتب رقم تليفون ولي الأمر ورقم تليفون ابنك اللي سجّل بيه، واختار كلمة سر.</p>
  <form class="stack" method="post" action="/parent/claim">
    ${field('رقم تليفون ولي الأمر', 'phone', { required: true, dir: 'ltr' })}
    ${field('رقم تليفون الطالب', 'student_phone', { required: true, dir: 'ltr' })}
    ${field('إيميلك (اختياري)', 'email', { type: 'email', dir: 'ltr', hint: 'لاستعادة كلمة السر لو نسيتها' })}
    ${field('كلمة السر الجديدة', 'password', { type: 'password', required: true, hint: '٦ حروف أو أرقام على الأقل' })}
    <button class="btn block" type="submit">تفعيل</button>
  </form>
</div>`;
    res.send(layout({ title: 'تفعيل ولي الأمر', user: req.user, body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function parentClaim(req, res, next) {
  try {
    const s = await db.getSettings();
    const phone = digits(req.body.phone).slice(0, 15);
    const studentPhone = digits(req.body.student_phone).slice(0, 15);
    const password = String(req.body.password || '');
    const fail = async (msg) => {
      const body = `<div class="card"><h1>تفعيل حساب ولي الأمر</h1><div class="flash err">${esc(msg)}</div><p><a href="/parent/claim">رجوع</a></p></div>`;
      res.status(400).send(layout({ title: 'تفعيل ولي الأمر', user: null, body, s }));
    };
    if (password.length < 6) return fail('كلمة السر لازم ٦ حروف على الأقل');
    const student = await db.one("select * from users where phone = $1 and role = 'student' and parent_phone = $2", [studentPhone, phone]);
    if (!student) return fail('مفيش طالب مسجل بالرقمين دول. اتأكد من الأرقام');
    const existing = await db.one("select id from users where phone = $1 and role = 'parent'", [phone]);
    if (existing) return fail('الحساب متفعل قبل كده. ادخل بكلمة السر بتاعتك');
    const row = await db.one(
      `insert into users (role, name, phone, email, password_hash) values ('parent', $1, $2, $3, $4) returning id, role`,
      ['ولي أمر ' + (student.name || ''), phone, clean(req.body.email, 120).toLowerCase() || null, hashPassword(password)]
    );
    setSessionCookie(res, row);
    res.redirect('/parent?ok=' + encodeURIComponent('تم تفعيل حساب ولي الأمر'));
  } catch (e) {
    next(e);
  }
}

async function parentHome(req, res, next) {
  try {
    const s = await db.getSettings();
    const children = await db.all(
      "select id, name, grade, phone, active from users where role = 'student' and parent_phone = $1 order by id",
      [req.user.phone]
    );
    const blocks = [];
    const packages = await db.all('select * from packages where active = true order by id');
    for (const child of children) {
      const list = await lessonsFor(child.id);
      const opened = list.filter((l) => l.opened_at);
      const scores = list.filter((l) => l.best_score != null);
      const avg = scores.length ? (scores.reduce((a, b) => a + Number(b.best_score), 0) / scores.length).toFixed(1) : '—';
      const rows = list
        .map(function (l) {
          const status = l.completed_at ? pill('خلصه', 'ok') : l.opened_at ? pill('فتحه', 'warn') : pill('لسه', 'no');
          const score = l.best_score != null ? l.best_score + '/' + l.qcount : '—';
          return '<tr><td>' + esc(l.title) + '</td><td>' + status + '</td><td>' + esc(score) + '</td></tr>';
        })
        .join('');
      blocks.push(
        (await require('./phase2').parentChildBlock(child, s, packages)) +
          `
<div class="card">
  <h2 style="margin-top:0">الدروس والدرجات</h2>
  <div class="stats" style="margin:10px 0">
    <div class="stat"><b>${ui.ar(opened.length)}</b><span>درس فتحه</span></div>
    <div class="stat"><b>${ui.ar(scores.length)}</b><span>امتحان حلّه</span></div>
    <div class="stat"><b>${ui.ar(avg)}</b><span>متوسط الدرجات</span></div>
    <div class="stat"><b>${ui.ar(list.length)}</b><span>إجمالي الدروس</span></div>
  </div>
  <div class="tblwrap"><table><thead><tr><th>الدرس</th><th>الحالة</th><th>الدرجة</th></tr></thead><tbody>${rows}</tbody></table></div>
</div>`
      );
    }
    const body = `
<div class="card">
  <h1>بوابة ولي الأمر</h1>
  <p class="muted">متابعة تقدم ${esc((children[0] && children[0].name) || 'ابنك')} — الدروس والدرجات.</p>
  <div class="navbtns"><a class="btn ghost sm" href="/store">المتجر</a><a class="btn ghost sm" href="/store/orders">طلباتي</a></div>
</div>
${blocks.join('') || '<div class="card"><p class="muted">مفيش طالب مسجل برقمك. اتأكد إن ابنك كتب رقمك وقت التسجيل.</p></div>'}`;
    res.send(layout({ title: 'بوابة ولي الأمر', user: req.user, active: '/parent', body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ files ------------------------------ */

async function fileRoute(req, res, next) {
  try {
    const id = Number(req.params.id);
    const f = await db.one('select * from files where id = $1', [id]);
    if (!f) return res.status(404).send('Not found');
    if (!f.is_public) {
      if (!req.user) return res.redirect('/login?err=' + encodeURIComponent('سجّل الدخول الأول'));
      if (req.user.role !== 'owner') {
        const ok = await db.one(
          `select l.id from lessons l where l.file_id = $2 and ${ACCESS_SQL} limit 1`,
          [req.user.id, id]
        );
        if (!ok) return res.status(403).send('مش مسموح');
      }
    }
    const buf = Buffer.from(f.data_b64, 'base64');
    res.setHeader('Content-Type', f.mime || 'application/octet-stream');
    res.setHeader('Content-Length', buf.length);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader('Content-Disposition', 'inline; filename="' + encodeURIComponent(f.name || 'file') + '"');
    res.end(buf);
  } catch (e) {
    next(e);
  }
}

module.exports = {
  home,
  signupForm,
  signup,
  loginForm,
  login,
  ownerLoginForm,
  ownerLogin,
  passcodeForm,
  passcodeCheck,
  setupForm,
  setup,
  logout,
  studentHome,
  lessonPage,
  quizSubmit,
  redeemForm,
  redeem,
  parentLoginForm,
  parentLogin,
  parentClaimForm,
  parentClaim,
  parentHome,
  fileRoute,
  lessonsFor,
  hasAccess,
  videoEmbed,
  clean,
  digits,
};
