const { neon } = require('@neondatabase/serverless');
const fs=require('fs');
const sql = neon(fs.readFileSync('/tmp/dbtest.txt','utf8').trim());
(async()=>{
 const u = await sql`select id,title,sort from units order by sort`;
 console.log('UNITS', u.length, JSON.stringify(u.map(r=>r.title)));
 const l = await sql`select count(*)::int c from lessons`;
 console.log('lessons', l[0].c);
 const p = await sql`select id,name,price,days,tier from packages where active=true order by price`;
 console.log('PKGS', JSON.stringify(p));
 const pr = await sql`select id,title,price,kind from products where active=true order by sort limit 8`;
 console.log('PRODUCTS', JSON.stringify(pr));
 const lw = await sql`select id,unit_id,title from lessons order by sort limit 12`;
 console.log('LESSONS', JSON.stringify(lw.map(r=>r.title)));
 const s = await sql`select * from settings limit 1`;
 const k=Object.keys(s[0]||{});
 console.log('SETTINGS', k.filter(x=>/years|exams|phone|about|hero|poster|band|reel|why|faq|chips/i.test(x)).join(','));
 console.log('years_experience', s[0].years_experience, 'exams_count', s[0].exams_count);
})().catch(e=>{console.error('FAIL',e.message)});
