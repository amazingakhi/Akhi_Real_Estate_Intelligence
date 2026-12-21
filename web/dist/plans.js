'use strict';
function initPlans(){
 const local=location.hostname==='127.0.0.1'||location.hostname==='localhost';
 const panel=$('plans'),owners=panel.querySelectorAll('.income');
 Object.assign(ui,{
 'Compare plans':'प्लान की तुलना','Basic':'बेसिक','Advanced':'एडवांस्ड','Pro':'प्रो',
 'Plan previews are free for 30 days after approval. Prices shown are proposals. No billing or automatic renewal.':'मंज़ूरी के बाद 30 दिन मुफ़्त। कीमतें प्रस्तावित हैं। कोई भुगतान या अपने आप नवीनीकरण नहीं।',
 'Account plan':'खाते का प्लान','Refresh status':'स्थिति देखें','Current plan':'मौजूदा प्लान','1 saved scenario':'1 सेव किया गया हिसाब','5 saved scenarios':'5 सेव किए गए हिसाब','20 saved scenarios':'20 सेव किए गए हिसाब',
 'Request Advanced':'एडवांस्ड का अनुरोध','Request Pro':'प्रो का अनुरोध','Preview requests':'प्लान के अनुरोध','No pending requests':'कोई अनुरोध लंबित नहीं है।',
 'Cancel request':'अनुरोध रद्द करें','End preview':'प्रीव्यू बंद करें','Confirm end':'बंद करने की पुष्टि करें','Approve 30 days':'30 दिनों की मंज़ूरी दें',
 'Save scenario':'हिसाब सेव करें','Scenario name':'हिसाब का नाम','Saved scenarios':'सेव किए गए हिसाब','Open calculator':'कैलकुलेटर खोलें','Open':'खोलें',
 'Save your first calculation using Price & EMI.':'कीमत और EMI से पहला हिसाब सेव करें।','Scenario saved. Open Plans to compare.':'हिसाब सेव हुआ। तुलना के लिए प्लान खोलें।',
 'Enter a unique name or check the plan limit.':'नया नाम डालें या प्लान की सीमा जाँचें।','Could not connect. Try again.':'कनेक्शन नहीं हुआ। फिर कोशिश करें।',
 'Use the private site to save or request a plan.':'सेव करने या प्लान माँगने के लिए निजी साइट खोलें।',
 'Approved':'मंज़ूर','Expired':'समाप्त','Cancelled':'रद्द','Until':'अंतिम तारीख','Saved':'सेव','Scenario':'हिसाब',
 'Broker posting requires separate approval.':'ब्रोकर के तौर पर लिस्टिंग डालने की मंज़ूरी अलग से लेनी होगी।',
 'Your calculations are private. Ending a preview keeps existing scenarios.':'आपके हिसाब निजी हैं। प्रीव्यू बंद होने के बाद भी सेव किए गए हिसाब रहेंगे।',
 'This action is no longer available. Refresh status.':'यह विकल्प अब उपलब्ध नहीं है। स्थिति फिर देखें।',
 'Loading plans…':'प्लान लोड हो रहे हैं…','Saving…':'सेव हो रहा है…','Saved calculation':'सेव किया गया हिसाब','Request ID':'अनुरोध आईडी',
 'Sample plans only. No payments.':'केवल प्लान प्रीव्यू। कोई भुगतान नहीं।','Save a copy':'कॉपी सेव करें','Annual net rent':'सालाना शुद्ध किराया'
 });
 const header=document.createElement('section');
 header.id='planHub';header.className='panel';
 header.innerHTML='<div class="between"><div><div class="eyebrow">Account plan</div><h2 id="planState">Loading plans…</h2></div><button class="outline" id="checkPlan">Refresh status</button></div><div id="planHistory"></div><p role="status" id="planMsg"></p>';
 panel.querySelector('.offers').before(header);
 const cases=document.createElement('section');cases.className='panel savedCases';
 cases.innerHTML='<div class="between"><h2>Saved scenarios</h2><button id="caseCalc" class="solid">Open calculator</button></div><p>Your calculations are private. Ending a preview keeps existing scenarios.</p><div id="caseList"></div><section id="reviewPlans" hidden></section>';
 panel.querySelector('.offers').after(cases);
 const form=document.createElement('form');form.id='saveCase';
 form.innerHTML='<label><span>Scenario name</span><input required maxlength="40" id="caseName" autocomplete="off" placeholder="Sector 79"></label><button class="solid" id="saveCaseButton">Save scenario</button><p id="caseMsg" role="status"></p>';
 document.querySelector('.finLayout').after(form);
 owners.forEach(node=>node.hidden=true);
 const make=(action,id,label)=>`<button type="button" class="outline" data-plan-action="${action}" data-ref="${id}">${label}</button>`;
 for(const [index,tier] of ['Basic','Advanced','Pro'].entries()){
  const tile=panel.querySelectorAll('.offers article')[index],count=[1,5,20][index];
  tile.querySelector('ul').insertAdjacentHTML('afterbegin','<li>'+count+' saved scenario'+(count===1?'':'s')+'</li>');
  if(index)tile.insertAdjacentHTML('beforeend',make('request',tier,'Request '+tier))
 }
 const requestButtons=all('[data-plan-action=request]');
 requestButtons.forEach(b=>b.disabled=true);
 const format=n=>'₹'+fmt(Math.round(n));
 let snapshot=null,working=false;
 function render(s){
  snapshot=s;
  const r=s.request,live=r?.state==='Approved',waiting=r?.state==='Pending';
  $('planState').innerHTML=`<span>${s.active}</span> · ${s.cases.length}/${s.limit} <span>Saved</span>`;
  $('planHistory').innerHTML=(r?`<div class="caseLine"><span>${r.requested}</span><b>${r.state}</b>
   ${live?'<span>Until</span> '+new Date(r.expires.replace(' ','T')+'Z').toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST':''}
   ${waiting?'<span>Request ID</span> '+r.ticket.slice(0,8):''}
   ${live||waiting?make('cancel',r.ticket,live?'End preview':'Cancel request'):''}</div>`:'')+'<p>Broker posting requires separate approval.</p>';
  requestButtons.forEach(b=>b.disabled=!!(live||waiting));
  $('caseList').innerHTML=s.cases.map(c=>{
   const p=c.inputs,price=Math.round(p.price*1e5);
   const m=analyseHome({...p,price,fees:p.fees*1e5,down:price*p.down/100});
   return `<article><h3>${esc(c.label)}</h3><p>${lakh(price)} · ${p.rate}% · ${p.term} <span>Years</span></p>
    <div><span>Monthly EMI</span><b>${format(m.emi)}</b></div><div><span>Net yield</span><b>${m.netYield.toFixed(2)}%</b></div>
    <div><span>Monthly cash flow</span><b>${format(m.cash)}</b></div><div><span>Profit or loss before tax</span><b>${format(m.profit)}</b></div>
    <p>${p.years} <span>Years</span> · ${p.growth}% <span>Annual price change (%)</span></p>
    <footer>${make('open',c.id,'Open')}${make('delete',c.id,'Remove')}</footer></article>`
  }).join('')||'<p>Save your first calculation using Price &amp; EMI.</p>';
  owners.forEach(node=>node.hidden=!s.admin);
  $('reviewPlans').hidden=!s.admin;
  $('reviewPlans').innerHTML=s.admin?'<h3>Preview requests</h3>'+(s.pending.map(q=>`<div class="caseLine"><b>${q.requested}</b><span>Request ID</span> ${q.ticket.slice(0,8)} · ${q.submitted} UTC ${make('approve',q.ticket,'Approve 30 days')}${make('decline',q.ticket,'Decline')}</div>`).join('')||'<p>No pending requests</p>'):'';
 }
 async function sync(payload){
  if(working)return;
  if(local){
   $('planState').textContent='Use the private site to save or request a plan.';
   $('planHistory').innerHTML='<a href="https://arei-delhi-ncr.akhilesh-kum-9811.chatgpt.site/" rel="noopener" target="_blank">Open AREI</a>';return
  }
  working=true;header.inert=cases.inert=true;form.inert=true;
  const msg=payload?.op==='save'?$('caseMsg'):$('planMsg');
  msg.textContent=payload?'Saving…':'Loading plans…';
  let changed=false;
  try{
   if(payload){
    const res=await fetch('/api/plans',{method:'POST',headers:{'X-AREI-Plans':'1','Content-Type':'application/json'},body:JSON.stringify(payload)});
    if(!res.ok){msg.textContent=res.status===409?(payload.op==='save'?'Enter a unique name or check the plan limit.':'This action is no longer available. Refresh status.'):'Could not connect. Try again.';return}
    changed=true
   }
   const res=await fetch('/api/plans',{cache:'no-store'});
   if(!res.ok)throw Error();
   render(await res.json());
   msg.textContent=payload?.op==='save'?'Scenario saved. Open Plans to compare.':'';
   if(payload?.op==='request')header.scrollIntoView({block:'center'})
  }catch{msg.textContent=changed?'Refresh status':'Could not connect. Try again.'}
  finally{working=false;header.inert=cases.inert=false;form.inert=false}
 }
 $('caseCalc').onclick=()=>document.querySelector('.lens .finButton').click();
 panel.addEventListener('click',e=>{
  const b=e.target.closest('[data-plan-action]');if(!b||working)return;
  const {planAction:op,ref:id}=b.dataset;
  if(op==='open'){
   const item=snapshot.cases.find(c=>c.id===id);
   $('caseCalc').click();
   for(const [k,v] of Object.entries(item.inputs))$('fin_'+k).value=v;
   $('finOrigin').textContent='Saved calculation';$('caseName').value=item.label;
   $('finInputs').dispatchEvent(new Event('input'));$('fin_price').scrollIntoView({block:'center'});return
  }
  if((op==='delete'||op==='cancel')&&!b.dataset.sure){b.dataset.sure='yes';b.textContent=op==='delete'?'Confirm delete':'Confirm end';return}
  sync(op==='request'?{op,plan:id}:{op,id})
 });
 form.onsubmit=e=>{
  e.preventDefault();
  if(!$('finInputs').reportValidity())return;
  const values=Object.fromEntries([...$('finInputs').elements].map(el=>[el.id.slice(4),el.valueAsNumber]));
  if(!$('caseName').value.trim()){$('caseMsg').textContent='Enter a unique name or check the plan limit.';return}
  sync({op:'save',label:$('caseName').value.trim(),values})
 };
 $('financeBox').addEventListener('close',()=>{$('caseName').value='';$('caseMsg').textContent=''});
 if(local){form.hidden=true}
 $('checkPlan').onclick=()=>sync();
 document.querySelector('[data-tab=plans]').addEventListener('click',()=>sync());
}
