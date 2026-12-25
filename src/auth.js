const crypto = require('crypto');

const COOKIE = 'ma_session';
const SECRET = process.env.SESSION_SECRET || 'dev-only-secret-change-me';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const dk = crypto.scryptSync(String(pw), salt, 64).toString('hex');
  return 'scrypt$' + salt + '$' + dk;
}

function verifyPassword(pw, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const salt = parts[1];
  const expected = Buffer.from(parts[2], 'hex');
  const actual = crypto.scryptSync(String(pw), salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(str) {
  return Buffer.from(String(str).replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

function signSession(payload) {
  const body = b64url(JSON.stringify(payload));
  const mac = b64url(crypto.createHmac('sha256', SECRET).update(body).digest());
  return body + '.' + mac;
}

function readSession(token) {
  if (!token || token.indexOf('.') < 0) return null;
  const [body, mac] = token.split('.');
  const expect = b64url(crypto.createHmac('sha256', SECRET).update(body).digest());
  if (mac.length !== expect.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expect))) return null;
  let payload;
  try {
    payload = JSON.parse(unb64url(body).toString('utf8'));
  } catch (e) {
    return null;
  }
  if (!payload || !payload.uid || !payload.exp || payload.exp < Date.now()) return null;
  return payload;
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  header.split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function setSessionCookie(res, user) {
  const token = signSession({ uid: user.id, role: user.role, exp: Date.now() + MAX_AGE * 1000 });
  const secure = process.env.VERCEL ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}${secure}`);
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function attachUser(db) {
  return async function (req, res, next) {
    try {
      req.user = null;
      const cookies = parseCookies(req);
      const payload = readSession(cookies[COOKIE]);
      if (payload) {
        const user = await db.one('select id, role, name, email, phone, grade, parent_phone, active, created_at from users where id = $1', [payload.uid]);
        if (user && user.role === payload.role) req.user = user;
      }
      res.locals.user = req.user;
      next();
    } catch (e) {
      next(e);
    }
  };
}

function requireRole(role) {
  return function (req, res, next) {
    if (!req.user) {
      const target = role === 'owner' ? '/owner/login' : role === 'parent' ? '/parent/login' : '/login';
      return res.redirect(target + '?err=' + encodeURIComponent('سجّل الدخول الأول'));
    }
    if (req.user.role !== role) {
      return res.status(403).send(
        '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
          '<body style="font-family:system-ui;background:#0a1634;color:#f4f1e6;padding:40px;text-align:center">' +
          '<h2>الصفحة دي مش لحسابك</h2><p><a style="color:#E9C46A" href="/">ارجع للرئيسية</a></p></body></html>'
      );
    }
    next();
  };
}

function requireLogin() {
  return function (req, res, next) {
    if (req.user) return next();
    const back = encodeURIComponent(req.originalUrl || '/store');
    res.redirect('/login?err=' + encodeURIComponent('سجّل الدخول الأول') + '&next=' + back);
  };
}

module.exports = { hashPassword, verifyPassword, signSession, readSession, parseCookies, setSessionCookie, clearSessionCookie, attachUser, requireRole, requireLogin, COOKIE };
