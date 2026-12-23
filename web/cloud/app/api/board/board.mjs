import {membership} from './access.mjs';
const privacy={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const send=(data,status=200)=>Response.json(data,{status,headers:privacy});
const fail=(status=409)=>send({error:status},status);
// Compare to the current property, so editing, pausing or deleting it hides the card.
const date29="COALESCE(l.renewed_on,json_extract(l.snapshot,'$.date'))";
const today29="date('now','+330 minutes')";
const end29="date("+date29+",'+29 days')";
// 23:30 IST is the final start for a full 30-minute visit on the last active day.
const lastStart30="unixepoch("+end29+" || 'T23:30:00+05:30')";
const window29="("+end29+" BETWEEN "+today29+" AND date("+today29+",'+6 days'))";
const current=`EXISTS(SELECT 1 FROM broker_desks d,json_each(d.payload,'$.homes') j
  WHERE d.owner_id=l.broker AND j.value=l.snapshot AND json_extract(j.value,'$.status')='Active'
  AND date(${date29}) BETWEEN date('now','+330 minutes','-29 days') AND date('now','+330 minutes')
  AND NOT EXISTS (SELECT 1 FROM sale_reports sr WHERE sr.listing=l.id)
  AND NOT EXISTS (SELECT 1 FROM broker_applications a WHERE a.actor=l.broker AND a.status<>'Broker'))`;
// Check within the UPDATE so simultaneous confirmations cannot reserve the same time.
// On proposal check only the sender's calendar. Never disclose the buyer's other visits.
const available24=(both,slot="?")=>`NOT EXISTS (
 SELECT 1 FROM interests v JOIN listings l ON l.id=v.listing
 JOIN listings target ON target.id=interests.listing
 WHERE v.visit_state='Confirmed' AND v.id<>interests.id
 AND abs(unixepoch(v.visit_at)-unixepoch(${slot}))<1800
 AND (target.broker IN (v.buyer,l.broker) ${both?'OR interests.buyer IN (v.buyer,l.broker)':''})
 AND l.status='Approved' AND ${current})`;
const key=id=>'listing/'+id+'.jpg';
const fields=['city','place','kind','beds','area','price','date'];
const allowed=['Check availability','Request a visit','Ask about price'];
const responses=['Available','Unavailable','Visit possible','Price negotiable','Fixed price'];
// Only test credentials are accepted. No buyer/seller contact details go to the gateway.
const testEnabled=env=>/^rzp_test_[a-zA-Z0-9]+$/.test(env.AREI_TEST_KEY_ID||'')&&!!env.AREI_TEST_KEY_SECRET;
async function simulate23(req,env,sql,actor,id){
 if(testEnabled(env))return fail(409);
 const payload=await req.json().catch(()=>null);
 if(!['Success','Failed','Cancelled'].includes(payload?.outcome)||!Number.isSafeInteger(payload?.fee)||payload.fee<=0)return fail(400);
 const result=await sql(`INSERT OR IGNORE INTO test_checkouts(reference,listing,outcome)
  SELECT ?,listing,? FROM sale_reports s WHERE s.listing=? AND seller=? AND fee_paise=?
  AND test_paid_at IS NULL AND NOT EXISTS(SELECT 1 FROM test_checkouts t WHERE t.listing=s.listing AND outcome='Success')
  AND (?='Success' OR (SELECT count(*) FROM test_checkouts t WHERE t.listing=s.listing AND t.created>datetime('now','-1 hour'))<10)`,
  crypto.randomUUID(),payload.outcome,id,actor,payload.fee,payload.outcome).run();
 return result.meta.changes?send({status:payload.outcome}):fail(409)
}
const report23=`(SELECT s.*,t.created AS simulated_at,t.reference AS receipt
 FROM sale_reports s LEFT JOIN test_checkouts t ON t.listing=s.listing AND t.outcome='Success')`;
const paid23='coalesce(test_paid_at,simulated_at)';
async function testPayment(env,sql,actor,id){
 if(!testEnabled(env))return fail(503);
 const sale=await sql(`SELECT fee_paise,test_paid_at FROM ${report23} WHERE listing=? AND seller=? AND simulated_at IS NULL`,id,actor).first();
 if(!sale?.fee_paise||sale.fee_paise<100)return fail(409);
 if(sale.test_paid_at)return send({status:'paid'});
 const endpoint='https://api.razorpay.com/v1/payment_links/';
 const reference='ar'+id.replaceAll('-','');
 const headers={Authorization:'Basic '+btoa(env.AREI_TEST_KEY_ID+':'+env.AREI_TEST_KEY_SECRET),'Content-Type':'application/json'};
 const call=async(path,body)=>{
  const response=await fetch(endpoint+path,{headers,method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(7000)});
  if(!response.ok)throw Error('Test provider unavailable');
  return response.json()
 };
 const found=await call('?reference_id='+reference);
 if(!Array.isArray(found.payment_links))return fail(502);
 const links=found.payment_links.filter(x=>x.reference_id===reference);
 if(links.length>1)return fail(409);
 const link=links[0]||await call('',{amount:sale.fee_paise,currency:'INR',reference_id:reference,
  accept_partial:false,description:'AREI seller commission test',notify:{sms:false,email:false},reminder_enable:false});
 if(link.reference_id!==reference||link.currency!=='INR'||link.amount!==sale.fee_paise)return fail(409);
 if(link.status==='paid'&&link.amount_paid===sale.fee_paise){
  await sql('UPDATE sale_reports SET test_paid_at=CURRENT_TIMESTAMP WHERE listing=? AND seller=? AND fee_paise=? AND test_paid_at IS NULL',id,actor,sale.fee_paise).run();
  return send({status:'paid'})
 }
 if(link.status!=='created'||!/^https:\/\/rzp\.io\/[a-zA-Z0-9_/-]+$/.test(link.short_url))return fail(409);
 return send({status:'created',url:link.short_url})
}
const rateSQL='COALESCE((SELECT bps FROM commission_policy WHERE id=1),50)';
function preferences(raw){
 if(!raw||typeof raw.place!=='string'||typeof raw.beds!=='string'||typeof raw.max!=='string')return;
 const {kind='',side='',min='',area=''}=raw;
 if(!['','Apartment','Villa','Independent Floor','Penthouse','Studio'].includes(kind)||
    !['','Owner','Broker'].includes(side)||typeof min!=='string'||typeof area!=='string'||
    (min!==''&&(!/^\d{1,8}(\.\d{1,5})?$/.test(min)||+min<=0||+min>1e7))||
    (area!==''&&(!/^[1-9]\d{0,7}$/.test(area)||+area>1e7)))return;
 const {city,beds,max}=raw,place=raw.place.trim().toLowerCase();
 if(!['','Delhi','Gurugram','Noida','Greater Noida','Faridabad','Ghaziabad'].includes(city)||
    place.length>65||/[<>\x00-\x1f]/.test(place)||!/^([1-9]|[1-4]\d|50)?$/.test(beds)||
    (max!==''&&(!/^\d{1,8}(\.\d{1,5})?$/.test(max)||Number(max)<=0||Number(max)>1e7))||
    (min&&max&&+min>+max)||!(city||place||beds||max||kind||side||min||area))return;
 return {city,place,beds,max:max?String(Number(max)):'',...(kind&&{kind}),...(side&&{side}),...(min&&{min:String(+min)}),...(area&&{area})}
}
// Match only the same advertiser, inventory record and physical details across reposts.
function candidates(rows,w){
 const homes=[];
 for(const row of rows){
  if(row.mine||row.represented||!row.fresh||row.status!=='Approved')continue;
  const h=JSON.parse(row.snapshot);
  if((w.kind&&h.kind!==w.kind)||(w.side&&w.side!==row.representation)||(w.area&&!(+h.area>=+w.area)))continue;
  if((w.city&&h.city!==w.city)||(w.beds&&String(h.beds)!==w.beds)||!h.place.toLowerCase().includes(w.place))continue;
  homes.push({id:row.id,price:h.price,key:JSON.stringify([row.broker,row.home,h.city,h.place,h.kind,h.beds,h.area])})
 }
 return homes
}
function recommend(rows,search){
 const filters=JSON.parse(search.filters),limit=filters.max?Math.round(Number(filters.max)*100000):Infinity;
 const floor=Math.round(Number(filters.min||0)*100000),before=new Map(JSON.parse(search.baseline));
 const matches=candidates(rows,filters).filter(x=>x.price>=floor&&x.price<=limit).map(x=>{
  const old=before.get(x.key);
  return {id:x.id,price:x.price,isNew:old==null||old<floor||old>limit,drop:old>x.price?old-x.price:0}
 }).sort((a,b)=>b.drop-a.drop||Number(b.isNew)-Number(a.isNew)||a.price-b.price);
 return {id:search.id,filters,checked:search.checked,matches}
}
async function proofImage(env,ticket,bytes,encrypt){
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(env.AREI_PROOF_KEY),x=>x.charCodeAt(0)),'AES-GCM',false,['encrypt','decrypt']);
 const iv=encrypt?crypto.getRandomValues(new Uint8Array(12)):bytes.slice(0,12);
 const params={name:'AES-GCM',iv,additionalData:new TextEncoder().encode(ticket)};
 if(!encrypt)return crypto.subtle.decrypt(params,key,bytes.slice(12));
 const sealed=await crypto.subtle.encrypt(params,key,bytes);
 const result=new Uint8Array(sealed.byteLength+12);
 result.set(iv);result.set(new Uint8Array(sealed),12);
 return result.buffer
}
const eligible22=`l.status='Approved' AND ${current}`;
const reviewable22=`FROM listing_proofs p JOIN listings l ON l.id=p.listing
 WHERE p.status='Pending' AND p.submitted>datetime('now','-7 days')
 AND p.owner<>? AND l.broker<>? AND ${eligible22}`;
const mediaKey=id=>'gallery/'+id;
async function media23(req,ctx){
 const {sql,actor,id,op,admin,url,BUCKET,updated,canList}=ctx;
 const prop=await sql(`SELECT l.broker=? AS mine,(CASE WHEN l.representation='Owner' THEN l.broker ELSE l.principal END) IS ? AS owner,l.principal IS NOT NULL AS linked
   FROM listings l WHERE l.id=? AND ${eligible22}`,actor,actor,id).first();
 if(!prop)return fail(404);
 const owner=!!prop.owner,canPost=owner||!!(prop.mine&&prop.linked&&canList);
 const item=url.searchParams.get('media'),version=Number(url.searchParams.get('version'));
 const access=owner||admin||!!prop.mine;
 const visible=` FROM home_media m JOIN listings l ON l.id=m.listing WHERE m.listing=? AND (m.approved=1 OR ?=1) AND ${eligible22}`;
 if(op==='gallery'){
  const posts=await sql(`SELECT m.id,m.mime,m.caption,m.approved,m.version,m.created,m.author=? AS own,
   (l.cover_media=m.id AND m.approved=1) AS cover,
   (SELECT count(*) FROM media_likes WHERE media=m.id) AS likes,
   EXISTS(SELECT 1 FROM media_likes WHERE media=m.id AND actor=?) AS liked
   ${visible} ORDER BY m.approved,cover DESC,m.created DESC,m.id`,actor,actor,id,+access).all();
  return send({posts:posts.results,canPost,owner,admin})
 }
 if(op==='media'){
  const m=await sql(`SELECT m.mime ${visible} AND m.id=?`,id,+access,item).first();
  if(!m)return fail(404);
  const range=req.headers.get('range'),part=range&&/^bytes=\d+-\d*$/.test(range);
  const file=await BUCKET.get(mediaKey(item),part?{range:req.headers}:undefined);
  if(!file)return fail(404);
  const headers={...privacy,'Content-Type':m.mime,'Accept-Ranges':'bytes','Content-Security-Policy':"default-src 'none'; sandbox",'Cross-Origin-Resource-Policy':'same-origin'};
  if(part&&file.range?.length){
   const {offset,length}=file.range;
   headers['Content-Range']='bytes '+offset+'-'+(offset+length-1)+'/'+file.size;
   headers['Content-Length']=String(length);
   return new Response(file.body,{status:206,headers})
  }
  return new Response(file.body,{headers})
 }
 if(op==='postMedia'||op==='caption'){
  if(!canPost)return fail(403);
  const caption=decodeURIComponent(req.headers.get('x-arei-caption')||'').trim();
  if(caption.length>180||/[\x00-\x1f]/.test(caption))return fail(400);
  if(op==='caption'){
   return updated(sql(`UPDATE home_media SET caption=?,approved=?,version=version+1
    WHERE id=? AND author=? AND listing=? AND version=? AND listing IN (SELECT id FROM listings l WHERE l.id=? AND ${eligible22})`,
    caption,+owner,item,actor,id,version,id))
  }
  const mime=req.headers.get('content-type'),limit=mime==='image/jpeg'?600000:8000000;
  if(req.headers.get('x-arei-share')!=='1'||Number(req.headers.get('content-length'))>limit)return fail(400);
  const bytes=new Uint8Array(await req.arrayBuffer());
  const jpeg=mime==='image/jpeg'&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes.at(-2)===255&&bytes.at(-1)===217;
  const mp4=mime==='video/mp4'&&String.fromCharCode(...bytes.slice(4,8))==='ftyp';
  const webm=mime==='video/webm'&&[26,69,223,163].every((v,i)=>bytes[i]===v)&&new TextDecoder().decode(bytes.slice(0,100)).includes('webm');
  if(bytes.length>limit||bytes.length<128||!(jpeg||mp4||webm))return fail(415);
  const token=crypto.randomUUID();
  await BUCKET.put(mediaKey(token),bytes,{httpMetadata:{contentType:mime}});
  try{
   const result=await sql(`INSERT INTO home_media(id,listing,author,mime,caption,approved)
    SELECT ?,l.id,?,?,?,? FROM listings l WHERE l.id=? AND ${eligible22}
    AND (SELECT count(*) FROM home_media WHERE listing=l.id)<6`,token,actor,mime,caption,+owner,id).run();
   if(result.meta.changes)return send({ok:true,pending:!owner})
  }catch{await BUCKET.delete(mediaKey(token));return fail()}
  await BUCKET.delete(mediaKey(token));return fail()
 }
 if(op==='publishMedia'){
  if(!owner)return fail(403);
  return updated(sql(`UPDATE home_media SET approved=1,version=version+1 WHERE id=? AND listing=? AND version=? AND approved=0
   AND listing IN (SELECT id FROM listings l WHERE l.id=? AND ${eligible22})`,item,id,version,id))
 }
 if(op==='coverMedia'){
  if(!owner)return fail(403);
  return updated(sql(`UPDATE listings AS l SET cover_media=? WHERE id=? AND ${eligible22}
   AND EXISTS(SELECT 1 FROM home_media WHERE id=? AND listing=l.id AND mime='image/jpeg' AND approved=1 AND version=?)`,item,id,item,version))
 }
 if(op==='deleteMedia'){
  const deleted=await sql('DELETE FROM home_media WHERE id=? AND listing=? AND version=? AND (author=? OR ?=1)',item,id,version,actor,+(owner||admin)).run();
  if(!deleted.meta.changes)return fail();
  await BUCKET.delete(mediaKey(item));return send({ok:true})
 }
 if(op==='unlike')return updated(sql('DELETE FROM media_likes WHERE actor=? AND media=? AND media IN (SELECT id FROM home_media WHERE listing=?)',actor,item,id));
 return updated(sql(`INSERT OR IGNORE INTO media_likes(media,actor) SELECT m.id,? ${visible}
  AND m.id=? AND m.author<>?`,actor,id,0,item,actor))
}
export async function board(req,env){
 const {DB,BUCKET,AREI_REVIEWER}=env;
 const actor=req.headers.get('oai-authenticated-user-id');
 if(!actor)return fail(401);
 const admin=!!AREI_REVIEWER && req.headers.get('oai-authenticated-user-email')?.toLowerCase()===AREI_REVIEWER.toLowerCase();
 const sql=(q,...args)=>DB.prepare(q).bind(...args);
 const url=new URL(req.url),id=url.searchParams.get('id'),op=url.searchParams.get('op');
 const updated=async stmt=>(await stmt.run()).meta.changes===1?send({ok:true}):fail();
 try{
  const {role,canList}=await membership(req,{DB,AREI_REVIEWER});
  const gallery=()=>media23(req,{sql,actor,id,op,admin,url,BUCKET,updated,canList});
  const inventory=async()=>sql(`SELECT id,broker,home,broker=? AS mine,principal=? AS represented,consent_at,
     CASE WHEN principal=? THEN (SELECT agency FROM broker_applications WHERE actor=l.broker) END AS agent,
     (SELECT count(*) FROM listing_flags f WHERE f.listing=l.id AND f.reporter=?) AS flagged,
     CASE WHEN representation='Broker' THEN (SELECT round(avg(r.stars),1) FROM broker_reviews r WHERE r.broker=l.broker) END AS rating,
     CASE WHEN representation='Broker' THEN (SELECT count(*) FROM broker_reviews r WHERE r.broker=l.broker) END AS ratings,
     CASE WHEN representation='Broker' THEN (SELECT group_concat(feedback,'|') FROM (SELECT feedback FROM broker_reviews r WHERE r.broker=l.broker ORDER BY created DESC,listing LIMIT 3)) END AS feedback,
     EXISTS(SELECT 1 FROM listing_proofs p WHERE p.listing=l.id AND p.status='Reviewed') AS proofReviewed,
     (SELECT count(*) FROM home_media m WHERE m.listing=l.id AND m.approved=1) AS mediaCount,
     CASE WHEN l.principal=? THEN (SELECT count(*) FROM home_media m WHERE m.listing=l.id AND m.approved=0) ELSE 0 END AS mediaPending,
     direct,representation,brokerage_bps,brokerage_from,status,snapshot,created_at,
     renewed_on,${end29} AS validThrough,${window29} AS dueSoon,
     EXISTS(SELECT 1 FROM interests WHERE listing=l.id AND reported_price IS NOT NULL) AS pending29,
     EXISTS(SELECT 1 FROM broker_applications a WHERE a.actor=l.broker AND a.status='Broker') AS approvedBroker,${current} AS fresh
     FROM listings l WHERE broker=? OR principal=? OR ((status='Approved' OR (?=1 AND status='Pending')) AND ${current})
     ORDER BY (mine OR represented) DESC,created_at DESC,id LIMIT 250`,actor,actor,actor,actor,actor,actor,actor,+admin).all();
  if(req.method==='GET'){
   if(id&&['gallery','media'].includes(op))return await gallery();
   if(id&&op==='thread'){
    const row=await sql(`SELECT i.id FROM interests i JOIN listings l ON i.listing=l.id WHERE i.id=?
      AND (i.buyer=? OR l.broker=?) AND l.status='Approved' AND ${current}`,id,actor,actor).first();
    if(!row)return fail(404);
    const log=await sql('SELECT buyer_side,body,posted,offer_event FROM market_chat WHERE enquiry=? ORDER BY seq LIMIT 100',id).all();
    return send(log.results)
   }
   if(id){
    const row=await sql(`SELECT id,(SELECT m.id FROM home_media m WHERE m.listing=l.id AND m.id=l.cover_media AND m.approved=1 AND m.mime='image/jpeg') AS cover FROM listings l WHERE l.id=? AND
     (broker=? OR principal=? OR (?=1 AND status='Pending' AND ${current}) OR (status='Approved' AND ${current}))`,id,actor,actor,+admin).first();
    if(!row)return fail(404);
    const image=(row.cover&&await BUCKET.get(mediaKey(row.cover)))||await BUCKET.get(key(row.id));
    return image?new Response(image.body,{headers:{...privacy,'Content-Type':'image/jpeg'}}):fail(404)
   }
   await sql("UPDATE listing_proofs SET status='Replace',payload=NULL WHERE status='Pending' AND submitted<=datetime('now',?)",'-7 days').run();
   const proofQueue=admin?(await sql(`SELECT p.ticket,p.kind,p.submitted,p.listing,
    json_extract(l.snapshot,'$.city') AS city,json_extract(l.snapshot,'$.place') AS place,
    json_extract(l.snapshot,'$.kind') AS homeType,json_extract(l.snapshot,'$.area') AS area
    ${reviewable22} ORDER BY p.submitted LIMIT 50`,actor,actor).all()).results:undefined;
   const myProofs=(await sql('SELECT ticket,listing,status,submitted,reviewed FROM listing_proofs WHERE owner=?',actor).all()).results;
   const flags=admin?(await sql(`SELECT f.ticket,f.listing,f.reason,f.created,
    json_extract(l.snapshot,'$.place') AS place,json_extract(l.snapshot,'$.city') AS city,
    json_extract(l.snapshot,'$.price') AS price,
    (SELECT count(*) FROM listing_flags x WHERE x.listing=f.listing AND x.dismissed IS NULL) AS reports
    FROM listing_flags f JOIN listings l ON l.id=f.listing
    WHERE f.dismissed IS NULL AND l.status='Approved' AND ${current}
    ORDER BY reports DESC,f.created LIMIT ?`,100).all()).results:undefined;
   const rows=await inventory();
   const searches=(await sql('SELECT id,filters,baseline,checked FROM buyer_searches WHERE actor=? ORDER BY checked DESC,id',actor).all()).results.map(s=>recommend(rows.results,s));
   const performance=canList?await sql(`SELECT count(*) AS deals,coalesce(sum(brokerage_paise),0) AS brokerage,
    (SELECT round(avg(stars),1) FROM broker_reviews WHERE broker=?) AS rating,
    (SELECT count(*) FROM broker_reviews WHERE broker=?) AS ratings
    FROM sale_reports WHERE seller=? AND representation='Broker'`,actor,actor,actor).first():undefined;
   const cards=rows.results.map(({snapshot,broker,home,...r})=>{
    const h=JSON.parse(snapshot);
    if(!r.mine&&!r.represented)delete r.pending29;
    return {...r,...Object.fromEntries(fields.map(f=>[f,h[f]]))}
   });
   const messages=await sql(`SELECT i.id,i.listing,i.move_request,
     (SELECT c.offer_event FROM market_chat c WHERE c.enquiry=i.id AND c.offer_event IS NOT NULL ORDER BY c.seq DESC LIMIT 1) AS latest_offer,
     (SELECT count(*) FROM market_chat c WHERE c.enquiry=i.id AND c.buyer_side<>(i.buyer=?))-
      CASE WHEN i.buyer=? THEN i.buyer_seen ELSE i.seller_seen END AS unread,i.purpose,i.answer,i.created_at,i.buyer=? AS outgoing,
     l.representation,l.brokerage_bps,l.brokerage_from,i.visit_at,i.visit_state,${end29} AS validThrough,i.reported_price,i.fee_bps,json_extract(l.snapshot,'$.city') AS city,
     json_extract(l.snapshot,'$.place') AS place,json_extract(l.snapshot,'$.price') AS price
     FROM interests i JOIN listings l ON i.listing=l.id WHERE (i.buyer=? OR l.broker=?)
     AND l.status='Approved' AND ${current} ORDER BY (i.visit_state='Confirmed' AND unixepoch(i.visit_at)>unixepoch('now')) DESC, i.created_at DESC LIMIT 500`,actor,actor,actor,actor,actor).all();
   const sales=await sql(`SELECT (SELECT r.stars FROM broker_reviews r WHERE r.listing=sale_reports.listing) AS stars,(SELECT r.feedback FROM broker_reviews r WHERE r.listing=sale_reports.listing) AS feedback,listing,price,recorded,representation,brokerage_bps,brokerage_from,brokerage_paise,fee_bps,fee_paise,CASE WHEN seller=? THEN ${paid23} END AS test_paid_at,
    CASE WHEN seller=? THEN fee_reviewed_at END AS fee_reviewed_at,CASE WHEN seller=? THEN receipt END AS receipt,seller=? AS selling FROM ${report23} AS sale_reports
    WHERE seller=? OR buyer=? ORDER BY (seller=? AND fee_paise>0 AND ${paid23} IS NULL) DESC, recorded DESC LIMIT 50`,actor,actor,actor,actor,actor,actor,actor).all();
   const policy=await sql('SELECT bps,revision FROM commission_policy WHERE id=?',1).first()||{bps:50,revision:0};
   const ledger=admin?(await sql(`SELECT listing,price,recorded,fee_reviewed_at,representation,brokerage_bps,brokerage_from,brokerage_paise,fee_bps,fee_paise,${paid23} AS test_paid_at,receipt FROM ${report23} ORDER BY recorded DESC,listing LIMIT ?`,100).all()).results:undefined;
   const earnings=admin?await sql(`SELECT COALESCE(SUM(fee_paise),0) AS calculated,COALESCE(SUM(brokerage_paise),0) AS brokerage,
    COALESCE(SUM(CASE WHEN ${paid23} IS NOT NULL THEN fee_paise ELSE 0 END),0) AS simulated,
    COALESCE(SUM(CASE WHEN simulated_at IS NOT NULL THEN fee_paise ELSE 0 END),0) AS local,
    COUNT(CASE WHEN fee_paise>0 AND ${paid23} IS NULL THEN 1 END) AS pending
    FROM ${report23} WHERE ?=1`,+admin).first():undefined;
   const paymentSummary=await sql(`SELECT
    coalesce(sum(CASE WHEN ${paid23} IS NULL THEN fee_paise ELSE 0 END),0) AS pending,
    count(CASE WHEN fee_paise>0 AND ${paid23} IS NULL THEN 1 END) AS count,
    coalesce(sum(CASE WHEN ${paid23} IS NOT NULL THEN fee_paise ELSE 0 END),0) AS completed,
    coalesce(sum(CASE WHEN representation='Broker' THEN brokerage_paise ELSE 0 END),0) AS brokerage
    FROM ${report23} WHERE seller=?`,actor).first();
   const attempts=(await sql(`SELECT t.listing,t.reference,t.created,t.outcome,s.fee_paise
    FROM test_checkouts t JOIN sale_reports s ON s.listing=t.listing
    WHERE s.seller=? ORDER BY t.seq DESC LIMIT 20`,actor).all()).results;
   const months=admin?(await sql(`SELECT strftime('%Y-%m',recorded,'+330 minutes') AS month,
    count(*) AS deals,coalesce(sum(fee_paise),0) AS fees,
    coalesce(sum(CASE WHEN ${paid23} IS NOT NULL THEN fee_paise ELSE 0 END),0) AS completed
    FROM ${report23} GROUP BY month ORDER BY month DESC LIMIT ?`,6).all()).results:undefined;
   const totals=admin?await sql('SELECT COUNT(*) AS deals,COALESCE(SUM(price),0) AS volume FROM sale_reports WHERE ?=1',+admin).first():undefined;
   const activity=admin?await sql(`SELECT
    (SELECT COUNT(*) FROM listings l WHERE l.status='Approved' AND ${current}) AS active,
    COUNT(DISTINCT i.buyer) AS buyers, COUNT(*) AS enquiries,
    COUNT(DISTINCT CASE WHEN EXISTS(SELECT 1 FROM market_chat x WHERE x.enquiry=i.id AND x.buyer_side=1) THEN i.buyer END) AS chatting,
    COALESCE(SUM(CASE WHEN i.visit_state='Confirmed' THEN 1 ELSE 0 END),0) AS visits
    FROM interests i JOIN listings l ON i.listing=l.id WHERE ?=1 AND l.status='Approved' AND ${current}`,+admin).first():undefined;
   const applications=admin?(await DB.prepare("SELECT agency,ticket,status,requested FROM broker_applications ORDER BY requested DESC LIMIT 200").all()).results:[];
   const ownerCode=(await sql("SELECT code FROM owner_codes WHERE actor=? AND issued>datetime('now','-1 day')",actor).first())?.code;
   return send({paymentSummary,attempts,months,proofQueue,myProofs,proofReady:!!env.AREI_PROOF_KEY,searches,performance,flags,ownerCode,admin,policy,ledger,earnings,testEnabled:testEnabled(env),activity,sales:sales.results,totals,role,canList,applications,cards,messages:messages.results.map(({latest_offer,move_request,...m})=>{
    const last=latest_offer&&JSON.parse(latest_offer);
    const offer=last&&!m.reported_price?{action:last.action,price:last.price,mine:!!last.buying===!!m.outgoing}:null;
    const change=move_request&&JSON.parse(move_request);
    const move=change&&m.visit_state==='Confirmed'&&Date.parse(change.time)>Date.now()&&Date.parse(m.visit_at)>Date.now()?
     {time:change.time,key:change.key,mine:!!change.buyer===!!m.outgoing}:null;
    return {...m,offer,move}
   })})
  }
  if(req.method!=='POST'||req.headers.get('x-arei-board')!=='1'||
    (req.headers.has('sec-fetch-site')&&req.headers.get('sec-fetch-site')!=='same-origin'))return fail(403);
  if(op==='saveSearch'||op==='markSearch'){
   const prior=op==='markSearch'?await sql('SELECT filters FROM buyer_searches WHERE actor=? AND id=?',actor,id).first():null;
   if(op==='markSearch'&&!prior)return fail(404);
   const w=prior?JSON.parse(prior.filters):preferences(await req.json().catch(()=>null));
   if(!w)return fail(400);
   const baseline=JSON.stringify(candidates((await inventory()).results,w).map(x=>[x.key,x.price]));
   if(prior)return await updated(sql('UPDATE buyer_searches SET baseline=?,checked=CURRENT_TIMESTAMP WHERE actor=? AND id=?',baseline,actor,id));
   return await updated(sql(`INSERT OR IGNORE INTO buyer_searches(id,actor,filters,baseline)
    SELECT ?,?,?,? WHERE (SELECT count(*) FROM buyer_searches WHERE actor=?)<5`,crypto.randomUUID(),actor,JSON.stringify(w),baseline,actor))
  }
  if(op==='deleteSearch')return await updated(sql('DELETE FROM buyer_searches WHERE actor=? AND id=?',actor,id));
  if(op==='ownerCode'){
   if(role!=='Seller'&&!admin)return fail(403);
   return await updated(sql('INSERT INTO owner_codes(actor,code) VALUES(?,?) ON CONFLICT(actor) DO UPDATE SET code=excluded.code,issued=CURRENT_TIMESTAMP',actor,crypto.randomUUID()))
  }
  if(op==='rate'){
   if(!admin)return fail(403);
   const data=await req.json().catch(()=>null);
   if(!Number.isInteger(data?.bps)||data.bps<0||data.bps>1000||!Number.isSafeInteger(data.revision)||data.revision<0)return fail(400);
   if(!data.revision)return await updated(sql('INSERT OR IGNORE INTO commission_policy(id,bps,revision) VALUES(1,?,1)',data.bps));
   return await updated(sql('UPDATE commission_policy SET bps=?,revision=revision+1 WHERE id=1 AND revision=?',data.bps,data.revision))
  }
  if(op==='apply'){
   if(role!=='Buyer'&&role!=='Declined')return fail(403);
   const agency=(url.searchParams.get('value')||'').trim();
   if(!/^[\p{L}\p{M}0-9 &.'-]{2,60}$/u.test(agency))return fail(400);
   return await updated(sql("INSERT INTO broker_applications(actor,ticket,agency,status) VALUES(?,?,?,'Pending') ON CONFLICT(actor) DO UPDATE SET status='Pending',ticket=excluded.ticket,agency=excluded.agency,requested=CURRENT_TIMESTAMP WHERE status='Declined'",actor,crypto.randomUUID(),agency))
  }
  if(!id||!/^[-a-f0-9]{36}$/i.test(id))return fail(400);
  if(['postMedia','publishMedia','coverMedia','deleteMedia','caption','like','unlike'].includes(op))return await gallery();
  if(op==='uploadProof'){
   if(!env.AREI_PROOF_KEY)return fail(503);
   const kind=req.headers.get('x-arei-document');
   if(!['Deed','Allotment','Other'].includes(kind)||req.headers.get('x-arei-redacted')!=='1')return fail(400);
   if(req.headers.get('content-type')!=='image/jpeg'||Number(req.headers.get('content-length'))>600000)return fail(415);
   const permitted=`FROM listings l WHERE l.id=? AND ${eligible22} AND
    ((l.representation='Owner' AND l.broker=?) OR (l.representation='Broker' AND l.principal=? AND l.consent_at IS NOT NULL))`;
   if(admin||!await sql('SELECT l.id '+permitted,id,actor,actor).first())return fail(403);
   const bytes=new Uint8Array(await req.arrayBuffer());
   if(bytes.length>600000||bytes.length<128||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes.at(-2)!==255||bytes.at(-1)!==217)return fail(415);
   const ticket=crypto.randomUUID(),payload=await proofImage(env,ticket,bytes,true);
   return await updated(sql(`INSERT INTO listing_proofs(listing,ticket,owner,kind,status,payload)
    SELECT l.id,?,?,?,'Pending',? ${permitted}
    ON CONFLICT(listing) DO UPDATE SET ticket=excluded.ticket,kind=excluded.kind,status='Pending',
     payload=excluded.payload,submitted=CURRENT_TIMESTAMP,reviewed=NULL
    WHERE listing_proofs.owner=excluded.owner AND listing_proofs.status='Replace'`,ticket,actor,kind,payload,id,actor,actor))
  }
  if(op==='removeProof'){
   return await updated(sql('DELETE FROM listing_proofs WHERE ticket=? AND owner=?',id,actor))
  }
  if(['readProof','acceptProof','replaceProof'].includes(op)){
   if(!admin)return fail(403);
   if(op==='readProof'){
    const doc=await sql('SELECT p.payload '+reviewable22+' AND p.ticket=?',actor,actor,id).first();
    if(!doc)return fail(404);
    const bytes=await proofImage(env,id,new Uint8Array(doc.payload),false);
    return new Response(bytes,{headers:{...privacy,'Content-Type':'image/jpeg','Content-Security-Policy':"default-src 'none'; sandbox",'Cross-Origin-Resource-Policy':'same-origin'}})
   }
   return await updated(sql(`UPDATE listing_proofs SET payload=NULL,reviewed=CURRENT_TIMESTAMP,status=?
    WHERE ticket=? AND ticket IN (SELECT p.ticket ${reviewable22} AND p.ticket=?)`,op==='acceptProof'?'Reviewed':'Replace',id,actor,actor,id))
  }
  if(op==='flag'){
   const reason=url.searchParams.get('value');
   if(!['Misleading photo','Wrong price','Unavailable property','No permission','Payment demand','Duplicate listing'].includes(reason))return fail(400);
   return await updated(sql(`INSERT OR IGNORE INTO listing_flags(ticket,listing,reporter,reason)
    SELECT ?,id,?,? FROM listings l WHERE l.id=? AND broker<>? AND status='Approved' AND ${current}`,
    crypto.randomUUID(),actor,reason,id,actor))
  }
  if(op==='dismissFlag'){
   if(!admin)return fail(403);
   return await updated(sql('UPDATE listing_flags SET dismissed=CURRENT_TIMESTAMP WHERE ticket=? AND dismissed IS NULL',id))
  }
  if(op==='review'){
   const value=url.searchParams.get('value')||'';
   if(!/^[1-5]:(Clear communication|Accurate listing|Helpful visits|Slow response|Unclear fees|Listing mismatch)$/.test(value))return fail(400);
   return await updated(sql(`INSERT OR IGNORE INTO broker_reviews(listing,broker,stars,feedback)
    SELECT listing,seller,?,? FROM sale_reports WHERE listing=? AND buyer=? AND seller<>? AND representation='Broker'`,Number(value[0]),value.slice(2),id,actor,actor))
  }
  if(op==='seen'){
   const n=Number(url.searchParams.get('value'));
   if(!Number.isInteger(n)||n<1||n>100)return fail(400);
   return await updated(sql(`UPDATE interests SET
    buyer_seen=CASE WHEN buyer=? THEN max(buyer_seen,?) ELSE buyer_seen END,
    seller_seen=CASE WHEN buyer<>? THEN max(seller_seen,?) ELSE seller_seen END
    WHERE id=? AND id IN (SELECT i.id FROM interests i JOIN listings l ON l.id=i.listing
     WHERE i.id=? AND (i.buyer=? OR l.broker=?) AND l.status='Approved' AND ${current}
     AND (SELECT count(*) FROM market_chat c WHERE c.enquiry=i.id AND c.buyer_side<>(i.buyer=?))>=?)`,
    actor,n,actor,n,id,id,actor,actor,actor,n))
  }
  if(op==='renew'){
   // Only the owner can extend an unchanged active listing, once in its last seven IST days.
   return await updated(sql(`UPDATE listings AS l SET renewed_on=${today29}
    WHERE id=? AND status='Approved' AND ${current} AND ${window29}
    AND ((representation='Owner' AND broker=?) OR
         (representation='Broker' AND principal=? AND consent_at IS NOT NULL))
    AND NOT EXISTS(SELECT 1 FROM interests WHERE listing=l.id AND reported_price IS NOT NULL)`,id,actor,actor))
  }
  if(op==='authorize'){
   return await updated(sql(`UPDATE listings AS l SET status='Approved',consent_at=CURRENT_TIMESTAMP
    WHERE id=? AND principal=? AND broker<>? AND status='Pending' AND representation='Broker' AND ${current}`,id,actor,actor))
  }
  if(op==='refuse'||op==='revoke'){
   return await updated(sql("UPDATE listings SET status='Declined' WHERE id=? AND principal=? AND status=? AND NOT EXISTS(SELECT 1 FROM sale_reports WHERE listing=?)",id,actor,op==='refuse'?'Pending':'Approved',id))
  }
  if(op==='simulate')return await simulate23(req,env,sql,actor,id);
  if(op==='testPayment')return await testPayment(env,sql,actor,id);
  if(op==='hide'){
   if(!admin)return fail(403);
   return await updated(sql("UPDATE listings SET status='Declined' WHERE id=? AND status='Approved'",id))
  }
  if(['offer','chat','reportSale','confirmSale','rejectSale'].includes(op)){
   const raw=await req.text();
   if(raw.length>3000)return fail(413);
   let payload;
   try{payload=JSON.parse(raw)}catch{return fail(400)}
   const active=` FROM interests i JOIN listings l ON i.listing=l.id
    WHERE i.id=? AND (i.buyer=? OR l.broker=?) AND l.status='Approved' AND ${current}`;
   if(op==='offer'){
    const {action,previous,price}=payload||{};
    const labels={open:'Offer',counter:'Counteroffer',agree:'Price agreed in principle',decline:'Price declined',withdraw:'Offer withdrawn'};
    if(typeof action!=='string'||!Object.hasOwn(labels,action)||typeof previous!=='string'||previous.length>36||
       !Number.isSafeInteger(price)||price<1000||price>1e12)return fail(400);
    const row=await sql(`SELECT i.buyer=? AS buying,
      (SELECT offer_event FROM market_chat WHERE enquiry=i.id AND offer_event IS NOT NULL ORDER BY seq DESC LIMIT 1) AS last
      ${active} AND i.reported_price IS NULL`,actor,id,actor,actor).first();
    if(!row)return fail();
    const last=JSON.parse(row.last),pending=last&&['open','counter'].includes(last.action);
    if((last?.id||'')!==previous)return fail();
    if(action==='open'){
     if(!row.buying||pending)return fail()
    }else{
     if(!pending||(action==='withdraw')!==(last.buying===row.buying))return fail();
     if(action==='counter'?price===last.price:price!==last.price)return fail()
    }
    // Compare and insert in one statement. A late response cannot overwrite a newer quote.
    const event=JSON.stringify({id:crypto.randomUUID(),action,price,buying:row.buying});
    return await updated(sql(`INSERT INTO market_chat(enquiry,buyer_side,body,offer_event)
     SELECT i.id,i.buyer=?,?,? ${active} AND i.reported_price IS NULL
     AND (SELECT offer_event FROM market_chat WHERE enquiry=i.id AND offer_event IS NOT NULL ORDER BY seq DESC LIMIT 1) IS ?
     AND (SELECT count(*) FROM market_chat WHERE enquiry=i.id)<100`,actor,labels[action]+' · ₹'+price.toLocaleString('en-IN'),event,id,actor,actor,row.last))
   }
   if(op==='chat'){
    const msg=typeof payload?.text==='string'?payload.text.trim():'';
    if(!msg||msg.length>400||/[\x00-\x1f]/.test(msg))return fail(400);
    return await updated(sql(`INSERT INTO market_chat(enquiry,buyer_side,body)
      SELECT i.id,i.buyer=?,? ${active} AND (SELECT COUNT(*) FROM market_chat WHERE enquiry=i.id)<100`,actor,msg,id,actor,actor))
   }
   const price=payload?.price;
   if(!Number.isSafeInteger(price)||price<1000||price>1e12)return fail(400);
   if(op==='reportSale'){
    // Acknowledgment applies to this exact test quote only. Never charge or move money.
    const bps=payload.bps;
    if(!Number.isInteger(bps)||bps<0||bps>1000||payload.reviewed!==true||
       payload.quotedPaise!==Math.round(price*bps/100))return fail(422);
    return await updated(sql(`UPDATE interests SET reported_price=?,fee_reviewed_at=CURRENT_TIMESTAMP,fee_bps=${rateSQL} WHERE id IN (SELECT i.id ${active}
     AND l.broker=? AND i.reported_price IS NULL AND ${rateSQL}=?)`,price,id,actor,actor,actor,payload.bps??-1))
   }
   if(op==='rejectSale'){
    return await updated(sql(`UPDATE interests SET reported_price=NULL,fee_bps=NULL,fee_reviewed_at=NULL WHERE id IN (SELECT i.id ${active}
     AND i.reported_price=?)`,id,actor,actor,price))
   }
   return await updated(sql(`INSERT OR IGNORE INTO sale_reports(listing,seller,buyer,price,fee_reviewed_at,fee_bps,fee_paise,representation,brokerage_bps,brokerage_from,brokerage_paise)
    SELECT l.id,l.broker,i.buyer,i.reported_price,i.fee_reviewed_at,i.fee_bps,
     CAST((i.reported_price*i.fee_bps+50)/100 AS INTEGER),l.representation,l.brokerage_bps,l.brokerage_from,
     CAST((i.reported_price*l.brokerage_bps+50)/100 AS INTEGER) ${active} AND i.buyer=? AND i.reported_price=? AND COALESCE(i.fee_bps,-1)=?`,id,actor,actor,actor,price,payload.bps??-1))
  }
  if(['grant','deny','suspend','restore'].includes(op)){
   if(!admin)return fail(403);
   const [before,after]={grant:['Pending','Broker'],deny:['Pending','Declined'],suspend:['Broker','Suspended'],restore:['Suspended','Broker']}[op];
   return await updated(sql('UPDATE broker_applications SET status=? WHERE ticket=? AND status=?',after,id,before))
  }
  if(['submit','reply'].includes(op)&&!canList)return fail(403);
  if(op==='submit'){
   const side=req.headers.get('x-arei-side');
   const code=req.headers.get('x-arei-owner-code')||'';
   if(role==='Broker'&&side!=='Broker')return fail(403);
   const rawBps=req.headers.get('x-arei-brokerage')||'0';
   const payer=req.headers.get('x-arei-payer');
   if(side==='Broker'){
    if(role!=='Broker'&&!admin)return fail(403);
    if(req.headers.get('x-arei-mandate')!=='1'||!['Owner','Buyer'].includes(payer)||
       !/^\d{1,4}$/.test(rawBps)||Number(rawBps)>1000)return fail(400)
   }else if((side!==null&&side!=='Owner')||rawBps!=='0'||payer)return fail(400);
   if(req.headers.get('content-type')!=='image/jpeg'||Number(req.headers.get('content-length'))>600000)return fail(415);
   const row=await sql(`SELECT j.value AS snapshot FROM broker_desks d,json_each(d.payload,'$.homes') j
     WHERE d.owner_id=? AND json_extract(j.value,'$.id')=? AND json_extract(j.value,'$.status')='Active'
     AND date(json_extract(j.value,'$.date')) BETWEEN date('now','+330 minutes','-29 days') AND date('now','+330 minutes') AND d.revision=? AND NOT EXISTS(SELECT 1 FROM listings WHERE broker=? AND home=?)`,
     actor,id,Number(url.searchParams.get('rev')),actor,id).first();
   if(!row)return fail();
   const bytes=new Uint8Array(await req.arrayBuffer());
   if(bytes.length>600000||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes.at(-2)!==255||bytes.at(-1)!==217)return fail(415);
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
   const token=crypto.randomUUID();
   await BUCKET.put(key(token),bytes,{httpMetadata:{contentType:'image/jpeg'}});
   try{
    const delegated=side==='Broker';
    const direct=delegated||req.headers.get('x-arei-direct')==='1';
    const added=await sql(`INSERT INTO listings(id,broker,home,snapshot,status,direct,representation,brokerage_bps,brokerage_from,principal,photo_hash)
      SELECT ?,?,?,?,?,?,?,?,?,o.actor,? FROM (SELECT 1) LEFT JOIN owner_codes o
      ON ?=1 AND o.code=? AND o.actor<>? AND o.issued>datetime('now','-1 day')
      WHERE (?=0 OR o.actor IS NOT NULL)
      AND (?=0 OR (SELECT COUNT(*) FROM listings WHERE broker=? AND direct=1)<5)
      AND NOT EXISTS(SELECT 1 FROM listings l WHERE l.photo_hash=? AND l.status IN ('Pending','Approved') AND ${current})`,
      token,actor,id,row.snapshot,direct&&!delegated?'Approved':'Pending',+direct,side,Number(rawBps),payer,hash,+delegated,code,actor,+delegated,+direct,actor,hash).run();
    if(!added.meta.changes){await BUCKET.delete(key(token));return fail(422)}
   }catch{await BUCKET.delete(key(token));return fail()}
   return send({ok:true})
  }
  if(op==='withdraw'){
   const owned=await sql('SELECT id FROM listings WHERE broker=? AND id=?',actor,id).first();
   if(!owned)return fail(403);
   
   await sql("UPDATE listings SET status='Declined' WHERE id=? AND broker=?",id,actor).run();
   const media=await sql('SELECT id FROM home_media WHERE listing=?',id).all();
   for(const post of media.results)await BUCKET.delete(mediaKey(post.id));
   const gone=await sql('DELETE FROM listings WHERE broker=? AND id=?',actor,id).run();
   if(!gone.meta.changes)return fail();
   await BUCKET.delete(key(id));return send({ok:true})
  }
  if(op==='approve'||op==='decline'){
   if(!admin)return fail(403);
   return await updated(sql(`UPDATE listings AS l SET status=? WHERE id=? AND principal IS NULL AND status='Pending' AND ${current}`,op==='approve'?'Approved':'Declined',id))
  }
  const value=url.searchParams.get('value');
  if(op==='ask'&&allowed.includes(value)){
   return await updated(sql(`INSERT OR IGNORE INTO interests(id,listing,buyer,purpose)
    SELECT ?,l.id,?,? FROM listings l WHERE l.id=? AND l.broker<>? AND l.principal IS NOT ? AND l.status='Approved' AND ${current}`,
    crypto.randomUUID(),actor,value,id,actor,actor))
  }
  if(['moveVisit','acceptMove','declineMove','withdrawMove'].includes(op)){
   const live=`id=? AND visit_state='Confirmed' AND unixepoch(visit_at)>unixepoch('now')
    AND listing IN (SELECT l.id FROM listings l WHERE (l.broker=? OR interests.buyer=?) AND l.status='Approved' AND ${current})`;
   if(op==='moveVisit'){
    const [old,next,...extra]=(value||'').split('|');
    const time=Date.parse(next);
    if(extra.length||!Number.isFinite(time)||new Date(time).toISOString()!==next||time%60000||
       time<=Date.now()||time>Date.now()+30*86400000||old===next)return fail(400);
    // Check the requester's own calendar only. The other side checks theirs on acceptance.
    return await updated(sql(`UPDATE interests SET move_request=json_object('key',?,'time',?,'buyer',buyer=?)
      WHERE ${live} AND visit_at=? AND (move_request IS NULL OR unixepoch(json_extract(move_request,'$.time'))<=unixepoch('now'))
      AND listing IN (SELECT l.id FROM listings l WHERE unixepoch(?)<=${lastStart30})
      AND NOT EXISTS (SELECT 1 FROM interests v JOIN listings l ON l.id=v.listing
       WHERE v.id<>interests.id AND v.visit_state='Confirmed' AND ? IN (v.buyer,l.broker)
       AND abs(unixepoch(v.visit_at)-unixepoch(?))<1800 AND l.status='Approved' AND ${current})`,
      crypto.randomUUID(),next,actor,id,actor,actor,old,next,actor,next))
   }
   const pending=`${live} AND json_extract(move_request,'$.key')=?
    AND (json_extract(move_request,'$.buyer')=(buyer=?))=?`;
   const args=[id,actor,actor,value,actor,op==='withdrawMove'?1:0];
   if(op!=='acceptMove')return await updated(sql(`UPDATE interests SET move_request=NULL WHERE ${pending}`,...args));
   const proposed="json_extract(interests.move_request,'$.time')";
   // Replace the old reservation atomically only if both schedules still allow it.
   return await updated(sql(`UPDATE interests SET visit_at=${proposed},move_request=NULL WHERE ${pending}
    AND unixepoch(${proposed})>unixepoch('now')
    AND listing IN (SELECT l.id FROM listings l WHERE unixepoch(${proposed})<=${lastStart30})
    AND ${available24(true,proposed)}`,...args))
  }
  // Keep the exact UTC slot in the update condition so a stale tab cannot confirm another visit.
  if(['propose','acceptVisit','declineVisit','cancelVisit'].includes(op)){
   if(!value||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\.000Z$/.test(value))return fail(400);
   const when=Date.parse(value);
   if(!Number.isFinite(when)||new Date(when).toISOString()!==value)return fail(400);
   const future=when-Date.now();
   if(op==='propose'){
    if(!canList)return fail(403);
    if(future<=0||future>30*86400000)return fail(400);
    return await updated(sql(`UPDATE interests SET move_request=NULL,visit_at=?,visit_state='Proposed',answer='Visit possible'
      WHERE id=? AND purpose='Request a visit' AND (visit_state NOT IN ('Confirmed','Proposed') OR julianday(visit_at)<=julianday('now'))
      AND listing IN (SELECT id FROM listings l WHERE broker=? AND status='Approved' AND ${current}
        AND unixepoch(?)<=${lastStart30})
      AND ${available24(false)}`,value,id,actor,value,value))
   }
   if(future<=0)return fail();
   if(op==='cancelVisit'){
    return await updated(sql(`UPDATE interests SET move_request=NULL,visit_state='Cancelled' WHERE id=? AND visit_at=?
     AND visit_state IN ('Proposed','Confirmed') AND listing IN (SELECT id FROM listings l
      WHERE (l.broker=? OR interests.buyer=?) AND status='Approved' AND ${current})`,id,value,actor,actor))
   }
   return await updated(sql(`UPDATE interests SET visit_state=? WHERE id=? AND buyer=? AND visit_at=?
    AND visit_state='Proposed' AND listing IN (SELECT id FROM listings l WHERE status='Approved' AND ${current}
      AND (?='declineVisit' OR unixepoch(interests.visit_at)<=${lastStart30}))
    AND (?='declineVisit' OR ${available24(true)})`,
    op==='acceptVisit'?'Confirmed':'Declined',id,actor,value,op,op,value))
  }
  if(op==='reply'&&responses.includes(value)){
   return await updated(sql(`UPDATE interests SET answer=? WHERE id=? AND (visit_state NOT IN ('Proposed','Confirmed') OR julianday(visit_at)<=julianday('now')) AND listing IN
    (SELECT id FROM listings l WHERE broker=? AND status='Approved' AND ${current})`,value,id,actor))
  }
  if(op==='cancel')return await updated(sql('DELETE FROM interests WHERE buyer=? AND id=?',actor,id));
  return fail(400)
 }catch{return fail(503)}
}
