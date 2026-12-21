import {membership} from '../board/access.mjs';
const respond=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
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
  const nickname=typeof data?.nickname==='string'?data.nickname.trim():'';
  if(!/^[\p{L}\p{M}\p{N} .'-]{2,40}$/u.test(nickname)||!['Buy','Research','Sell'].includes(data?.interest))return respond({},400);
  await db.prepare('INSERT INTO arei_profiles(actor,nickname,interest) VALUES(?,?,?) ON CONFLICT(actor) DO UPDATE SET nickname=excluded.nickname,interest=excluded.interest').bind(actor,nickname,data.interest).run()
 }else if(req.method!=='GET')return respond({},405);
 const {role}=await membership(req,env);
 const profile=await db.prepare('SELECT nickname,interest FROM arei_profiles WHERE actor=?').bind(actor).first();
 const registrations=role==='Admin'?(await db.prepare('SELECT COUNT(*) AS n FROM arei_profiles').first()).n:undefined;
 return respond({role,profile:profile||null,registrations})
}
