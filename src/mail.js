const nodemailer = require('nodemailer');

let transport = null;

function enabled() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransport() {
  if (!enabled()) return null;
  if (!transport) {
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });
  }
  return transport;
}

async function send(to, subject, text, html) {
  const t = getTransport();
  if (!t) return { sent: false, reason: 'not-configured' };
  try {
    const info = await t.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
    return { sent: true, id: info && info.messageId };
  } catch (e) {
    console.error('MAIL FAILED', e && e.message);
    return { sent: false, reason: 'error' };
  }
}

function resetEmail(name, link, siteName) {
  const text =
    'أهلاً ' + (name || '') + '،\n\n' +
    'وصلنا طلب لاستعادة كلمة السر على ' + siteName + '.\n' +
    'افتح الرابط ده عشان تحط كلمة سر جديدة (الرابط صالح لمدة ساعة):\n' + link + '\n\n' +
    'لو مش انت اللي طلبت، اتجاهل الرسالة وكلمة سرك هتفضل زي ما هي.';
  const html =
    '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;line-height:1.8;color:#0F1F4A">' +
    '<p>أهلاً ' + escapeHtml(name || '') + '،</p>' +
    '<p>وصلنا طلب لاستعادة كلمة السر على <b>' + escapeHtml(siteName) + '</b>.</p>' +
    '<p><a href="' + link + '" style="display:inline-block;background:#E9C46A;color:#0F1F4A;padding:11px 20px;border-radius:10px;text-decoration:none;font-weight:bold">حط كلمة سر جديدة</a></p>' +
    '<p style="font-size:14px;color:#555">الرابط صالح لمدة ساعة. لو مش انت اللي طلبت، اتجاهل الرسالة.</p>' +
    '</div>';
  return { text, html };
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

module.exports = { enabled, send, resetEmail };
