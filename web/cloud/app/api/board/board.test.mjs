import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {board} from './board.mjs';
const db=new DatabaseSync(':memory:');
for(const f of ['0000_broker_desks','0001_listings','0002_interests','0003_members','0008_visits'])db.exec(readFileSync(new URL('../../../drizzle/'+f+'.sql',import.meta.url),'utf8'));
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
