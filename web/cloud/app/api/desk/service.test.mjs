import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handleDesk} from './service.mjs';
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('../../../drizzle/0000_broker_desks.sql',import.meta.url),'utf8'));
const db={prepare(query){
 const stmt=sql.prepare(query);
 return {bind:(...params)=>({first:()=>stmt.get(...params),run:()=>({meta:stmt.run(...params)})})}
}};
const home={id:crypto.randomUUID(),city:'Noida',place:'Sector 72',kind:'Villa',beds:'2',area:'820',source:'Sample',price:7200000,date:'2026-12-01',status:'Active'};
const buyer={id:crypto.randomUUID(),home:home.id,code:'B01',stage:'New',due:'2026-12-22'};
const state={homes:[home],requests:[buyer]};
const call=(user,body,headers={})=>handleDesk(new Request('https://site.test/api/desk',{
 method:body?'PUT':'GET',headers:{'oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@example.org','x-arei-desk':'1','content-type':'application/json',...headers},
 body:body?JSON.stringify({identity:user+'@example.org',...body}):undefined
}),db);
assert.equal((await call('')).status,401);
assert.equal((await call('',{revision:0,state})).status,401);
assert.equal((await call('a',{revision:0,state},{'sec-fetch-site':'cross-site'})).status,403);
assert.equal((await call('a',{revision:0,state})).status,200);
assert.equal((await call('a',{revision:0,state})).status,409);
assert.deepEqual((await (await call('a')).json()).state,state);
assert.deepEqual((await (await call('b')).json()).state.homes,[]);
assert.equal((await call('b',{revision:1,state})).status,409);
assert.equal((await call('a',{revision:1,state:{...state,homes:[]}})).status,422);
assert.equal((await call('a',{revision:1,state,identity:'b@example.org'})).status,409);
assert.equal((await call('a',{revision:1,state:{homes:[],requests:[]}})).status,200);
assert.equal((await call('a',{revision:1,state})).status,409);
assert.equal((await (await call('a')).json()).revision,2);
console.log('12 broker desk checks passed');
