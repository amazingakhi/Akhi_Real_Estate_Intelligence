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
 const gross=advanced*299+pro*999;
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
 const describe=s=>s.median?'<strong>'+money(s.median)+' / sq ft</strong><p>Middle 50% · '+money(s.low)+' – '+money(s.high)+' / sq ft</p><p>'+fmt(+$('target').value)+' sq ft at median · '+lakh(s.median*Number($('target').value))+'</p>':'<p>Too few records to estimate. Try a broader filter.</p>';
 function update(){
  const places=[...new Set(controls.map(s=>s.value).filter(Boolean))];
  const valid=$('target').value!==''&&$('target').validity.valid;
  stats=valid?places.map(v=>localityStats(homes,v,$('homeType').value,$('beds').value)):[];
  $('labNote').textContent=!valid?'Enter an area from 100 to 100,000 sq ft.':!places.length?'Choose at least one locality.':places.length+' distinct localities · '+fmt(stats.reduce((n,s)=>n+s.n,0))+' archive records';
  $('stats').innerHTML=stats.map(s=>'<div class="tile"><h2>'+esc(s.place)+'</h2><small>'+fmt(s.n)+' records</small>'+describe(s)+'</div>').join('');
  $('build').disabled=!stats.some(s=>s.median);
 }
 [...controls,$('target'),$('homeType'),$('beds')].forEach(el=>el.oninput=update);
 function go(name){all('[data-tab]').find(b=>b.dataset.tab===name).click();window.scrollTo(0,0)}
 $('basicBtn').onclick=()=>go('overview');$('goPlans').onclick=()=>go('plans');
 $('advancedBtn').onclick=()=>go('lab');
 $('proBtn').onclick=()=>{go('lab');$('agency').focus();$('agency').scrollIntoView({block:'center'})};
 $('build').onclick=()=>{
  const name=esc($('agency').value.trim()||'AREI'),client=esc($('client').value.trim());
  $('paper').innerHTML='<div class="eyebrow">'+name+'</div><h1>Gurugram locality report</h1><p>'+ (client?'Prepared for '+client+' · ':'')+new Date().toLocaleDateString('en-IN',{dateStyle:'long'})+'</p><p>'+esc($('homeType').value||'All property types')+' · '+esc($('beds').selectedOptions[0].textContent)+' · '+fmt(+$('target').value)+' sq ft</p>'+stats.map(s=>'<article><h2>'+esc(s.place)+' · '+fmt(s.n)+' records</h2>'+describe(s)+'</article>').join('')+'<p>'+esc($('note').value.trim())+'</p><p>Source · AREI Gurugram archive, undated asking prices. The median is the middle price per square foot. The range covers the 25th to 75th percentiles. Estimates use the selected area times the median. At least five records are required. Repeated homes may occur. Verify availability and pricing independently. This report does not establish current market value.</p>';
  $('reportBox').showModal();
 };
 $('closeReport').onclick=()=>$('reportBox').close();
 $('saveReport').onclick=()=>{
  const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AREI locality report</title><style>body{max-width:740px;margin:30px auto;padding:18px;color:#10334a;font:16px/1.5 system-ui;overflow-wrap:anywhere}article{border-top:1px solid #cadbd9;break-inside:avoid}strong,.eyebrow{color:#067465;font-weight:bold}</style><body>'+$('paper').innerHTML+'</body></html>';
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));link.download='AREI-locality-report.html';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),6000)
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
