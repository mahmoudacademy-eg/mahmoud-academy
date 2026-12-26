const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const db = require('./db');
const auth = require('./auth');
const pages = require('./pages');
const admin = require('./admin');
const p2 = require('./phase2');
const p3 = require('./phase3');
const store = require('./store');
const exams = require('./exams');
const lib = require('./lib');
const css = require('./style');
const assets = require('./assets');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } });

app.use(express.urlencoded({ extended: true, limit: '2mb' }));

/* Fresh HTML, content-hashed asset URLs. A changed image always gets a new URL,
   and the page itself is revalidated instead of served from a stale cache. */
app.use(function (req, res, next) {
  res.setHeader('Cache-Control', 'no-store');
  const send = res.send.bind(res);
  const end = res.end.bind(res);
  function fix(text) {
    if (typeof text !== 'string' || text.indexOf('/assets/') === -1) return text;
    const ct = String(res.getHeader('Content-Type') || '');
    if (ct && !/text\/html|text\/css|application\/json|application\/manifest/.test(ct)) return text;
    return assets.rewrite(text);
  }
  res.send = function (body) { return send(fix(body)); };
  res.end = function (chunk, enc, cb) {
    if (typeof chunk === 'function') return end(chunk);
    if (typeof chunk === 'string') chunk = fix(chunk);
    else if (Buffer.isBuffer(chunk)) {
      const ct = String(res.getHeader('Content-Type') || '');
      if (/text\/html|text\/css/.test(ct)) chunk = Buffer.from(assets.rewrite(chunk.toString('utf8')), 'utf8');
    }
    return end(chunk, enc, cb);
  };
  next();
});

app.use(async function (req, res, next) {
  try {
    await db.init();
    next();
  } catch (e) {
    next(e);
  }
});

app.use(auth.attachUser(db));

app.get('/style.css', function (req, res) {
  res.setHeader('Content-Type', 'text/css; charset=utf-8');
  res.setHeader('Cache-Control', req.query.v ? 'public, max-age=31536000, immutable' : 'public, max-age=60');
  res.end(css);
});

app.get('/healthz', function (req, res) {
  res.json({ ok: true });
});

/* ------------------------------ admin router (hidden) ------------------------------ */

const adminRouter = express.Router();
let basePath = '';
adminRouter.use(function (req, res, next) {
  const send = res.send.bind(res);
  const redirect = res.redirect.bind(res);
  res.send = function (body) {
    if (typeof body === 'string' && basePath) body = body.split('"/admin').join('"' + basePath);
    return send(body);
  };
  res.redirect = function (url) {
    if (typeof url === 'string' && url.indexOf('/admin') === 0 && basePath) url = basePath + url.slice(6);
    return redirect(url);
  };
  next();
});

function notFound(res) {
  res.status(404).send(
    '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<body style="font-family:system-ui;background:#0a1634;color:#f4f1e6;padding:40px;text-align:center">' +
      '<h2>الصفحة مش موجودة</h2><p><a style="color:#E9C46A" href="/">ارجع للرئيسية</a></p></body></html>'
  );
}

const ownerOnly = function (req, res, next) {
  if (!req.user) return notFound(res);
  if (req.user.role !== 'owner') return notFound(res);
  next();
};

adminRouter.get('/setup', pages.setupForm);
adminRouter.post('/setup', pages.setup);
adminRouter.get('/login', pages.ownerLoginForm);
adminRouter.post('/login', pages.ownerLogin);
adminRouter.get('/passcode', pages.passcodeForm);
adminRouter.post('/passcode', pages.passcodeCheck);

adminRouter.get('/', function (req, res, next) {
  if (!req.user || req.user.role !== 'owner') return res.redirect('/admin/login');
  return admin.dashboard(req, res, next);
});
adminRouter.get('/units', ownerOnly, admin.unitsPage);
adminRouter.post('/units', ownerOnly, admin.unitCreate);
adminRouter.post('/units/:id', ownerOnly, admin.unitUpdate);
adminRouter.post('/units/:id/delete', ownerOnly, admin.unitDelete);
adminRouter.get('/lessons', ownerOnly, admin.lessonsPage);
adminRouter.get('/lessons/new', ownerOnly, admin.lessonForm);
adminRouter.post('/lessons', ownerOnly, upload.single('pdf'), admin.lessonCreate);
adminRouter.get('/lessons/:id', ownerOnly, admin.lessonForm);
adminRouter.post('/lessons/:id', ownerOnly, upload.single('pdf'), admin.lessonUpdate);
adminRouter.post('/lessons/:id/delete', ownerOnly, admin.lessonDelete);
adminRouter.get('/exams', ownerOnly, exams.adminList);
adminRouter.post('/exams', ownerOnly, exams.examCreate);
adminRouter.get('/exams/:id', ownerOnly, exams.examBuilder);
adminRouter.post('/exams/:id', ownerOnly, exams.examSave);
adminRouter.post('/exams/:id/delete', ownerOnly, exams.examDelete);
adminRouter.post('/exams/:id/questions', ownerOnly, exams.questionSave);
adminRouter.post('/exams/:id/questions/:qid', ownerOnly, exams.questionSave);
adminRouter.post('/exams/:id/questions/:qid/delete', ownerOnly, exams.questionDelete);
adminRouter.get('/exams/:id/results', ownerOnly, exams.examResults);
adminRouter.get('/exams/:id/attempts/:aid', ownerOnly, exams.attemptPage);
adminRouter.post('/exams/:id/attempts/:aid', ownerOnly, exams.attemptSave);
adminRouter.get('/packages', ownerOnly, admin.packagesPage);
adminRouter.post('/packages', ownerOnly, admin.packageCreate);
adminRouter.post('/packages/:id', ownerOnly, admin.packageUpdate);
adminRouter.post('/packages/:id/delete', ownerOnly, admin.packageDelete);
adminRouter.get('/codes', ownerOnly, admin.codesPage);
adminRouter.post('/codes', ownerOnly, admin.codeCreate);
adminRouter.post('/codes/:id/revoke', ownerOnly, admin.codeRevoke);
adminRouter.get('/students', ownerOnly, admin.studentsPage);
adminRouter.get('/students/:id', ownerOnly, admin.studentDetail);
adminRouter.post('/students/:id/toggle', ownerOnly, admin.studentToggle);
adminRouter.post('/students/:id/grant', ownerOnly, admin.studentGrant);
adminRouter.post('/students/:id/unlock', ownerOnly, admin.studentUnlock);
adminRouter.post('/students/:id/evaluation', ownerOnly, p2.saveEvaluation);
adminRouter.post('/students/:id/certificate', ownerOnly, p2.addCertificate);
adminRouter.post('/students/:id/email', ownerOnly, p2.saveStudentEmail);
adminRouter.post('/students/:id/reset', ownerOnly, p2.makeReset);
adminRouter.get('/attendance', ownerOnly, function (req, res, next) {
  p3.adminAttendancePage(req, res, next, async function (req2, res2, opts) {
    const s = await db.getSettings();
    res2.send(layoutAdmin(req2, opts, s));
  });
});
adminRouter.post('/attendance', ownerOnly, function (req, res, next) {
  p3.saveManual(req, res, next, basePath);
});
adminRouter.post('/attendance/:id/delete', ownerOnly, function (req, res, next) {
  p3.deleteRow(req, res, next, basePath);
});
adminRouter.get('/homework', ownerOnly, p2.homeworkPage);
adminRouter.post('/homework', ownerOnly, p2.homeworkCreate);
adminRouter.get('/homework/:id', ownerOnly, p2.homeworkDetail);
adminRouter.post('/homework/:id', ownerOnly, p2.homeworkGradeSave);
adminRouter.get('/requests', ownerOnly, p2.requestsPage);
adminRouter.post('/requests/:id/:action', ownerOnly, p2.requestDecide);
adminRouter.get('/products', ownerOnly, store.productsPage);
adminRouter.post('/products', ownerOnly, upload.fields([{ name: 'cover', maxCount: 1 }, { name: 'file', maxCount: 1 }]), store.productCreate);
adminRouter.get('/products/:id', ownerOnly, store.productEdit);
adminRouter.post('/products/:id', ownerOnly, upload.fields([{ name: 'cover', maxCount: 1 }, { name: 'file', maxCount: 1 }]), store.productUpdate);
adminRouter.post('/products/:id/delete', ownerOnly, store.productDelete);
adminRouter.get('/orders', ownerOnly, store.ordersPage);
adminRouter.post('/orders/:id/:action', ownerOnly, store.orderAction);
adminRouter.get('/settings', ownerOnly, admin.settingsPage);
adminRouter.post(
  '/settings',
  ownerOnly,
  upload.fields([{ name: 'logo', maxCount: 1 }, { name: 'poster', maxCount: 1 }, { name: 'hero', maxCount: 1 }, { name: 'hero2', maxCount: 1 }, { name: 'hero3', maxCount: 1 }, { name: 'qr', maxCount: 1 }, { name: 'band1', maxCount: 1 }, { name: 'band2', maxCount: 1 }, { name: 'band3', maxCount: 1 }, { name: 'band4', maxCount: 1 }, { name: 'band5', maxCount: 1 }]),
  admin.settingsSave
);

function layoutAdmin(req, opts, s) {
  const ui = require('./ui');
  const body = p2.tabs(opts.active) + opts.body;
  return ui.layout({ title: opts.title, user: req.user, active: '/admin', body, s, query: req.query });
}

async function adminPath() {
  const s = await db.getSettings();
  let p = (s.admin_path || '').trim();
  if (!p) {
    p = 'p-' + lib.randomCode(12).toLowerCase();
    await db.setSettings({ admin_path: p });
    db.clearSettingsCache && db.clearSettingsCache();
  }
  return p;
}

app.use(async function (req, res, next) {
  try {
    const p = await adminPath();
    const prefix = '/' + p;
    basePath = prefix;
    if (req.path === prefix) {
      req.url = '/';
      return adminRouter(req, res, next);
    }
    if (req.path.indexOf(prefix + '/') === 0) {
      const rest = req.url.slice(prefix.length);
      req.url = rest.charAt(0) === '/' ? rest : '/' + rest;
      return adminRouter(req, res, next);
    }
    next();
  } catch (e) {
    next(e);
  }
});

/* ------------------------------ public ------------------------------ */

app.get('/', pages.home);
app.get('/signup', pages.signupForm);
app.post('/signup', pages.signup);
app.get('/login', pages.loginForm);
app.post('/login', pages.login);
app.get('/logout', pages.logout);

app.get('/app', auth.requireRole('student'), pages.studentHome);
app.get('/app/booklets', auth.requireRole('student'), pages.bookletsPage);
app.get('/app/booklet/:id', auth.requireRole('student'), pages.bookletFile);
app.post('/app/tour/dismiss', auth.requireRole('student'), pages.tourDismiss);
app.post('/support', auth.requireLogin(), pages.supportSubmit);
app.get('/app/redeem', auth.requireRole('student'), pages.redeemForm);
app.post('/app/redeem', auth.requireRole('student'), pages.redeem);
app.get('/app/lesson/:id', auth.requireRole('student'), pages.lessonPage);
app.post('/app/lesson/:id/quiz', auth.requireRole('student'), pages.quizSubmit);
app.get('/app/exams', auth.requireRole('student'), exams.studentExams);
app.get('/app/exam/:id', auth.requireRole('student'), exams.examPage);
app.post('/app/exam/:id', auth.requireRole('student'), exams.examSubmit);
app.get('/app/exam/:id/result', auth.requireRole('student'), exams.examResult);

app.get('/parent/login', pages.parentLoginForm);
app.post('/parent/login', pages.parentLogin);
app.get('/parent/claim', pages.parentClaimForm);
app.post('/parent/claim', pages.parentClaim);
app.get('/parent', auth.requireRole('parent'), pages.parentHome);
app.get('/parent/report/:id', p2.reportPage);
app.post('/parent/request', auth.requireRole('parent'), p2.parentRequest);

app.get('/forgot', p2.forgotForm);
app.post('/forgot', p2.forgotSubmit);
app.get('/reset/:token', p2.resetForm);
app.post('/reset/:token', p2.resetSubmit);
app.get('/reset-code', p2.resetCodeForm);
app.post('/reset-code', p2.resetCodeSubmit);

app.get('/store', store.storePage);
app.get('/store/orders', auth.requireLogin(), store.myOrders);
app.get('/store/order/:id', auth.requireLogin(), store.orderPage);
app.get('/store/download/:id', auth.requireLogin(), store.download);
app.get('/store/:id', store.productPage);
app.post('/store/:id/order', auth.requireLogin(), store.placeOrder);
app.get('/file/:id', pages.fileRoute);
/* brand assets: poster, social image, icons */
const ASSETS = path.join(__dirname, '..', 'assets');
const ASSET_MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
app.get('/assets/:name', function (req, res) {
  const name = String(req.params.name || '').replace(/[^a-zA-Z0-9._-]/g, '');
  if (!name) return res.status(404).end();
  const file = path.join(ASSETS, name);
  const mime = ASSET_MIME[path.extname(name).toLowerCase()] || 'application/octet-stream';
  // sendFile gives Range/Accept-Ranges support, which video and PDF playback need.
  const cache = req.query && req.query.v ? 'public, max-age=31536000, immutable' : 'public, max-age=300, must-revalidate';
  res.sendFile(file, { headers: { 'Content-Type': mime, 'Cache-Control': cache } }, function (err) {
    if (err && !res.headersSent) res.status(404).type('text/plain').send('Not found');
  });
});
app.get('/favicon.ico', function (req, res) { res.redirect(301, '/assets/favicon-32.png'); });
app.get('/manifest.webmanifest', function (req, res) {
  res.type('application/manifest+json');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(JSON.stringify({
    name: 'MAHMOUD ACADEMY',
    short_name: 'MAHMOUD',
    description: 'منصة المايسترو محمود حمدي للتاريخ والجغرافيا والدراسات الاجتماعية',
    start_url: '/',
    display: 'standalone',
    background_color: '#0F1F4A',
    theme_color: '#0F1F4A',
    icons: [
      { src: '/assets/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png' }
    ]
  }));
});


/* 404 */
app.use(function (req, res) {
  notFound(res);
});

/* errors */
app.use(function (err, req, res, next) {
  console.error('ERROR', err && err.message);
  const msg = err && err.code === 'LIMIT_FILE_SIZE' ? 'الملف أكبر من ٤ ميجا' : 'حصل خطأ. جرّب تاني';
  res.status(500).send(
    '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<body style="font-family:system-ui;background:#0a1634;color:#f4f1e6;padding:40px;text-align:center">' +
      '<h2>' + msg + '</h2><p><a style="color:#E9C46A" href="/">الرئيسية</a></p></body></html>'
  );
});

module.exports = app;
