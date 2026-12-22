import {membership} from '../board/access.mjs';
const respond=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const encoder=new TextEncoder();
const random=n=>crypto.getRandomValues(new Uint8Array(n));
const encode=bytes=>btoa(String.fromCharCode(...bytes));
const decode=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
function base32(bytes){
 let bits=0,value=0,result='';
 for(const b of bytes){
  value=(value<<8)|b;bits+=8;
  while(bits>=5){bits-=5;result+='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[(value>>>bits)&31]}
 }
 return result
}
async function digest(value){
 return encode(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))))
}
async function vault(env,actor,secret){
 const key=await crypto.subtle.importKey('raw',decode(env.AREI_OTP_KEY),'AES-GCM',false,['encrypt','decrypt']);
 const writing=typeof secret!=='string',bytes=writing?null:decode(secret);
 const iv=writing?random(12):bytes.slice(0,12),params={name:'AES-GCM',iv,additionalData:encoder.encode(actor)};
 if(!writing)return new Uint8Array(await crypto.subtle.decrypt(params,key,bytes.slice(12)));
 return encode([...iv,...new Uint8Array(await crypto.subtle.encrypt(params,key,secret))])
}
export async function otpAt(bytes,step){
 const counter=new DataView(new ArrayBuffer(8));counter.setBigUint64(0,BigInt(step));
 const key=await crypto.subtle.importKey('raw',bytes,{name:'HMAC',hash:'SHA-1'},false,['sign']);
 const mac=new DataView(await crypto.subtle.sign('HMAC',key,counter));
 return String((mac.getUint32(mac.getUint8(19)&15)&0x7fffffff)%1000000).padStart(6,'0')
}
const equal=(a,b)=>{
 let diff=a.length^b.length;
 for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
 return diff===0
};
async function protect(req,env,actor,data,op){
 const now=Math.floor(Date.now()/1000),step=Math.floor(now/30);
 const sql=(q,...args)=>env.DB.prepare(q).bind(...args);
 const row=await sql('SELECT * FROM profile_otp WHERE actor=?',actor).first();
 if(op==='start'){
  if(row?.enabled)return respond({},409);
  if(!env.AREI_OTP_KEY)return respond({},503);
  const seed=random(20),recovery=base32(random(15));
  const created=await sql(`INSERT INTO profile_otp(actor,sealed,recovery,started)
   SELECT actor,?,?,? FROM arei_profiles WHERE actor=?
   ON CONFLICT(actor) DO UPDATE SET sealed=excluded.sealed,recovery=excluded.recovery,
   started=excluded.started,failures=0,retry_at=0 WHERE enabled IS NULL AND started<=? AND retry_at<=?
   RETURNING started`,await vault(env,actor,seed),await digest(recovery),now,actor,now-60,now).first();
  return created?respond({key:base32(seed),recovery}):respond({},429)
 }
 if(op==='save'&&!row?.enabled)return null;
 if(!row||((op==='confirm')===Boolean(row.enabled)))return respond({},409);
 if(!row.enabled&&now-row.started>=600)return respond({},410);
 if(row.retry_at>now)return respond({},429);
 const code=typeof data.code==='string'?data.code.trim().toUpperCase():'';
 if(op==='recover'?!/^[A-Z2-7]{24}$/.test(code):!/^\d{6}$/.test(code))return respond({},422);
 // Reserve one attempt before checking to cap concurrent guesses.
 const claim=await sql(`UPDATE profile_otp SET failures=CASE WHEN retry_at>0 THEN 1 ELSE failures+1 END,
  retry_at=CASE WHEN retry_at=0 AND failures>=4 THEN ? ELSE 0 END
  WHERE actor=? AND sealed=? AND retry_at<=? AND enabled IS ? RETURNING failures`,
  now+300,actor,row.sealed,now,row.enabled).first();
 if(!claim)return respond({},429);
 let accepted=-1;
 if(op==='recover'){
  if(!equal(row.recovery,await digest(code)))return respond({},422)
 }else{
  if(!env.AREI_OTP_KEY)return respond({},503);
  const seed=await vault(env,actor,row.sealed);
  for(const tick of [step-1,step,step+1]){
   if(equal(await otpAt(seed,tick),code)&&tick>row.last_step)accepted=tick
  }
  if(accepted<0)return respond({},422)
 }
 if(op==='disable'||op==='recover'){
  const gone=await sql('DELETE FROM profile_otp WHERE actor=? AND sealed=? AND enabled IS NOT NULL AND last_step=? RETURNING 1 AS ok',actor,row.sealed,row.last_step).first();
  return respond({},gone?200:409)
 }
 const ok=await sql(`UPDATE profile_otp SET enabled=coalesce(enabled,?),last_step=?,failures=0,retry_at=0
  WHERE actor=? AND sealed=? AND enabled IS ? AND last_step<? RETURNING last_step`,now,accepted,actor,row.sealed,row.enabled,accepted).first();
 if(!ok)return respond({},422);
 return op==='confirm'?respond({}):{sealed:row.sealed,step:accepted}
}
export async function account(req,env){
 const actor=req.headers.get('oai-authenticated-user-id');
 if(!actor)return respond({},401);
 const db=env.DB;
 if(req.method==='POST'){
  if(req.headers.get('x-arei-profile')!=='1'||(req.headers.has('sec-fetch-site')&&req.headers.get('sec-fetch-site')!=='same-origin'))return respond({},403);
  const raw=await req.text();
  if(raw.length>1024)return respond({},413);
  let data;
  try{data=JSON.parse(raw)}catch{return respond({},400)}
  const op=data?.op??'save';
  if(!['start','confirm','disable','recover','save'].includes(op))return respond({},400);
  if(op!=='save')return protect(req,env,actor,data,op);
  const nickname=typeof data?.nickname==='string'?data.nickname.trim():'';
  if(!/^[\p{L}\p{M}\p{N} .'-]{2,40}$/u.test(nickname)||!['Buy','Research','Sell'].includes(data?.interest))return respond({},400);
  const proof=await protect(req,env,actor,data,op);
  if(proof instanceof Response)return proof;
  const updated=await db.prepare(`INSERT INTO arei_profiles(actor,nickname,interest)
   SELECT ?,?,? WHERE NOT EXISTS(SELECT 1 FROM profile_otp WHERE actor=? AND enabled IS NOT NULL)
   OR EXISTS(SELECT 1 FROM profile_otp WHERE actor=? AND sealed=? AND enabled IS NOT NULL AND last_step=?)
   ON CONFLICT(actor) DO UPDATE SET nickname=excluded.nickname,interest=excluded.interest RETURNING actor`)
   .bind(actor,nickname,data.interest,actor,actor,proof?.sealed??'',proof?.step??-1).first();
  if(!updated)return respond({},409)
 }else if(req.method!=='GET')return respond({},405);
 const {role}=await membership(req,env);
 const profile=await db.prepare('SELECT nickname,interest FROM arei_profiles WHERE actor=?').bind(actor).first();
 const registrations=role==='Admin'?(await db.prepare('SELECT COUNT(*) AS n FROM arei_profiles').first()).n:undefined;
 const otp=await db.prepare('SELECT enabled FROM profile_otp WHERE actor=?').bind(actor).first();
 const email=req.headers.get('oai-authenticated-user-email')||'';
 const masked=/^[^@]+@[^@]+$/.test(email)?email.slice(0,1)+'•••@'+email.split('@')[1]:null;
 return respond({role,profile:profile||null,registrations,masked,otpReady:!!env.AREI_OTP_KEY,otpEnabled:!!otp?.enabled})
}
