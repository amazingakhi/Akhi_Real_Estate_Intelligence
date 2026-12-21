'use strict';
function initAccount(){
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
   const homes=b.cards.filter(x=>x.status==='Pending'&&x.fresh);
   const metrics=[['Registered profiles',a.registrations],['Broker requests',applicants.length],['Property reviews',homes.length],['Plan requests',p.pending.length]];
   root.innerHTML='<div class="reviewStats">'+metrics.map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('')+'</div>'+
    group('Broker requests',applicants.map(x=>`<article><b>${esc(x.agency)}</b> · ${esc(x.requested)} UTC<div>${action('board',x.ticket,['grant','Grant access'],['deny','Decline'])}</div></article>`))+
    group('Property reviews',homes.map(x=>`<article><img loading="lazy" src="/api/board?id=${x.id}" alt="Listing photo"><b>${esc(x.city)} · ${esc(x.place)}</b><p>${esc(x.kind)} · ${esc(x.beds)} BHK · ${fmt(x.area)} sq ft · ${lakh(x.price)}</p><p>Only approve actual property photos.</p><div>${action('board',x.id,['approve','Approve'],['decline','Decline'])}</div></article>`))+
    group('Plan requests',p.pending.map(x=>`<article><b>${esc(x.requested)}</b> · #${esc(x.ticket.slice(0,8))} · ${esc(x.submitted)} UTC<div>${action('plans',x.ticket,['approve','Approve 30 days'],['decline','Decline'])}</div></article>`));
   root.insertAdjacentHTML('afterbegin',`<section class="panel guide13"><h2>Marketplace activity</h2>
    <p>Active listings only · Counts update on refresh</p>
    <div class="reviewStats">${[['Active listings',b.activity.active],['Buyers who enquired',b.activity.buyers],['Buyers who messaged',b.activity.chatting],['Confirmed visits',b.activity.visits]].map(([label,n])=>'<div><span>'+label+'</span><strong>'+fmt(n)+'</strong></div>').join('')}</div>
    <h2>Commission preview</h2>
    <p>${b.totals.deals} mutually reported sales · ₹${fmt(b.totals.volume)} total reported value</p>
    <label>Example seller fee (%)<input id="fee13" type="number" min="0" max="100" step="0.01" placeholder="Enter a rate"></label>
    <p id="estimate13" role="status"></p><b>Collected through AREI · ₹0</b>
    <p>Planning only. Reports are unverified. No charges, invoices or payouts are enabled.</p></section>`);
   $('fee13').oninput=()=>{const el=$('fee13');$('estimate13').textContent=el.value&&el.validity.valid?'Estimated fee · ₹'+fmt(Math.round(b.totals.volume*el.valueAsNumber/100)):''};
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
