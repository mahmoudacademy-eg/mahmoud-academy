const { neon } = require('@neondatabase/serverless');
const fs=require('fs');
const sql = neon(fs.readFileSync('/tmp/dbtest.txt','utf8').trim());
(async()=>{
 const r = await sql`select p.id,p.name,p.price,p.days,p.tier, count(pl.lesson_id)::int n
   from packages p left join package_lessons pl on pl.package_id=p.id group by p.id order by p.price`;
 console.log(JSON.stringify(r,null,1));
 const u = await sql`select u.id,u.title,count(l.id)::int n from units u left join lessons l on l.unit_id=u.id group by u.id order by u.sort`;
 console.log(JSON.stringify(u));
})().catch(e=>console.error('FAIL',e.message));
