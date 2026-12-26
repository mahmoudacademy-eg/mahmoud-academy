const db = require('./db');
const { hashPassword, verifyPassword, setSessionCookie, clearSessionCookie, signSession, readSession, parseCookies } = require('./auth');
const ui = require('./ui');

const { esc, GRADES, fmtDate, money, layout, field, pill } = ui;
const landing = require('./landing');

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

function starRow(n) {
  const k = Math.max(0, Math.min(5, Number(n) || 0));
  let out = '';
  for (let i = 0; i < 5; i++) out += '★';
  return '<span class="q-stars" role="img" aria-label="' + ui.ar(k) + ' من ٥">' + out + '</span>';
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

    const packagesRaw = await db.all(`
      select p.id, p.name, p.price, p.days, p.tier, p.includes_booklets,
             count(pl.lesson_id)::int as lesson_count,
             array_agg(l.title order by l.sort) filter (where l.title is not null) as lesson_titles
        from packages p
        left join package_lessons pl on pl.package_id = p.id
        left join lessons l on l.id = pl.lesson_id
       where p.active = true
       group by p.id
       order by p.price asc, p.id asc
       limit 6`);
    // show each silver package next to its gold sibling
    const packages = (function (list) {
      const used = {};
      const out = [];
      list.forEach(function (p) {
        if (used[p.id]) return;
        if (String(p.tier || '') === 'gold') return;
        const g = list.find(function (x) { return !used[x.id] && String(x.tier || '') === 'gold' && x.name === 'باقة ذهبية — ' + p.name; });
        if (g) { out.push(g); used[g.id] = 1; }
        out.push(p); used[p.id] = 1;
      });
      list.forEach(function (p) { if (!used[p.id]) { out.push(p); used[p.id] = 1; } });
      return out;
    })(packagesRaw);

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
             (select count(*)::int from questions) as questions,
             (select count(*)::int from users where role = 'student') as students,
             (select count(*)::int from products where active = true) as products,
             (select count(distinct lesson_id)::int from questions) as exams`);

    const shop = await db.all('select id, title, price, kind, cover_file_id, stock from products where active = true order by sort, id limit 4');

    const isParent = req.user && req.user.role === 'parent';
    const ctaHref = isParent ? '/parent' : '/parent/login';

    const pkgCards = packages
      .map(function (p) {
        const titles = (p.lesson_titles || []).slice(0, 4);
        const more = (p.lesson_titles || []).length - titles.length;
        const gold = String(p.tier || '') === 'gold';
        const base = ['الشرح كامل', 'حل الواجبات', 'الامتحانات والتصحيح الفوري', 'جدول المذاكرة', 'حساب ولي الأمر'];
        const perks = gold
          ? base.concat(['مذكرات الصف كلها مجانًا'], p.includes_booklets === false ? [] : ['متابعة شخصية على واتساب مع المستر'])
          : base;
        return `<article class="pkg${gold ? ' gold' : ''}">
          ${gold ? '<span class="pkg-badge">أفضل قيمة</span>' : ''}
          <div class="pkg-top"><h3>${esc(p.name)}</h3><div class="price"><b>${ui.ar(p.price)}</b><span>جنيه</span></div></div>
          <div class="pkg-meta">${ui.ar(p.days)} يوم · ${ui.ar(p.lesson_count)} درس</div>
          <ul class="pkg-list pkg-perks">${perks.map((t) => '<li>' + esc(t) + '</li>').join('')}</ul>
          <ul class="pkg-list">${titles.map((t) => '<li>' + esc(t) + '</li>').join('')}${more > 0 ? '<li class="muted">و ' + ui.ar(more) + ' درس كمان</li>' : ''}</ul>
          <a class="btn block${gold ? ' goldbtn' : ''}" href="${ctaHref}">اطلب الباقة</a>
        </article>`;
      })
      .join('');

    function posterFallback() { return s.poster_file_id ? '/file/' + s.poster_file_id : '/assets/poster.jpg'; }
    const CAT_COVERS = ['/assets/band-reviews.jpg', '/assets/band-pharaoh.jpg', '/assets/band-english.jpg', posterFallback()];
    /* Exactly one card carries a badge: the full-term gold package, which is the one
       we actually want people to pick. */
    const badgeId = (function () {
      const gold = packages.filter(function (p) { return String(p.tier || '') === 'gold'; });
      const term = gold.filter(function (p) { return /الترم/.test(String(p.name || '')); });
      const pick = term[0] || gold[0] || packages[packages.length - 1];
      return pick ? pick.id : null;
    })();
    /* Fill the row instead of leaving a hole: four-across when the count fills it,
       two equal columns for exactly two packages, one centred card for one. */
    const catCols =
      packages.length >= 4 && packages.length % 4 === 0 ? ' cols4' : packages.length === 2 ? ' cols2' : packages.length === 1 ? ' cols1' : '';
    const catCards = packages.map(function (p, i) {
      const gold = String(p.tier || '') === 'gold';
      const cover = CAT_COVERS[i % CAT_COVERS.length];
      const badge = p.id === badgeId ? '<span class="cat-badge">الأكثر طلبًا</span>' : '';
      return `<article class="cat-card" data-tier="${gold ? 'gold' : 'silver'}" data-days="${Number(p.days) || 0}">
        <div class="cat-cover"><img src="${esc(cover)}" alt="${esc(p.name)}" loading="lazy" decoding="async">${badge}</div>
        <div class="cat-body">
          <h3>${esc(p.name)}</h3>
          <p class="cat-meta"><span>${ui.ar(p.lesson_count)} درس</span><span>${ui.ar(p.days)} يوم</span><span>${gold ? 'مذكرات مجانية' : 'شرح وامتحانات'}</span></p>
          <div class="cat-foot">
            <div class="price"><b>${ui.ar(p.price)}</b><span>جنيه</span></div>
            <a class="btn goldbtn" href="${ctaHref}">اشترك الآن</a>
          </div>
        </div>
      </article>`;
    }).join('');
    /* Real parent messages, kept in src/quotes.js and printed verbatim. Static on
       purpose: four real messages, no carousel, no animation. */
    const parentQuotes = require('./quotes');
    const USER_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6"/></svg>';
    const quoteCards = parentQuotes.map(function (q) {
      const who = String(q.name || 'ولي أمر');
      const initial = String(q.initial || '').trim();
      return `<article class="q-card">
        <div class="q-head">
          <span class="q-av" aria-hidden="true">${initial ? esc(initial.slice(0, 1)) : USER_ICON}</span>
          <div class="q-who"><b>${esc(who)}</b>${starRow(q.stars)}</div>
        </div>
        <div class="q-bubble"><p>${esc(q.text)}</p></div>
      </article>`;
    }).join('');

    const examList = lessons.filter(function (l) { return l.qs > 0; }).slice(0, 6);
    const examCols = examList.length >= 4 && examList.length % 4 === 0 ? ' cols4' : '';
    const examCards = examList.map(function (l) {
      return `<article class="exam-card">
        <h3>${esc(l.title)}</h3>
        <p class="cat-meta"><span>${ui.ar(l.qs)} أسئلة</span><span>تصحيح فوري</span>${l.has_pdf ? '<span>مطوية PDF</span>' : ''}</p>
        <a class="btn ghost" href="${ctaHref}">حل الامتحان</a>
      </article>`;
    }).join('');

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

    const whyDefaults = [
      ['شرح مبسط', 'التاريخ والجغرافيا بشرح سهل وقريب من عقل الطالب، من غير حفظ أعمى.'],
      ['مراجعات ومطويات PDF', 'مطوية مراجعة لكل درس، تحملها أو تطبعها وتذاكر منها.'],
      ['امتحانات وتصحيح فوري', 'امتحان قصير بعد كل درس، والدرجة تظهر على طول من غير ما تستنى.'],
      ['متابعة ولي الأمر', 'ولي الأمر بيدخل بوابته ويشوف الحضور والواجب والدرجات أول بأول.'],
      ['دعم فني على مدار الساعة', 'أي مشكلة في الحساب أو الدفع، كلمني على واتساب في أي وقت.'],
      ['خبرة تتجاوز ١٦ عامًا في التعليم', 'تدريس التاريخ والجغرافيا والدراسات الاجتماعية للمرحلة الإعدادية والثانوية.'],
    ];
    const faqDefaults = [
      ['أشترك إزاي؟', 'سجّل حساب جديد، وبعدها اختار الباقة من الصفحة الرئيسية واطلبها، وولي الأمر بيحوّل على إنستاباي أو فودافون كاش، وأنا بفعّلها.'],
      ['أكواد الدروس بتشتغل إزاي؟', 'لو مش عايز باقة، بتاخد كود للدرس الواحد، بتكتبه في صفحة «كود درس»، والدرس بيفتح على طول ويفضل مفتوح في حسابك.'],
      ['الباقة مدتها قد إيه؟', 'كل باقة مكتوب جنبها عدد الأيام، ودروس الباقة بتفضل مفتوحة طول المدة، وتقدر تجدد بعدها.'],
      ['الدروس بتفضل متاحة بعد الباقة؟', 'اللي فتحته بكود بيفضل معاك، ودروس الباقة بتفتح لك طول المدة اللي دفعتها.'],
      ['الكتب والمذكرات بتوصل إزاي؟', 'المذكرة الرقمية بتفتح في حسابك بعد ما أأكد الدفع، والنسخة المطبوعة بتستلمها في الحصة.'],
      ['نسيت كلمة السر أعمل إيه؟', 'من صفحة «نسيت كلمة السر» بتطلب كود مني، وأنا ببعته لك، بتكتبه وتعمل كلمة سر جديدة.'],
      ['ولي الأمر بيدخل إزاي؟', 'بيدخل بوابة ولي الأمر برقم تليفونه، ويعمل كلمة سر أول مرة، ويشوف دروس ابنه وحضوره وواجبه ودرجاته.'],
    ];
    function pairs(raw, fallback) {
      const list = String(raw || '')
        .split('\n')
        .map(function (l) { return l.trim(); })
        .filter(Boolean)
        .map(function (l) {
          const i = l.indexOf('|');
          return i < 0 ? [l, ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()];
        });
      return list.length >= 2 ? list : fallback;
    }
    const why = pairs(s.why_items, whyDefaults);
    const faqs = pairs(s.faq_items, faqDefaults);

    const ICONS = [
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M8 7.5h7M8 11h5"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 14h6M9 17h4"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6a2 2 0 0 1 2 2v14l-5-3-5 3V6a2 2 0 0 1 2-2z"/><path d="M9.5 9.5l1.8 1.8 3.4-3.4"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><path d="M17 9.5a2.6 2.6 0 1 0 0-5.2"/><path d="M17.5 14.6c2 .5 3.4 2.3 3.4 4.4"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13v-1a8 8 0 0 1 16 0v1"/><path d="M4 13h2.5a1 1 0 0 1 1 1v3.5a1 1 0 0 1-1 1H5.5A1.5 1.5 0 0 1 4 17z"/><path d="M20 13h-2.5a1 1 0 0 0-1 1v3.5a1 1 0 0 0 1 1h1A1.5 1.5 0 0 0 20 17z"/><path d="M18 18.5v.5a2 2 0 0 1-2 2h-3"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="5"/><path d="M8.5 13.5 7 21l5-2.5L17 21l-1.5-7.5"/></svg>',
    ];

    const heroImgs = [s.hero_file_id, s.hero2_file_id, s.hero3_file_id]
      .filter(Boolean)
      .map(function (id) { return '/file/' + id; });
    const heroSlots = heroImgs.length >= 2 ? [0, 1, 2].map(function (i) { return heroImgs[i % heroImgs.length]; }) : [];
    const yt = s.youtube_url || 'https://www.youtube.com/@Mahmoudhamdypro';
    const rawNum = digits(s.whatsapp || s.phone || '');
    const localNum = rawNum.replace(/^20/, '').replace(/^0/, '');
    const waLink = 'https://wa.me/20' + localNum;
    const telLink = '+20' + localNum;

    const years = Number(s.years_experience) || 16;
    const examsN = Number(s.exams_count) || totals.exams || 0;
    /* A small count makes a new platform look dead, so each figure has a floor and
       nothing below 2 is ever shown. A tile that cannot clear its floor is dropped. */
    const statDefs = [
      { n: years, label: 'سنة خبرة', min: 2 },
      { n: totals.lessons, label: 'درس على المنصة', min: 8 },
      { n: totals.questions, label: 'سؤال في بنك الأسئلة', min: 20 },
      { n: totals.products, label: 'مذكرة ومراجعة', min: 3 },
      { n: totals.units, label: 'وحدة دراسية', min: 3 },
      { n: totals.students, label: 'طالب مسجل', min: 20 },
    ].filter(function (d) { return Number(d.n) >= d.min; });
    const statCards = statDefs
      .map(function (st) {
        return '<div class="stat"><b class="num" data-to="' + Number(st.n) + '">٠</b><span>' + esc(st.label) + '</span></div>';
      })
      .join('');

    const whyCards = why.slice(0, 4)
      .map(function (w, i) {
        return '<article class="why"><span class="wi">' + ICONS[i % ICONS.length] + '</span><div><b>' + esc(w[0]) + '</b>' + (w[1] ? '<p class="small muted">' + esc(w[1]) + '</p>' : '') + '</div></article>';
      })
      .join('');

    const accItems = faqs
      .map(function (f) {
        return '<details class="qa"><summary><span>' + esc(f[0]) + '</span><svg class="chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="qa-body"><p>' + esc(f[1]) + '</p></div></details>';
      })
      .join('');

    const poster = s.poster_file_id ? '/file/' + s.poster_file_id : '/assets/poster.jpg';
    // If the owner uploads a poster of his own from the panel, show that; otherwise the
    // hero is the built key-art scene with the cut-out photo on it.
    const heroVisual = s.poster_file_id
      ? `<div class="poster-wrap"><img class="poster" src="${esc(poster)}" alt="بوستر المايسترو محمود حمدي — التاريخ والجغرافيا والدراسات الاجتماعية" width="853" height="1280" fetchpriority="high" decoding="async"></div>`
      : landing.heroVisual(s);
    const chips = String(s.chips_items || '')
      .split('\n')
      .map(function (c) { return c.trim(); })
      .filter(Boolean)
      .slice(0, 6);
    const chipsHtml = chips.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('');
    function bandSrc(id, fallback) { return id ? '/file/' + id : fallback; }
    const band1 = bandSrc(s.band1_file_id, heroImgs[0] || poster);
    const band2 = bandSrc(s.band2_file_id, heroImgs[0] || poster);
    const band3 = bandSrc(s.band3_file_id, '/assets/band-reviews.jpg');
    const band4 = bandSrc(s.band4_file_id, '/assets/band-pharaoh.jpg');
    const band5 = bandSrc(s.band5_file_id, '/assets/band-english.jpg');
    const reelOwn = !!s.reel_file_id;
    const reelSrc = reelOwn ? '/file/' + s.reel_file_id : '';
    const reelPoster = s.reel_poster_file_id ? '/file/' + s.reel_poster_file_id : '/assets/reel-1.webp';
    const REEL_SLIDES = [
      { src: '/assets/reel-1.webp', alt: 'غلاف المنصة — المايسترو محمود حمدي' },
      { src: '/assets/reel-2.webp', alt: 'المستوى الأول — التاريخ المصري القديم' },
      { src: '/assets/reel-3.webp', alt: 'مراجعات المستر محمود' },
      { src: '/assets/reel-4.webp', alt: 'Social Studies — Mr. Mahmoud Hamdy' },
      { src: '/assets/reel-5.webp', alt: 'MAHMOUD ACADEMY' },
    ];
    /* The reel used to be a 12 s video of five stills: 1.4 MB downloaded on load
       before anyone scrolled to it. Now it is the same five pictures, cross-faded,
       and they only arrive when the section is nearly in view. */
    const reelInner = reelOwn
      ? `<video class="reel-v ma-video" poster="${esc(reelPoster)}" muted loop playsinline preload="none" data-src="${esc(reelSrc)}" width="720" height="900" aria-label="صور المايسترو والمنصة بتتقلب"></video>
      <img class="reel-still on" src="${esc(reelPoster)}" alt="المايسترو محمود حمدي" width="720" height="900" decoding="async">`
      : REEL_SLIDES.map(function (sl, i) {
          return i === 0
            ? `<img class="reel-slide on" src="${esc(sl.src)}" alt="${esc(sl.alt)}" width="720" height="900" decoding="async">`
            : `<img class="reel-slide" data-src="${esc(sl.src)}" alt="${esc(sl.alt)}" width="720" height="900" decoding="async">`;
        }).join('');
    const band1Crop = s.band1_file_id ? '' : ' crop-a';
    const band2Crop = s.band2_file_id ? '' : ' crop-b';

    const body = `
<section class="hero hero-poster">
  ${heroVisual}
  <div class="hero-copy">
    <p class="eyebrow">منصة تعليمية · تاريخ وجغرافيا ودراسات اجتماعية</p>
    <h1>${esc(s.hero_title)}</h1>
    <p class="hero-sub">${esc(s.hero_sub)}</p>
    <p class="hero-note muted">${esc(s.hero_note)}</p>
    <div class="chips">${chipsHtml}</div>
    <div class="cta">
      <a class="btn free" href="${esc(yt)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg> ابدأ حصة مجانية</a>
      <a class="btn ghost" href="/signup">إنشاء حساب جديد</a>
    </div>
    <p class="small" style="margin-top:2px"><a href="/login">دخول الطالب</a> · <a href="/parent/login">بوابة ولي الأمر</a></p>
  </div>
</section>

<div class="announce" id="announce">
  <div class="ann-in">
    <span class="ann-dot" aria-hidden="true"></span>
    <p>الترم الأول بدأ — الباقات مفتوحة والدروس بتنزل أسبوعيًا.</p>
    <a class="ann-link" href="#packages">شوف الباقات</a>
    <button class="ann-x" type="button" aria-label="إغلاق التنبيه" data-ann-x>&times;</button>
  </div>
</div>

<section class="sec-block rv" id="reel">
  <p class="eyebrow2">شوف المنصة</p>
  <div class="sec-head"><h2>جولة سريعة مع المايسترو</h2><span class="muted small">صورة متحركة</span></div>
  <div class="reel-band">
    <div class="reel reel-slides" id="reelSlides">
      ${reelInner}
    </div>
    <div class="reel-side">
      <p class="reel-cap">التاريخ والجغرافيا والدراسات الاجتماعية بشرح مبسط، ومراجعات وامتحانات بتصحح فورًا.</p>
      <div class="reel-cta"><a class="btn" href="/signup">اعمل حسابك وابدأ</a><a class="btn ghost" href="/store">شوف الكتب والمراجعات</a></div>
      <div class="reel-chips"><span>فيديو لكل درس</span><span>مطوية PDF للتحميل</span><span>اختبار فوري بدرجة</span><span>متابعة ولي الأمر</span></div>
    </div>
  </div>
</section>

${statDefs.length >= 3 ? `<section class="sec-block rv" id="numbers">
  <p class="eyebrow2">أرقام</p>
  <div class="sec-head"><h2>المنصة في أرقام</h2><span class="muted small">بتتحدث لوحدها</span></div>
  <div class="numstrip">${statCards}</div>
</section>` : ''}

<section class="sec-block rv" id="why">
  <p class="eyebrow2">ليه أنا</p>
  <div class="sec-head"><h2>ليه تختار منصة مستر محمود حمدي</h2></div>
  <div class="why4">${whyCards}</div>
</section>



<section class="sec-block rv" id="packages">
  <p class="eyebrow2">الاشتراك</p>
  <div class="sec-head"><h2>اختار باقتك</h2><span class="muted small">${packages.length ? ui.ar(packages.length) + ' باقة متاحة' : ''}</span></div>
  <div class="cat-bar" role="group" aria-label="فلترة الباقات">
    <button class="chip on" type="button" data-f="all">الكل</button>
    <button class="chip" type="button" data-f="gold">ذهبية</button>
    <button class="chip" type="button" data-f="silver">فضية</button>
    <button class="chip" type="button" data-f="90">٩٠ يوم</button>
    <button class="chip" type="button" data-f="120">١٢٠ يوم</button>
  </div>
  <div class="cat-grid${catCols}" id="catGrid">${catCards || '<p class="cat-empty">الباقات بتتضاف قريب.</p>'}</div>
  <p class="small muted center">الطلب بيوصل للمستر، وبعد تأكيد الدفع بتتفعّل الدروس على طول.</p>
</section>

<section class="sec-block rv" id="quotes">
  <p class="eyebrow2">ثقة الأهل</p>
  <div class="sec-head"><h2>من كلام أولياء الأمور</h2><span class="muted small">رسايل حقيقية من أولياء الأمور</span></div>
  <div class="q-grid">${quoteCards}</div>
</section>

<section class="sec-block rv" id="reviews">
  <p class="eyebrow2">امتحانات ومراجعات</p>
  <div class="sec-head"><h2>امتحان قصير بعد كل درس</h2><a class="small" href="/store">المراجعات المطبوعة</a></div>
  ${examCards ? '<div class="exams-grid' + examCols + '">' + examCards + '</div>' : '<div class="card"><p class="muted">الامتحانات بتتضاف مع الدروس.</p></div>'}
</section>

<section class="sec-block rv" id="lessons">
  <p class="eyebrow2">المحتوى</p>
  <div class="sec-head"><h2>الوحدات والدروس</h2><span class="muted small">${ui.ar(totals.lessons)} درس جاهز</span></div>
  <div class="unit-grid">${unitCards || '<div class="card"><p class="muted">الدروس بتتضاف قريب.</p></div>'}</div>
</section>

${s.band1_file_id ? `<section class="band rv" id="books">
  <img src="${esc(band1)}" alt="كتب المايسترو محمود حمدي" loading="lazy">
  <div class="band-copy">
    <p class="eyebrow2">كتب المايسترو</p>
    <h2>الحق اشتري كتب المايسترو محمود حمدي</h2>
    <p class="small">مذكرات وملازم جاهزة، نسخة PDF تفتح في حسابك على طول أو نسخة مطبوعة تستلمها في الحصة.</p>
    <a class="btn" href="/store">شوف الكتب والمذكرات</a>
  </div>
</section>` : landing.artBand({
  id: 'books',
  image: '/assets/band-books.png',
  w: 843, h: 1186,
  alt: 'كتب التاريخ والجغرافيا والدراسات الاجتماعية مع بوصلة قديمة',
  eyebrow: 'كتب المايسترو',
  title: 'الحق اشتري كتب المايسترو محمود حمدي',
  text: 'مذكرات وملازم جاهزة، نسخة PDF تفتح في حسابك على طول أو نسخة مطبوعة تستلمها في الحصة.',
  cta: 'شوف الكتب والمذكرات',
  href: '/store'
})}

${shop.length ? `<section class="sec-block rv" id="store">
  <p class="eyebrow2">المتجر</p>
  <div class="sec-head"><h2>مذكرات وملازم</h2><a class="small" href="/store">شوف كل المنتجات</a></div>
  <div class="prod-grid">${shop
    .map(function (p) {
      const prodCover = p.cover_file_id ? '/file/' + p.cover_file_id : (p.kind === 'printed' ? '/assets/band-books.png' : '/assets/band-notes.png');
      return `<article class="prod">
        <img class="cover" src="${esc(prodCover)}" alt="${esc(p.title)}" loading="lazy" decoding="async">
        <div class="prod-body">
          <div class="prod-top"><h3>${esc(p.title)}</h3><div class="price"><b>${ui.ar(p.price)}</b><span>جنيه</span></div></div>
          <div class="small muted">${p.kind === 'printed' ? 'نسخة مطبوعة' : 'منتج رقمي'}</div>
          <a class="btn block" href="/store/${p.id}">شوف المنتج</a>
        </div>
      </article>`;
    })
    .join('')}</div>
</section>` : ''}

${s.band2_file_id ? `<section class="band rv" id="notes">
  <img src="${esc(band2)}" alt="مذكرات ومطويات المراجعة" loading="lazy">
  <div class="band-copy">
    <p class="eyebrow2">مذكرات ومطويات</p>
    <h2>المذكرات والمطويات جاهزة قبل الامتحان</h2>
    <p class="small">مطوية مراجعة لكل درس، ملخص في صفحة واحدة، وأسئلة الوزارة محلولة.</p>
    <a class="btn ghost" href="/store">اطلب المذكرة</a>
  </div>
</section>` : landing.artBand({
  id: 'notes',
  image: '/assets/band-notes.png',
  w: 909, h: 1079,
  alt: 'خريطة قديمة ومخطوطات ورقية',
  eyebrow: 'مذكرات ومطويات',
  title: 'المذكرات والمطويات جاهزة قبل الامتحان',
  text: 'مطوية مراجعة لكل درس، ملخص في صفحة واحدة، وأسئلة الوزارة محلولة.',
  cta: 'اطلب المذكرة',
  href: '/store',
  ghost: true
})}

<section class="sec-block rv">
  <p class="eyebrow2">الطريقة</p>
  <h2>المنصة بتشتغل إزاي</h2>
  <ol class="steps">
    <li><span class="n">١</span><b>سجّل</b><p class="muted">اكتب اسمك ورقم تليفونك ورقم ولي الأمر واختار صفك.</p></li>
    <li><span class="n">٢</span><b>افتح الدرس</b><p class="muted">بباقة الترم أو بكود الدرس، وتشوف الفيديو والملخص والمطوية.</p></li>
    <li><span class="n">٣</span><b>حل الامتحان</b><p class="muted">٣ أسئلة بتصحيح فوري ودرجة، وولي الأمر بيشوف النتيجة.</p></li>
  </ol>
</section>

<section class="band band-tall rv" id="ancient">
  <img src="${esc(band4)}" alt="التاريخ المصري القديم" loading="lazy" decoding="async">
  <div class="band-copy">
    <p class="eyebrow2">التاريخ المصري القديم</p>
    <h2>مصر القديمة بتحكيها كأنك عايش فيها</h2>
    <p class="small">من الأسرات لبناء الأهرامات، بدروس مصورة وملخصات تخلي الطالب يفهم مش يحفظ.</p>
    <a class="btn ghost" href="#lessons">شوف دروس التاريخ</a>
  </div>
</section>

<section class="sec-block rv" id="about">
  <p class="eyebrow2">عن المستر</p>
  <h2>نبذة عني</h2>
  <div class="about-grid">
    ${landing.aboutPortrait()}
    <div class="about-body">
      <div class="bigstat"><b>${ui.ar(years)}</b><span>سنة في تدريس التاريخ والجغرافيا والدراسات الاجتماعية</span></div>
      <div class="card"><p>${esc(s.about)}</p></div>
      <div class="feat">
        <div>فيديو لكل درس</div>
        <div>مطوية PDF للتحميل</div>
        <div>اختبار فوري بدرجة</div>
        <div>متابعة ولي الأمر</div>
      </div>
    </div>
  </div>
</section>

<section class="band band-tall rv" id="english">
  <img src="${esc(band5)}" alt="Social Studies in English" loading="lazy" decoding="async">
  <div class="band-copy">
    <p class="eyebrow2">Social Studies in English</p>
    <h2>دراسات اجتماعية بالإنجليزي</h2>
    <p class="small">History, Geography, Civics and Global Perspectives بشرح إنجليزي مبسط للطلبة اللي بيدرسوا لغات.</p>
    <a class="btn ghost" href="#packages">اعرف الباقات</a>
  </div>
</section>

<section class="sec-block rv" id="faq">
  <p class="eyebrow2">أسئلة</p>
  <div class="sec-head"><h2>أسئلة شائعة</h2><span class="muted small">اضغط على السؤال</span></div>
  <div class="acc">${accItems}</div>
</section>

<section class="sec-block rv" id="contact">
  <p class="eyebrow2">تواصل</p>
  <h2>تواصل معايا</h2>
  <div class="support">
    <div>
      <b>دعم فني على مدار الساعة</b>
      <p class="small muted">أي مشكلة في الحساب أو الدفع، كلمني على واتساب في أي وقت.</p>
    </div>
    <div class="support-actions">
      <a class="btn" href="${esc(waLink)}" target="_blank" rel="noopener">واتساب</a>
      <a class="btn ghost" href="tel:${esc(telLink)}">اتصال</a>
    </div>
  </div>
  <div class="card inline">
    ${qr}
    <div>
      <b>للحجز والاستفسار</b>
      <div dir="ltr" style="font-size:20px;color:var(--gold)"><a href="tel:${esc(telLink)}">${esc(s.phone)}</a></div>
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

    const scenepx = `<script>
(function(){
 var els=[].slice.call(document.querySelectorAll('[data-parallax]'));if(!els.length)return;
 var rm=window.matchMedia('(prefers-reduced-motion: reduce)'),raf=null,live=[];
 function measure(){
  live=[];
  for(var i=0;i<els.length;i++){
   var r=els[i].getBoundingClientRect();
   if(r.bottom>-120&&r.top<window.innerHeight+120)live.push([els[i],r]);
  }
 }
 function apply(){
  raf=null;var vh=window.innerHeight||800;
  measure();
  for(var i=0;i<live.length;i++){
   var el=live[i][0],r=live[i][1];
   var t=(r.top+r.height/2-vh/2)/vh;
   if(t>1)t=1;if(t<-1)t=-1;
   el.style.setProperty('--py',t.toFixed(3));
  }
 }
 function onScroll(){if(rm.matches)return;if(raf===null)raf=requestAnimationFrame(apply);}
 function reset(){for(var i=0;i<els.length;i++)els[i].style.setProperty('--py','0');}
 addEventListener('scroll',onScroll,{passive:true});
 addEventListener('resize',onScroll,{passive:true});
 if(rm.addEventListener)rm.addEventListener('change',function(){if(rm.matches){if(raf){cancelAnimationFrame(raf);raf=null;}reset();}});
 if(!rm.matches)onScroll();
})();
</script>`;
    const homejs = `<script>
(function(){var v=document.querySelector('.reel-v');if(!v)return;
 var box=document.querySelector('.reel');
 /* Same rule as the hero: the still is only for a broken file. A refused autoplay keeps
    the clip on screen with its poster frame and we try again on the first interaction. */
 function broken(){if(v.dataset.dead)return;v.dataset.dead='1';if(box)box.classList.add('broken');try{v.pause();}catch(e){}}
 function go(){if(v.dataset.dead||!v.paused)return;var p=v.play();if(p&&p.catch)p.catch(function(){});}
 v.addEventListener('playing',function(){if(box)box.classList.remove('broken');});
 v.addEventListener('loadeddata',go);
 v.addEventListener('error',broken);
 ['pointerdown','keydown','touchstart','scroll'].forEach(function(ev){window.addEventListener(ev,go,{passive:true});});
 go();
})();
</script>` + `<script>
(function(){var els=document.querySelectorAll('.num[data-to]');if(!els.length)return;
 var ar='٠١٢٣٤٥٦٧٨٩';
 function fmt(n){return String(n).split('').map(function(d){return ar[+d];}).join('');}
 var rm=window.matchMedia('(prefers-reduced-motion: reduce)');
 function set(el,v){el.textContent=fmt(v);}
 function run(el){var to=parseInt(el.getAttribute('data-to'),10)||0;
  if(rm.matches||to<=0){set(el,to);return;}
  var dur=1100,t0=null;
  function step(ts){if(!t0)t0=ts;var p=Math.min(1,(ts-t0)/dur);var e=1-Math.pow(1-p,3);set(el,Math.round(to*e));if(p<1)requestAnimationFrame(step);}
  requestAnimationFrame(step);}
 if(!('IntersectionObserver' in window)){for(var i=0;i<els.length;i++)set(els[i],parseInt(els[i].getAttribute('data-to'),10)||0);return;}
 var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){run(x.target);io.unobserve(x.target);}})},{threshold:.4});
 for(var j=0;j<els.length;j++)io.observe(els[j]);
})();
(function(){var items=document.querySelectorAll('.acc details');if(!items.length)return;
 function closeOthers(cur){for(var i=0;i<items.length;i++){if(items[i]!==cur&&items[i].open)items[i].open=false;}}
 for(var i=0;i<items.length;i++){(function(el){el.addEventListener('toggle',function(){if(el.open)closeOthers(el);});})(items[i]);}
})();
</script>`;

    const herojs = `<script>
(function(){var vs=document.querySelectorAll('video.ma-video:not(.reel-v)');if(!vs.length)return;
 for(var i=0;i<vs.length;i++)(function(v){
  var box=v.parentNode,still=box?box.querySelector('.scene-still'):null;
  /* The still is a last resort for a broken file only. A refused autoplay keeps the
     video on screen with its poster frame, and we try again on the first interaction. */
  function broken(){if(v.dataset.dead)return;v.dataset.dead='1';if(still)still.classList.add('on');v.classList.add('off');try{v.pause();}catch(e){}}
  function go(){if(v.dataset.dead||!v.paused)return;var p=v.play();if(p&&p.catch)p.catch(function(){});}
  v.addEventListener('loadeddata',go);
  v.addEventListener('error',broken);
  v.addEventListener('playing',function(){if(still)still.classList.remove('on');v.classList.remove('off');});
  ['pointerdown','keydown','touchstart','scroll'].forEach(function(ev){window.addEventListener(ev,go,{passive:true});});
  var src=v.getAttribute('data-src');
  var small=v.getAttribute('data-src-sm');
  if(small&&window.matchMedia&&window.matchMedia('(max-width:640px)').matches)src=small;
  if(src&&!v.getAttribute('src')){v.setAttribute('src',src);if(v.load)v.load();}
  go();
 })(vs[i]);
})();
</script>` + `<script>
(function(){
  var bar=document.getElementById('announce');
  if(bar){
    try{ if(localStorage.getItem('ma-ann')==='1') bar.style.display='none'; }catch(e){}
    var x=bar.querySelector('[data-ann-x]');
    if(x)x.addEventListener('click',function(){bar.style.display='none';try{localStorage.setItem('ma-ann','1');}catch(e){}});
  }
  var reel=document.getElementById('reelSlides');
  if(reel){
    var vid=reel.querySelector('video');
    var slides=[].slice.call(reel.querySelectorAll('.reel-slide'));
    var loaded=false,cur=0,timer=null;
    function loadAll(){
      if(loaded)return; loaded=true;
      slides.forEach(function(im){var s=im.getAttribute('data-src');if(s&&!im.getAttribute('src'))im.src=s;});
      if(vid){var s=vid.getAttribute('data-src');if(s&&!vid.getAttribute('src')){vid.src=s;if(vid.load)vid.load();}var pr=vid.play();if(pr&&pr.catch)pr.catch(function(){});}
    }
    function start(){ if(timer||!slides.length)return; timer=setInterval(function(){ slides[cur].classList.remove('on'); cur=(cur+1)%slides.length; slides[cur].classList.add('on'); },3400); }
    if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ loadAll(); start(); io.disconnect(); } }); },{rootMargin:'300px 0px'});
      io.observe(reel);
    } else { loadAll(); start(); }
  }
  var grid=document.getElementById('catGrid');
  if(grid){
    var chips=[].slice.call(document.querySelectorAll('.cat-bar .chip'));
    var cards=[].slice.call(grid.querySelectorAll('.cat-card'));
    chips.forEach(function(c){
      c.addEventListener('click',function(){
        chips.forEach(function(o){o.classList.remove('on');});
        c.classList.add('on');
        var f=c.getAttribute('data-f'), shown=0;
        cards.forEach(function(card){
          var ok = f==='all' || card.getAttribute('data-tier')===f || card.getAttribute('data-days')===f;
          card.style.display = ok?'':'none';
          if(ok)shown++;
        });
        var empty=grid.querySelector('.cat-empty');
        if(empty) empty.style.display = shown?'none':'';
      });
    });
  }
})();
</script>`;
    res.send(layout({ title: 'الرئيسية', user: req.user, active: '/', body: body + parallax + scenepx + homejs + herojs, s, query: req.query }));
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
<div class="card narrow">
  <h1>إنشاء حساب جديد</h1>
  <p class="muted">سجّل بياناتك مرة واحدة، وبعد كده افتح الدروس بالباقة أو بكود الدرس.</p>
  <form class="stack" method="post" action="/signup">
    ${field('الاسم ثلاثي (الاسم واسم الأب والجد)', 'name', { required: true, placeholder: 'مثال: يوسف أحمد علي' })}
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
    if (name.split(/\s+/).filter(Boolean).length < 3) return fail('اكتب الاسم ثلاثي: الاسم واسم الأب والجد');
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
<div class="card narrow">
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
<div class="card narrow">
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
<div class="card narrow">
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
<div class="card narrow">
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
              '</div>' +
              '<div class="lesson-act"><a class="btn sm ' + (locked ? 'ghost' : '') + '" href="/app/lesson/' + l.id + '">' + (locked ? 'عايز أفتح' : 'افتح الدرس') + '</a></div>' +
              '</div>'
            );
          })
          .join('');
        return '<div class="rv"><h2>' + esc(u.title) + '</h2>' + items + '</div>';
      })
      .join('');

    const me = await db.one('select tour_dismissed from users where id = $1', [req.user.id]);
    const tourUrl = String(s.tour_video_url || '').trim();
    const tourId = (function (u) {
      const m = u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
      return m ? m[1] : '';
    })(tourUrl);
    const tourHtml = me && me.tour_dismissed ? '' : `
<div class="card tour" id="tour">
  <div class="tour-top"><p class="eyebrow2">أول مرة معانا</p><form method="post" action="/app/tour/dismiss"><button class="tour-x" type="submit" aria-label="إغلاق">&times;</button></form></div>
  <h2 style="margin-top:4px">شاهد شرح المنصة</h2>
  <p class="muted small">فيديو قصير يوريك إزاي تفتح دروسك، تحل الامتحانات، وتشوف درجاتك.</p>
  ${tourId
    ? '<div class="tour-video"><iframe src="https://www.youtube.com/embed/' + esc(tourId) + '?rel=0" title="شرح المنصة" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>'
    : '<div class="tour-video tour-empty"><span>الفيديو بيتضاف من لوحة التحكم · الإعدادات</span></div>'}
  <form method="post" action="/app/tour/dismiss"><button class="btn ghost block sm" type="submit">تمام، فهمت</button></form>
</div>`;
    const body = `
${tourHtml}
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



async function goldTier(studentId) {
  const r = await db.one(
    `select p.id from package_requests pr join packages p on p.id = pr.package_id
      where pr.student_id = $1 and pr.status = 'approved' and p.tier = 'gold'
      order by pr.id desc limit 1`,
    [studentId]
  );
  return !!r;
}

async function bookletFile(req, res, next) {
  try {
    const id = Number(req.params.id);
    const p = await db.one('select * from products where id = $1 and active = true', [id]);
    if (!p || !p.file_id) return res.status(404).send('الملف مش موجود');
    const gold = await goldTier(req.user.id);
    if (!gold) return res.redirect('/store/' + id);
    const f = await db.one('select * from files where id = $1', [p.file_id]);
    if (!f) return res.status(404).send('الملف مش موجود');
    let buf = Buffer.from(f.data_b64, 'base64');
    if (/pdf/i.test(String(f.mime || ''))) {
      try { buf = await require('./watermark').watermark(buf, req.user.name || '', req.user.phone || ''); } catch (e) { console.error('watermark failed', e && e.message); }
    }
    res.setHeader('Content-Type', f.mime || 'application/octet-stream');
    res.setHeader('Content-Length', buf.length);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', 'attachment; filename="' + encodeURIComponent(f.name || 'booklet.pdf') + '"');
    res.end(buf);
  } catch (e) {
    next(e);
  }
}

async function bookletsPage(req, res, next) {
  try {
    const s = await db.getSettings();
    const grade = String(req.user.grade || '');
    const gold = await goldTier(req.user.id);
    const items = await db.all(
      `select p.*,
        (select o.id from orders o
           where o.product_id = p.id and o.status in ('approved','delivered')
             and (o.buyer_id = $1 or o.student_id = $1)
           order by o.id desc limit 1) as order_id
         from products p
        where p.active = true and p.kind = 'digital' and (p.grade = $2 or p.grade = '')
        order by p.sort, p.id`,
      [req.user.id, grade]
    );
    const cards = items
      .map(function (p) {
        const cover = p.cover_file_id
          ? '<img src="/file/' + esc(p.cover_file_id) + '" alt="" loading="lazy" decoding="async" width="300" height="380">'
          : '<div class="bk-ph" aria-hidden="true">' + esc(p.title.slice(0, 2)) + '</div>';
        const owned = !!p.order_id || (gold && (p.grade === grade || p.grade === ''));
        return (
          '<article class="bk">' +
          '<div class="bk-cover">' + cover + '</div>' +
          '<div class="bk-body"><h3>' + esc(p.title) + '</h3>' +
          '<p class="small muted">' + esc(String(p.description || '').slice(0, 110)) + '</p>' +
          '<div class="bk-foot">' +
          (owned
            ? '<a class="btn sm" href="' + (p.order_id ? '/store/download/' + p.order_id : '/app/booklet/' + p.id) + '">تحميل</a><span class="pill ok">' + (p.order_id ? 'معاك' : 'ضمن الذهبية') + '</span>'
            : '<a class="btn sm" href="/store/' + p.id + '">اشتري · ' + esc(money(p.price)) + '</a>') +
          '</div></div></article>'
        );
      })
      .join('');
    const body = `
<div class="card">
  <p class="eyebrow2">مذكراتي</p>
  <h1>الكتب والمذكرات</h1>
  <p class="muted">كل مذكرات ${esc(grade || 'المرحلة')} في مكان واحد. اللي معاك بيظهر فيه زرار تحميل، والباقي بتشتريه من المتجر.</p>
</div>
${items.length ? '<div class="bk-grid">' + cards + '</div>' : '<div class="card"><p class="muted">لسه مفيش مذكرات مضافة للصف ده. المستر بيضيفها قريب.</p></div>'}`;
    res.send(layout({ title: 'مذكراتي', user: req.user, active: '/app/booklets', body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function supportSubmit(req, res, next) {
  try {
    if (!req.user) return res.redirect('/login');
    const topic = clean(req.body.topic, 80) || 'حاجة تانية';
    const note = clean(req.body.note, 400);
    await db.one(
      'insert into support_requests (user_id, role, name, phone, topic, note) values ($1,$2,$3,$4,$5,$6) returning id',
      [req.user.id, req.user.role, req.user.name || '', req.user.phone || '', topic, note]
    );
    const back = req.user.role === 'parent' ? '/parent' : '/app';
    res.redirect(back + '?ok=' + encodeURIComponent('وصلت رسالتك للمستر، وهنرد عليك في أقرب وقت'));
  } catch (e) {
    next(e);
  }
}

async function tourDismiss(req, res, next) {
  try {
    await db.one('update users set tour_dismissed = true where id = $1 returning id', [req.user.id]);
    res.redirect('/app');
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
    const mime = f.mime || 'application/octet-stream';
    res.setHeader('Content-Type', mime);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader('Content-Disposition', 'inline; filename="' + encodeURIComponent(f.name || 'file') + '"');
    res.setHeader('Accept-Ranges', 'bytes');
    // Range support: video and PDF viewers ask for byte ranges.
    const range = req.headers.range;
    const m = range && /^bytes=(\d*)-(\d*)$/.exec(String(range));
    if (m) {
      let start = m[1] ? parseInt(m[1], 10) : 0;
      let end = m[2] ? parseInt(m[2], 10) : buf.length - 1;
      if (isNaN(start) || start < 0) start = 0;
      if (isNaN(end) || end >= buf.length) end = buf.length - 1;
      if (start > end) {
        res.status(416).setHeader('Content-Range', 'bytes */' + buf.length);
        return res.end();
      }
      const part = buf.subarray(start, end + 1);
      res.status(206);
      res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + buf.length);
      res.setHeader('Content-Length', part.length);
      return res.end(part);
    }
    res.setHeader('Content-Length', buf.length);
    res.end(buf);
  } catch (e) {
    next(e);
  }
}

module.exports = {
  home,
  signupForm,
  supportSubmit,
  bookletsPage,
  bookletFile,
  tourDismiss,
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
