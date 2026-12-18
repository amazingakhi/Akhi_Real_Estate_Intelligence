// Identity is supplied by Sites dispatch. Never accept an owner from the body.
const reply=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'private, no-store'}});
const validDate=s=>typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
const id=s=>typeof s==='string' && /^[0-9a-f-]{36}$/i.test(s);
const label=(s,n)=>typeof s==='string' && s.length<=n && /^[\p{L}\p{N}]/u.test(s) && !/[\x00-\x1f]/.test(s);
const integer=(x,min,max)=>typeof x==='string' && /^\d{1,8}$/.test(x) && +x>=min && +x<=max;
function valid({homes,requests}){
  if(!Array.isArray(homes)||!Array.isArray(requests))return false;
  const ids=new Set(),codes=new Set();
  for(const h of homes){
    if(!h||!id(h.id)||ids.has(h.id)||!label(h.place,65)||!label(h.source,45)||
      !['Delhi','Gurugram','Noida','Greater Noida','Faridabad','Ghaziabad'].includes(h.city)||
      !['Apartment','Villa','Independent Floor','Penthouse','Studio'].includes(h.kind)||
      !['Active','Paused','Sold'].includes(h.status)||!validDate(h.date)||
      !integer(h.beds,0,50)||!integer(h.area,1,10000000)||
      !Number.isSafeInteger(h.price)||h.price<1000||h.price>1e12)return false;
    ids.add(h.id);
  }
  for(const q of requests){
    if(!q||!id(q.id)||!ids.has(q.home)||!validDate(q.due)||typeof q.code!=='string'||
       !/^[A-Z][A-Z0-9]{0,15}$/.test(q.code)||codes.has(q.home+q.code)||
       !['New','Contacted','Visit booked','Won','Lost'].includes(q.stage))return false;
    codes.add(q.home+q.code);
  }
  return true;
}
export async function handleDesk(req,db){
 const owner=req.headers.get('oai-authenticated-user-id');
 if(!owner)return reply({error:'login'},401);
 const identity=req.headers.get('oai-authenticated-user-email')||'ChatGPT';
 try{
  if(req.method==='GET'){
    const row=await db.prepare('SELECT revision,payload FROM broker_desks WHERE owner_id=?').bind(owner).first();
    return reply({identity,revision:row?.revision||0,state:row?JSON.parse(row.payload):{homes:[],requests:[]}});
  }
  if(req.method!=='PUT')return reply({},405);
  if(req.headers.get('x-arei-desk')!=='1'||req.headers.get('content-type')!=='application/json'||
     (req.headers.has('sec-fetch-site')&&req.headers.get('sec-fetch-site')!=='same-origin'))return reply({},403);
  if(Number(req.headers.get('content-length'))>900000)return reply({},413);
  const raw=await req.text();
  if(new TextEncoder().encode(raw).length>900000)return reply({},413);
  let data;
  try{data=JSON.parse(raw)}catch{return reply({},400)}
  const {revision,state}=data||{};
  if(!Number.isSafeInteger(revision)||revision<0||!state||!valid(state))return reply({},422);
  if(data.identity!==identity)return reply({},409);
  const payload=JSON.stringify({homes:state.homes,requests:state.requests});
  const op=revision===0
    ?db.prepare('INSERT INTO broker_desks(owner_id,revision,payload) VALUES(?,1,?) ON CONFLICT(owner_id) DO NOTHING').bind(owner,payload)
    :db.prepare('UPDATE broker_desks SET payload=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE owner_id=? AND revision=?').bind(payload,owner,revision);
  const result=await op.run();
  return result.meta.changes===1?reply({revision:revision+1}):reply({},409);
 }catch{return reply({error:'unavailable'},503)}
}
