const crypto = require('crypto');
const db = require('./db');

function randomCode(len) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < (len || 8); i++) out += A[crypto.randomInt(A.length)];
  return out;
}

function codeWithDashes() {
  const c = randomCode(8);
  return 'MA-' + c.slice(0, 4) + '-' + c.slice(4);
}

function token() {
  return crypto.randomBytes(24).toString('base64url');
}

function numericCode() {
  return String(crypto.randomInt(100000, 1000000));
}

async function grantPackage(studentId, packageId) {
  const pkg = await db.one('select * from packages where id = $1', [packageId]);
  if (!pkg) return 0;
  const lessons = await db.all('select lesson_id from package_lessons where package_id = $1', [packageId]);
  for (const l of lessons) {
    await db.all(
      `insert into access (student_id, lesson_id, source, expires_at) values ($1,$2,'package', now() + ($3 || ' days')::interval)`,
      [studentId, l.lesson_id, String(pkg.days)]
    );
  }
  return lessons.length;
}

const ATT_LABEL = { present: 'حاضر', absent: 'غايب', late: 'متأخر', excused: 'بعذر' };
const ATT_PILL = { present: 'ok', absent: 'bad', late: 'warn', excused: 'no' };

module.exports = { randomCode, codeWithDashes, token, numericCode, grantPackage, ATT_LABEL, ATT_PILL };
