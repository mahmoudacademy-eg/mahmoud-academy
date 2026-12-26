const crypto = require('crypto');
const CSS_TEXT = require('./style');
const CSS_VERSION = crypto.createHash('sha1').update(CSS_TEXT).digest('hex').slice(0, 8);

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

const SUPPORT_TOPICS = ['مشكلة في التسجيل', 'مشكلة في الوصول للمحاضرات', 'استفسار عن درجاتي', 'مشكلة في الدفع', 'حاجة تانية'];

const GRADES = [
  'الصف الرابع الابتدائي',
  'الصف الخامس الابتدائي',
  'الصف السادس الابتدائي',
  'الصف الأول الإعدادي',
  'الصف الثاني الإعدادي',
  'الصف الثالث الإعدادي',
  'الصف الأول الثانوي',
  'الصف الثاني الثانوي (عام)',
  'الصف الثاني الثانوي (بكالوريا)',
  'الصف الثالث الثانوي',
  'الرابع الابتدائي الأزهري',
  'الخامس الابتدائي الأزهري',
  'السادس الابتدائي الأزهري',
  'الأول الإعدادي الأزهري',
  'الثاني الإعدادي الأزهري',
  'الثالث الإعدادي الأزهري',
  'الأول الثانوي الأزهري',
  'الثاني الثانوي الأزهري',
  'الثالث الثانوي الأزهري',
];

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
function ar(n) {
  return String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
}

function fmtDate(d) {
  if (!d) return '';
  try {
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Africa/Cairo',
    }).format(new Date(d));
  } catch (e) {
    return String(d);
  }
}

function fmtDay(d) {
  if (!d) return '';
  try {
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { dateStyle: 'medium', timeZone: 'Africa/Cairo' }).format(new Date(d));
  } catch (e) {
    return String(d);
  }
}

function money(n) {
  const v = Number(n || 0);
  return v === 0 ? 'مجانًا' : v + ' جنيه';
}

function navFor(user) {
  if (!user) {
    return [
      ['/', 'الرئيسية'],
      ['/login', 'دخول الطالب', 'sec'],
      ['/signup', 'حساب جديد', 'sec'],
      ['/parent/login', 'ولي الأمر'],
      ['/store', 'المتجر'],
    ];
  }
  if (user.role === 'owner') {
    // The panel's own tab row is the panel's navigation. The header carries only
    // what those tabs do not, so a panel page never shows two rows of the same links.
    return [['/store', 'المتجر']];
  }
  if (user.role === 'student') {
    return [
      ['/app', 'دروسي'],
      ['/app/exams', 'امتحاناتي'],
      ['/app/booklets', 'مذكراتي'],
      ['/app/redeem', 'كود درس'],
      ['/store', 'المتجر'],
    ];
  }
  return [['/parent', 'بوابة ولي الأمر'], ['/store', 'المتجر']];
}

function flashFrom(query) {
  if (!query) return '';
  let html = '';
  if (query.ok) html += '<div class="flash ok">' + esc(query.ok) + '</div>';
  if (query.err) html += '<div class="flash err">' + esc(query.err) + '</div>';
  return html;
}

function layout(opts) {
  const s = opts.s || {};
  const user = opts.user || null;
  const active = opts.active || '';
  const navy = s.color_navy || '#0F1F4A';
  const gold = s.color_gold || '#E9C46A';
  const navItems = navFor(user);
  const nav = navItems
    .map(function (item) {
      const cls = [active === item[0] ? 'on' : '', item[2] || ''].filter(Boolean).join(' ');
      const at = cls ? ' class="' + cls + '"' : '';
      return '<a href="' + item[0] + '"' + at + '>' + esc(item[1]) + '</a>';
    })
    .join('');
  const logout = user ? '<a href="/logout">خروج</a>' : '';
  const logoSrc = s.logo_file_id ? '/file/' + esc(s.logo_file_id) : '/assets/logo-crest.png';
  const logo = '<img src="' + logoSrc + '" alt="' + esc(s.brand) + '" width="40" height="40">';
  const base = process.env.PUBLIC_BASE_URL || 'https://mahmoud-academy.onrender.com';
  const shareTitle = (opts.title && opts.title !== 'الرئيسية' ? opts.title + ' · ' : (s.hero_title ? s.hero_title + ' · ' : '')) + (s.brand || 'MAHMOUD ACADEMY');
  const shareDesc = s.hero_sub || s.about || 'منصة المايسترو محمود حمدي للتاريخ والجغرافيا والدراسات الاجتماعية';
  const shareImg = s.poster_file_id ? base + '/file/' + s.poster_file_id : base + '/assets/og.jpg';
  const footDigits = String(s.whatsapp || s.phone || '').replace(/\D/g, '');
  const footLocal = footDigits.replace(/^20/, '').replace(/^0/, '');
  const footWa = footLocal ? 'https://wa.me/20' + footLocal : '';
  const footTel = footLocal ? '+20' + footLocal : '';
  const supportOn = user && (user.role === 'student' || user.role === 'parent');
  const supWa = footWa;
  const supButton = supportOn
    ? '<button class="sup-btn" id="supBtn" type="button" aria-label="الدعم الفني" aria-expanded="false" title="الدعم الفني">?</button>'
    : '';
  const widgetHtml = supportOn
    ? '<div class="sup-wrap" id="supWrap"><div class="sup-panel" id="supPanel" role="dialog" aria-modal="true" aria-label="الدعم الفني">' +
      '<div class="sup-head"><b>الدعم الفني</b><span>على مدار الساعة</span><button class="sup-x" id="supX" type="button" aria-label="إغلاق">&times;</button></div>' +
      '<form method="post" action="/support" class="sup-form">' +
      '<p class="small muted" style="margin:0 0 6px">اختار المشكلة اللي عندك:</p>' +
      SUPPORT_TOPICS.map(function (t) {
        return '<label class="sup-opt"><input type="radio" name="topic" value="' + esc(t) + '"><span>' + esc(t) + '</span></label>';
      }).join('') +
      '<textarea name="note" rows="2" placeholder="اكتب تفاصيل لو تحب (اختياري)"></textarea>' +
      '<button class="btn block sm" type="submit">ابعت للمستر</button>' +
      '</form>' +
      (supWa ? '<a class="btn ghost block sm sup-wa" href="' + supWa + '" target="_blank" rel="noopener">كلّمنا على واتساب</a>' : '') +
      '<div class="small muted" style="margin-top:6px">الدعم متاح ٢٤ ساعة، والرد في أسرع وقت.</div>' +
      '</div></div>'
    : '';
  const html =
    '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>' + esc(opts.title || '') + ' · ' + esc(s.brand || 'MAHMOUD ACADEMY') + '</title>' +
    '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
    '<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@500;700;800&family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap" rel="stylesheet">' +
    '<link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png">' +
    '<link rel="icon" type="image/png" sizes="192x192" href="/assets/icon-192.png">' +
    '<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">' +
    '<link rel="manifest" href="/manifest.webmanifest">' +
    '<meta name="theme-color" content="' + esc(navy) + '">' +
    '<meta name="description" content="' + esc(shareDesc) + '">' +
    '<meta property="og:type" content="website">' +
    '<meta property="og:site_name" content="' + esc(s.brand || 'MAHMOUD ACADEMY') + '">' +
    '<meta property="og:title" content="' + esc(shareTitle) + '">' +
    '<meta property="og:description" content="' + esc(shareDesc) + '">' +
    '<meta property="og:image" content="' + esc(shareImg) + '">' +
    '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' +
    '<meta property="og:url" content="' + esc(base) + '">' +
    '<meta name="twitter:card" content="summary_large_image">' +
    '<meta name="twitter:image" content="' + esc(shareImg) + '">' +
    '<meta name="twitter:title" content="' + esc(shareTitle) + '">' +
    '<meta name="twitter:description" content="' + esc(shareDesc) + '">' +
    '<link rel="stylesheet" href="/style.css?v=' + CSS_VERSION + '">' +
    '<script>try{var t=localStorage.getItem("ma-theme");if(t==="light")document.documentElement.setAttribute("data-theme","light");}catch(e){}</script>' +
    '<style>:root{--navy:' + esc(navy) + ';--gold:' + esc(gold) + '}</style>' +
    '</head><body>' +
    '<header class="hdr"><div class="in">' +
    '<a class="brand" href="/">' + logo + '<span>' + esc(s.brand || 'MAHMOUD ACADEMY') + '<small>' + esc(s.brand_sub || '') + '</small></span></a>' +
    '<nav class="top' + (navItems.length === 1 ? ' one' : '') + '">' + nav + '</nav><div class="hdr-actions">' + logout + supButton + '<button class="theme-btn" id="themeBtn" type="button" aria-label="تبديل الوضع الليلي والنهاري" title="تبديل الوضع"><svg class="i-sun" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="4.1"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg><svg class="i-moon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M20.5 14.6A8.6 8.6 0 1 1 9.4 3.5a6.9 6.9 0 0 0 11.1 11.1z"/></svg></button></div>' +
    '</div></header>' +
    '<main class="wrap">' + flashFrom(opts.query) + (opts.body || '') + '</main>' +
    '<footer>' +
    '<img src="' + logoSrc + '" alt="" width="56" height="56">' +
    '<div>' + esc(s.brand || 'MAHMOUD ACADEMY') + ' · ' + esc(s.brand_sub || '') + '</div>' +
    '<div dir="ltr">' + esc(s.phone || '') + '</div>' +
    '<div class="foot-support"><b>دعم فني على مدار الساعة</b><div class="foot-links">' +
    (footWa ? '<a class="wa" href="' + footWa + '" target="_blank" rel="noopener">واتساب</a>' : '') +
    (footTel ? '<a href="tel:' + footTel + '">اتصال</a>' : '') +
    '<a href="' + esc(s.youtube_url || 'https://www.youtube.com/@Mahmoudhamdypro') + '" target="_blank" rel="noopener">يوتيوب</a></div></div>' +
    '<div class="small" style="margin-top:10px"><a href="/parent/login">بوابة ولي الأمر</a></div>' +
    '</footer>' +
    '<script>(function(){var els=document.querySelectorAll(".rv");if(!els.length)return;if(!("IntersectionObserver" in window)){for(var i=0;i<els.length;i++)els[i].classList.add("in");return;}var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target);}})},{rootMargin:"0px 0px -6% 0px",threshold:.06});for(var j=0;j<els.length;j++){var sib=els[j].parentNode?els[j].parentNode.querySelectorAll(".rv"):[];var idx=Array.prototype.indexOf.call(sib,els[j]);els[j].style.transitionDelay=Math.min(idx,3)*70+"ms";io.observe(els[j]);}})();</script>' +
    '<script>(function(){var a=document.querySelector("nav.top a.on");if(a&&a.scrollIntoView)try{a.scrollIntoView({block:"nearest",inline:"center"})}catch(e){}})();</script>' +
    '<script>(function(){var b=document.getElementById("themeBtn");if(!b)return;b.onclick=function(){var r=document.documentElement;var light=r.getAttribute("data-theme")==="light";if(light){r.removeAttribute("data-theme");try{localStorage.setItem("ma-theme","dark")}catch(e){}}else{r.setAttribute("data-theme","light");try{localStorage.setItem("ma-theme","light")}catch(e){}}};})();</script>' +
    widgetHtml +
    '<script>(function(){var b=document.getElementById("supBtn"),w=document.getElementById("supWrap"),x=document.getElementById("supX");if(!b||!w)return;function set(o){w.classList.toggle("on",o);b.setAttribute("aria-expanded",o?"true":"false");document.documentElement.style.overflow=o?"hidden":"";}b.onclick=function(){set(!w.classList.contains("on"));};if(x)x.onclick=function(){set(false);};w.addEventListener("click",function(e){if(e.target===w)set(false);});document.addEventListener("keydown",function(e){if(e.key==="Escape")set(false);});})();</script>' +
    '</body></html>';
  if (user && user.role === 'owner' && s.admin_path) return html.split('"/admin').join('"/' + s.admin_path);
  return html;
}

function field(label, name, opts) {
  const o = opts || {};
  const id = 'f_' + name;
  let input;
  if (o.type === 'textarea') {
    input = '<textarea id="' + id + '" name="' + esc(name) + '" rows="' + (o.rows || 4) + '">' + esc(o.value || '') + '</textarea>';
  } else if (o.type === 'select') {
    input =
      '<select id="' + id + '" name="' + esc(name) + '">' +
      (o.options || [])
        .map(function (opt) {
          const v = Array.isArray(opt) ? opt[0] : opt;
          const t = Array.isArray(opt) ? opt[1] : opt;
          const sel = String(o.value) === String(v) ? ' selected' : '';
          return '<option value="' + esc(v) + '"' + sel + '>' + esc(t) + '</option>';
        })
        .join('') +
      '</select>';
  } else {
    input =
      '<input id="' + id + '" name="' + esc(name) + '" type="' + esc(o.type || 'text') + '"' +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.value != null ? ' value="' + esc(o.value) + '"' : '') +
      (o.dir ? ' dir="' + esc(o.dir) + '"' : '') +
      (o.required ? ' required' : '') +
      (o.step ? ' step="' + esc(o.step) + '"' : '') +
      (o.min != null ? ' min="' + esc(o.min) + '"' : '') +
      '>';
  }
  return '<div><label class="f" for="' + id + '">' + esc(label) + '</label>' + input + (o.hint ? '<div class="small muted" style="margin-top:4px">' + esc(o.hint) + '</div>' : '') + '</div>';
}

function pill(text, kind) {
  return '<span class="pill ' + (kind || 'no') + '">' + esc(text) + '</span>';
}

module.exports = { esc, GRADES, SUPPORT_TOPICS, ar, fmtDate, fmtDay, money, layout, field, pill, navFor, CSS_VERSION };
