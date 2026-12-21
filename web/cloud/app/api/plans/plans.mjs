const send=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const limits={price:[.01,1e6,.00001],down:[0,100,.01],rate:[0,50,.01],term:[1,40,1],rent:[0,1e7,1],expenses:[0,1e7,1],vacancy:[0,12,.5],fees:[0,1e5,.01],years:[1,40,1],growth:[-50,50,.1],selling:[0,100,.1]};
function validate(values){
 const clean={};
 for(const [key,[lo,hi,step]] of Object.entries(limits)){
  const n=values?.[key];
  if(!Number.isFinite(n)||n<lo||n>hi||Math.abs(n/step-Math.round(n/step))>.0001)return null;
  clean[key]=n;
 }
 return clean
}
const allowance=`COALESCE((SELECT CASE requested WHEN 'Advanced' THEN 5 WHEN 'Pro' THEN 20 END FROM plan_previews WHERE account=? AND state='Approved' AND expires>CURRENT_TIMESTAMP),1)`;
export async function plans(req,env){
 const actor=req.headers.get('oai-authenticated-user-id');
 if(!actor)return send({},401);
 const admin=!!env.AREI_REVIEWER&&req.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.AREI_REVIEWER.toLowerCase();
 const query=(q,...args)=>env.DB.prepare(q).bind(...args);
 try{
  if(req.method==='GET'){
   const request=await query("SELECT ticket,requested,CASE WHEN state='Approved' AND expires<=CURRENT_TIMESTAMP THEN 'Expired' ELSE state END AS state,expires FROM plan_previews WHERE account=?",actor).first();
   const cases=await query('SELECT id,label,inputs,saved FROM saved_cases WHERE account=? ORDER BY saved DESC',actor).all();
   const pending=admin?(await env.DB.prepare("SELECT ticket,requested,submitted FROM plan_previews WHERE state='Pending' ORDER BY submitted LIMIT 100").all()).results:[];
   const active=request?.state==='Approved'?request.requested:'Basic';
   return send({active,limit:{Basic:1,Advanced:5,Pro:20}[active],request:request||null,admin,pending,cases:cases.results.map(row=>({...row,inputs:JSON.parse(row.inputs)}))})
  }
  if(req.method!=='POST'||req.headers.get('x-arei-plans')!=='1'||req.headers.get('content-type')!=='application/json'||(req.headers.has('sec-fetch-site')&&req.headers.get('sec-fetch-site')!=='same-origin'))return send({},403);
  const raw=await req.text();
  if(raw.length>4096)return send({},413);
  let data;
  try{data=JSON.parse(raw)}catch{return send({},400)}
  const {op,plan,id,values,label}=data||{};
  let stmt;
  if(op==='request'&&['Advanced','Pro'].includes(plan)){
   stmt=query(`INSERT INTO plan_previews(account,ticket,requested,state) VALUES(?,?,?,'Pending')
    ON CONFLICT(account) DO UPDATE SET ticket=excluded.ticket,requested=excluded.requested,state='Pending',submitted=CURRENT_TIMESTAMP,expires=NULL
    WHERE state IN ('Declined','Cancelled') OR (state='Approved' AND expires<=CURRENT_TIMESTAMP)`,actor,crypto.randomUUID(),plan)
  }else if(op==='save'){
   const inputs=validate(values);
   if(!inputs||typeof label!=='string'||!label.trim()||label.length>40)return send({},422);
   stmt=query(`INSERT OR IGNORE INTO saved_cases(id,account,label,inputs) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM saved_cases WHERE account=?) < ${allowance}`,
    crypto.randomUUID(),actor,label.trim(),JSON.stringify(inputs),actor,actor)
  }else{
   if(typeof id!=='string'||!/^[-a-f0-9]{36}$/i.test(id))return send({},400);
   if(op==='approve'||op==='decline'){
    if(!admin)return send({},403);
    stmt=query(`UPDATE plan_previews SET state=?,expires=CASE WHEN ?='Approved' THEN datetime('now','+30 days') ELSE NULL END WHERE ticket=? AND state='Pending'`,op==='approve'?'Approved':'Declined',op==='approve'?'Approved':'Declined',id)
   }else if(op==='cancel'){
    stmt=query("UPDATE plan_previews SET state='Cancelled',expires=NULL WHERE ticket=? AND account=? AND state IN ('Approved','Pending')",id,actor)
   }else if(op==='delete'){
    stmt=query("DELETE FROM saved_cases WHERE account=? AND id=?",actor,id)
   }else return send({},400)
  }
  return (await stmt.run()).meta.changes===1?send({ok:true}):send({error:'conflict'},409)
 }catch{return send({error:'unavailable'},503)}
}
