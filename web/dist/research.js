'use strict';
function percentile(sorted,p){
 const i=(sorted.length-1)*p,lo=Math.floor(i);
 return sorted[lo]+(sorted[Math.ceil(i)]-sorted[lo])*(i-lo);
}
function localityStats(data,place,kind,beds){
 const rates=data.filter(r=>r[1]===place&&(!kind||r[2]===kind)&&(beds===''||r[3]===Number(beds))&&r[4]>0&&r[5]>0).map(r=>r[5]/r[4]).sort((a,b)=>a-b);
 return {place,n:rates.length,...(rates.length>=5?{median:percentile(rates,.5),low:percentile(rates,.25),high:percentile(rates,.75)}:{})};
}
function scenario(advanced,pro,cost){
 const gross=advanced*199+pro*999;
 return {gross,left:gross-cost};
}
function initResearch(){
 const homes=rows.filter(r=>r[0]==='Gurugram');
 const unique=i=>[...new Set(homes.map(r=>r[i]))].sort((a,b)=>String(a).localeCompare(String(b),'en',{numeric:true}));
 const choices=unique(1),controls=[];
 for(const [i,initial] of ['Sector 65','Sector 79','Sector 63'].entries()){
  const label=document.createElement('label'),sel=document.createElement('select');
  label.textContent='Locality '+(i+1);label.append(sel);$('places').append(label);
  sel.add(new Option('Choose locality',''));choices.forEach(v=>sel.add(new Option(v,v)));
  sel.value=choices.includes(initial)?initial:choices[i]||'';controls.push(sel);
 }
 for(const [id,idx,any] of [['homeType',2,'All property types'],['beds',3,'Any BHK']]){
  $(id).add(new Option(any,''));
  unique(idx).forEach(v=>$(id).add(new Option(idx===3?v+' BHK':v,v)));
 }
 $('homeType').value='Apartment';
 const money=n=>'₹'+fmt(Math.round(n));
 let stats=[];
 const describe=s=>'<p>'+fmt(s.fits)+' matching records within budget at or above target area</p>'+(s.median?'<strong>'+money(s.median)+' / sq ft</strong><p>Middle 50% · '+money(s.low)+' – '+money(s.high)+' / sq ft</p><p>'+fmt(+$('target').value)+' sq ft at median · '+lakh(s.median*Number($('target').value))+'</p>':'<p>Too few records to estimate. Try a broader filter.</p>');
 function update(){
  $('matchNote').textContent='';

  const places=[...new Set(controls.map(s=>s.value).filter(Boolean))];
  const valid=$('target').value!==''&&$('target').validity.valid&&$('limit').validity.valid;
  const counts=valid?matchCounts(homes,$('homeType').value,$('beds').value,+$('target').value,+$('limit').value*100000):new Map();
  stats=valid?places.map(v=>localityStats(homes,v,$('homeType').value,$('beds').value)):[];
  stats.forEach(s=>s.fits=counts.get(s.place)||0);
  $('labNote').textContent=!valid?'Enter a valid area and budget.':!places.length?'Choose at least one locality.':places.length+' distinct localities · '+fmt(stats.reduce((n,s)=>n+s.n,0))+' archive records';
  $('stats').innerHTML=stats.map(s=>'<div class="tile"><h2>'+esc(s.place)+'</h2><small>'+fmt(s.n)+' records</small>'+describe(s)+'</div>').join('');
  $('build').disabled=!stats.some(s=>s.median);
 }
 [...controls,$('limit'),$('target'),$('homeType'),$('beds')].forEach(el=>el.oninput=update);
 $('findHomes').onclick=()=>{
  if(!$('limit').reportValidity()||!$('target').reportValidity()||!$('target').value){update();return}
  const ranked=Array.from(matchCounts(homes,$('homeType').value,$('beds').value,+$('target').value,+$('limit').value*100000))
   .sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  controls.forEach((el,i)=>el.value=ranked[i]?.[0]||'');
  update();
  $('matchNote').textContent=ranked.length?'Showing '+Math.min(3,ranked.length)+' of '+ranked.length+' matching localities.':'No matching records. Try a smaller area or higher budget.';
 };
 initDemos();
 function go(name){all('[data-tab]').find(b=>b.dataset.tab===name).click();window.scrollTo(0,0)}
 $('basicBtn').onclick=()=>go('overview');$('goPlans').onclick=()=>go('plans');
 $('advancedBtn').onclick=()=>go('lab');
 $('proBtn').onclick=()=>{go('lab');$('agency').focus();$('agency').scrollIntoView({block:'center'})};
 $('build').onclick=()=>{
  const name=esc($('agency').value.trim()||'AREI'),client=esc($('client').value.trim());
  $('paper').innerHTML='<div class="eyebrow">'+name+'</div><h1>Gurugram locality report</h1><p>'+ (client?'Prepared for '+client+' · ':'')+new Date().toLocaleDateString('en-IN',{dateStyle:'long'})+'</p><p>'+esc($('homeType').value||'All property types')+' · '+esc($('beds').selectedOptions[0].textContent)+' · '+fmt(+$('target').value)+' sq ft · Budget '+lakh(+$('limit').value*100000)+'</p>'+stats.map(s=>'<article><h2>'+esc(s.place)+' · '+fmt(s.n)+' records</h2>'+describe(s)+'</article>').join('')+'<p>'+esc($('note').value.trim())+'</p><p>Source · AREI Gurugram archive, undated asking prices. Matching counts use area and budget. Medians use all records of the selected type and bedrooms in each locality, regardless of budget and size. The range covers the 25th to 75th percentiles. Estimates use the selected area times the median. At least five records are required. Repeated homes may occur. Verify availability and pricing independently. This report does not establish current market value.</p>';
  $('reportBox').showModal();
 };
 $('closeReport').onclick=()=>$('reportBox').close();
 $('saveReport').onclick=()=>{
  const homes=!!$('paper').querySelector('.cmpScroll');
  const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AREI '+(homes?'home comparison':'locality report')+'</title><style>.cmpScroll{overflow:auto}table{border-collapse:collapse;text-align:right;width:100%}td,th{padding:9px;border-bottom:1px solid #cedde0}th:first-child{text-align:left}@media print{.cmpScroll{overflow:visible}td,th{padding:5px;font-size:11pt}}body{max-width:740px;margin:30px auto;padding:18px;color:#10334a;font:16px/1.5 system-ui;overflow-wrap:anywhere}article{border-top:1px solid #cadbd9;break-inside:avoid}strong,.eyebrow{color:#067465;font-weight:bold}</style><body>'+$('paper').innerHTML+'</body></html>';
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));link.download=homes?'AREI-home-comparison.html':'AREI-locality-report.html';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),6000)
 };
 $('printReport').onclick=()=>window.print();
 const inputs=['advCount','proCount','spend'].map($);
 function estimate(){
  if(inputs.some(el=>!el.validity.valid||!el.value)){$('incomeResult').textContent='Enter non-negative whole numbers within the limits.';return}
  const {gross,left}=scenario(...inputs.map(el=>Number(el.value)));
  $('incomeResult').textContent='Monthly gross '+money(gross)+' · After entered costs '+money(left)+' · Before any other fees, refunds and taxes.';
 }
 inputs.forEach(el=>el.oninput=estimate);estimate();update();
}

function matchCounts(data,kind,beds,area,budget){
 const counts=new Map();
 for(const row of data){
  if((kind&&row[2]!==kind)||(beds!==''&&row[3]!==Number(beds))||row[4]<area||row[5]>budget||row[5]<=0)continue;
  counts.set(row[1],(counts.get(row[1])||0)+1);
 }
 return counts;
}
function initDemos(){
 const key='arei.demos.v1', stages=['New','Demo booked','Report sent','Interested','Closed'];
 const date=()=>{const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
 let leads=[],memoryOnly=false;
 try{
  const stored=JSON.parse(localStorage.getItem(key)||'[]');
  leads=stored.filter(x=>/^[a-zA-Z0-9 ]{1,24}$/.test(x.alias)&&['Pro','Advanced','Basic'].includes(x.plan)&&stages.includes(x.stage)&&/^\d{4}-\d{2}-\d{2}$/.test(x.due))
 }catch{memoryOnly=true}
 $('due').value=date();
 function save(){
  try{localStorage.setItem(key,JSON.stringify(leads))}catch{memoryOnly=true}
  draw()
 }
 function draw(){
  leads.sort((a,b)=>a.due.localeCompare(b.due));
  const active=leads.filter(x=>x.stage!=='Closed');
  $('demoStatus').textContent=(memoryOnly?'Session only. ':'')+active.length+' open · '+active.filter(x=>x.due<=date()).length+' due today or overdue';
  $('exportDemos').disabled=!leads.length;
  $('demoList').replaceChildren();
  for(const item of leads){
   const row=document.createElement('div');row.className='demo';
   const title=document.createElement('b');title.textContent=item.alias+' · '+item.plan;
   const status=document.createElement('select');status.setAttribute('aria-label','Stage for '+item.alias);
   stages.forEach(s=>status.add(new Option(s,s)));status.value=item.stage;
   status.onchange=()=>{item.stage=status.value;save()};
   const due=document.createElement('input');due.type='date';due.max='9999-12-31';due.value=item.due;due.setAttribute('aria-label','Next date for '+item.alias);
   due.onchange=()=>{if(due.value&&due.validity.valid){item.due=due.value;save()}else due.value=item.due};
   if(item.due<=date()&&item.stage!=='Closed')title.style.color='#a44912';
   const del=document.createElement('button');del.textContent='Remove';del.className='outline';
   del.onclick=()=>{if(!del.dataset.confirm){del.dataset.confirm='yes';del.textContent='Confirm removal';return}leads=leads.filter(x=>x!==item);save()};
   row.append(title,status,due,del);$('demoList').append(row);
  }
 }
 $('demoForm').onsubmit=e=>{
  e.preventDefault();
  const alias=$('alias').value.trim();
  if(!alias||leads.some(x=>x.alias.toLowerCase()===alias.toLowerCase())){$('demoStatus').textContent='Choose a unique, non-empty alias.';return}
  leads.push({alias,plan:$('interest').value,due:$('due').value,stage:'New'});$('alias').value='';save()
 };
 $('exportDemos').onclick=()=>{
  const a=document.createElement('a');
  const csv=['Alias,Plan,Stage,Follow-up',...leads.map(x=>[x.alias,x.plan,x.stage,x.due].join(','))].join('\n');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='AREI-follow-ups.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6000);
 };
 draw()
}
