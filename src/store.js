const db = require('./db');
const ui = require('./ui');
const lib = require('./lib');

const { esc, fmtDate, money, layout, field, pill } = ui;
const clean = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 500);

const KIND = { digital: 'منتج رقمي', printed: 'نسخة مطبوعة' };
const STATUS = {
  pending: ['منتظر الدفع', 'warn'],
  approved: ['مدفوع', 'ok'],
  delivered: ['تم التسليم', 'ok'],
  rejected: ['مرفوض', 'bad'],
};

function ar(n) {
  return ui.ar(n);
}
function price(n) {
  const v = Number(n || 0);
  return ar(v % 1 === 0 ? String(v) : v.toFixed(2));
}
function statusPill(st) {
  const x = STATUS[st] || [st, 'no'];
  return pill(x[0], x[1]);
}
function clip(v, n) {
  const t = String(v == null ? '' : v).trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  const sp = cut.lastIndexOf(' ');
  return (sp > n * 0.6 ? cut.slice(0, sp) : cut).trim() + '…';
}

function payBlock(s) {
  const parts = [];
  if (s.instapay) parts.push('إنستاباي: <b dir="ltr">' + esc(s.instapay) + '</b>');
  if (s.vodafone_cash) parts.push('فودافون كاش: <b dir="ltr">' + esc(s.vodafone_cash) + '</b>');
  if (s.payment_notes) parts.push(esc(s.payment_notes));
  return parts.length
    ? parts.join('<br>')
    : '<span class="muted">المستر هيبعتلك بيانات الدفع على واتساب بعد ما يوصله الطلب.</span>';
}

function coverImg(p, cls) {
  if (!p.cover_file_id) return '';
  return '<img class="' + (cls || 'cover') + '" src="/file/' + esc(p.cover_file_id) + '" alt="' + esc(p.title) + '" loading="lazy">';
}

function stockPill(p) {
  if (p.stock == null) return '';
  return Number(p.stock) > 0 ? pill('متاح ' + ar(p.stock), 'ok') : pill('خلص', 'bad');
}

async function childrenOf(user) {
  return db.all(
    "select id, name, grade from users where role = 'student' and parent_phone = $1 order by id",
    [user.phone]
  );
}

async function canSee(user, order) {
  if (!user) return false;
  if (user.role === 'owner') return true;
  if (order.buyer_id === user.id) return true;
  if (user.role === 'parent') {
    const child = await db.one("select id from users where id = $1 and role = 'student' and parent_phone = $2", [
      order.student_id,
      user.phone,
    ]);
    return !!child;
  }
  if (user.role === 'student' && order.student_id === user.id) return true;
  return false;
}

/* ------------------------------ storefront ------------------------------ */

async function storePage(req, res, next) {
  try {
    const s = await db.getSettings();
    const products = await db.all('select * from products where active = true order by sort, id');
    const cards = products
      .map(function (p) {
        const soldOut = p.stock != null && Number(p.stock) <= 0;
        return `<article class="prod rv">
          ${coverImg(p)}
          <div class="prod-body">
            <div class="prod-top"><h3>${esc(p.title)}</h3><div class="price"><b>${price(p.price)}</b><span>جنيه</span></div></div>
            <div class="inline small muted"><span class="pill no">${esc(KIND[p.kind] || '')}</span>${stockPill(p)}</div>
            <p class="small muted">${esc(clip(p.description, 110))}</p>
            <a class="btn block${soldOut ? ' ghost' : ''}" href="/store/${p.id}">${soldOut ? 'شوف التفاصيل' : 'اطلب'}</a>
          </div>
        </article>`;
      })
      .join('');

    const guest = !req.user;
    const body = `
<div class="card">
  <p class="eyebrow2">المتجر</p>
  <h1>مذكرات وملازم</h1>
  <p class="muted">مطويات ومراجعات وملازم جاهزة للتحميل، ونسخ مطبوعة بتتسلّم في الحصة.</p>
  ${guest ? '<p class="small muted">سجّل دخولك الأول عشان تقدر تطلب.</p><div class="navbtns"><a class="btn sm" href="/login">دخول الطالب</a><a class="btn ghost sm" href="/parent/login">دخول ولي الأمر</a></div>' : '<div class="navbtns"><a class="btn ghost sm" href="/store/orders">طلباتي</a>' + (req.user.role === 'owner' ? '<a class="btn ghost sm" href="/admin/products">إدارة المنتجات</a><a class="btn ghost sm" href="/admin/orders">طلبات المتجر</a>' : '') + '</div>'}
</div>
<div class="prod-grid">${cards || '<div class="card"><p class="muted">مفيش منتجات لسه.' + (req.user && req.user.role === 'owner' ? ' ضيف أول منتج من لوحة التحكم.' : ' المستر هيضيفها قريب.') + '</p>' + (req.user && req.user.role === 'owner' ? '<div class="navbtns"><a class="btn sm" href="/admin/products">إدارة المنتجات</a></div>' : '') + '</div>'}</div>`;
    res.send(layout({ title: 'المتجر', user: req.user, active: '/store', body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function productPage(req, res, next) {
  try {
    const s = await db.getSettings();
    const id = Number(req.params.id);
    const p = await db.one('select * from products where id = $1 and active = true', [id]);
    if (!p) return res.status(404).send(layout({ title: 'مش موجود', user: req.user, body: '<div class="card">المنتج مش موجود.</div>', s }));
    const user = req.user;
    const soldOut = p.stock != null && Number(p.stock) <= 0;
    const canOrder = user && (user.role === 'student' || user.role === 'parent');

    let form = '';
    if (!user) {
      form = `<div class="card"><p class="muted">سجّل دخولك عشان تطلب.</p>
        <div class="navbtns"><a class="btn sm" href="/login">دخول الطالب</a><a class="btn ghost sm" href="/parent/login">دخول ولي الأمر</a></div></div>`;
    } else if (!canOrder) {
      form = '<div class="card"><p class="muted">الطلب متاح للطلبة وأولياء الأمور.</p></div>';
    } else if (soldOut) {
      form = '<div class="card"><p class="muted">المنتج خلص من المخزن. كلّم المستر لو عايزه.</p></div>';
    } else {
      let childField = '';
      if (user.role === 'parent') {
        const kids = await childrenOf(user);
        if (!kids.length) {
          form = '<div class="card"><p class="muted">مفيش طالب مسجل برقمك. اتأكد إن ابنك كتب رقمك وقت التسجيل.</p></div>';
        } else {
          childField = field('الطلب لاسم', 'student_id', {
            type: 'select',
            options: kids.map((k) => [k.id, k.name + (k.grade ? ' · ' + k.grade : '')]),
          });
        }
      }
      if (!form) {
        const qtyField =
          p.kind === 'printed'
            ? field('الكمية', 'qty', { type: 'number', value: 1, min: 1, max: p.stock == null ? 20 : Number(p.stock) })
            : '';
        form = `<form method="post" action="/store/${p.id}/order" class="card stack">
          <h2 style="margin-top:0">اطلب</h2>
          ${childField}
          ${qtyField}
          ${field('ملاحظة (اختياري)', 'note', { type: 'textarea', rows: 2, placeholder: 'مثال: عايزها مطبوعة ملونة' })}
          <div class="kv"><span>السعر</span><span>${price(p.price) + ' جنيه'}</span></div>
          <button class="btn block" type="submit">تأكيد الطلب</button>
          <p class="small muted">بعد الطلب هتشوف بيانات الدفع (إنستاباي / فودافون كاش)، والمستر بيفعّل الطلب بعد ما يتأكد من التحويل.</p>
        </form>`;
      }
    }

    const body = `
<div class="navbtns" style="margin:0 0 8px"><a class="btn ghost sm" href="/store">كل المنتجات</a></div>
<div class="prod-detail">
  <div class="card" style="padding:0;overflow:hidden">
    ${coverImg(p, 'cover-wide')}
    <div style="padding:14px">
      <h1 style="margin-top:0">${esc(p.title)}</h1>
      <div class="inline" style="margin-bottom:8px"><span class="pill no">${esc(KIND[p.kind] || '')}</span>${stockPill(p)}</div>
      <p class="muted">${esc(p.description)}</p>
      <div class="price" style="margin-top:8px"><b>${price(p.price)}</b><span>جنيه</span></div>
      ${p.kind === 'digital' ? '<p class="small muted">الملف بيتفتح في حسابك بعد تأكيد الدفع.</p>' : '<p class="small muted">النسخة المطبوعة بتتسلّم في الحصة بعد تأكيد الدفع.</p>'}
    </div>
  </div>
  <div>${form}</div>
</div>`;
    res.send(layout({ title: p.title, user, active: '/store', body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function placeOrder(req, res, next) {
  try {
    const user = req.user;
    const id = Number(req.params.id);
    const p = await db.one('select * from products where id = $1 and active = true', [id]);
    if (!p) return res.redirect('/store?err=' + encodeURIComponent('المنتج مش موجود'));
    if (!user || (user.role !== 'student' && user.role !== 'parent')) {
      return res.redirect('/login?err=' + encodeURIComponent('سجّل الدخول الأول'));
    }

    let studentId = user.role === 'student' ? user.id : null;
    if (user.role === 'parent') {
      const child = await db.one("select id from users where id = $1 and role = 'student' and parent_phone = $2", [
        Number(req.body.student_id),
        user.phone,
      ]);
      if (!child) return res.redirect('/store/' + p.id + '?err=' + encodeURIComponent('اختار الطالب'));
      studentId = child.id;
    }

    let qty = 1;
    if (p.kind === 'printed') {
      qty = Math.max(1, Math.min(20, Number(req.body.qty) || 1));
      if (p.stock != null) {
        if (Number(p.stock) <= 0) return res.redirect('/store/' + p.id + '?err=' + encodeURIComponent('المنتج خلص'));
        qty = Math.min(qty, Number(p.stock));
      }
    }
    const unit = Number(p.price);
    const total = unit * qty;
    const row = await db.one(
      `insert into orders (product_id, buyer_id, student_id, buyer_role, qty, unit_price, total, note)
       values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
      [p.id, user.id, studentId, user.role, qty, unit, total, clean(req.body.note, 300)]
    );
    res.redirect('/store/order/' + row.id + '?ok=' + encodeURIComponent('تم إرسال الطلب. اتبع بيانات الدفع تحت'));
  } catch (e) {
    next(e);
  }
}

async function orderPage(req, res, next) {
  try {
    const s = await db.getSettings();
    const id = Number(req.params.id);
    const o = await db.one(
      `select o.*, p.title, p.kind, p.description, p.cover_file_id, p.file_id,
              st.name as student_name, st.grade, b.name as buyer_name
         from orders o
         join products p on p.id = o.product_id
         left join users st on st.id = o.student_id
         left join users b on b.id = o.buyer_id
        where o.id = $1`,
      [id]
    );
    if (!o) return res.status(404).send(layout({ title: 'مش موجود', user: req.user, body: '<div class="card">الطلب مش موجود.</div>', s }));
    if (!(await canSee(req.user, o))) {
      return res.status(403).send(layout({ title: 'مش مسموح', user: req.user, body: '<div class="card">الطلب ده مش بتاعك.</div>', s }));
    }

    const unlocked = o.kind === 'digital' && (o.status === 'approved' || o.status === 'delivered') && o.file_id;
    let action = '';
    if (o.status === 'pending') {
      action = `<div class="card"><h2 style="margin-top:0">إزاي تدفع</h2><p>${payBlock(s)}</p>
        <p class="small muted">حوّل ${price(o.total) + ' جنيه'} وابعت صورة التحويل للمستر على واتساب مع رقم الطلب #${esc(o.id)}.</p></div>`;
    } else if (unlocked) {
      action = `<div class="card"><h2 style="margin-top:0">الملف جاهز</h2>
        <p class="muted">الطلب اتدفع والملف مفتوح في حسابك.</p>
        <a class="btn block" href="/store/download/${o.id}">تحميل الملف</a></div>`;
    } else if (o.status === 'approved' && o.kind === 'printed') {
      action = `<div class="card"><p class="muted">تم تأكيد الدفع. المستر هيسلّمك النسخة المطبوعة في الحصة.</p></div>`;
    } else if (o.status === 'delivered') {
      action = `<div class="card"><p class="muted">الطلب اتسلّم. شكراً لك.</p></div>`;
    } else if (o.status === 'rejected') {
      action = `<div class="card"><p class="muted">الطلب مرفوض. كلّم المستر لو في مشكلة في الدفع.</p></div>`;
    }

    const body = `
<div class="navbtns" style="margin:0 0 8px"><a class="btn ghost sm" href="/store">المتجر</a><a class="btn ghost sm" href="/store/orders">طلباتي</a></div>
<div class="card">
  <div class="inline" style="justify-content:space-between">
    <h1 style="margin:0">طلب #${esc(o.id)}</h1>
    ${statusPill(o.status)}
  </div>
  <div class="kv"><span>المنتج</span><span>${esc(o.title)}</span></div>
  <div class="kv"><span>النوع</span><span>${esc(KIND[o.kind] || '')}</span></div>
  <div class="kv"><span>الكمية</span><span>${ar(o.qty)}</span></div>
  <div class="kv"><span>الإجمالي</span><span>${price(o.total) + ' جنيه'}</span></div>
  <div class="kv"><span>الطالب</span><span>${esc(o.student_name || '')}${o.grade ? ' · ' + esc(o.grade) : ''}</span></div>
  <div class="kv"><span>التاريخ</span><span>${esc(fmtDate(o.created_at))}</span></div>
  ${o.note ? '<div class="kv"><span>ملاحظتك</span><span>' + esc(o.note) + '</span></div>' : ''}
</div>
${action}`;
    res.send(layout({ title: 'طلب #' + o.id, user: req.user, active: '/store', body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function myOrders(req, res, next) {
  try {
    const s = await db.getSettings();
    const user = req.user;
    if (!user) return res.redirect('/login');
    let where = 'o.buyer_id = $1';
    const args = [user.id];
    if (user.role === 'student') {
      where = '(o.buyer_id = $1 or o.student_id = $1)';
    } else if (user.role === 'parent') {
      where = '(o.buyer_id = $1 or o.student_id in (select id from users where role = \'student\' and parent_phone = $2))';
      args.push(user.phone);
    }
    const rows = await db.all(
      `select o.*, p.title, p.kind, st.name as student_name
         from orders o join products p on p.id = o.product_id
         left join users st on st.id = o.student_id
        where ${where}
        order by o.id desc limit 100`,
      args
    );
    const list = rows
      .map(function (o) {
        const unlocked = o.kind === 'digital' && (o.status === 'approved' || o.status === 'delivered');
        return `<li>
          <div style="flex:1">
            <b>${esc(o.title)}</b> <span class="small muted">#${esc(o.id)}</span>
            <div class="small muted">${esc(KIND[o.kind] || '')} · ${ar(o.qty)} × ${price(o.unit_price) + ' جنيه'} = ${price(o.total) + ' جنيه'}${o.student_name ? ' · ' + esc(o.student_name) : ''} · ${esc(fmtDate(o.created_at))}</div>
          </div>
          <div style="text-align:left">${statusPill(o.status)}
            <div style="margin-top:6px"><a class="btn sm ghost" href="/store/order/${o.id}">تفاصيل</a></div>
            ${unlocked ? '<div style="margin-top:6px"><a class="btn sm" href="/store/download/' + o.id + '">تحميل</a></div>' : ''}
          </div>
        </li>`;
      })
      .join('');
    const body = `
<div class="navbtns" style="margin:0 0 8px"><a class="btn ghost sm" href="/store">المتجر</a></div>
<div class="card"><h1 style="margin-top:0">طلباتي</h1><ul class="list-plain">${list || '<li class="muted">مفيش طلبات لسه.</li>'}</ul></div>`;
    res.send(layout({ title: 'طلباتي', user, active: '/store', body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function download(req, res, next) {
  try {
    const id = Number(req.params.id);
    const o = await db.one(
      `select o.*, p.kind, p.file_id, p.title from orders o join products p on p.id = o.product_id where o.id = $1`,
      [id]
    );
    if (!o) return res.status(404).send('Not found');
    if (!(await canSee(req.user, o))) return res.status(403).send('مش مسموح');
    if (o.kind !== 'digital') return res.status(403).send('المنتج ده مش رقمي');
    if (o.status !== 'approved' && o.status !== 'delivered') return res.status(403).send('الملف بيتفتح بعد تأكيد الدفع');
    if (!o.file_id) return res.status(404).send('الملف مش مرفوع');
    const f = await db.one('select * from files where id = $1', [o.file_id]);
    if (!f) return res.status(404).send('الملف مش موجود');
    let buf = Buffer.from(f.data_b64, 'base64');
    // every downloaded PDF carries the buyer's name and phone on each page
    if (/pdf/i.test(String(f.mime || '')) && req.user) {
      try {
        buf = await require('./watermark').watermark(buf, req.user.name || '', req.user.phone || '');
      } catch (e) {
        console.error('watermark failed', e && e.message);
      }
    }
    res.setHeader('Content-Type', f.mime || 'application/octet-stream');
    res.setHeader('Content-Length', buf.length);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', 'attachment; filename="' + encodeURIComponent(f.name || 'file') + '"');
    res.end(buf);
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ owner: products ------------------------------ */

async function saveFile(file, isPublic) {
  if (!file || !file.buffer) return null;
  const row = await db.one(
    'insert into files (name, mime, size, data_b64, is_public) values ($1,$2,$3,$4,$5) returning id',
    [file.originalname || 'file', file.mimetype || 'application/octet-stream', file.size || file.buffer.length, file.buffer.toString('base64'), !!isPublic]
  );
  return row.id;
}

function productForm(p) {
  const v = p || {};
  return `<form method="post" action="${v.id ? '/admin/products/' + v.id : '/admin/products'}" enctype="multipart/form-data" class="stack">
    ${field('اسم المنتج', 'title', { required: true, value: v.title || '', placeholder: 'مطوية مراجعة الوحدة الأولى' })}
    ${field('الوصف', 'description', { type: 'textarea', rows: 3, value: v.description || '' })}
    <div class="row2">
      ${field('السعر (جنيه)', 'price', { type: 'number', min: 0, value: v.price != null ? v.price : 0 })}
      ${field('النوع', 'kind', { type: 'select', options: [['digital', 'منتج رقمي (ملف)'], ['printed', 'نسخة مطبوعة']], value: v.kind || 'digital' })}
      ${field('الصف', 'grade', { type: 'select', options: [['', 'كل الصفوف']].concat(require('./ui').GRADES), value: v.grade || '', hint: 'لو اخترت صف، المنتج بيظهر في «مذكراتي» عند طلبة الصف ده بس.' })}
    </div>
    <div class="row2">
      ${field('المخزون (للمطبوع، سيبه فاضي = مفتوح)', 'stock', { type: 'number', min: 0, value: v.stock != null ? v.stock : '' })}
      ${field('ظاهر في المتجر', 'active', { type: 'select', options: [['1', 'نعم'], ['0', 'لا (مخفي)']], value: v.active === false ? '0' : '1' })}
    </div>
    <label class="f">صورة الغلاف${v.cover_file_id ? ' (موجودة، ارفع صورة جديدة لو عايز تغيّرها)' : ''}</label>
    <input type="file" name="cover" accept="image/*">
    <label class="f">ملف المنتج الرقمي${v.file_id ? ' (مرفوع)' : ''} — PDF أو أي ملف</label>
    <input type="file" name="file">
    <button class="btn block" type="submit">${v.id ? 'حفظ التعديلات' : 'إضافة المنتج'}</button>
  </form>`;
}

async function productsPage(req, res, next) {
  try {
    const s = await db.getSettings();
    const list = await db.all(`
      select p.*, (select count(*) from orders o where o.product_id = p.id) as orders_count
        from products p order by p.sort, p.id`);
    const rows = list
      .map(function (p) {
        return `<li>
          <div style="flex:1">
            <b>${esc(p.title)}</b> ${p.active ? '' : pill('مخفي', 'no')}
            <div class="small muted">${esc(KIND[p.kind] || '')} · ${price(p.price) + ' جنيه'}${p.stock != null ? ' · المخزون ' + ar(p.stock) : ''} · ${ar(p.orders_count)} طلب</div>
          </div>
          <div style="text-align:left"><a class="btn sm ghost" href="/admin/products/${p.id}">تعديل</a></div>
        </li>`;
      })
      .join('');
    const body = `
<h1>المنتجات</h1>
<p class="muted">المنتجات اللي بتظهر في المتجر للطلبة وأولياء الأمور.</p>
<div class="card"><ul class="list-plain">${rows || '<li class="muted">مفيش منتجات لسه.</li>'}</ul></div>
<div class="card"><h2 style="margin-top:0">منتج جديد</h2>${productForm(null)}</div>`;
    res.send(layout({ title: 'المنتجات', user: req.user, active: '/admin', body: require('./phase2').tabs('/admin/products') + body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function productEdit(req, res, next) {
  try {
    const s = await db.getSettings();
    const p = await db.one('select * from products where id = $1', [Number(req.params.id)]);
    if (!p) return res.redirect('/admin/products?err=' + encodeURIComponent('المنتج مش موجود'));
    const body = `
<div class="navbtns" style="margin:0 0 8px"><a class="btn ghost sm" href="/admin/products">كل المنتجات</a></div>
<div class="card"><h1 style="margin-top:0">تعديل ${esc(p.title)}</h1>${productForm(p)}</div>
<div class="card"><h2 style="margin-top:0">حذف</h2>
  <p class="small muted">الحذف بيشيل المنتج من المتجر. الطلبات القديمة بتفضل في سجلك.</p>
  <form method="post" action="/admin/products/${p.id}/delete"><button class="btn danger" type="submit">حذف المنتج</button></form>
</div>`;
    res.send(layout({ title: 'تعديل منتج', user: req.user, active: '/admin', body: require('./phase2').tabs('/admin/products') + body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

function readProductBody(req) {
  return {
    title: clean(req.body.title, 160),
    description: clean(req.body.description, 2000),
    price: Math.max(0, Math.round(Number(req.body.price) || 0)),
    kind: req.body.kind === 'printed' ? 'printed' : 'digital',
    grade: clean(req.body.grade, 60),
    stock: String(req.body.stock || '').trim() === '' ? null : Math.max(0, Math.round(Number(req.body.stock) || 0)),
    active: req.body.active === '0' ? false : true,
  };
}

async function productCreate(req, res, next) {
  try {
    const d = readProductBody(req);
    if (!d.title) return res.redirect('/admin/products?err=' + encodeURIComponent('اكتب اسم المنتج'));
    const files = req.files || {};
    const cover = files.cover && files.cover[0] ? await saveFile(files.cover[0], true) : null;
    const file = files.file && files.file[0] ? await saveFile(files.file[0], false) : null;
    const row = await db.one(
      `insert into products (title, description, price, kind, stock, active, cover_file_id, file_id, grade)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
      [d.title, d.description, d.price, d.kind, d.stock, d.active, cover, file, d.grade]
    );
    res.redirect('/admin/products/' + row.id + '?ok=' + encodeURIComponent('تم إضافة المنتج'));
  } catch (e) {
    next(e);
  }
}

async function productUpdate(req, res, next) {
  try {
    const id = Number(req.params.id);
    const p = await db.one('select * from products where id = $1', [id]);
    if (!p) return res.redirect('/admin/products?err=' + encodeURIComponent('المنتج مش موجود'));
    const d = readProductBody(req);
    if (!d.title) return res.redirect('/admin/products/' + id + '?err=' + encodeURIComponent('اكتب اسم المنتج'));
    const files = req.files || {};
    const cover = files.cover && files.cover[0] ? await saveFile(files.cover[0], true) : p.cover_file_id;
    const file = files.file && files.file[0] ? await saveFile(files.file[0], false) : p.file_id;
    await db.all(
      `update products set title=$2, description=$3, price=$4, kind=$5, stock=$6, active=$7, cover_file_id=$8, file_id=$9, grade=$10 where id=$1`,
      [id, d.title, d.description, d.price, d.kind, d.stock, d.active, cover, file, d.grade]
    );
    res.redirect('/admin/products/' + id + '?ok=' + encodeURIComponent('تم حفظ التعديلات'));
  } catch (e) {
    next(e);
  }
}

async function productDelete(req, res, next) {
  try {
    const id = Number(req.params.id);
    await db.all('delete from products where id = $1', [id]);
    res.redirect('/admin/products?ok=' + encodeURIComponent('تم حذف المنتج'));
  } catch (e) {
    next(e);
  }
}

/* ------------------------------ owner: orders ------------------------------ */

async function ordersPage(req, res, next) {
  try {
    const s = await db.getSettings();
    const rows = await db.all(`
      select o.*, p.title, p.kind, st.name as student_name, st.grade, st.phone as student_phone,
             b.name as buyer_name, b.phone as buyer_phone, b.role as buyer_role
        from orders o
        join products p on p.id = o.product_id
        left join users st on st.id = o.student_id
        left join users b on b.id = o.buyer_id
       order by case when o.status = 'pending' then 0 when o.status = 'approved' then 1 else 2 end, o.id desc
       limit 200`);
    const totals = await db.one(`
      select
        count(*) filter (where status = 'pending') as pending,
        count(*) filter (where status in ('approved','delivered')) as paid,
        count(*) filter (where status = 'delivered') as delivered,
        coalesce(sum(total) filter (where status in ('approved','delivered')), 0) as revenue,
        coalesce(sum(total), 0) as all_total
      from orders`);
    const list = rows
      .map(function (o) {
        const acts = [];
        if (o.status === 'pending') {
          acts.push('<form method="post" action="/admin/orders/' + o.id + '/approve" style="display:inline"><button class="btn sm" type="submit">تأكيد الدفع</button></form>');
          acts.push('<form method="post" action="/admin/orders/' + o.id + '/reject" style="display:inline"><button class="btn danger sm" type="submit">رفض</button></form>');
        } else if (o.status === 'approved' && o.kind === 'printed') {
          acts.push('<form method="post" action="/admin/orders/' + o.id + '/deliver" style="display:inline"><button class="btn sm" type="submit">تم التسليم</button></form>');
        }
        return `<li>
          <div style="flex:1">
            <b>#${esc(o.id)} ${esc(o.title)}</b> ${statusPill(o.status)}
            <div class="small muted">${esc(KIND[o.kind] || '')} · ${ar(o.qty)} × ${price(o.unit_price) + ' جنيه'} = <b>${price(o.total) + ' جنيه'}</b></div>
            <div class="small muted">الطالب: ${esc(o.student_name || '')}${o.grade ? ' · ' + esc(o.grade) : ''}${o.student_phone ? ' · ' + esc(o.student_phone) : ''}</div>
            <div class="small muted">الطالب اللي طلب: ${esc(o.buyer_name || '')} (${esc(o.buyer_role || '')}) ${o.buyer_phone ? '· ' + esc(o.buyer_phone) : ''} · ${esc(fmtDate(o.created_at))}</div>
            ${o.note ? '<div class="small muted">ملاحظة: ' + esc(o.note) + '</div>' : ''}
          </div>
          <div style="text-align:left">${acts.join(' ')}</div>
        </li>`;
      })
      .join('');
    const body = `
<h1>طلبات المتجر</h1>
<div class="stats" style="margin:10px 0">
  <div class="stat"><b>${ar(totals.pending)}</b><span>منتظر الدفع</span></div>
  <div class="stat"><b>${ar(totals.paid)}</b><span>مدفوع</span></div>
  <div class="stat"><b>${ar(totals.delivered)}</b><span>اتسلّم</span></div>
  <div class="stat"><b>${price(totals.revenue) + ' جنيه'}</b><span>إجمالي المدفوع</span></div>
</div>
<p class="small muted">إجمالي كل الطلبات: ${price(totals.all_total) + ' جنيه'}. المنتج الرقمي بيتفتح في حساب الطالب أول ما تأكد الدفع، والمطبوع بيتعلّم اتسلّم لما تسلّمه.</p>
<div class="card"><ul class="list-plain">${list || '<li class="muted">مفيش طلبات لسه.</li>'}</ul></div>`;
    res.send(layout({ title: 'طلبات المتجر', user: req.user, active: '/admin', body: require('./phase2').tabs('/admin/orders') + body, s, query: req.query }));
  } catch (e) {
    next(e);
  }
}

async function orderAction(req, res, next) {
  try {
    const id = Number(req.params.id);
    const action = req.params.action;
    const o = await db.one('select o.*, p.kind from orders o join products p on p.id = o.product_id where o.id = $1', [id]);
    if (!o) return res.redirect('/admin/orders?err=' + encodeURIComponent('الطلب مش موجود'));
    if (action === 'approve') {
      if (o.status === 'pending') {
        await db.all("update orders set status = 'approved', decided_at = now() where id = $1", [id]);
        if (o.kind === 'printed') {
          await db.all('update products set stock = greatest(coalesce(stock,0) - $2, 0) where id = $1 and stock is not null', [o.product_id, o.qty]);
        }
      }
      res.redirect('/admin/orders?ok=' + encodeURIComponent('تم تأكيد الطلب #' + id));
    } else if (action === 'reject') {
      await db.all("update orders set status = 'rejected', decided_at = now() where id = $1", [id]);
      res.redirect('/admin/orders?ok=' + encodeURIComponent('تم رفض الطلب #' + id));
    } else if (action === 'deliver') {
      await db.all("update orders set status = 'delivered', delivered_at = now() where id = $1", [id]);
      res.redirect('/admin/orders?ok=' + encodeURIComponent('تم تعليم الطلب #' + id + ' كمُسلَّم'));
    } else {
      res.redirect('/admin/orders');
    }
  } catch (e) {
    next(e);
  }
}

module.exports = {
  storePage,
  productPage,
  placeOrder,
  orderPage,
  myOrders,
  download,
  productsPage,
  productEdit,
  productCreate,
  productUpdate,
  productDelete,
  ordersPage,
  orderAction,
  price,
};
