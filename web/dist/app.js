'use strict';
const $=id=>document.getElementById(id), all=q=>Array.from(document.querySelectorAll(q));
const fmt=n=>n.toLocaleString('en-IN'), lakh=n=>'₹'+(n/1e5).toFixed(2)+' L';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let rows,markets,points,current='overview',mode='bars',chosen='Gurugram',page=0,shown=[],saved=new Set();
try{saved=new Set(JSON.parse(localStorage.getItem('arei.v1')||'[]'))}catch{}
const labelSaved=()=>all('[data-tab=saved]')[0].textContent='Saved ('+saved.size+')';
function compare(){
 const b=Number($('budget').value)*1e5,a=Number($('area').value),g=$('group').value;
 all('[data-lakh]').forEach(e=>e.classList.toggle('on',Number(e.dataset.lakh)*1e5===b));
 const valid=a>=100&&b>=1e5&&$('budget').validity.valid&&$('area').validity.valid;
 const full=Object.entries(markets).map(([name,[rate,yoy,half]])=>({name,rate,yoy,half,cost:rate*a,size:Math.floor(b/rate),left:b-rate*a})).sort((x,y)=>x.rate-y.rate);
 shown=valid?full.filter(c=>!g||(g==='Within budget'?c.left>=0:g===c.name)):[];
 $('download').disabled=!shown.length;
 $('summary').innerHTML=valid?'<b>'+full.filter(c=>c.left>=0).length+' of 6 cities</b>fit your budget at the target area.':'Enter a valid budget and area.';
 $('benchmarks').innerHTML=full.map(c=>'<div class="tile"><div class="between"><h2>'+c.name+'</h2><mark>'+(c.yoy>0?'+':'')+c.yoy+'% YoY</mark></div><strong>₹'+fmt(c.rate)+'</strong><small>per sq ft · '+(c.half>0?'+':'')+c.half+'% in six months</small></div>').join('');
 if(!shown.length){$('chart').textContent=valid?'No city fits. Try a smaller area or increase the budget.':'Check the values in Your budget.';$('details').hidden=true;$('details').style.display='none';return}
 $('details').style.display='flex';$('details').hidden=false;
 const active=shown.find(c=>c.name===chosen)||shown[0];
 const legend='<div class="legend"><span>Within budget</span><span>Over budget</span></div>';
 $('chart').innerHTML=(mode==='bars'?'':'<div class="geo">')+shown.map(c=>{
 const [lat,lon]=points[c.name],attr=' data-place="'+c.name+'" aria-pressed="'+(active===c)+'" class="'+(active===c?'selected ':'')+(c.left<0?'over ':'');
 if(mode==='map')return '<button '+attr+'pin" style="left:'+(15+(lon-77.0263)*138)+'%;top:'+(18+(28.6791-lat)*234)+'%"><span>'+c.name+'</span></button>';
 return '<button '+attr+'bar"><span>'+c.name+'</span><i><em style="width:'+100*c.rate/full.at(-1).rate+'%"></em></i><b>'+lakh(c.cost)+'</b></button>';
 }).join('')+(mode==='map'?'</div><small>Approximate city positions · Select a marker</small>':'')+legend;
 const [lat,lon]=points[active.name];
 $('details').innerHTML='<div><strong>'+active.name+'</strong><small>₹'+fmt(active.rate)+' / sq ft</small></div><div><b>'+fmt(active.size)+' sq ft</b><small>In budget</small></div><div><b>'+lakh(Math.abs(active.left))+'</b><small>'+(active.left<0?'Over budget':'Left in budget')+'</small></div>'+(mode==='map'?'<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat='+lat+'&mlon='+lon+'#map=12/'+lat+'/'+lon+'">Street map</a>':'');
 all('[data-place]').forEach(e=>e.onclick=()=>{chosen=e.dataset.place;compare();all('[data-place]').find(x=>x.dataset.place===chosen).focus({preventScroll:true})});
}
function listings(){
 const q=$('query').value.toLowerCase().trim(),city=$('city').value,bhk=$('bhk').value,cap=$('cap').value,sort=$('sort').selectedIndex;
 const list=rows.filter(r=>(current!=='saved'||saved.has(r.key))&&(!city||r[0]===city)&&placeMatch(r[1],q)&&(!$('kind').value||r[2]===$('kind').value)&&r[4]>=Number($('minarea').value)&&(!bhk||+bhk===r[3])&&(!cap||r[5]<=Number(cap)*1e5));
 list.sort((a,b)=>[a[5]-b[5],b[5]-a[5],b[4]-a[4],a[5]/a[4]-b[5]/b[4]][sort]);
 page=Math.max(0,Math.min(page,Math.ceil(list.length/12)-1));const pos=page*12;
 $('prev').disabled=!pos;$('next').disabled=pos+12>=list.length;
 $('count').textContent=list.length?(pos+1)+'–'+Math.min(pos+12,list.length)+' of '+fmt(list.length):'0 matches';
 $('results').innerHTML=list.slice(pos,pos+12).map(homeCard).join('')||'<p>'+(current==='saved'&&!saved.size?'Save a listing to see it here.':city&&!rows.some(r=>r[0]===city)?'Only city benchmarks are available here.':'No matching listings. Try resetting filters.')+'</p>';
 refreshShortlist?.();
 all('[data-open]').forEach(el=>el.onclick=()=>openRecord(rows[+el.dataset.open]));
 all('[data-save]').forEach(e=>e.onclick=()=>{const k=rows[+e.dataset.save].key;if(saved.has(k))saved.delete(k);else saved.add(k);try{localStorage.setItem('arei.v1',JSON.stringify([...saved]))}catch{$('coverage').textContent='Saved for this session only.'}labelSaved();listings()})
}
function resetList(){for(const id of ['city','query','cap','bhk','kind','minarea'])$(id).value='';$('sort').selectedIndex=0;page=0;listings()}
function start(data){
 ({rows,markets,points}=data);
 const seen=new Map();rows.forEach((r,i)=>{const k=JSON.stringify(r),n=seen.get(k)||0;seen.set(k,n+1);r.key=k+'#'+n;r.idx=i});
 const existing=new Set(rows.map(r=>r.key));saved=new Set([...saved].filter(k=>existing.has(k)));
 $('coverage').textContent='Records for '+[...new Set(rows.map(r=>r[0]))].join(', ')+'. Availability is unconfirmed.';
 $('report').href=data.source;
 $('city').add(new Option('All cities',''));
 for(const name of Object.keys(markets)){for(const id of ['city','group'])$(id).add(new Option(name,name))}
 for(const n of [...new Set(rows.map(r=>r[3]))].sort((a,b)=>a-b))$('bhk').add(new Option(n+' BHK',n));
 all('[data-tab]').forEach(e=>e.onclick=()=>{current=e.dataset.tab;$('admin').hidden=current!=='admin';window.scrollTo(0,0);all('[data-tab]').forEach(b=>b.classList.toggle('active',b===e));$('overview').hidden=current!=='overview';$('archive').hidden=!['archive','saved'].includes(current);$('lab').hidden=current!=='lab';if($('desk'))$('desk').hidden=current!=='desk';$('plans').hidden=current!=='plans';$('archiveTitle').textContent=current==='saved'?'Saved homes':'Listing archive';resetList()});
 for(const id of ['group','budget','area'])$(id).oninput=compare;
 for(const id of ['bars','map'])$(id).onclick=()=>{mode=id;for(const k of ['bars','map'])$(k).classList.toggle('on',k===id);compare()};
 all('[data-lakh]').forEach(e=>e.onclick=()=>{$('budget').value=e.dataset.lakh;compare()});
 $('reset').onclick=()=>{$('budget').value=150;$('area').value=1200;$('group').value='';chosen='Gurugram';compare()};
 for(const id of ['query','cap','city','sort','bhk','kind','minarea'])$(id).oninput=()=>{page=0;listings()};
 $('clear').onclick=resetList;$('next').onclick=()=>{page++;listings()};$('prev').onclick=()=>{page--;listings()};
 $('download').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['City,INR per sqft,YoY %,6m %,Cost INR,Area in budget,Balance INR,Budget lakh,Target sqft,Period,Source',...shown.map(c=>[...Object.values(c),$('budget').value,$('area').value,reportPeriod,data.source].join(','))].join('\n')],{type:'text/csv'}));a.download='AREI-NCR.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
 refreshShortlist=initShortlist();initResearch();initAdvisor();if(typeof initDesk==='function')initDesk();labelSaved();compare();initLens(data);if(typeof initFinance==="function"){initFinance();if(typeof initPlans==="function")initPlans()}$('loading').hidden=true;$('overview').hidden=false;initLocale();initAccount()
}
fetch('data.json',{cache:'no-cache'}).then(r=>r.json()).then(start).catch(()=>{$('loading').textContent='The archive could not load. Refresh to retry.'});
let reportPeriod='H1 2026';
function initLens(data){
 const lens=document.createElement('section');
 lens.className='panel lens';$('reply').after(lens);
 const base={period:'2026-H1',rates:markets,source:data.source};
 let reports=[base],offers=null;
 Object.assign(ui,{'Market timeline':'बाज़ार का समयक्रम','Past · Published rates':'पिछले प्रकाशित भाव','Present · Asking prices':'हाल के माँगे गए भाव','Future · Scenario':'भविष्य का अनुमान','Annual change (%)':'सालाना बदलाव (%)','Years':'वर्ष','Starting price (₹ lakh)':'शुरुआती कीमत (₹ लाख)','No current listings':'हाल की लिस्टिंग नहीं हैं','Checking listings…':'लिस्टिंग जाँची जा रही हैं…','Recent data unavailable':'नए आँकड़े उपलब्ध नहीं हैं','Median asking rate · last 30 days':'पिछले 30 दिन · माँगे गए भाव की माध्यिका','Illustration only. Change the inputs to test a different outcome.':'सिर्फ़ उदाहरण। मान बदलकर अलग परिणाम देखें।','Open report':'रिपोर्ट देखें','View active listings':'सक्रिय घर देखें','Local preview · no live feed':'स्थानीय प्रीव्यू · लाइव डेटा नहीं','City':'शहर','Check inputs':'मान जाँचें'});
 lens.innerHTML=`<div class="between"><h2>Market timeline</h2><select id="lensCity" aria-label="City">${Object.keys(points).map(n=>'<option value="'+n+'">'+n+'</option>').join('')}</select></div>
 <div class="lensGrid"><article><b>Past · Published rates</b><div id="lensPast"></div></article>
 <article><b>Present · Asking prices</b><div id="lensNow"></div><button class="outline" id="openBoard">View active listings</button></article>
 <article><b>Future · Scenario</b><strong id="lensProjection"></strong>
 <label><span>Starting price (₹ lakh)</span><input id="lensBase" type="number" value="100" min="0.01" max="1000000" step="0.01" required></label>
 <div class="between"><label><span>Annual change (%)</span><input id="lensGrowth" type="number" min="-50" max="50" value="0" step="0.1" required></label>
 <label><span>Years</span><input id="lensYears" type="number" min="1" max="30" value="5" required></label></div>
 <small>Illustration only. Change the inputs to test a different outcome.</small></article></div>`;
 const local=location.hostname==='127.0.0.1'||location.hostname==='localhost';
 function draw(){
  const city=$('lensCity').value;
  $('lensPast').innerHTML=reports.map(r=>'<p>'+r.period+'</p><strong>₹'+fmt(r.rates[city][0])+' / sq ft</strong><a target="_blank" rel="noopener" href="'+encodeURI(r.source)+'">Open report</a>').join('');
  const recent=(offers||[]).filter(c=>c.city===city&&c.status==='Approved'&&c.fresh).map(c=>c.price/c.area).sort((a,b)=>a-b);
  const n=recent.length;
  $('lensNow').innerHTML=n?'<strong>₹'+fmt(Math.round((recent[Math.floor(n/2)]+recent[Math.floor((n-1)/2)])/2))+' / sq ft</strong><p>Median asking rate · last 30 days</p><p>'+city+' · n = '+n+'</p>':'<p>'+(local?'Local preview · no live feed':offers===false?'Recent data unavailable':offers?'No current listings':'Checking listings…')+'</p>';
 }
 function calc(){
  const good=['lensBase','lensGrowth','lensYears'].every(id=>$(id).validity.valid);
  $('lensProjection').textContent=good?lakh(Number($('lensBase').value)*100000*Math.pow(1+Number($('lensGrowth').value)/100,Number($('lensYears').value))):'Check inputs'
 }
 $('lensCity').onchange=draw;
 $('openBoard').onclick=()=>{document.querySelector('[data-tab="desk"]').click();$('listingBoard').scrollIntoView()};
 lens.oninput=calc;calc();draw();
 window.addEventListener('arei-cards',e=>{offers=e.detail;draw()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 async function refresh(){
  if(local||document.hidden)return;
  const res=await Promise.allSettled(['board','markets'].map(async path=>{
   const r=await fetch('/api/'+path,{cache:'no-store'});if(!r.ok)throw Error();return r.json()
  }));
  offers=res[0].value?.cards||false;
  const fresh=res[1].value;
  if(fresh?.length){
   reports=fresh.some(x=>x.period===base.period)?fresh:[...fresh,base];
   const newest=reports[0],period=newest.period.slice(-2)+' '+newest.period.slice(0,4);
   if(period!==reportPeriod){
    markets=newest.rates;reportPeriod=period;data.source=newest.source;
    $('report').href=newest.source;$('report').textContent='Knight Frank Research, '+period;
    $('download').parentElement.querySelector('.eyebrow').textContent='NCR · '+period;
    compare();if(!$('reply').hidden)$('askForm').requestSubmit()
   }
  }
  draw()
 }
 refresh();setInterval(()=>{if(current==='overview')refresh()},120000)
}

// Compare archive records independently of the current filter, page or Saved list.
function comparisonLoan(r,percent,rate,term){
 const price=r[5],down=price*(percent/100);
 const {principal,emi,interest}=analyseHome({price,down,rate,term,rent:0,vacancy:0,expenses:0,fees:0,years:1,growth:0,selling:0});
 return {down,principal,emi,interest,total:price+interest,unit:price/r[4]}
}
function initShortlist(){
 const key='arei.compare.v1',byKey=new Map(rows.map(r=>[r.key,r]));
 let picks=[];
 try{
  const keys=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(keys))picks=[...new Set(keys.map(k=>byKey.get(k)).filter(Boolean))].slice(0,3)
 }catch{}
 const area=document.createElement('section');
 area.id='shortlist';area.className='panel';
 $('archive').querySelector('.heading').after(area);
 area.innerHTML=`<div class="cmpHead"><div><strong>Compare homes</strong> <b id="pickCount" role="status"></b></div>
 <button id="clearPicks" class="outline">Clear comparison</button></div>
 <div id="pickList"></div><small id="pickNotice"></small>
 <div id="sideBySide" hidden>
 <div id="cmpInputs">
 <label><span>Down payment (%)</span><input type="number" required min="0" max="100" step="any" value="20" id="cmpDown"></label>
 <label><span>Annual interest (%)</span><input type="number" required min="0" max="100" step="any" value="8.5" id="cmpRate"></label>
 <label><span>Loan years</span><input type="number" required min="1" max="40" step="1" value="20" id="cmpYears"></label></div>
 <div id="cmpTable" aria-live="polite"></div>
 <button class="solid" id="cmpReport">Preview report</button></div>`;
 Object.assign(ui,{'Compare homes':'घरों की तुलना','Clear comparison':'तुलना हटाएँ','Add to comparison':'तुलना में जोड़ें',
 'Remove from comparison':'तुलना से हटाएँ','Select two or three homes below.':'नीचे दो या तीन घर चुनें।',
 'Remove a home to choose another.':'दूसरा घर चुनने के लिए एक हटाएँ।',
 'Loan years':'लोन की अवधि (वर्ष)','Preview report':'रिपोर्ट देखें','Down payment (%)':'डाउन पेमेंट (%)',
 'Annual interest (%)':'सालाना ब्याज (%)','Session only':'सिर्फ़ इस सत्र के लिए'});
 const inputs=['cmpDown','cmpRate','cmpYears'].map($);
 const tr=(en,hi)=>hindi?hi:en;
 const money=n=>'₹'+fmt(Math.round(n));
 function paint(){
  const valid=inputs.every(el=>el.validity.valid);
  $('cmpReport').disabled=!valid||picks.length<2;
  if(picks.length<2){$('cmpTable').replaceChildren();return}
  if(!valid){$('cmpTable').textContent=tr('Use 0–100% and 1–40 whole years.','0–100% और 1–40 पूरे वर्ष लिखें।');return}
  const args=inputs.map(el=>el.valueAsNumber);
  const stats=picks.map(r=>comparisonLoan(r,...args));
  const low=Math.min(...stats.map(x=>x.unit));
  const line=(name,fn)=>'<tr><th scope="row">'+name+'</th>'+picks.map((r,i)=>'<td>'+fn(r,stats[i])+'</td>').join('')+'</tr>';
  $('cmpTable').innerHTML=`<div class="cmpScroll" tabindex="0"><table><thead><tr><th scope="col">AREI</th>${picks.map(r=>'<th scope="col">'+esc(r[1])+'<br>#'+(r.idx+1)+'</th>').join('')}</tr></thead><tbody>`+
   line(tr('Home','घर'),r=>esc(r[2])+' · '+r[3]+' BHK')+
   line(tr('Area','क्षेत्रफल'),r=>fmt(r[4])+' sq ft')+
   line(tr('Asking price','माँगी गई कीमत'),r=>money(r[5]))+
   line(tr('Per sq ft','प्रति वर्ग फुट'),(_,s)=>money(s.unit)+(s.unit===low?'<br><b>'+tr('Lowest rate','सबसे कम दर')+'</b>':''))+
   line(tr('Down payment','डाउन पेमेंट'),(_,s)=>money(s.down))+
   line(tr('Loan','लोन'),(_,s)=>money(s.principal))+
   line(tr('Monthly EMI','मासिक EMI'),(_,s)=>'<strong>'+money(s.emi)+'</strong>')+
   line(tr('Total interest','कुल ब्याज'),(_,s)=>money(s.interest))+
   line(tr('Price + interest','कीमत + ब्याज'),(_,s)=>money(s.total))+
   '</tbody></table></div><p class="note">'+tr('Gurugram archive · Historical asking prices. Fixed rate, no fees or taxes. Confirm price and availability.','गुरुग्राम के पुराने भाव। स्थिर ब्याज दर। टैक्स और शुल्क अलग हैं। कीमत और उपलब्धता की पुष्टि करें।')+'</p>';
 }
 function sync(){
  $('pickCount').textContent=picks.length+' / 3';
  $('clearPicks').hidden=!picks.length;
  $('pickList').innerHTML=picks.map(r=>'<button class="outline" data-drop="'+r.idx+'">'+esc(r[1])+' · #'+(r.idx+1)+' ×</button>').join('');
  $('pickNotice').textContent=picks.length<2?'Select two or three homes below.':picks.length===3?'Remove a home to choose another.':'';
  $('sideBySide').hidden=picks.length<2;
  for(const btn of all('[data-pick]')){
   const on=picks.includes(rows[+btn.dataset.pick]);
   btn.setAttribute('aria-pressed',String(on));btn.disabled=!on&&picks.length===3;
   btn.textContent=on?'Remove from comparison':'Add to comparison'
  }
  paint()
 }
 function toggle(r){
  if(!r)picks=[];
  else if(picks.includes(r))picks=picks.filter(item=>item!==r);
  else if(picks.length<3)picks.push(r);
  sync();
  try{localStorage.setItem(key,JSON.stringify(picks.map(item=>item.key)))}catch{$('pickNotice').textContent='Session only'}
 }
 $('pickList').onclick=e=>{const b=e.target.closest('[data-drop]');if(b)toggle(rows[+b.dataset.drop])};
 $('clearPicks').onclick=()=>toggle(null);
 $('cmpInputs').oninput=paint;
 $('cmpReport').onclick=()=>{
  const [down,rate,years]=inputs.map(el=>el.valueAsNumber);
  $('paper').innerHTML='<div class="eyebrow">AREI · '+new Date().toLocaleDateString('en-IN')+'</div><h1>'+tr('Home comparison','घरों की तुलना')+'</h1><p>'+down+tr('% down · ','% डाउन पेमेंट · ')+rate+tr('% annual interest · ','% सालाना ब्याज · ')+years+tr(' years',' वर्ष')+'</p>'+$('cmpTable').innerHTML;
  $('reportBox').showModal()
 };
 $('language').addEventListener('click',()=>queueMicrotask(paint));
 $('results').addEventListener('click',e=>{
  const button=e.target.closest('[data-pick]');
  if(!button)return;
  toggle(rows[+button.dataset.pick]);
  if(picks.length>=2&&button.getAttribute('aria-pressed')==='true')area.scrollIntoView({block:'start'})
 });
 return ()=>{
  for(const open of all('[data-open]')){
   const b=document.createElement('button');b.className='outline';b.dataset.pick=open.dataset.open;
   open.parentElement.after(b)
  }
  sync()
 }
}
let refreshShortlist;
