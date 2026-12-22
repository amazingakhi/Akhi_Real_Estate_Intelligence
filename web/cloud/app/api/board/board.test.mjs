import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {board} from './board.mjs';
const db=new DatabaseSync(':memory:');
for(const f of ['0000_broker_desks','0001_listings','0002_interests','0003_members','0007_profiles','0008_visits','0009_market','0010_commission','0011_brokerage'])db.exec(readFileSync(new URL('../../../drizzle/'+f+'.sql',import.meta.url),'utf8'));
const pics=new Map(),env={AREI_REVIEWER:'admin@example.test',BUCKET:{
 put:(k,v)=>pics.set(k,{body:v}),get:k=>pics.get(k),delete:k=>pics.delete(k)},
 DB:{prepare(q){let s=db.prepare(q);return {all:()=>({results:s.all()}),bind:(...a)=>({first:()=>s.get(...a),all:()=>({results:s.all(...a)}),run:()=>({meta:s.run(...a)})})}}}};
const home={id:crypto.randomUUID(),city:'Noida',date:new Date().toISOString().slice(0,10),status:'Active',source:'Private field',place:'Test',price:12500000};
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
assert.equal((await call('broker','submit',home.id)).status,200);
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
assert.equal((await call('buyer','acceptVisit',msg.id,second)).status,200);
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
assert.equal(listed.direct,1);
assert.equal(listed.status,'Approved');
assert.equal((await call('buyer','ask',listed.id,'Ask about price')).status,200);
const mid=(await read('buyer')).messages[0].id;
assert.equal((await direct('other','chat',mid,{text:'hello'})).status,409);
assert.equal((await direct('buyer','chat',mid,{text:'What is included?'})).status,200);
assert.equal((await direct('owner','chat',mid,{text:'Parking'})).status,200);
assert.equal((await direct('admin','thread',mid)).status,404);
assert.equal((await (await direct('buyer','thread',mid)).json()).length,2);
const price={price:8300000,bps:50};
assert.equal((await direct('buyer','rate','',{bps:100,revision:0})).status,403);
assert.equal((await direct('admin','rate','',{bps:-1,revision:0})).status,400);
assert.equal((await direct('owner','reportSale',mid,{...price,bps:0})).status,409);
assert.equal((await direct('buyer','reportSale',mid,price)).status,409);
assert.equal((await direct('owner','reportSale',mid,price)).status,200);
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
assert.equal((await direct('broker','submit',home.id,null,headers)).status,200);
const property=(await read('buyer')).cards[0];
assert.equal(property.representation,'Broker');
assert.equal(property.brokerage_from,'Owner');
assert.equal(property.brokerage_bps,125);
assert.equal((await call('buyer','ask',property.id,'Ask about price')).status,200);
const thread=(await read('broker')).messages[0];
assert.equal(thread.brokerage_bps,125);
const deal={price:5000000,bps:100,brokerage_bps:0};
assert.equal((await direct('broker','reportSale',thread.id,deal)).status,200);
assert.equal((await direct('buyer','confirmSale',thread.id,deal)).status,200);
const receipt=(await read('broker')).sales[0];
assert.equal(receipt.brokerage_paise,6250000);
assert.equal(receipt.fee_paise,5000000);
assert.equal((await read('admin')).earnings.brokerage,6250000);
assert.equal((await read('owner')).sales[0].brokerage_paise,0);
console.log('Broker mandate, owner isolation, rate bounds and separate commissions passed');
