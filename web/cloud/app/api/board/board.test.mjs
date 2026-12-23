import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {board} from './board.mjs';
const db=new DatabaseSync(':memory:');
for(const f of ['0000_broker_desks','0001_listings','0002_interests','0003_members','0007_profiles','0008_visits','0009_market','0010_commission','0011_brokerage','0012_owner_review','0013_market_trust','0014_saved_searches','0016_listing_proofs','0017_gallery','0018_checkout','0019_offers','0020_fee_review','0021_fee_record','0022_availability'])db.exec(readFileSync(new URL('../../../drizzle/'+f+'.sql',import.meta.url),'utf8'));
const pics=new Map(),env={AREI_REVIEWER:'admin@example.test',BUCKET:{
 put:(k,v)=>pics.set(k,{body:v}),get:k=>pics.get(k),delete:k=>pics.delete(k)},
 DB:{prepare(q){let s=db.prepare(q);return {all:()=>({results:s.all()}),bind:(...a)=>({first:()=>s.get(...a),all:()=>({results:s.all(...a)}),run:()=>({meta:s.run(...a)})})}}}};
const home={id:crypto.randomUUID(),city:'Noida',beds:'3',kind:'Apartment',area:'1250',date:new Date().toISOString().slice(0,10),status:'Active',source:'Private field',place:'Test',price:12500000};
const payload=()=>JSON.stringify({homes:[home],requests:[]});
db.prepare("INSERT INTO broker_desks(owner_id,revision,payload) VALUES('broker',1,?)").run(payload());
function call(user,op='',id='',value=''){
 return board(new Request('https://arei.test/api/board?'+new URLSearchParams({op,id,value,rev:1}),{
  method:op?'POST':'GET',headers:{'oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@example.test','x-arei-board':'1','content-type':'image/jpeg'},
  body:op==='submit'?new Uint8Array([255,216,255,0,255,217]):undefined}),env)
}
const read=async u=>(await call(u)).json();
assert.equal((await call('')).status,401);
assert.equal((await call('buyer','submit',home.id)).status,403);
assert.equal((await call('broker','apply','','Test agency')).status,200);
const ticket=(await read('admin')).applications[0].ticket;
assert.equal((await call('broker','grant',ticket)).status,403);
assert.equal((await call('admin','grant',ticket)).status,200);
assert.equal((await read('broker')).canList,true);
assert.equal((await call('broker','submit',home.id)).status,403);
db.prepare("DELETE FROM broker_applications WHERE actor='broker'").run();
db.prepare("INSERT INTO arei_profiles(actor,nickname,interest) VALUES ('broker','Test','Sell')").run();
assert.equal((await call('broker','submit',home.id)).status,200);
db.prepare("INSERT INTO broker_applications(actor,ticket,agency,status) VALUES('broker',?,'Test agency','Broker')").run(ticket);
assert.equal((await read('buyer')).cards.length,0);
const {id}= (await read('admin')).cards[0];
assert.equal((await call('buyer','',id)).status,404);
assert.equal((await call('broker','approve',id)).status,403);
assert.equal((await call('admin','approve',id)).status,200);
assert.equal((await call('buyer','',id)).status,200);
const profile=(await read('buyer')).cards[0];
assert.equal(profile.approvedBroker,1);
assert(!('broker' in profile || 'agency' in profile));
assert(!JSON.stringify(await read('buyer')).includes('Private field'));
assert.equal((await call('broker','ask',id,'Request a visit')).status,409);
assert.equal((await call('buyer','ask',id,'Request a visit')).status,200);
assert.equal((await call('buyer','ask',id,'Request a visit')).status,409);
const msg=(await read('broker')).messages[0];
assert.equal((await read('other')).messages.length,0);
assert.equal((await call('other','reply',msg.id,'Available')).status,403);
assert.equal((await call('broker','reply',msg.id,'Visit possible')).status,200);
assert.equal((await read('buyer')).messages[0].answer,'Visit possible');
const slot=n=>new Date(Math.floor((Date.now()+n*86400000)/60000)*60000).toISOString();
const first=slot(1),second=slot(2);
db.exec('SAVEPOINT visit30');
const day30=(await read('buyer')).messages[0].validThrough;
assert.ok(day30);
const final30=new Date(day30+'T23:30:00+05:30').toISOString();
const late30=new Date(Date.parse(final30)+60000).toISOString();
assert.equal((await call('broker','propose',msg.id,late30)).status,409);
assert.equal((await call('broker','propose',msg.id,final30)).status,200);
assert.equal((await call('buyer','acceptVisit',msg.id,final30)).status,200);
// Older deployments allowed proposals beyond the expiry date. Decline must still work.
db.prepare("UPDATE interests SET visit_state='Proposed',visit_at=? WHERE id=?").run(late30,msg.id);
assert.equal((await call('buyer','acceptVisit',msg.id,late30)).status,409);
assert.equal((await call('buyer','declineVisit',msg.id,late30)).status,200);
db.exec('ROLLBACK TO visit30; RELEASE visit30');
console.log('IST expiry boundary, confirmation and stale proposal rejection passed');
assert.equal(msg.place,'Test');
assert.equal(msg.city,'Noida');
assert.equal((await call('buyer','propose',msg.id,first)).status,403);
assert.equal((await call('broker','propose',msg.id,slot(-1))).status,400);
assert.equal((await call('broker','propose',msg.id,slot(32))).status,400);
assert.equal((await call('broker','propose',msg.id,first)).status,200);
assert.equal((await call('other','acceptVisit',msg.id,first)).status,409);
assert.equal((await call('broker','acceptVisit',msg.id,first)).status,409);
assert.equal((await call('buyer','declineVisit',msg.id,first)).status,200);
assert.equal((await call('broker','propose',msg.id,second)).status,200);
assert.equal((await call('buyer','acceptVisit',msg.id,first)).status,409);
assert.equal((await call('other','ask',id,'Request a visit')).status,200);
const otherVisit=(await read('other')).messages[0].id;
const offset24=n=>new Date(Date.parse(second)+n*60000).toISOString();
assert.equal((await call('broker','propose',otherVisit,offset24(29))).status,200);
assert.equal((await call('buyer','acceptVisit',msg.id,second)).status,200);
assert.equal((await call('other','acceptVisit',otherVisit,offset24(29))).status,409);
assert.equal((await call('other','declineVisit',otherVisit,offset24(29))).status,200);
assert.equal((await call('broker','propose',otherVisit,offset24(-29))).status,409);
assert.equal((await call('broker','propose',otherVisit,offset24(30))).status,200);
assert.equal((await call('other','acceptVisit',otherVisit,offset24(30))).status,200);
assert.equal((await call('other','cancelVisit',otherVisit,offset24(30))).status,200);
assert.equal((await call('other','cancel',otherVisit)).status,200);
console.log('Overlapping visits blocked, decline and adjacent slots passed');
assert.equal((await read('broker')).messages[0].visit_state,'Confirmed');
assert.equal((await call('broker','reply',msg.id,'Unavailable')).status,409);
assert.equal((await call('other','cancelVisit',msg.id,second)).status,409);
assert.equal((await call('broker','cancelVisit',msg.id,second)).status,200);
assert.equal((await read('buyer')).messages[0].visit_state,'Cancelled');
assert.equal((await read('admin')).messages.length,0);
assert.equal((await call('admin','suspend',ticket)).status,200);
assert.equal((await read('buyer')).messages.length,0);
assert.equal((await read('buyer')).cards.length,0);
assert.equal((await call('admin','restore',ticket)).status,200);
assert.equal((await read('buyer')).cards.length,1);
home.price++;
db.prepare('UPDATE broker_desks SET payload=?').run(payload());
assert.equal((await read('buyer')).cards.length,0);
assert.equal((await call('buyer','',id)).status,404);
assert.equal((await call('admin','withdraw',id)).status,403);
assert.equal((await call('broker','withdraw',id)).status,200);
assert.equal(pics.size,0);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM interests').get().n,0);
console.log('Board lifecycle passed');

// Self-service flow. No admin action is needed for the seller or buyer.
db.prepare("INSERT INTO arei_profiles(actor,nickname,interest) VALUES ('owner','Owner','Sell')").run();
db.prepare("INSERT INTO broker_desks(owner_id,revision,payload) VALUES('owner',1,?)").run(payload());
async function direct(u,op,id,data,extra={}){
 return board(new Request('https://arei.test/api/board?'+new URLSearchParams({op,id,rev:1}),{
  method:op==='thread'?'GET':'POST',headers:{'oai-authenticated-user-id':u,'oai-authenticated-user-email':u+'@example.test','x-arei-board':'1','x-arei-direct':'1',...extra,'content-type':op==='submit'?'image/jpeg':'application/json'},
  body:op==='submit'?new Uint8Array([255,216,255,0,255,217]):JSON.stringify(data)}),env)
}
assert.equal((await direct('owner','submit',home.id,null,{'x-arei-side':'Owner'})).status,200);
const listed=(await read('buyer')).cards[0];
const day29=n=>new Date(Date.now()+330*60000+n*86400000).toISOString().slice(0,10);
function age29(id,account,days){
 const entry=db.prepare('SELECT snapshot FROM listings WHERE id=?').get(id);
 const item=JSON.parse(entry.snapshot); item.date=day29(-days);
 db.prepare('UPDATE listings SET snapshot=?,renewed_on=NULL WHERE id=?').run(JSON.stringify(item),id);
 db.prepare('UPDATE broker_desks SET payload=? WHERE owner_id=?').run(JSON.stringify({homes:[item],requests:[]}),account)
}
db.exec('SAVEPOINT test29');
for(const days of [22,30]){
 age29(listed.id,'owner',days);
 assert.equal((await call('owner','renew',listed.id)).status,409)
}
age29(listed.id,'owner',23);
assert.equal((await read('buyer')).cards[0].dueSoon,1);
for(const user of ['buyer','admin','other'])assert.equal((await call(user,'renew',listed.id)).status,409);
assert.equal((await call('owner','renew',listed.id)).status,200);
assert.equal((await call('owner','renew',listed.id)).status,409);
const renewed29=(await read('buyer')).cards[0];
assert.equal(renewed29.date,day29(-23));
assert.equal(renewed29.validThrough,day29(29));
assert.equal(renewed29.renewed_on,day29(0));
assert.equal(renewed29.dueSoon,0);
db.exec('ROLLBACK TO test29; RELEASE test29');
env.AREI_PROOF_KEY=Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64');
const jpeg22=new Uint8Array([255,216,255,...new Uint8Array(180),255,217]);
function upload22(user,id,body=jpeg22,redacted='1'){
 return board(new Request('https://arei.test/api/board?op=uploadProof&id='+id,{method:'POST',body,headers:{
  'oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@example.test','x-arei-board':'1',
  'content-type':'image/jpeg','x-arei-document':'Deed','x-arei-redacted':redacted
 }}),env)
}
assert.equal((await upload22('buyer',listed.id)).status,403);
assert.equal((await upload22('owner',listed.id,jpeg22,'0')).status,400);
assert.equal((await upload22('owner',listed.id,new Uint8Array(170))).status,415);
assert.equal((await upload22('owner',listed.id)).status,200);
assert.equal((await upload22('owner',listed.id)).status,409);
const doc22=(await read('admin')).proofQueue[0];
assert(!('payload' in doc22||'owner' in doc22));
assert(!(await read('buyer')).proofQueue);
assert(!JSON.stringify(await read('buyer')).includes(doc22.ticket));
assert.notDeepEqual(db.prepare('SELECT payload FROM listing_proofs').get().payload,jpeg22);
for(const who of ['buyer','other','broker','owner']){
 assert.equal((await call(who,'readProof',doc22.ticket)).status,403);
 assert.equal((await call(who,'acceptProof',doc22.ticket)).status,403)
}
assert.deepEqual(new Uint8Array(await (await call('admin','readProof',doc22.ticket)).arrayBuffer()),jpeg22);
assert.equal((await call('admin','replaceProof',doc22.ticket)).status,200);
assert.equal(db.prepare('SELECT payload FROM listing_proofs').get().payload,null);
assert.equal((await upload22('owner',listed.id)).status,200);
assert.equal((await call('admin','acceptProof',doc22.ticket)).status,409);
const reloaded=(await read('owner')).myProofs[0];
assert.equal((await call('admin','acceptProof',reloaded.ticket)).status,200);
assert.equal((await call('admin','readProof',reloaded.ticket)).status,404);
assert.equal((await read('buyer')).cards[0].proofReviewed,1);
assert.equal((await call('other','removeProof',reloaded.ticket)).status,409);
assert.equal((await call('owner','removeProof',reloaded.ticket)).status,200);
assert.equal((await read('buyer')).cards[0].proofReviewed,0);
assert.equal(listed.direct,1);
assert.equal(listed.status,'Approved');
assert.equal((await call('buyer','ask',listed.id,'Ask about price')).status,200);
const mid=(await read('buyer')).messages[0].id;
assert.equal((await direct('other','chat',mid,{text:'hello'})).status,409);
assert.equal((await direct('buyer','chat',mid,{text:'What is included?'})).status,200);
assert.equal((await direct('owner','chat',mid,{text:'Parking'})).status,200);
assert.equal((await direct('admin','thread',mid)).status,404);
assert.equal((await read('buyer')).messages[0].unread,1);
assert.equal((await call('other','seen',mid,'1')).status,409);
assert.equal((await call('buyer','seen',mid,'2')).status,409);
assert.equal((await call('buyer','seen',mid,'1')).status,200);
assert.equal((await read('buyer')).messages[0].unread,0);
assert.equal((await read('owner')).messages[0].unread,1);
assert.equal((await (await direct('buyer','thread',mid)).json()).length,2);
const offer26=async (u,action,price,previous='')=>(await direct(u,'offer',mid,{action,price,previous})).status;
const latest26=async()=>JSON.parse((await (await direct('buyer','thread',mid)).json()).at(-1).offer_event);
assert.equal(await offer26('other','open',7500000),409);
assert.equal(await offer26('owner','open',7500000),409);
assert.equal(await offer26('buyer','open',-1),400);
assert.equal(await offer26('buyer','open',7500000),200);
const first26=await latest26();
const offer28=async user=>(await read(user)).messages.find(x=>x.id===mid)?.offer;
assert.deepEqual(await offer28('buyer'),{action:'open',price:7500000,mine:true});
assert.deepEqual(await offer28('owner'),{action:'open',price:7500000,mine:false});
assert.equal(await offer28('other'),undefined);
assert.equal(await offer28('admin'),undefined);
assert.equal(await offer26('buyer','agree',7500000,first26.id),409);
assert.equal(await offer26('owner','withdraw',7500000,first26.id),409);
assert.equal(await offer26('owner','counter',7800000,first26.id),200);
assert.equal(await offer26('owner','agree',7500000,first26.id),409);
const counter26=await latest26();
assert.equal((await direct('owner','chat',mid,{text:'Please review the price'})).status,200);
assert.deepEqual(await offer28('buyer'),{action:'counter',price:7800000,mine:false});
assert.equal((await offer28('owner')).mine,true);
assert.equal(await offer26('buyer','agree',7500000,counter26.id),409);
assert.equal(await offer26('buyer','agree',7800000,counter26.id),200);
assert.equal(await offer26('buyer','agree',7800000,counter26.id),409);
assert.equal((await read('owner')).sales.length,0);
assert.equal((await offer28('buyer')).action,'agree');
assert.equal(await offer26('buyer','open',8100000,(await latest26()).id),200);
assert.equal(await offer26('buyer','withdraw',8100000,(await latest26()).id),200);
assert.equal(await offer26('buyer','open',8200000,(await latest26()).id),200);
assert.equal(await offer26('owner','decline',8200000,(await latest26()).id),200);
assert.equal((await direct('other','thread',mid)).status,404);
console.log('Offer permissions, counter, changed price, stale reply, withdrawal, decline and no auto-sale passed');
const price={price:8300000,bps:50,reviewed:true,quotedPaise:4150000};
assert.equal((await direct('buyer','rate','',{bps:100,revision:0})).status,403);
assert.equal((await direct('admin','rate','',{bps:-1,revision:0})).status,400);
assert.equal((await direct('owner','reportSale',mid,{...price,bps:0,quotedPaise:0})).status,409);
assert.equal((await direct('buyer','reportSale',mid,price)).status,409);
for(const patch of [{reviewed:false},{reviewed:undefined},{quotedPaise:0},{price:8400000}]){
 assert.equal((await direct('owner','reportSale',mid,{...price,...patch})).status,422);
}
assert.equal((await direct('owner','reportSale',mid,price)).status,200);
assert.equal((await direct('buyer','rejectSale',mid,price)).status,200);
assert.equal(db.prepare('SELECT fee_reviewed_at FROM interests WHERE id=?').get(mid).fee_reviewed_at,null);
assert.equal((await direct('owner','reportSale',mid,price)).status,200);
const reviewed27=db.prepare('SELECT fee_reviewed_at FROM interests WHERE id=?').get(mid).fee_reviewed_at;
assert.ok(reviewed27);
assert.equal(await offer28('buyer'),null);
console.log('Inbox offer visibility, reply direction, ordinary messages and sale priority passed');
assert.equal(await offer26('buyer','open',8200000,(await latest26()).id),409);
assert.equal((await direct('admin','rate','',{bps:100,revision:0})).status,200);
assert.equal((await direct('admin','rate','',{bps:80,revision:0})).status,409);
assert.equal((await direct('buyer','confirmSale',mid,{...price,bps:100})).status,409);
assert.equal((await direct('owner','confirmSale',mid,price)).status,409);
assert.equal((await direct('buyer','confirmSale',mid,{price:8300001,bps:50})).status,409);
assert.equal((await direct('buyer','confirmSale',mid,price)).status,200);
assert.equal((await direct('buyer','confirmSale',mid,price)).status,409);
assert.equal((await read('buyer')).cards.length,0);
assert.equal((await read('other')).sales.length,0);
assert.equal((await read('other')).totals,undefined);
assert.deepEqual((await read('admin')).totals,{deals:1,volume:8300000});
assert.equal((await read('owner')).sales.length,1);
console.log('Direct listing, private chat, bilateral sale reports and aggregate totals passed');
const summary=await read('admin');
assert.equal(summary.ledger[0].fee_reviewed_at,reviewed27);
assert.equal((await read('owner')).sales[0].fee_reviewed_at,reviewed27);
assert.equal((await read('buyer')).sales[0].fee_reviewed_at,null);
console.log('Fee review, mismatch, rejection, locked record and viewer privacy passed');
assert.equal(summary.policy.bps,100);
assert.equal(summary.ledger.length,1);
assert.equal(summary.ledger[0].fee_bps,50);
assert.equal(summary.earnings.calculated,4150000);
assert.equal((await read('owner')).sales[0].fee_paise,4150000);
assert.equal((await read('other')).ledger,undefined);
assert.equal((await direct('owner','testPayment',listed.id)).status,503);
env.AREI_TEST_KEY_ID='rzp_live_invalid';env.AREI_TEST_KEY_SECRET='fictional';
assert.equal((await direct('owner','testPayment',listed.id)).status,503);
env.AREI_TEST_KEY_ID='rzp_test_dummy';
assert.equal((await direct('buyer','testPayment',listed.id)).status,409);
const realFetch=globalThis.fetch;
let link,count=0;
try{
 globalThis.fetch=async (url,opts)=>{
  assert(url.startsWith('https://api.razorpay.com/v1/payment_links/'));
  if(opts.method==='GET')return Response.json({payment_links:link?[link]:[]});
  count++;
  link={...JSON.parse(opts.body),status:'created',short_url:'https://rzp.io/i/demo'};
  assert.equal(link.amount,4150000);
  return Response.json(link)
 };
 const test=()=>direct('owner','testPayment',listed.id,{amount:1,status:'paid'});
 assert.equal((await (await test()).json()).status,'created');
 assert.equal((await (await test()).json()).status,'created');
 assert.equal(count,1);
 link.status='paid';link.amount_paid=1;
 assert.equal((await test()).status,409);
 assert.equal((await read('admin')).earnings.simulated,0);
 link.amount_paid=4150000;
 assert.equal((await (await test()).json()).status,'paid');
 assert.equal((await (await test()).json()).status,'paid');
 assert.equal((await read('admin')).earnings.simulated,4150000);
}finally{globalThis.fetch=realFetch}
console.log('Rate locking, automatic commission, isolation, replay and mock provider checks passed');
const headers={'x-arei-side':'Broker','x-arei-brokerage':'125','x-arei-payer':'Owner','x-arei-mandate':'1'};
assert.equal((await direct('owner','submit',home.id,null,headers)).status,403);
assert.equal((await direct('broker','submit',home.id,null,{...headers,'x-arei-mandate':'0'})).status,400);
assert.equal((await direct('broker','submit',home.id,null,{...headers,'x-arei-brokerage':'1001'})).status,400);
assert.equal((await direct('broker','submit',home.id,null,headers)).status,422);
assert.equal((await call('buyer','ownerCode')).status,403);
await call('owner','ownerCode');
headers['x-arei-owner-code']=(await read('owner')).ownerCode;
assert.ok(headers['x-arei-owner-code']);
assert.equal((await direct('broker','submit',home.id,null,headers)).status,200);
const request=(await read('owner')).cards.find(x=>x.represented);
assert.equal(request.agent,'Test agency');
db.prepare("INSERT INTO broker_desks(owner_id,revision,payload) VALUES('admin',1,?)").run(payload());
assert.equal((await direct('admin','submit',home.id,null,{'x-arei-side':'Owner'})).status,422);
assert.equal((await read('buyer')).cards.some(x=>x.id===request.id),false);
assert.equal((await call('buyer','',request.id)).status,404);
assert.equal((await call('owner','',request.id)).status,200);
for(const user of ['buyer','admin','broker'])assert.equal((await call(user,'authorize',request.id)).status,409);
assert.equal((await call('admin','approve',request.id)).status,409);
assert.equal((await call('owner','authorize',request.id)).status,200);
assert.equal((await call('owner','ask',request.id,'Ask about price')).status,409);
assert.equal((await call('owner','revoke',request.id)).status,200);
assert.equal((await call('buyer','',request.id)).status,404);
await call('broker','withdraw',request.id);
assert.equal((await direct('broker','submit',home.id,null,headers)).status,200);
const rejected=(await read('owner')).cards.find(x=>x.represented);
assert.equal((await call('owner','refuse',rejected.id)).status,200);
assert.equal((await call('owner','authorize',rejected.id)).status,409);
await call('broker','withdraw',rejected.id);
await call('owner','ownerCode');
assert.equal((await direct('broker','submit',home.id,null,headers)).status,422);
headers['x-arei-owner-code']=(await read('owner')).ownerCode;
assert.equal((await direct('broker','submit',home.id,null,headers)).status,200);
const next=(await read('owner')).cards.find(x=>x.represented);
assert.equal((await call('owner','authorize',next.id)).status,200);
const prefs={city:'Noida',place:'Test',beds:'',max:'120'};
assert.equal((await direct('buyer','saveSearch','',{...prefs,max:'-1'})).status,400);
assert.equal((await direct('buyer','saveSearch','',prefs)).status,200);
assert.equal((await direct('buyer','saveSearch','',prefs)).status,409);
const saved=(await read('buyer')).searches[0];
assert.equal(saved.matches.length,0);
assert.equal((await read('other')).searches.length,0);
assert.equal((await call('other','deleteSearch',saved.id)).status,409);
assert.equal((await call('other','markSearch',saved.id)).status,404);
await call('broker','withdraw',next.id);
const previousAsk=home.price;home.price=11000000;
db.prepare("UPDATE broker_desks SET payload=? WHERE owner_id='broker'").run(payload());
assert.equal((await direct('broker','submit',home.id,null,headers)).status,200);
assert.equal((await read('buyer')).searches[0].matches.length,0);
const repost=(await read('owner')).cards.find(x=>x.represented);
assert.equal((await call('owner','authorize',repost.id)).status,200);
const found=(await read('buyer')).searches[0];
assert.equal(found.matches[0].drop,previousAsk-home.price);
assert.equal(found.matches[0].isNew,true);
assert(!('baseline' in found));
assert.equal((await call('buyer','markSearch',saved.id)).status,200);
assert.equal((await read('buyer')).searches[0].matches[0].drop,0);
const advanced={...prefs,kind:'Apartment',side:'Broker',min:'110',area:'1250',beds:'3'};
for(const extra of [{min:'121'},{area:'-1'},{side:'Admin'},{kind:'Castle'}]){
 assert.equal((await direct('buyer','saveSearch','',{...advanced,...extra})).status,400)
}
for(const extra of [{},{min:'111'},{side:'Owner'},{area:'1251'},{kind:'Villa'}]){
 assert.equal((await direct('buyer','saveSearch','',{...advanced,...extra})).status,200);
 const result=(await read('buyer')).searches.find(x=>x.filters.kind);
 assert.equal(result.matches.length,Object.keys(extra).length?0:1);
 assert.equal((await call('buyer','deleteSearch',result.id)).status,200)
}
console.log('Price band, property type, area and advertiser search checks passed');
const property=(await read('buyer')).cards[0];
const gallery23=(user,op,post={},body,caption='आँगन',type='image/jpeg',listing=property.id)=>board(new Request('https://arei.test/api/board?'+new URLSearchParams({op,id:listing,media:post.id||'',version:post.version||1}),{
 method:['gallery','media'].includes(op)?'GET':'POST',headers:{'oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@example.test','x-arei-board':'1','x-arei-share':'1','x-arei-caption':encodeURIComponent(caption),'Content-Type':type},body}),env);
const galleryList=async user=>(await (await gallery23(user,'gallery')).json()).posts;
assert.equal((await gallery23('buyer','postMedia',{},jpeg22)).status,403);
assert.equal((await gallery23('broker','postMedia',{},jpeg22,'','video/mp4')).status,415);
assert.equal((await gallery23('broker','postMedia',{},jpeg22)).status,200);
const pending=(await galleryList('owner'))[0];
assert.equal(pending.caption,'आँगन');
assert.equal((await galleryList('buyer')).length,0);
assert.equal((await gallery23('buyer','media',pending)).status,404);
assert.equal((await gallery23('broker','publishMedia',pending)).status,403);
assert.equal((await gallery23('owner','publishMedia',pending)).status,200);
const published=(await galleryList('buyer'))[0];
assert.equal((await gallery23('owner','coverMedia',published)).status,200);
assert.deepEqual(new Uint8Array(await (await call('buyer','',property.id)).arrayBuffer()),jpeg22);
assert.equal((await gallery23('buyer','like',published)).status,200);
assert.equal((await gallery23('buyer','like',published)).status,409);
assert.equal((await galleryList('buyer'))[0].likes,1);
assert.equal((await gallery23('buyer','unlike',published)).status,200);
assert.equal((await gallery23('broker','caption',published,null,'New')).status,200);
assert.equal((await galleryList('buyer')).length,0);
assert.equal((await gallery23('owner','publishMedia',published)).status,409);
assert.equal((await gallery23('owner','deleteMedia',(await galleryList('owner'))[0])).status,200);
const movie=new Uint8Array([0,0,0,20,102,116,121,112,...new Uint8Array(200)]);
assert.equal((await gallery23('owner','postMedia',{},movie,'Tour','video/mp4')).status,200);
const tour=(await galleryList('buyer'))[0];
assert.equal((await gallery23('buyer','media',tour)).headers.get('Content-Type'),'video/mp4');
assert.equal((await gallery23('owner','coverMedia',tour)).status,409);
assert.equal((await gallery23('broker','deleteMedia',tour)).status,409);
for(let n=0;n<5;n++)assert.equal((await gallery23('owner','postMedia',{},jpeg22)).status,200);
assert.equal((await gallery23('owner','postMedia',{},jpeg22)).status,409);
console.log('Gallery visibility, cover, caption approval, video, likes and quota passed');
assert.equal(property.representation,'Broker');
assert.equal((await upload22('broker',property.id)).status,403);
assert.equal((await upload22('owner',property.id)).status,200);
const linked22=(await read('owner')).myProofs[0];
assert.equal((await call('broker','readProof',linked22.ticket)).status,403);
db.prepare("UPDATE listing_proofs SET submitted=datetime('now','-8 days')").run();
assert.equal((await call('admin','readProof',linked22.ticket)).status,404);
assert.equal((await read('owner')).myProofs[0].status,'Replace');
assert.equal(db.prepare('SELECT payload FROM listing_proofs').get().payload,null);
console.log('Private proof isolation, resubmission, review status, encryption and expiry passed');
assert.equal((await call('buyer','review',property.id,'5:Helpful visits')).status,409);
assert.equal((await call('broker','flag',property.id,'Wrong price')).status,409);
assert.equal((await call('buyer','flag',property.id,'Wrong price')).status,200);
assert.equal((await call('buyer','flag',property.id,'Wrong price')).status,409);
assert.equal((await call('other','flag',property.id,'Payment demand')).status,200);
assert.equal((await read('broker')).flags,undefined);
const flag=(await read('admin')).flags[0];
assert.equal(flag.reports,2);
assert.equal((await call('buyer','dismissFlag',flag.ticket)).status,403);
assert.equal((await call('admin','dismissFlag',flag.ticket)).status,200);
assert.equal((await read('admin')).flags.length,1);
assert.equal(property.brokerage_from,'Owner');
assert.equal(property.brokerage_bps,125);
assert.equal((await call('buyer','ask',property.id,'Ask about price')).status,200);
const thread=(await read('broker')).messages[0];
assert.equal(thread.brokerage_bps,125);
db.exec('SAVEPOINT broker29');
age29(property.id,'broker',29);
assert.equal((await call('broker','renew',property.id)).status,409);
db.prepare('UPDATE interests SET reported_price=5000000 WHERE id=?').run(thread.id);
assert.equal((await call('owner','renew',property.id)).status,409);
db.prepare('UPDATE interests SET reported_price=NULL WHERE id=?').run(thread.id);
assert.equal((await call('owner','renew',property.id)).status,200);
assert.equal((await read('broker')).messages[0].id,thread.id);
assert.equal((await read('buyer')).messages.find(m=>m.id===thread.id).validThrough,day29(29));
db.exec('ROLLBACK TO broker29; RELEASE broker29');
console.log('Renewal window, owner access, pending sale, original date and inbox continuity passed');
const deal={price:5000000,bps:100,reviewed:true,quotedPaise:5000000,brokerage_bps:0};
assert.equal((await direct('broker','reportSale',thread.id,deal)).status,200);
assert.equal((await direct('buyer','confirmSale',thread.id,deal)).status,200);
const receipt=(await read('broker')).sales[0];
assert.equal(receipt.brokerage_paise,6250000);
assert.equal(receipt.fee_paise,5000000);
assert.equal((await read('admin')).earnings.brokerage,6250000);
assert.equal((await read('owner')).sales[0].brokerage_paise,0);
console.log('Broker mandate, owner isolation, rate bounds and separate commissions passed');

for(const who of ['admin','other','broker'])assert.equal((await call(who,'review',property.id,'5:Helpful visits')).status,409);
assert.equal((await call('buyer','review',property.id,'6:Helpful visits')).status,400);
assert.equal((await call('buyer','review',property.id,'4:Helpful visits')).status,200);
assert.equal((await call('buyer','review',property.id,'5:Helpful visits')).status,409);
assert.equal((await call('buyer','review',listed.id,'5:Helpful visits')).status,409);
const scored=(await read('broker')).cards.find(c=>c.id===property.id);
assert.equal(scored.rating,4);
assert.equal(scored.ratings,1);
assert.equal(scored.feedback,'Helpful visits');
assert.equal((await read('admin')).flags.length,0);
console.log('Unread counts, private reports, moderation and buyer-only reviews passed');

assert.equal((await read('buyer')).searches[0].matches.length,0);
assert.equal((await read('buyer')).performance,undefined);
assert.equal((await read('broker')).performance.rating,4);
assert.equal((await read('broker')).performance.deals,1);
assert.equal((await call('buyer','deleteSearch',saved.id)).status,200);
console.log('Private saved searches, price reductions, sale exclusion and broker stats passed')

assert.equal((await gallery23('buyer','media',tour)).status,404);

const sim23=(user,outcome='Success',fee=receipt.fee_paise)=>direct(user,'simulate',property.id,{outcome,fee});
assert.equal((await sim23('broker')).status,409);
delete env.AREI_TEST_KEY_ID;
for(const person of ['buyer','admin','owner','other'])assert.equal((await sim23(person)).status,409);
assert.equal((await sim23('broker','Success',1)).status,409);
assert.equal((await sim23('broker','Real')).status,400);
for(const state of ['Failed','Cancelled'])assert.equal((await sim23('broker',state)).status,200);
const open23=await read('broker');
assert.equal(open23.paymentSummary.pending,5000000);
assert.equal(open23.paymentSummary.brokerage,6250000);
assert.equal(open23.attempts.length,2);
assert.equal((await read('admin')).earnings.pending,1);
assert.deepEqual((await Promise.all([sim23('broker'),sim23('broker')])).map(x=>x.status).sort(),[200,409]);
const paid23=await read('broker');
assert.equal(paid23.paymentSummary.pending,0);
assert.equal(paid23.paymentSummary.completed,5000000);
assert.equal(paid23.sales[0].receipt,paid23.attempts[0].reference);
assert.equal((await read('buyer')).attempts.length,0);
assert.equal((await read('buyer')).sales.find(s=>s.listing===property.id).receipt,null);
assert.equal((await read('buyer')).months,undefined);
assert.equal((await read('admin')).earnings.simulated,9150000);
assert.equal((await read('admin')).earnings.local,5000000);
assert.equal((await read('admin')).months[0].completed,9150000);
assert.equal(db.prepare('SELECT test_paid_at FROM sale_reports WHERE listing=?').get(property.id).test_paid_at,null);
console.log('Test checkout, retry, duplicate prevention, receipt privacy and monthly totals passed');
