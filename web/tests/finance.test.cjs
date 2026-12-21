const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const base=['../public','../dist'].map(x=>path.resolve(__dirname,x)).find(d=>fs.existsSync(path.join(d,'finance.js')));
const {similarHomes,analyseHome}=vm.runInNewContext(fs.readFileSync(path.join(base,'finance.js'),'utf8')+'\n;({similarHomes,analyseHome})');
const data=require(path.join(base,'data.json')).rows;
const input={price:10000000,down:2000000,rate:8.5,term:20,rent:30000,expenses:3000,vacancy:1,fees:500000,growth:0,years:5,selling:0};
const loan=analyseHome(input);
assert.equal(Math.round(loan.emi),69426);
assert.equal(loan.net,294000);
assert.equal(loan.grossYield,3.6);
assert.equal(loan.netYield,2.8);
assert.equal(loan.schedule.at(-1).remaining,0);
assert(Math.abs(loan.interest-loan.schedule.at(-1).interest)<.01);
assert(Math.abs(loan.profit-(loan.net*5-loan.schedule[4].interest-input.fees))<.01);
const zero=analyseHome({...input,rate:0,term:1,years:2});
assert.equal(zero.interest,0);
assert.equal(zero.outstanding,0);
assert.equal(zero.profit,88000);
assert.equal(analyseHome({...input,down:input.price}).emi,0);
assert.equal(analyseHome({...input,vacancy:12}).breakEven,null);
assert.throws(()=>analyseHome({...input,down:input.price+1}));
assert.equal(similarHomes(Array(60).fill(data[0]),...data[0].slice(1,5)),null);
console.log(similarHomes(data,'Sector 79','Apartment',3,1500));
const unique=[...new Map(data.filter(r=>r[0]==='Gurugram').map(x=>[JSON.stringify(x.slice(0,6)),x])).values()];
const errors=[];
for(const [,p,t,b,a,y] of unique){
 const e=similarHomes(unique,p,t,b,a,a+'|'+y);
 if(e)errors.push(Math.abs(e.price/y-1)*100)
}
errors.sort((a,b)=>a-b);
console.log('All calculator checks passed. Unique rows, leave-one-out coverage and median absolute percentage error:',unique.length,errors.length,(errors[Math.floor((errors.length-1)/2)]+errors[Math.floor(errors.length/2)])/2)
