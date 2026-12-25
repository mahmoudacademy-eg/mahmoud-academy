const express = require('express');
const multer = require('multer');
const db = require('./db');
const auth = require('./auth');
const pages = require('./pages');
const admin = require('./admin');
const p2 = require('./phase2');
const css = require('./style');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } });

app.use(express.urlencoded({ extended: true, limit: '2mb' }));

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

/* public */
app.get('/', pages.home);
app.get('/signup', pages.signupForm);
app.post('/signup', pages.signup);
app.get('/login', pages.loginForm);
app.post('/login', pages.login);
app.get('/logout', pages.logout);

/* owner */
app.get('/owner/setup', pages.setupForm);
app.post('/owner/setup', pages.setup);
app.get('/owner/login', pages.ownerLoginForm);
app.post('/owner/login', pages.ownerLogin);

/* student */
app.get('/app', auth.requireRole('student'), pages.studentHome);
app.get('/app/redeem', auth.requireRole('student'), pages.redeemForm);
app.post('/app/redeem', auth.requireRole('student'), pages.redeem);
app.get('/app/lesson/:id', auth.requireRole('student'), pages.lessonPage);
app.post('/app/lesson/:id/quiz', auth.requireRole('student'), pages.quizSubmit);

/* parent */
app.get('/parent/login', pages.parentLoginForm);
app.post('/parent/login', pages.parentLogin);
app.get('/parent/claim', pages.parentClaimForm);
app.post('/parent/claim', pages.parentClaim);
app.get('/parent', auth.requireRole('parent'), pages.parentHome);
app.get('/parent/report/:id', p2.reportPage);
app.post('/parent/request', auth.requireRole('parent'), p2.parentRequest);

/* password recovery */
app.get('/forgot', p2.forgotForm);
app.post('/forgot', p2.forgotSubmit);
app.get('/reset/:token', p2.resetForm);
app.post('/reset/:token', p2.resetSubmit);
app.get('/reset-code', p2.resetCodeForm);
app.post('/reset-code', p2.resetCodeSubmit);

/* admin */
const owner = auth.requireRole('owner');
app.get('/admin', owner, admin.dashboard);
app.get('/admin/units', owner, admin.unitsPage);
app.post('/admin/units', owner, admin.unitCreate);
app.post('/admin/units/:id', owner, admin.unitUpdate);
app.post('/admin/units/:id/delete', owner, admin.unitDelete);
app.get('/admin/lessons', owner, admin.lessonsPage);
app.get('/admin/lessons/new', owner, admin.lessonForm);
app.post('/admin/lessons', owner, upload.single('pdf'), admin.lessonCreate);
app.get('/admin/lessons/:id', owner, admin.lessonForm);
app.post('/admin/lessons/:id', owner, upload.single('pdf'), admin.lessonUpdate);
app.post('/admin/lessons/:id/delete', owner, admin.lessonDelete);
app.get('/admin/packages', owner, admin.packagesPage);
app.post('/admin/packages', owner, admin.packageCreate);
app.post('/admin/packages/:id', owner, admin.packageUpdate);
app.post('/admin/packages/:id/delete', owner, admin.packageDelete);
app.get('/admin/codes', owner, admin.codesPage);
app.post('/admin/codes', owner, admin.codeCreate);
app.post('/admin/codes/:id/revoke', owner, admin.codeRevoke);
app.get('/admin/students', owner, admin.studentsPage);
app.get('/admin/students/:id', owner, admin.studentDetail);
app.post('/admin/students/:id/toggle', owner, admin.studentToggle);
app.post('/admin/students/:id/grant', owner, admin.studentGrant);
app.post('/admin/students/:id/unlock', owner, admin.studentUnlock);
app.post('/admin/students/:id/evaluation', owner, p2.saveEvaluation);
app.post('/admin/students/:id/certificate', owner, p2.addCertificate);
app.post('/admin/students/:id/email', owner, p2.saveStudentEmail);
app.post('/admin/students/:id/reset', owner, p2.makeReset);

/* attendance, homework, package requests */
app.get('/admin/attendance', owner, p2.attendancePage);
app.post('/admin/attendance', owner, p2.attendanceSave);
app.get('/admin/homework', owner, p2.homeworkPage);
app.post('/admin/homework', owner, p2.homeworkCreate);
app.get('/admin/homework/:id', owner, p2.homeworkDetail);
app.post('/admin/homework/:id', owner, p2.homeworkGradeSave);
app.get('/admin/requests', owner, p2.requestsPage);
app.post('/admin/requests/:id/:action', owner, p2.requestDecide);
app.get('/admin/settings', owner, admin.settingsPage);app.post(
  '/admin/settings',
  owner,
  upload.fields([{ name: 'logo', maxCount: 1 }, { name: 'hero', maxCount: 1 }, { name: 'qr', maxCount: 1 }]),
  admin.settingsSave
);

/* files */
app.get('/file/:id', pages.fileRoute);

/* 404 */
app.use(function (req, res) {
  res.status(404).send(
    '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<body style="font-family:system-ui;background:#0a1634;color:#f4f1e6;padding:40px;text-align:center">' +
      '<h2>الصفحة مش موجودة</h2><p><a style="color:#E9C46A" href="/">ارجع للرئيسية</a></p></body></html>'
  );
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
