const { neon } = require('@neondatabase/serverless');
const fs=require('fs');
const sql = neon(fs.readFileSync('/tmp/dbtest.txt','utf8').trim());
(async()=>{
 for(const t of ['units','lessons','questions','products','packages','package_lessons']){
   const r = await sql`select column_name, data_type, is_nullable from information_schema.columns where table_name=${t} order by ordinal_position`;
   console.log('==',t, r.map(x=>x.column_name+(x.is_nullable==='NO'?'*':'')).join(', '));
 }
 const l = await sql`select * from lessons limit 1`; console.log('LESSON ROW', JSON.stringify(l[0]));
 const u = await sql`select * from units limit 1`; console.log('UNIT ROW', JSON.stringify(u[0]));
 const q = await sql`select * from questions limit 1`; console.log('Q ROW', JSON.stringify(q[0]));
 const p = await sql`select * from products limit 1`; console.log('PROD ROW', JSON.stringify(p[0]));
 const pk = await sql`select * from packages limit 1`; console.log('PKG ROW', JSON.stringify(pk[0]));
})().catch(e=>console.error('FAIL',e.message));
