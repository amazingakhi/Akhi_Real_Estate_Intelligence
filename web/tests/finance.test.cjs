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

// Phase 11 reuses the calculator for individual archive records.
const compareSource=fs.readFileSync(path.join(base,'app.js'),'utf8');
const comparisonLoan=vm.runInNewContext(compareSource.slice(compareSource.indexOf('function comparisonLoan'),compareSource.indexOf('function initShortlist'))+';comparisonLoan',{analyseHome});
const row=['Gurugram','Test','Flat',2,1000,10000000];
const normal=comparisonLoan(row,20,8.5,20);
assert.equal(Math.round(normal.emi),69426);
assert.equal(normal.unit,10000);
assert.equal(normal.total,10000000+loan.interest);
assert.equal(comparisonLoan(row,100,8.5,20).emi,0);
assert.equal(comparisonLoan(row,0,0,10).interest,0);
assert.throws(()=>comparisonLoan(row,20,8.5,0));
const context={document:{addEventListener(){}},page:0};
const imageFor=vm.runInNewContext(fs.readFileSync(path.join(base,'advisor.js'),'utf8')+';photo',context);
for(let p=0;p<24;p++){
 context.page=p;
 const urls=new Set();
 for(let slot=0;slot<12;slot++){
  const entry={idx:p*12+slot},card=imageFor(entry,slot);
  assert.equal(card,imageFor(entry));
  urls.add(card.match(/photo-([\w-]+)\?/)[1]);
 }
 assert.equal(urls.size,12)
}
console.log('Comparison and distinct archive photo checks passed');
