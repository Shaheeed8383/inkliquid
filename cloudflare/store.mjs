import {createHmac} from 'node:crypto';
function db(){const d=globalThis.SL_ENV?.DB;if(!d)throw new Error('Cloudflare D1 binding DB unavailable');return d}
export function getStore({name}) {
 const q=(sql,...vals)=>db().prepare(sql).bind(name,...vals);
 async function getWithMetadata(key){
   const row=await q('SELECT value,etag FROM records WHERE bucket=? AND id=?',key).first();
   return row?{data:JSON.parse(row.value),etag:row.etag}:null;
 }
 return {
  getWithMetadata,
  async findShadowAccessKey(hash){
   if(name!=='shadow')return null;
   const row=await db().prepare("SELECT id FROM records WHERE bucket='shadow' AND json_extract(value, '$.accessKey')=? LIMIT 1").bind(hash).first();
   return row?.id??null;
  },
  async get(key){return (await getWithMetadata(key))?.data??null},
  async setJSON(key,value,{onlyIfMatch,onlyIfNew}={}){
   const etag=createHmac('sha256',String(Date.now()+Math.random())).update(JSON.stringify(value)).digest('hex');
   let stmt;
   if(onlyIfMatch) stmt=q('UPDATE records SET value=?2,etag=?3 WHERE bucket=?1 AND id=?4 AND etag=?5',JSON.stringify(value),etag,key,onlyIfMatch);
   else if(onlyIfNew) stmt=q('INSERT OR IGNORE INTO records(bucket,id,value,etag) VALUES(?,?,?,?)',key,JSON.stringify(value),etag);
   else stmt=q('INSERT INTO records(bucket,id,value,etag) VALUES(?,?,?,?) ON CONFLICT(bucket,id) DO UPDATE SET value=excluded.value,etag=excluded.etag',key,JSON.stringify(value),etag);
   const {meta}=await stmt.run();return{modified:meta.changes===1,etag};
  },
  delete(key){return q('DELETE FROM records WHERE bucket=? AND id=?',key).run()},
  // Everything in one bucket, 200 rows to a query. Looking rows up one by one runs into the database's limit for a single request.
  async all(){
   const out=new Map();let cursor='';
   for(;;){const {results=[]}=await q('SELECT id,value FROM records WHERE bucket=? AND id>? ORDER BY id LIMIT 200',cursor).all();for(const r of results)out.set(r.id,JSON.parse(r.value));if(results.length<200)return out;cursor=results.at(-1).id}
  },
  async *list(){
   let cursor='';
   for(;;){const {results=[]}=await q('SELECT id AS key FROM records WHERE bucket=? AND id>? ORDER BY id LIMIT 500',cursor).all();yield{blobs:results};if(results.length<500)return;cursor=results.at(-1).key}
  }
 };
}
