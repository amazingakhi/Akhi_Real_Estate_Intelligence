'use strict';
function inr14(paise){return '₹'+(paise/100).toLocaleString('en-IN',{maximumFractionDigits:2})}
function date14(utc){return new Date(utc.replace(' ','T')+'Z').toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}
function state14(d){return d.fee_paise==null?'Prior report':!d.fee_paise?'No fee':d.test_paid_at?'Test paid':'Calculated'}
function wording23(en,hi){return hindi?hi:en}
function slip23(d){
 const lines=['AREI · TEST RECEIPT · NO MONEY COLLECTED',
  'Source    '+(d.demo?'Practice only':d.receipt?'AREI simulator':'Gateway test'),
  'Reference    '+(d.receipt||'TEST-'+d.listing),'Sale    '+d.listing,
  'Completed (UTC)    '+d.test_paid_at,'Reported sale    ₹'+fmt(d.price),
  'AREI fee rate    '+d.fee_bps/100+'%','Simulated amount    '+inr14(d.fee_paise),
  'Test fee reviewed (UTC)    '+(d.fee_reviewed_at||'Not recorded'),'Actual payment    ₹0','No funds transferred. Not a tax invoice or proof of sale.'];
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
 link.download='AREI-TEST-'+d.listing.slice(0,8)+'.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
function options23(){
 return [['Success','Simulate success','सफल भुगतान'],['Failed','Simulate failure','असफल भुगतान'],['Cancelled','Simulate cancellation','रद्द भुगतान']].map(([k,en,hi])=>`<button type="button" class="${k==='Success'?'solid':'outline'}" data-result23="${k}">${wording23(en,hi)}</button>`).join('')
}
function training23(){
 const t=wording23;
 return `<section class="pay23" id="practice23">
  <div class="between"><h3>${t('Practice checkout','भुगतान का अभ्यास')}</h3>
  <button type="button" class="outline" aria-pressed="false" id="size23">${t('Mobile preview','मोबाइल प्रीव्यू')}</button></div>
  <small>${t('Uses the example sale and rate above. No account, ledger or gateway changes.','ऊपर का उदाहरण और दर इस्तेमाल होंगे। खाता, रिकॉर्ड या गेटवे नहीं बदलेंगे।')}</small>
  <div class="sandbox23" id="frame23"><b>AREI · TEST</b><strong id="sum23"></strong>
   <p class="outcome23" role="status" id="outcome23"></p><div class="actions23">${options23()}</div>
   <button type="button" class="outline" id="download23" hidden>${t('Download test receipt','टेस्ट रसीद डाउनलोड करें')}</button>
  </div></section>`
}
function start23(){
 const t=wording23,frame=$('frame23'),msg=$('outcome23'),download=$('download23');
 let sample;
 const reset=()=>{
  const rate=$('bps14'),price=$('sample14');
  const value=Math.round(price.valueAsNumber*100000),bps=Math.round(rate.valueAsNumber*100);
  const fee=Math.round(value*bps/100),valid=rate.checkValidity()&&price.checkValidity()&&fee>0;
  sample={price:value,fee_bps:bps,fee_paise:fee,listing:'PRACTICE',demo:true};
  $('sum23').textContent=valid?inr14(fee):'—';
  msg.textContent=valid?t('Choose a test outcome. Real collection ₹0.','टेस्ट चुनें। असली भुगतान ₹0।'):t('Enter a positive price and fee rate.','कीमत और शुल्क दर शून्य से अधिक रखें।');
  download.hidden=true;frame.querySelectorAll('[data-result23]').forEach(b=>b.disabled=!valid)
 };
 $('feeForm14').addEventListener('input',reset);reset();
 $('size23').onclick=e=>{
  const compact=frame.classList.toggle('compact23');e.currentTarget.setAttribute('aria-pressed',String(compact));
  e.currentTarget.textContent=compact?t('Full width','पूरी चौड़ाई'):t('Mobile preview','मोबाइल प्रीव्यू')
 };
 frame.onclick=e=>{
  const outcome=e.target.dataset.result23;if(!outcome)return;
  download.hidden=outcome!=='Success';
  if(!download.hidden){
   sample.receipt='DEMO-'+crypto.randomUUID();sample.test_paid_at=new Date().toISOString();
   msg.textContent=t('Test successful · ','टेस्ट सफल · ')+inr14(sample.fee_paise)+t(' · Actual payment ₹0',' · असली भुगतान ₹0')
  }else msg.textContent=outcome==='Failed'?t('Test failed. Try again.','टेस्ट असफल। फिर प्रयास करें।'):t('Test cancelled. Nothing charged.','टेस्ट रद्द। कोई शुल्क नहीं।')
 };
 download.onclick=()=>slip23(sample)
}
function revenue23(b){
 const t=wording23;
 return `<section class="pay23"><h3>${t('Commission by sale month','बिक्री माह के अनुसार कमीशन')}</h3>
 <p>${t('Pending','बाकी')} · ${b.earnings.pending} · ${inr14(b.earnings.calculated-b.earnings.simulated)}</p>
 <small>${t('AREI simulator','AREI सिम्युलेटर')} · ${inr14(b.earnings.local)} · ${t('Gateway test','गेटवे टेस्ट')} · ${inr14(b.earnings.simulated-b.earnings.local)}</small>
 ${b.months.map(m=>`<article><b>${esc(m.month)} · ${m.deals} ${t('sales','बिक्री')}</b>
  <progress value="${m.completed}" max="${m.fees||1}" aria-label="Test payments"></progress>
  <small>${t('Test completed / calculated','सफल टेस्ट / गणना')} · ${inr14(m.completed)} / ${inr14(m.fees)}</small></article>`).join('')||'<p>'+t('No confirmed sales yet.','अभी कोई पुष्ट बिक्री नहीं है।')+'</p>'}</section>`
}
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
 const security=document.createElement('section');
 security.id='security21';security.hidden=true;
 $('accountNote').after(security);
 const guard=document.createElement('label');
 guard.hidden=true;guard.innerHTML='<span>Authenticator code to save changes</span><input id="guard21" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6">';
 $('registerBtn').before(guard);
 Object.assign(ui,{
  'Profile protection':'प्रोफ़ाइल सुरक्षा','Authenticator code to save changes':'बदलाव सेव करने के लिए ऑथेंटिकेटर कोड',
  'Set up authenticator':'ऑथेंटिकेटर जोड़ें','Authenticator active':'ऑथेंटिकेटर चालू है',
  'Use a mobile authenticator for profile changes. No SMS.':'प्रोफ़ाइल बदलने के लिए मोबाइल ऑथेंटिकेटर का उपयोग करें। SMS नहीं भेजा जाएगा।',
  'This checks access to your authenticator only. Phone number and legal identity are unverified.':'यह सिर्फ़ ऑथेंटिकेटर तक पहुँच जाँचता है। फ़ोन नंबर और कानूनी पहचान सत्यापित नहीं हैं।',
  'Register a profile first.':'पहले प्रोफ़ाइल रजिस्टर करें।','Setup unavailable':'सेटअप उपलब्ध नहीं है',
  'Remove authenticator':'ऑथेंटिकेटर हटाएँ','Lost your device?':'फ़ोन खो गया?',
  'Recovery code':'रिकवरी कोड','Disable with recovery code':'रिकवरी कोड से बंद करें',
  '6-digit code':'6 अंकों का कोड','Confirm setup':'सेटअप की पुष्टि करें',
  'Cancel':'रद्द करें','I saved my recovery code privately.':'मैंने रिकवरी कोड सुरक्षित रख लिया है।',
  'In your authenticator app, add a time-based account named AREI with this setup key. Confirm within 10 minutes.':'ऑथेंटिकेटर ऐप में इस कुंजी से AREI नाम का टाइम-आधारित खाता जोड़ें। 10 मिनट में पुष्टि करें।',
  'Keep both codes secret. Save the recovery code offline before continuing. It appears only once.':'दोनों कोड गुप्त रखें। आगे बढ़ने से पहले रिकवरी कोड ऑफलाइन सुरक्षित रखें। यह सिर्फ़ एक बार दिखेगा।',
  'This removes OTP protection from profile edits.':'इससे प्रोफ़ाइल बदलने पर OTP सुरक्षा हट जाएगी।',
  'Use the next code after setup. Each code works once.':'सेटअप के बाद अगला कोड इस्तेमाल करें। हर कोड सिर्फ़ एक बार चलेगा।'
 });
 const issue21=code=>({
  '409':hindi?'खाता फिर खोलें।':'Reopen your account and retry.',
  '410':hindi?'समय समाप्त। नया सेटअप शुरू करें।':'Setup expired. Start again.',
  '422':hindi?'कोड गलत या इस्तेमाल हो चुका है। नया कोड डालें।':'Invalid or used code. Try a fresh code.',
  '429':hindi?'सेटअप के लिए 1 मिनट या बार-बार गलती के बाद 5 मिनट रुकें।':'Wait 1 minute between setups or 5 minutes after repeated failed attempts.'
 }[code]||(hindi?'फिर प्रयास करें।':'Unable to update. Retry later.'));
 let securityTicket=0;
 function display21(a){
  securityTicket++;
  security.hidden=false;
  guard.hidden=!a.otpEnabled;
  $('guard21').required=a.otpEnabled;
  $('guard21').value='';
  security.innerHTML=`<h3>Profile protection</h3><p>${a.masked?esc(a.masked)+' · ':''}<span>${a.otpEnabled?'Authenticator active':!a.profile?'Register a profile first.':a.otpReady?'Use a mobile authenticator for profile changes. No SMS.':'Setup unavailable'}</span></p>
   <div id="actions21"></div><p id="notice21" role="status"></p>
   <small>This checks access to your authenticator only. Phone number and legal identity are unverified.</small>`;
  const actions=$('actions21');
  const digits='<label><span>6-digit code</span><input name="code" type="text" required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6"></label>';
  if(a.otpEnabled){
   actions.innerHTML=`<p>Use the next code after setup. Each code works once.</p>
   <details><summary>Remove authenticator</summary><p>This removes OTP protection from profile edits.</p>
   <form data-security="disable">${digits}<button class="outline">Remove authenticator</button></form></details>
   <details><summary>Lost your device?</summary><p>This removes OTP protection from profile edits.</p>
   <form data-security="recover"><label><span>Recovery code</span><input required type="password" autocomplete="off" name="code" minlength="24" maxlength="24"></label>
   <button class="outline">Disable with recovery code</button></form></details>`
  }else if(a.profile&&a.otpReady)actions.innerHTML='<button type="button" class="outline" id="start21">Set up authenticator</button>';
  async function update(op,code){
   if(security.inert||form.inert)return;
   const ticket=++securityTicket;
   security.inert=form.inert=true;$('notice21').textContent='…';
   try{
    const result=await request('account',{method:'POST',headers:{'X-AREI-Profile':'1','Content-Type':'application/json'},body:JSON.stringify({op,code})});
    if(ticket!==securityTicket||!modal.open)return;
    if(op==='start'){
     actions.innerHTML=`<p>In your authenticator app, add a time-based account named AREI with this setup key. Confirm within 10 minutes.</p>
      <code id="secret21" translate="no"></code><b>Recovery code</b><code id="recovery21" translate="no"></code>
      <p>Keep both codes secret. Save the recovery code offline before continuing. It appears only once.</p>
      <form data-security="confirm"><label class="consent21"><input required type="checkbox"><span>I saved my recovery code privately.</span></label>
      ${digits}<button class="solid">Confirm setup</button> <button class="outline" type="button" id="cancel21">Cancel</button></form>`;
     $('secret21').textContent=result.key;$('recovery21').textContent=result.recovery;
     $('notice21').textContent='';$('cancel21').onclick=()=>{form.inert=false;display21(a)};
     actions.scrollIntoView({block:'nearest'})
    }else{
     security.replaceChildren();security.hidden=true;
     await loadAccount()
    }
   }catch(e){if(ticket===securityTicket&&$('notice21'))$('notice21').textContent=issue21(e.message)}
   finally{if(ticket===securityTicket){security.inert=false;form.inert=!!$('secret21')}}
  }
  security.inert=false;
  if($('start21'))$('start21').onclick=()=>update('start');
  actions.onsubmit=e=>{e.preventDefault();const f=e.target;const code=f.elements.code.value;f.elements.code.value='';update(f.dataset.security,code)}
 }
 modal.addEventListener('close',()=>{securityTicket++;security.hidden=true;security.replaceChildren();$('guard21').value='';security.inert=form.inert=false});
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
   if(modal.open)display21(a);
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
   if(values&&['409','422','429'].includes(e.message)){$('guard21').value='';$('accountNote').textContent=issue21(e.message);return}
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
 form.onsubmit=e=>{e.preventDefault();if(!form.inert)loadAccount({nickname:$('nickname').value.trim(),interest:$('interest').value,code:$('guard21').value})};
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
    group((hindi?'दस्तावेज़ समीक्षा':'Ownership documents')+' · '+b.proofQueue.length,b.proofQueue.map(p=>`<article>
     <strong>${esc(p.city)} · ${esc(p.place)} · #${p.listing.slice(0,8)}</strong>
     <p>${esc(p.homeType)} · ${fmt(+p.area)} sq ft · ${esc(p.kind)} · ${date14(p.submitted)}</p>
     <small>${hindi?'इलाका, प्रकार और क्षेत्रफल मिलाएँ। यह कानूनी सत्यापन नहीं है। निर्णय के बाद फोटो हट जाएगी।':'Compare locality, property type and area. This does not certify title. Either decision clears the image.'}</small>
     <div><button class="outline" data-proof22="${p.ticket}">${hindi?'दस्तावेज़ देखें':'View proof'}</button></div><div class="view22"></div>
     <div><button disabled class="solid" data-review="board" data-id="${p.ticket}" data-op="acceptProof">${hindi?'समीक्षा पूरी':'Mark reviewed'}</button>
     <button class="outline" data-review="board" data-id="${p.ticket}" data-op="replaceProof">${hindi?'नई फोटो माँगें':'Request replacement'}</button></div></article>`))+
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
     <p>${b.testEnabled?'Test gateway configured':'AREI simulator · External gateway off'} · <span>No real charges or bank transfers.</span></p>
     <form id="feeForm14">
      <label><span>Seller fee (%)</span><input id="bps14" type="number" min="0" max="10" step="0.01" required value="${b.policy.bps/100}"></label>
      <label><span>Example sale (₹ lakh)</span><input id="sample14" type="number" min="0.01" max="10000000" step="0.01" value="50"></label>
      <button class="solid" type="submit">Save test rate</button>
     </form>
     <p id="calc14" role="status"></p>
     <small>New seller reports lock the saved rate. Earlier reports keep their original rate. Set 0% to pause.</small>
     ${training23()}${revenue23(b)}
     <p>Estimated broker fees · ${inr14(b.earnings.brokerage)} · Excluded from AREI revenue</p><div class="between"><h3>Commission ledger</h3><button id="csv14" class="outline" ${b.ledger.length?'':'disabled'}>Download CSV</button></div>
     ${b.ledger.length?`<p>Latest 100 confirmed reports · IST</p><div class="cmpScroll"><table><thead><tr>${['Sale ID','Date','Sale value','Rate','AREI fee','Brokerage','Fee reviewed (IST)','Status'].map(k=>'<th>'+k+'</th>').join('')}</tr></thead><tbody>${b.ledger.map(d=>`<tr><td>#${esc(d.listing.slice(0,8))}</td><td>${date14(d.recorded)}</td><td>₹${fmt(d.price)}</td><td>${d.fee_bps==null?'—':d.fee_bps/100+'%'}</td><td>${d.fee_paise==null?'—':inr14(d.fee_paise)}</td><td>${d.representation==="Broker"?inr14(d.brokerage_paise)+" · "+esc(d.brokerage_from):"—"}</td><td>${d.fee_reviewed_at?new Date(d.fee_reviewed_at.replace(" ","T")+"Z").toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}):"—"}</td><td>${state14(d)}</td></tr>`).join('')}</tbody></table></div>`:'<p>Entries appear when both sides confirm a sale.</p>'}
    </section>`);
   function estimate(){
    const rate=$('bps14'),price=$('sample14');
    $('calc14').textContent=rate.validity.valid&&price.validity.valid&&price.value?
      (hindi?'उदाहरण · ':'Example · ')+inr14(Math.round(Math.round(price.valueAsNumber*100000)*Math.round(rate.valueAsNumber*100)/100)):''
   }
   $('feeForm14').oninput=estimate;estimate();start23();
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
    const rows=b.ledger.map(x=>[x.listing,x.recorded,x.price,x.fee_bps==null?'':x.fee_bps/100,x.fee_paise==null?'':(x.fee_paise/100).toFixed(2),x.fee_reviewed_at||'',state14(x),x.receipt?'Simulator':x.test_paid_at?'Gateway test':'',x.test_paid_at||'',0,x.representation||'',x.brokerage_from||'',x.brokerage_paise==null?'':(x.brokerage_paise/100).toFixed(2)]);
    const file=new Blob([['Listing,Reported UTC,Sale INR,Rate percent,Calculated INR,Fee reviewed UTC,Test status,Test source,Test completed UTC,Actual received INR,Role,Brokerage payer,Brokerage INR',...rows.map(x=>x.join(','))].join('\r\n')],{type:'text/csv'});
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='AREI-test-commission.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
   };
   status.innerHTML=(updated?'<b>Decision saved</b> · ':'')+'<span>Active listings</span> '+b.activity.active+' · '+new Date().toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata'})+' IST'
  }catch(e){if(token===revision)status.textContent=e.message==='403'?'Admin access required.':'Could not load reviews. Refresh to retry.'}
 }
 async function inspect22(b){
  const row=b.closest('article'),view=row.querySelector('.view22'),token=revision;
  if(view.firstChild){view.replaceChildren();b.textContent=hindi?'दस्तावेज़ देखें':'View proof';return}
  b.disabled=true;
  try{
   const res=await fetch('/api/board?op=readProof&id='+b.dataset.proof22,{method:'POST',cache:'no-store',headers:{'X-AREI-Board':'1'}});
   if(!res.ok||res.headers.get('Content-Type')!=='image/jpeg')throw Error();
   const url=URL.createObjectURL(await res.blob());
   try{
    const img=new Image();img.alt='Private property document';img.src=url;
    await img.decode();
    if(token!==revision||!b.isConnected||current!=='admin')return;
    view.replaceChildren(img);
    row.querySelector('[data-op=acceptProof]').disabled=false;
    b.textContent=hindi?'दस्तावेज़ छिपाएँ':'Hide proof'
   }finally{URL.revokeObjectURL(url)}
  }catch{view.textContent=hindi?'फोटो नहीं खुली। रिफ्रेश करें।':'Cannot open image. Refresh or request a replacement.'}
  finally{b.disabled=false}
 }
 root.onclick=async e=>{
  const proof=e.target.closest('[data-proof22]');if(proof&&!posting){await inspect22(proof);return}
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
