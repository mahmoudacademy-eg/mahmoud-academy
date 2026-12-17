const { neon } = require('@neondatabase/serverless');

let _client = null;
function client() {
  if (!_client) {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
    _client = neon(process.env.DATABASE_URL);
  }
  return _client;
}

async function all(text, params = []) {
  return await client().query(text, params);
}
async function one(text, params = []) {
  const rows = await all(text, params);
  return rows[0] || null;
}
async function val(text, params = []) {
  const row = await one(text, params);
  if (!row) return null;
  const k = Object.keys(row)[0];
  return row[k];
}

const SCHEMA = [
  `create table if not exists users (
    id serial primary key,
    role text not null,
    name text not null default '',
    email text,
    phone text,
    grade text,
    parent_phone text,
    password_hash text not null,
    active boolean not null default true,
    created_at timestamptz not null default now()
  )`,
  `create unique index if not exists users_email_key on users (lower(email)) where email is not null`,
  `create unique index if not exists users_phone_role_key on users (phone, role) where phone is not null`,
  `create table if not exists units (id serial primary key, title text not null, sort int not null default 0)`,
  `create table if not exists files (id serial primary key, name text, mime text, size int, data_b64 text not null, is_public boolean not null default false, created_at timestamptz not null default now())`,
  `create table if not exists lessons (
    id serial primary key,
    unit_id int not null references units(id) on delete cascade,
    title text not null,
    summary text not null default '',
    video_url text,
    file_id int,
    sort int not null default 0,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists questions (
    id serial primary key,
    lesson_id int not null references lessons(id) on delete cascade,
    text text not null,
    options jsonb not null,
    correct int not null default 0,
    explain text not null default '',
    sort int not null default 0
  )`,
  `create table if not exists packages (
    id serial primary key,
    name text not null,
    price int not null default 0,
    days int not null default 30,
    active boolean not null default true,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists package_lessons (
    package_id int not null references packages(id) on delete cascade,
    lesson_id int not null references lessons(id) on delete cascade,
    primary key (package_id, lesson_id)
  )`,
  `create table if not exists codes (
    id serial primary key,
    code text not null unique,
    lesson_id int not null references lessons(id) on delete cascade,
    single_watch boolean not null default false,
    max_uses int not null default 1,
    used_count int not null default 0,
    revoked boolean not null default false,
    note text,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists access (
    id serial primary key,
    student_id int not null references users(id) on delete cascade,
    lesson_id int not null references lessons(id) on delete cascade,
    source text not null,
    code_id int,
    remaining int,
    expires_at timestamptz,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists progress (
    id serial primary key,
    student_id int not null references users(id) on delete cascade,
    lesson_id int not null references lessons(id) on delete cascade,
    opened_at timestamptz,
    completed_at timestamptz,
    last_at timestamptz,
    unique (student_id, lesson_id)
  )`,
  `create table if not exists attempts (
    id serial primary key,
    student_id int not null references users(id) on delete cascade,
    lesson_id int not null references lessons(id) on delete cascade,
    score int not null,
    total int not null,
    answers jsonb,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists settings (key text primary key, value text not null default '')`,
];

let initPromise = null;
async function init() {
  if (!initPromise) {
    initPromise = (async () => {
      for (const stmt of SCHEMA) {
        await client().query(stmt);
      }
    })().catch((e) => {
      initPromise = null;
      throw e;
    });
  }
  return initPromise;
}

const DEFAULTS = {
  brand: 'MAHMOUD ACADEMY',
  brand_sub: 'مستر محمود حمدي',
  hero_title: 'مستر محمود حمدي',
  hero_sub: 'مدرس التاريخ والدراسات الاجتماعية للمراحل الابتدائية والإعدادية والثانوية، بخبرة تدريس أكتر من ١٦ سنة.',
  hero_note: 'دروس مرتبة بالوحدات، ومطوية مراجعة PDF لكل درس، وامتحان قصير بتصحيح فوري ودرجة، وولي الأمر يتابع تقدم ابنه من بوابته.',
  about: 'أنا مستر محمود حمدي، مدرس التاريخ والدراسات الاجتماعية. بدرّس من أكتر من ١٦ سنة في المراحل الابتدائية والإعدادية والثانوية. المنصة دي بتجمع دروس التاريخ والدراسات الاجتماعية مرتبة بالوحدات: كل درس فيه ملخص، ومطوية مراجعة PDF جاهزة للطباعة، وامتحان قصير بتصحيح فوري ودرجة.',
  phone: '01124119198',
  whatsapp: '201124119198',
  color_navy: '#0F1F4A',
  color_gold: '#E9C46A',
  logo_file_id: '',
  hero_file_id: '',
  qr_file_id: '',
};

async function getSettings() {
  const rows = await all('select key, value from settings');
  const out = Object.assign({}, DEFAULTS);
  for (const r of rows) if (r.value !== null && r.value !== '') out[r.key] = r.value;
  return out;
}

async function setSettings(obj) {
  const entries = Object.entries(obj);
  for (const [k, v] of entries) {
    await client().query(
      'insert into settings (key, value) values ($1,$2) on conflict (key) do update set value = excluded.value',
      [k, String(v == null ? '' : v)]
    );
  }
}

module.exports = { all, one, val, init, getSettings, setSettings, DEFAULTS };
