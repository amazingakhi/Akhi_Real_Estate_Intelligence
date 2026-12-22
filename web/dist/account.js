'use strict';
function inr14(paise){return '₹'+(paise/100).toLocaleString('en-IN',{maximumFractionDigits:2})}
function date14(utc){return new Date(utc.replace(' ','T')+'Z').toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}
function state14(d){return d.fee_paise==null?'Prior report':!d.fee_paise?'No fee':d.test_paid_at?'Test paid':'Calculated'}
function initAccount(){
 Object.assign(ui,{'Automatic commission':'ऑटोमैटिक कमीशन','Commission ledger':'कमीशन रिकॉर्ड','Test mode':'टेस्ट मोड','Calculated':'गणना','Test payments':'टेस्ट भुगतान','Actual collection':'वास्तविक प्राप्ति','Seller fee (%)':'विक्रेता शुल्क (%)','Save test rate':'टेस्ट दर सेव करें','Example sale (₹ lakh)':'उदाहरण बिक्री (₹ लाख)','No real charges or bank transfers.':'कोई वास्तविक शुल्क या बैंक ट्रांसफ़र नहीं।','Entries appear when both sides confirm a sale.':'दोनों पक्षों की पुष्टि के बाद बिक्री यहाँ दिखेगी।','New seller reports lock the saved rate. Earlier reports keep their original rate. Set 0% to pause.':'नई रिपोर्ट पर सेव की गई दर लागू होगी। पुरानी दर नहीं बदलेगी। रोकने के लिए 0% रखें।'});
 const modal=$('accountBox'),form=$('registerForm'),status=$('reviewStatus'),root=$('reviewContent');
 const local=['localhost','127.0.0.1'].includes(location.hostname)&&location.port==='8080';
 const live='https://arei-delhi-ncr.akhilesh-kum-9811.chatgpt.site';
 Object.assign(ui,{
  'Login':'लॉग इन','Account':'खाता','AREI account':'AREI खाता','Register':'रजिस्टर करें','Save profile':'प्रोफ़ाइल सेव करें',
  'Continue with ChatGPT':'ChatGPT से जारी रखें','Display name':'दिखने वाला नाम','My goal':'मेरा उद्देश्य',
  'Buy a home':'घर खरीदना','Research prices':'भाव पता करना','Sell a home':'घर बेचना',
  'Forgot password?':'पासवर्ड भूल गए?','ChatGPT login':'ChatGPT लॉग इन','Recovery guide':'पासवर्ड रीसेट करने का तरीका',
  'Open ChatGPT login, enter your email and select Forgot password. For Google, Apple or Microsoft login, recover access with that provider.':'ChatGPT पर ईमेल डालकर Forgot password चुनें। Google, Apple या Microsoft से लॉग इन किया था तो उसी सेवा से पासवर्ड बदलें।',
  'Your profile is private. Broker access requires separate approval.':'प्रोफ़ाइल निजी है। ब्रोकर के लिए अलग मंज़ूरी चाहिए।',
  'Signed in with ChatGPT':'ChatGPT से लॉग इन है','Profile saved':'प्रोफ़ाइल सेव हो गई','Review centre':'समीक्षा केंद्र',
  'Registered profiles':'रजिस्टर्ड प्रोफ़ाइल','Broker requests':'ब्रोकर अनुरोध','Property reviews':'प्रॉपर्टी समीक्षा',
  'Plan requests':'प्लान अनुरोध','No pending reviews':'सभी समीक्षाएँ पूरी हैं','Refresh':'रिफ्रेश',
  'Confirm decision':'फ़ैसले की पुष्टि करें','Decision saved':'फ़ैसला सेव हो गया','Approved homes':'मंज़ूर घर',
  'Only approve actual property photos.':'केवल असली प्रॉपर्टी फ़ोटो मंज़ूर करें।'
 });
 let seq=0,posting=false;
 async function request(path,options={}){
  const r=await fetch('/api/'+path,{cache:'no-store',...options});
  if(!r.ok)throw Error(String(r.status));
  return r.json()
 }
 async function loadAccount(values){
  const ticket=++seq;
  if(local){
   $('accountState').textContent='Open the private site to sign in or register.';
   $('signIn').href=live+'/#account';return
  }
  form.inert=true;$('accountNote').textContent='';
  try{
   const a=await request('account',values?{method:'POST',headers:{'X-AREI-Profile':'1','Content-Type':'application/json'},body:JSON.stringify(values)}:{});
   if(ticket!==seq)return;
   $('adminBtn').hidden=a.role!=='Admin';
   $('accountBtn').textContent=a.profile?'Account':'Register';
   $('accountState').innerHTML='<span>Signed in with ChatGPT</span> · <b>'+esc(a.role)+'</b>';
   $('signIn').hidden=true;form.hidden=false;
   $('nickname').value=a.profile?.nickname||'';
   $('interest').value=a.profile?.interest||'Buy';
   $('registerBtn').textContent=a.profile?'Save profile':'Register';
   if(values){$('accountNote').textContent='Profile saved';window.dispatchEvent(new Event('profile13'))}
   return a
  }catch(e){
   if(ticket!==seq)return;
   if(values&&e.message==='400'){$('accountNote').textContent='Use 2–40 letters, spaces or numbers.';return}
   $('adminBtn').hidden=true;$('accountBtn').textContent='Login';
   $('accountState').textContent=e.message==='401'?'Sign in to register your AREI profile.':'Unable to load account. Reopen to retry.';
   $('signIn').hidden=false;form.hidden=true
  }finally{if(ticket===seq)form.inert=false}
 }
 $('accountBtn').onclick=async()=>{
  const selling=$('accountBtn').dataset.sell;delete $('accountBtn').dataset.sell;
  modal.showModal();const a=await loadAccount();
  if(selling&&a&&modal.open)$('interest').value='Sell'
 };
 $('closeAccount').onclick=()=>modal.close();
 form.onsubmit=e=>{e.preventDefault();if(!form.inert)loadAccount({nickname:$('nickname').value.trim(),interest:$('interest').value})};
 const action=(type,id,yes,no)=>[yes,no].map((pair,i)=>`<button class="${i?'outline':'solid'}" data-review="${type}" data-id="${id}" data-op="${pair[0]}">${pair[1]}</button>`).join('');
 const group=(name,items)=>`<section class="panel reviewGroup"><h2>${name}</h2>${items.join('')||'<p>No pending reviews</p>'}</section>`;
 let revision=0;
 async function dashboard(updated=false){
  const token=++revision;
  status.textContent='Loading…';root.replaceChildren();
  try{
   const [a,b,p]=await Promise.all(['account','board','plans'].map(x=>request(x)));
   if(token!==revision||current!=='admin')return;
   if(a.role!=='Admin'||!b.admin||!p.admin)throw Error('403');
   const applicants=b.applications.filter(x=>x.status==='Pending');
   const homes=b.cards.filter(x=>x.status==='Pending'&&x.fresh&&x.representation!=='Broker');
   const metrics=[['Registered profiles',a.registrations],['Broker requests',applicants.length],['Property reviews',homes.length],['Plan requests',p.pending.length]];
   root.innerHTML='<div class="reviewStats">'+metrics.map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('')+'</div>'+
    group('Listing reports · '+b.flags.length,b.flags.map(x=>`<article>
     <strong>${x.reports>1||x.reason==='Payment demand'?'Priority review · ':''}${esc(x.reason)}</strong>
     <p>${esc(x.city)} · ${esc(x.place)} · ${lakh(x.price)} · #${esc(x.listing.slice(0,8))}</p>
     <img loading="lazy" src="/api/board?id=${x.listing}" alt="Reported property">
     <small>${x.reports} open reports on this listing · ${esc(x.created)} UTC</small>
     <div><button class="solid" data-review="board" data-id="${x.listing}" data-op="hide">Hide listing</button>
     <button class="outline" data-review="board" data-id="${x.ticket}" data-op="dismissFlag">Dismiss report</button></div></article>`))+
    group('Broker requests',applicants.map(x=>`<article><b>${esc(x.agency)}</b> · ${esc(x.requested)} UTC<div>${action('board',x.ticket,['grant','Grant access'],['deny','Decline'])}</div></article>`))+
    group('Property reviews',homes.map(x=>`<article><img loading="lazy" src="/api/board?id=${x.id}" alt="Listing photo"><b>${esc(x.city)} · ${esc(x.place)}</b><p>${esc(x.kind)} · ${esc(x.beds)} BHK · ${fmt(x.area)} sq ft · ${lakh(x.price)}</p><p>Only approve actual property photos.</p><div>${action('board',x.id,['approve','Approve'],['decline','Decline'])}</div></article>`))+
    group('Plan requests',p.pending.map(x=>`<article><b>${esc(x.requested)}</b> · #${esc(x.ticket.slice(0,8))} · ${esc(x.submitted)} UTC<div>${action('plans',x.ticket,['approve','Approve 30 days'],['decline','Decline'])}</div></article>`));
   root.insertAdjacentHTML('afterbegin',`<section class="panel guide13"><h2>Marketplace activity</h2>
    <p>Active listings only · Counts update on refresh</p>
    <div class="reviewStats">${[['Active listings',b.activity.active],['Buyers who enquired',b.activity.buyers],['Buyers who messaged',b.activity.chatting],['Confirmed visits',b.activity.visits]].map(([label,n])=>'<div><span>'+label+'</span><strong>'+fmt(n)+'</strong></div>').join('')}</div>
    </section><section id="commission14" class="panel guide13">
     <div class="between"><h2>Automatic commission</h2><b class="badge14">Test mode</b></div>
     <p>Seller rate · ${b.policy.bps/100}% · ${b.totals.deals} reported sales · ₹${fmt(b.totals.volume)} reported value</p>
     <div class="reviewStats">${[['Calculated',b.earnings.calculated],['Test payments',b.earnings.simulated],['Actual collection',0]].map(([k,n])=>'<div><span>'+k+'</span><strong>'+inr14(n)+'</strong></div>').join('')}</div>
     <p>${b.testEnabled?'Test gateway configured':'Test gateway disconnected'} · <span>No real charges or bank transfers.</span></p>
     <form id="feeForm14">
      <label><span>Seller fee (%)</span><input id="bps14" type="number" min="0" max="10" step="0.01" required value="${b.policy.bps/100}"></label>
      <label><span>Example sale (₹ lakh)</span><input id="sample14" type="number" min="0.01" max="10000000" step="0.01" value="50"></label>
      <button class="solid" type="submit">Save test rate</button>
     </form>
     <p id="calc14" role="status"></p>
     <small>New seller reports lock the saved rate. Earlier reports keep their original rate. Set 0% to pause.</small>
     <p>Estimated broker fees · ${inr14(b.earnings.brokerage)} · Excluded from AREI revenue</p><div class="between"><h3>Commission ledger</h3><button id="csv14" class="outline" ${b.ledger.length?'':'disabled'}>Download CSV</button></div>
     ${b.ledger.length?`<p>Latest 100 confirmed reports · IST</p><div class="cmpScroll"><table><thead><tr>${['Sale ID','Date','Sale value','Rate','AREI fee','Brokerage','Status'].map(k=>'<th>'+k+'</th>').join('')}</tr></thead><tbody>${b.ledger.map(d=>`<tr><td>#${esc(d.listing.slice(0,8))}</td><td>${date14(d.recorded)}</td><td>₹${fmt(d.price)}</td><td>${d.fee_bps==null?'—':d.fee_bps/100+'%'}</td><td>${d.fee_paise==null?'—':inr14(d.fee_paise)}</td><td>${d.representation==="Broker"?inr14(d.brokerage_paise)+" · "+esc(d.brokerage_from):"—"}</td><td>${state14(d)}</td></tr>`).join('')}</tbody></table></div>`:'<p>Entries appear when both sides confirm a sale.</p>'}
    </section>`);
   function estimate(){
    const rate=$('bps14'),price=$('sample14');
    $('calc14').textContent=rate.validity.valid&&price.validity.valid&&price.value?
      (hindi?'उदाहरण · ':'Example · ')+inr14(Math.round(Math.round(price.valueAsNumber*100000)*Math.round(rate.valueAsNumber*100)/100)):''
   }
   $('feeForm14').oninput=estimate;estimate();
   $('feeForm14').onsubmit=async e=>{
    e.preventDefault();if(posting)return;
    const bps=Math.round($('bps14').valueAsNumber*100);
    posting=true;root.inert=true;$('reloadAdmin').disabled=true;
    try{
     await request('board?op=rate',{method:'POST',headers:{'X-AREI-Board':'1','Content-Type':'application/json'},body:JSON.stringify({bps,revision:b.policy.revision})});
     if(current==='admin')await dashboard(true)
    }catch{status.textContent='Rate not confirmed. Refresh and check the current rate.'}
    finally{posting=false;root.inert=false;$('reloadAdmin').disabled=false}
   };
   $('csv14').onclick=()=>{
    const rows=b.ledger.map(x=>[x.listing,x.recorded,x.price,x.fee_bps==null?'':x.fee_bps/100,x.fee_paise==null?'':(x.fee_paise/100).toFixed(2),state14(x),0,x.representation||'',x.brokerage_from||'',x.brokerage_paise==null?'':(x.brokerage_paise/100).toFixed(2)]);
    const file=new Blob([['Listing,Reported UTC,Sale INR,Rate percent,Calculated INR,Test status,Actual received INR,Role,Brokerage payer,Brokerage INR',...rows.map(x=>x.join(','))].join('\r\n')],{type:'text/csv'});
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='AREI-test-commission.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
   };
   status.innerHTML=(updated?'<b>Decision saved</b> · ':'')+'<span>Active listings</span> '+b.activity.active+' · '+new Date().toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata'})+' IST'
  }catch(e){if(token===revision)status.textContent=e.message==='403'?'Admin access required.':'Could not load reviews. Refresh to retry.'}
 }
 root.onclick=async e=>{
  const button=e.target.closest('[data-review]');if(!button||posting)return;
  if(!button.dataset.confirm){
   for(const other of root.querySelectorAll('[data-confirm]')){other.textContent=other.dataset.confirm;delete other.dataset.confirm}
   button.dataset.confirm=button.textContent;button.textContent='Confirm decision';return
  }
  const {review,id,op}=button.dataset;
  posting=true;root.inert=true;$('reloadAdmin').disabled=true;
  try{
   if(review==='plans')await request('plans',{method:'POST',headers:{'Content-Type':'application/json','X-AREI-Plans':'1'},body:JSON.stringify({op,id})});
   else await request('board?'+new URLSearchParams({op,id}),{method:'POST',headers:{'X-AREI-Board':'1'}});
   if(current==='admin')await dashboard(true)
  }catch{status.textContent='Decision not confirmed. Refresh before trying again.';root.replaceChildren()}
  finally{posting=false;root.inert=false;$('reloadAdmin').disabled=false}
 };
 $('reloadAdmin').onclick=()=>dashboard();
 $('adminBtn').addEventListener('click',()=>dashboard());
 for(const b of all('[data-tab]'))if(b!==$('adminBtn'))b.addEventListener('click',()=>{revision++;root.replaceChildren()});
 loadAccount().then(a=>{
  if(location.hash==='#account')modal.showModal();
  if(location.hash==='#admin'&&a?.role==='Admin')$('adminBtn').click()
 })
}
