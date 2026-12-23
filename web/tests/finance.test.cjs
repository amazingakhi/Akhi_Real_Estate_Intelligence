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

const phase20=vm.runInNewContext(fs.readFileSync(path.join(base,'finance.js'),'utf8')+'\n'+fs.readFileSync(path.join(base,'advisor.js'),'utf8')+'\n;({loan20,planner20,match20,interpret})',{document:{addEventListener(){}},fmt:String,lakh:String});
const example=phase20.planner20('६० लाख लोन ८% २० साल');
assert.equal(example.down,0);assert.equal(example.a,60);assert.equal(example.rate,8);assert.equal(example.term,20);
const mixed=phase20.planner20('EMI 1.2 Cr 25% down 8.25% 15 years');
assert.equal(mixed.a,120);assert.equal(mixed.down,25);assert.equal(mixed.rate,8.25);
const flat=phase20.loan20(6000000,20,0,20,25000,3000,30000);
assert.equal(flat.emi,20000);assert.equal(flat.cash,2000);assert.equal(flat.ceiling,9000000);
assert.equal(phase20.loan20(6000000,100,8,20,0,0,50000).ceiling,null);
assert.throws(()=>phase20.loan20(100,110,8,20,0,0,50000));
const ad={city:'Noida',kind:'Apartment',price:8000000,place:'Sector 75',beds:'2',area:'1100',status:'Approved',fresh:true,representation:'Owner'};
const offers=[ad,{...ad,price:9500000},{...ad,place:'Sector 750'},{...ad,status:'Pending'},{...ad,fresh:false},{...ad,mine:true},{...ad,represented:true}];
for(const q of ['नोएडा सेक्टर ७५ में २ बीएचके ९० लाख तक','Noida sector 75 2 bhk under ₹90 lakh','Noida sector 75 mein 2 bhk 90 lakh tak']){
 const r=phase20.match20(q,offers);
 assert.equal(r.hits.length,1);assert.equal(r.scope.length,2);assert.equal(r.hits[0].price,8000000)
}
assert.equal(phase20.match20('Greater Noida flats',offers).hits.length,0);
assert.equal(phase20.match20('Noida 2 bhk rent',offers),null);
assert.equal(phase20.match20('Noida broker 2 BHK',offers).hits.length,0);
console.log('Advisor language, listings, scope, EMI and cash-flow tests passed');

const cost25=vm.runInNewContext(fs.readFileSync(path.join(base,'finance.js'),'utf8')+'\n;cost25');
const base25={cash:2000000,limit:55000,down:20,rate:8.5,term:20,extra:0};
const owner25={price:7500000,representation:'Owner'};
const buyer25={price:8500000,representation:'Broker',brokerage_from:'Buyer',brokerage_bps:100};
assert.equal(cost25(owner25,base25).fit,true);
assert.equal(cost25(buyer25,base25).upfront,1785000);
assert.equal(cost25(buyer25,base25).fit,false);
assert.equal(cost25(buyer25,{...base25,limit:60000}).fit,true);
assert.equal(cost25({...buyer25,brokerage_from:'Owner'},base25).upfront,1700000);
assert.equal(cost25({...owner25,representation:null},base25).fit,false);
assert.equal(cost25(owner25,{...base25,rate:0}).emi,25000);
assert.equal(cost25(owner25,{...base25,down:100,extra:10000}).gap,5510000);
assert.equal(cost25(owner25,{...base25,down:100}).emi,0);
assert.equal(cost25(buyer25,{...base25,down:100,extra:15000}).total,8600000);
assert.throws(()=>cost25(owner25,{...base25,term:1.5}));
console.log('Budget comparison, missing fees, buyer vs owner, all cash and no interest passed');

// Use fixed instants to verify that visit suggestions follow IST even on a non-Indian device.
const broker30=fs.readFileSync(path.join(base,'broker.js'),'utf8');
const {suggestions30,local30,cutoff30}=vm.runInNewContext(broker30.slice(broker30.indexOf(' const local30='),broker30.indexOf(' const open28='))+';({suggestions30,local30,cutoff30})');
const last30={validThrough:'2026-12-31'};
const times30=(now,blocked=[])=>Array.from(suggestions30(last30,blocked,Date.parse(now)),local30);
assert.deepEqual(times30('2026-12-30T19:00Z'),['2026-12-31T10:00','2026-12-31T14:00','2026-12-31T17:00']);
assert.deepEqual(times30('2026-12-31T05:00Z',[Date.parse('2026-12-31T08:45Z')]),['2026-12-31T17:00']);
assert.deepEqual(times30('2026-12-31T05:00Z',[Date.parse('2026-12-31T08:00Z')]),['2026-12-31T14:00','2026-12-31T17:00']);
assert.deepEqual(times30('2026-12-31T17:59Z'),[]);
assert.equal(local30(cutoff30(last30)),'2026-12-31T23:30');
console.log('Visit suggestions, India time, overlap and expiry checks passed');
