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
  `alter table packages add column if not exists tier text not null default 'silver'`,
  `alter table packages add column if not exists includes_booklets boolean not null default false`,
  `alter table packages add column if not exists grade text not null default ''`,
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
  `create table if not exists support_requests (
    id serial primary key,
    user_id int references users(id) on delete set null,
    role text not null default 'student',
    name text not null default '',
    phone text not null default '',
    topic text not null default '',
    note text not null default '',
    created_at timestamptz not null default now()
  )`,
  `alter table users add column if not exists tour_dismissed boolean not null default false`,
  `create table if not exists password_resets (
    id serial primary key,
    user_id int not null references users(id) on delete cascade,
    token text not null unique,
    code text,
    expires_at timestamptz not null,
    used_at timestamptz,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists attendance (
    id serial primary key,
    student_id int not null references users(id) on delete cascade,
    session_date date not null,
    status text not null default 'present',
    note text not null default '',
    created_at timestamptz not null default now(),
    unique (student_id, session_date)
  )`,
  `create table if not exists homework (
    id serial primary key,
    lesson_id int references lessons(id) on delete set null,
    title text not null,
    details text not null default '',
    due_date date,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists homework_grades (
    id serial primary key,
    homework_id int not null references homework(id) on delete cascade,
    student_id int not null references users(id) on delete cascade,
    grade int,
    note text not null default '',
    graded_at timestamptz,
    unique (homework_id, student_id)
  )`,
  `create table if not exists evaluations (
    id serial primary key,
    student_id int not null references users(id) on delete cascade,
    body text not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists certificates (
    id serial primary key,
    student_id int not null references users(id) on delete cascade,
    kind text not null default 'certificate',
    title text not null,
    note text not null default '',
    awarded_on date not null default current_date,
    code text not null default '',
    created_at timestamptz not null default now()
  )`,
  `create table if not exists package_requests (
    id serial primary key,
    student_id int not null references users(id) on delete cascade,
    package_id int not null references packages(id) on delete cascade,
    parent_id int references users(id) on delete set null,
    status text not null default 'pending',
    note text not null default '',
    created_at timestamptz not null default now(),
    decided_at timestamptz
  )`,
  `create table if not exists products (
    id serial primary key,
    title text not null,
    description text not null default '',
    price int not null default 0,
    kind text not null default 'digital',
    cover_file_id int references files(id) on delete set null,
    file_id int references files(id) on delete set null,
    stock int,
    active boolean not null default true,
    sort int not null default 0,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists orders (
    id serial primary key,
    product_id int not null references products(id) on delete cascade,
    buyer_id int references users(id) on delete set null,
    student_id int references users(id) on delete set null,
    buyer_role text not null default 'student',
    qty int not null default 1,
    unit_price int not null default 0,
    total int not null default 0,
    status text not null default 'pending',
    note text not null default '',
    created_at timestamptz not null default now(),
    decided_at timestamptz,
    delivered_at timestamptz
  )`,
  `alter table products add column if not exists grade text not null default ''`,
  `create index if not exists orders_status_idx on orders (status)`,
  `create index if not exists orders_buyer_idx on orders (buyer_id, student_id)`,
  `alter table attendance add column if not exists lesson_id int references lessons(id) on delete set null`,
  `alter table attendance add column if not exists source text not null default 'manual'`,
  `alter table attendance add column if not exists seen_at timestamptz`,
  `alter table attendance add column if not exists last_seen timestamptz`,
  `alter table attendance drop constraint if exists attendance_student_id_session_date_key`,
  `create unique index if not exists attendance_auto_uq on attendance (student_id, session_date, lesson_id) where lesson_id is not null`,
  `create unique index if not exists attendance_manual_uq on attendance (student_id, session_date) where lesson_id is null`,
  `create index if not exists attendance_student_idx on attendance (student_id)`,
  `create index if not exists homework_grades_student_idx on homework_grades (student_id)`,
  `create index if not exists certificates_student_idx on certificates (student_id)`,
  `create index if not exists evaluations_student_idx on evaluations (student_id)`,
  `create index if not exists access_student_idx on access (student_id, lesson_id)`,
  `create index if not exists progress_student_idx on progress (student_id)`,
  `create index if not exists attempts_student_idx on attempts (student_id, lesson_id)`,
  `create index if not exists package_requests_status_idx on package_requests (status)`,
  /* Electronic exams. group_id is carried from the start so a private group exam
     later needs no migration; it stays null until groups exist. */
  `create table if not exists exams (
    id serial primary key,
    title text not null,
    description text not null default '',
    lesson_id int references lessons(id) on delete set null,
    group_id int,
    duration_minutes int not null default 30,
    pass_mark int not null default 50,
    total_marks int not null default 0,
    active boolean not null default true,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists exam_questions (
    id serial primary key,
    exam_id int not null references exams(id) on delete cascade,
    kind text not null default 'mcq',
    text text not null,
    options jsonb,
    correct int,
    marks int not null default 1,
    sort int not null default 0
  )`,
  `create table if not exists exam_attempts (
    id serial primary key,
    exam_id int not null references exams(id) on delete cascade,
    student_id int not null references users(id) on delete cascade,
    started_at timestamptz not null default now(),
    submitted_at timestamptz,
    auto_score int not null default 0,
    manual_score int,
    total_marks int not null default 0,
    graded_at timestamptz,
    graded_by int references users(id) on delete set null,
    unique (exam_id, student_id)
  )`,
  `create table if not exists exam_answers (
    id serial primary key,
    attempt_id int not null references exam_attempts(id) on delete cascade,
    question_id int not null references exam_questions(id) on delete cascade,
    answer text not null default '',
    picked int,
    awarded int,
    unique (attempt_id, question_id)
  )`,
  `alter table exams add column if not exists grades text[] not null default '{}'`,
  `create index if not exists exam_questions_exam_idx on exam_questions (exam_id, sort)`,
  `create index if not exists exam_attempts_exam_idx on exam_attempts (exam_id, submitted_at)`,
  `create index if not exists exams_group_idx on exams (group_id)`
];


// one-time: every active silver package gets a matching gold package at 400 EGP,
// the owner can rename, reprice, hide or delete it from the panel afterwards
async function seedGoldTier() {
  const done = await one("select value from settings where key = 'tiers_seeded'");
  if (done && done.value) return;
  const pkgs = await all("select * from packages where active = true order by id");
  for (const p of pkgs) {
    const goldName = 'باقة ذهبية — ' + p.name;
    const exists = await one('select id from packages where name = $1', [goldName]);
    if (exists) continue;
    const g = await one(
      `insert into packages (name, price, days, active, tier, includes_booklets, grade)
       values ($1,$2,$3,true,'gold',true,$4) returning id`,
      [goldName, 400, p.days, p.grade || '']
    );
    await all('insert into package_lessons (package_id, lesson_id) select $1, lesson_id from package_lessons where package_id = $2', [g.id, p.id]);
  }
  await client().query("insert into settings (key, value) values ('tiers_seeded','1') on conflict (key) do update set value = '1'");
}

let initPromise = null;
async function init() {
  if (!initPromise) {
    initPromise = (async () => {
      for (const stmt of SCHEMA) {
        await client().query(stmt);
      }
      await seedGoldTier();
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
  hero_title: 'المايسترو محمود حمدي',
  hero_sub: 'التاريخ والجغرافيا والدراسات الاجتماعية، وخبرة تتجاوز ١٦ عامًا في التعليم.',
  chips_items: 'شرح مميز\nبنك أسئلة شامل\nنظام تدريب جديد\nامتحانات وتدريبات\nأسئلة متوقعة',
  poster_file_id: '',
  hero_note: 'دروس مرتبة بالوحدات، ومطوية مراجعة PDF لكل درس، وامتحان قصير بتصحيح فوري ودرجة، وولي الأمر يتابع تقدم ابنه من بوابته.',
  about: 'أنا مستر محمود حمدي، مدرس التاريخ والدراسات الاجتماعية. بدرّس من أكتر من ١٦ سنة في المراحل الابتدائية والإعدادية والثانوية. المنصة دي بتجمع دروس التاريخ والدراسات الاجتماعية مرتبة بالوحدات: كل درس فيه ملخص، ومطوية مراجعة PDF جاهزة للطباعة، وامتحان قصير بتصحيح فوري ودرجة.',
  phone: '01124119198',
  whatsapp: '201124119198',
  color_navy: '#0F1F4A',
  color_gold: '#E9C46A',
  logo_file_id: '',
  hero_file_id: '',
  qr_file_id: '',
  instapay: '',
  vodafone_cash: '',
  payment_notes: '',
  youtube_url: 'https://www.youtube.com/@Mahmoudhamdypro',
  tour_video_url: '',
  reel_file_id: '',
  reel_poster_file_id: '',
  years_experience: '16',
  exams_count: '',
  why_items: '',
  faq_items: '',
  hero2_file_id: '',
  hero3_file_id: '',
  band1_file_id: '',
  band2_file_id: '',
  band3_file_id: '',
  band4_file_id: '',
  band5_file_id: '',
  admin_path: '',
  admin_passcode_hash: '',
};

let _cache = null;
let _cacheAt = 0;
function clearSettingsCache() {
  _cache = null;
  _cacheAt = 0;
}

const LEGACY = {
  hero_title: 'مستر محمود حمدي',
  hero_sub: 'مدرس التاريخ والدراسات الاجتماعية للمراحل الابتدائية والإعدادية والثانوية، بخبرة تدريس أكتر من ١٦ سنة.'
};

async function getSettings() {
  if (_cache && Date.now() - _cacheAt < 15000) return _cache;
  const rows = await all('select key, value from settings');
  const out = Object.assign({}, DEFAULTS);
  for (const r of rows) if (r.value !== null && r.value !== '') out[r.key] = r.value;
  // one-time upgrade of the wording that shipped before the brand poster arrived
  for (const k of Object.keys(LEGACY)) {
    if (out[k] === LEGACY[k] && DEFAULTS[k]) out[k] = DEFAULTS[k];
  }
  _cache = out;
  _cacheAt = Date.now();
  return out;
}

async function setSettings(obj) {
  clearSettingsCache();
  const entries = Object.entries(obj);
  for (const [k, v] of entries) {
    await client().query(
      'insert into settings (key, value) values ($1,$2) on conflict (key) do update set value = excluded.value',
      [k, String(v == null ? '' : v)]
    );
  }
}

module.exports = { all, one, val, init, getSettings, setSettings, clearSettingsCache, DEFAULTS };
