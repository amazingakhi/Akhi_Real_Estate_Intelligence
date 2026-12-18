'use strict';
function initDesk(){
 Object.assign(ui,{
  Broker:'ब्रोकर','Broker desk':'ब्रोकर डैशबोर्ड','PRIVATE · DELHI NCR':'निजी · दिल्ली एनसीआर',
  'This browser only. Clearing site data removes your work. Nothing is posted publicly.':'डेटा इसी ब्राउज़र में है। साइट डेटा साफ करने पर यह मिट जाएगा। कुछ भी सार्वजनिक नहीं होगा।',
  '+ Add property':'+ प्रॉपर्टी जोड़ें','Active homes':'सक्रिय घर','Open enquiries':'खुली पूछताछ','Due now':'आज या लंबित',
  Inventory:'प्रॉपर्टी सूची','Export active CSV':'सक्रिय CSV डाउनलोड','Enquiries':'पूछताछ',
  'Add a property to start your inventory.':'सूची शुरू करने के लिए प्रॉपर्टी जोड़ें।',
  'Use + Enquiry on an active home to log a buyer request.':'खरीदार का अनुरोध दर्ज करने के लिए सक्रिय घर पर + पूछताछ चुनें।',
  'CSV includes active homes and sources only. Enquiries stay private.':'CSV में केवल सक्रिय घर और स्रोत हैं। पूछताछ निजी रहेगी।',
  'Property entry':'प्रॉपर्टी दर्ज करें','Buyer enquiry':'खरीदार की पूछताछ',City:'शहर',Locality:'इलाका','Home type':'घर का प्रकार','Area (sq ft)':'क्षेत्रफल (वर्ग फुट)','Price (₹ lakh)':'कीमत (₹ लाख)','Source label':'स्रोत का नाम','Checked on':'जाँच की तारीख','Listing status':'स्थिति',
  'Use only authorised data. Leave out names, phone numbers and exact addresses.':'केवल अनुमति वाला डेटा भरें। नाम, फ़ोन नंबर और पूरा पता न लिखें।',
  'Buyer code':'खरीदार का कोड','Follow-up date':'अगली बातचीत','Stage':'चरण',Active:'सक्रिय',Paused:'रोकी गई',Sold:'बिक गई',Contacted:'बात हुई','Visit booked':'विज़िट तय',Won:'सौदा हुआ',Lost:'बंद',Edit:'बदलें','+ Enquiry':'+ पूछताछ',Cancel:'रद्द करें','Delete entry':'हटाएँ','Confirm delete':'हटाने की पुष्टि करें','Delete linked enquiries first.':'पहले संबंधित पूछताछ हटाएँ।','Duplicate entry.':'यह पहले से दर्ज है।','Cannot save. Check browser storage.':'सेव नहीं हुआ। ब्राउज़र स्टोरेज देखें।','Check the locality and source.':'इलाका और स्रोत जाँचें।','Unable to read saved records.':'पुराने रिकॉर्ड नहीं खुले।'
 });
 const key='arei.desk.v1',desk=$('desk');
 const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
 Object.assign(ui,{
 'Broker login':'ब्रोकर लॉगिन','Continue with ChatGPT':'ChatGPT से लॉगिन करें','Sign out':'लॉग आउट','Hide desk':'डेस्क छिपाएँ','Open my desk':'मेरा डैशबोर्ड खोलें',
 'Checking account…':'खाता जाँचा जा रहा है…','Signed in':'लॉगिन हो गया','Online · Private':'ऑनलाइन · निजी',
 'Use your ChatGPT account to access your private properties and enquiries.':'अपनी प्रॉपर्टी और पूछताछ के लिए अपने ChatGPT खाते का उपयोग करें।',
 'Retry':'फिर कोशिश करें','Could not connect. No changes saved.':'कनेक्शन नहीं हुआ। बदलाव सेव नहीं हुए।',
 'Your account or records changed. Close the form and refresh before editing.':'खाता या डेटा बदला है। फ़ॉर्म बंद करके रीफ़्रेश करें।',
 'Check your entries. The changes were not saved.':'विवरण जाँचें। बदलाव सेव नहीं हुए।',
 'Saving…':'सेव हो रहा है…','Saved online':'ऑनलाइन सेव हुआ','Refresh':'रीफ़्रेश','Import browser records':'ब्राउज़र डेटा जोड़ें',
 'Confirm upload to this account':'इस खाते पर अपलोड करें','This copies this browser’s older broker records to the account shown above. The original stays on this device.':'इस ब्राउज़र के पुराने ब्रोकर रिकॉर्ड ऊपर दिख रहे खाते में कॉपी होंगे। मूल डेटा इसी डिवाइस पर रहेगा।',
 'Local preview only':'केवल स्थानीय प्रीव्यू','Private inventory and follow-ups. Refresh to see changes from your other devices.':'निजी सूची और फ़ॉलो-अप। दूसरे डिवाइस के बदलाव देखने के लिए रीफ़्रेश करें।'
 });
 const local=['127.0.0.1','localhost'].includes(location.hostname)&&location.port==='8080';
 let state={homes:[],requests:[]},identity='',revision=0,busy=false,old=null;
 function readLocal(){
  try{
   const data=JSON.parse(localStorage.getItem(key));
   return Array.isArray(data?.homes)&&Array.isArray(data?.requests)?data:null
  }catch{return null}
 }
 desk.innerHTML=`
 <div id="deskGate"></div><div id="deskPanel" hidden>
 <div class="accountLine"><div><b id="deskUser"></b> <span id="syncNote" role="status"></span></div><div class="tools"><button id="deskRefresh" class="outline">Refresh</button><button id="deskLock">Hide desk</button><a id="signOutDesk" target="_top" href="/signout-with-chatgpt?return_to=/">Sign out</a></div></div>
 <div id="transfer" hidden><p>This copies this browser’s older broker records to the account shown above. The original stays on this device.</p><button id="copyLocal" class="outline">Import browser records</button></div>
 <div class="sky"><div class="eyebrow">PRIVATE · DELHI NCR</div><h1>Broker desk</h1>
 <p>${local?'This browser only. Clearing site data removes your work. Nothing is posted publicly.':'Private inventory and follow-ups. Refresh to see changes from your other devices.'}</p>
 <button id="addStock">+ Add property</button></div>
 <div class="metrics" id="deskTotals"></div>
 <div class="columns"><div><div class="between"><h2>Inventory</h2><button class="outline" id="stockCsv">Export active CSV</button></div><div id="stockCards"></div><p>CSV includes active homes and sources only. Enquiries stay private.</p></div>
 <div><h2>Enquiries</h2><div id="requestCards"></div></div></div>
 <dialog id="entryBox" aria-labelledby="entryTitle"><form id="entryForm">
 <h2 id="entryTitle"></h2><p>Use only authorised data. Leave out names, phone numbers and exact addresses.</p>
 <div id="entryFields"></div><p id="entryError" role="alert"></p>
 <footer class="tools"><button class="solid">Save</button><button type="button" class="outline" id="quitEntry">Cancel</button><button type="button" id="removeEntry">Delete entry</button></footer>
 </form></dialog></div>`;
 const form=$('entryForm'),box=$('entryBox'),error=$('entryError');
 const active=()=>state.homes.filter(h=>h.status==='Active');
 const open=q=>!['Won','Lost'].includes(q.stage);
 const title=h=>esc(h.place)+', '+esc(h.city);
 function render(){
  const pending=state.requests.filter(open);
  $('deskTotals').innerHTML=[[active().length,'Active homes'],[pending.length,'Open enquiries'],[pending.filter(q=>q.due<=today()).length,'Due now']].map(([n,t])=>`<div><b>${n}</b><span>${t}</span></div>`).join('');
  $('stockCsv').disabled=!active().length;
  $('stockCards').innerHTML=state.homes.map((h,i)=>`<article><div class="between"><h3>${title(h)}</h3><span class="tagline">${esc(h.status)}</span></div>
  <p>${esc(h.kind)} · ${esc(h.beds)} BHK · ${fmt(+h.area)} sq ft</p><b>${lakh(h.price)} · ₹${fmt(Math.round(h.price/h.area))} / sq ft</b>
  <p>${esc(h.source)} · ${esc(h.date)}</p><div class="tools">${h.status==='Active'?'<button class="solid" data-new="'+i+'">+ Enquiry</button>':''}<button class="outline" data-home="${i}">Edit</button></div></article>`).join('')||'<p class="empty">Add a property to start your inventory.</p>';
  state.requests.sort((a,b)=>Number(open(b))-Number(open(a))||a.due.localeCompare(b.due));
  $('requestCards').innerHTML=state.requests.map((q,i)=>`<article><div class="between"><h3>${esc(q.code)}</h3><span class="tagline">${esc(q.stage)}</span></div>
  <p>${title(state.homes.find(h=>h.id===q.home))}</p><div class="between"><span>${open(q)?(q.due<=today()?'<b>Due now</b> · ':'')+esc(q.due):''}</span><button class="outline" data-request="${i}">Edit</button></div></article>`).join('')||'<p class="empty">Use + Enquiry on an active home to log a buyer request.</p>';
 }
 const field=(name,label,attrs)=>`<label><span>${label}</span><input name="${name}" required ${attrs}></label>`;
 const select=(name,label,items)=>`<label><span>${label}</span><select name="${name}">${items.map(x=>'<option value="'+x+'">'+x+'</option>').join('')}</select></label>`;
 function edit(group,record,home){
  const isHome=group==='homes',del=$('removeEntry');
  $('entryTitle').textContent=isHome?'Property entry':'Buyer enquiry';
  $('entryFields').innerHTML=isHome?
   select('city','City',Object.keys(markets))+field('place','Locality','maxlength=65 placeholder="Sector 79"')+
   select('kind','Home type',['Apartment','Villa','Independent Floor','Penthouse','Studio'])+field('beds','BHK','type=number min=0 max=50')+
   field('area','Area (sq ft)','type=number min=1 max=10000000')+field('amount','Price (₹ lakh)','type=number min=0.01 step=0.01 max=10000000')+
   field('source','Source label','maxlength=45 placeholder="Agency A"')+field('date','Checked on','type=date min=2000-01-01 max='+today()+' value='+today())+
   select('status','Listing status',['Active','Paused','Sold']):
   '<b class="wide">'+title(home)+'</b>'+field('code','Buyer code','pattern="[A-Za-z][A-Za-z0-9]{0,15}" placeholder="B01" maxlength=16')+field('due','Follow-up date','type=date value='+today())+select('stage','Stage',['New','Contacted','Visit booked','Won','Lost']);
  if(record)for(const el of form.elements)if(el.name)el.value=el.name==='amount'?record.price/100000:record[el.name];
  error.textContent='';del.hidden=!record;del.textContent='Delete entry';
  let confirm=false;
  function save(items){
   const next={...state,[group]:items};
   persist(next,error)
  }
  del.onclick=()=>{
   if(isHome&&state.requests.some(q=>q.home===record.id)){error.textContent='Delete linked enquiries first.';return}
   if(!confirm){confirm=true;del.textContent='Confirm delete';return}
   save(state[group].filter(r=>r!==record))
  };
  form.onsubmit=e=>{
   e.preventDefault();
   const item=Object.fromEntries(new FormData(form));
   if(isHome){
    item.place=item.place.trim();item.source=item.source.trim();
    if([item.place,item.source].some(x=>!/^\p{L}|^\p{N}/u.test(x)||/^(na|nan|null|none|n\/a)$/i.test(x))){error.textContent='Check the locality and source.';return}
    item.price=Math.round(item.amount*100000);delete item.amount;
   }else{item.home=home.id;item.code=item.code.toUpperCase()}
   const fields=isHome?['city','place','kind','beds','area','price','source','date']:['home','code'];
   if(state[group].some(r=>r!==record&&fields.every(k=>String(r[k]).toLowerCase()===String(item[k]).toLowerCase()))){error.textContent='Duplicate entry.';return}
   item.id=record?.id||crypto.randomUUID();
   save(record?state[group].map(r=>r===record?item:r):[item,...state[group]])
  };
  box.showModal()
 }
 $('quitEntry').onclick=()=>box.close();
 $('addStock').onclick=()=>edit('homes');
 desk.addEventListener('click',e=>{
  const d=e.target.dataset;
  if('home' in d)edit('homes',state.homes[d.home]);
  if('new' in d)edit('requests',null,state.homes[d.new]);
  if('request' in d){const q=state.requests[d.request];edit('requests',q,state.homes.find(h=>h.id===q.home))}
 });
 $('stockCsv').onclick=()=>{
  const csv=['City,Locality,Property Type,BHK_Count,Area,Price,Source,AsOf',...active().map(h=>[h.city,h.place,h.kind,h.beds,h.area,h.price,h.source,h.date].map(x=>'"'+String(x).replaceAll('"','""')+'"').join(','))].join('\r\n');
  const a=document.createElement('a');a.download='ncr_listings.csv';a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 };
 const panel=$('deskPanel'),gate=$('deskGate'),notice=$('syncNote');
 function lock(){
  panel.hidden=true;gate.hidden=false;box.close();
  state={homes:[],requests:[]};identity='';old=null;
  $('deskUser').textContent='';$('entryFields').replaceChildren();render();
  gate.innerHTML='<div class="sky"><div class="eyebrow">AREI · DELHI NCR</div><h1>Broker login</h1><p>Use your ChatGPT account to access your private properties and enquiries.</p><button id="unlockDesk">Open my desk</button></div>';
  $('unlockDesk').onclick=loadDesk
 }
 async function loadDesk(){
  if(busy)return;
  busy=true;lock();gate.textContent='Checking account…';
  try{
   if(local){state=readLocal()||state;identity='Local preview only'}
   else{
    const r=await fetch('/api/desk',{cache:'no-store'});
    if(r.status===401){
     gate.innerHTML='<div class="sky"><h1>Broker login</h1><p>Use your ChatGPT account to access your private properties and enquiries.</p><a target="_top" href="/signin-with-chatgpt?return_to=/%23broker">Continue with ChatGPT</a></div>';return
    }
    if(!r.ok)throw Error();
    const data=await r.json();
    state=data.state;revision=data.revision;identity=data.identity;
    old=readLocal();
   }
   render();$('deskUser').textContent=identity;
   $('transfer').hidden=local||state.homes.length>0||!old?.homes.length;
   $('copyLocal').textContent='Import browser records';$('copyLocal').dataset.ready='';
   notice.textContent=local?'Local preview only':'Online · Private';
   $('signOutDesk').hidden=local;gate.hidden=true;panel.hidden=false
  }catch{
   gate.innerHTML='<div class="sky"><h1>Broker login</h1><p>Could not connect. No changes saved.</p><button id="retryDesk">Retry</button></div>';
   $('retryDesk').onclick=loadDesk
  }finally{busy=false}
 }
 async function persist(next,target){
  if(busy)return;
  busy=true;target.textContent='Saving…';
  form.inert=true;panel.inert=true;
  try{
   if(local)localStorage.setItem(key,JSON.stringify(next));
   else{
    const r=await fetch('/api/desk',{method:'PUT',headers:{'Content-Type':'application/json','X-AREI-Desk':'1'},body:JSON.stringify({identity,revision,state:next})});
    if(r.status===401){lock();return}
    if(!r.ok){
     target.textContent=r.status===409?'Your account or records changed. Close the form and refresh before editing.':r.status===422||r.status===413?'Check your entries. The changes were not saved.':'Could not connect. No changes saved.';return
    }
    revision=(await r.json()).revision;
   }
   state=next;box.close();render();$('transfer').hidden=true;
   notice.textContent=local?'Local preview only':'Saved online'
  }catch{target.textContent='Could not connect. No changes saved.'}
  finally{form.inert=false;panel.inert=false;busy=false}
 }
 $('copyLocal').onclick=()=>{
  if(!$('copyLocal').dataset.ready){
   $('copyLocal').dataset.ready='yes';$('copyLocal').textContent='Confirm upload to this account';return
  }
  persist(old,notice)
 };
 $('deskRefresh').onclick=loadDesk;
 $('deskLock').onclick=lock;
 $('signOutDesk').onclick=lock;
 box.oncancel=e=>{if(busy)e.preventDefault()};
 const tab=document.querySelector('[data-tab="desk"]');
 tab.addEventListener('click',()=>{if(panel.hidden)loadDesk()});
 window.addEventListener('pageshow',e=>{if(e.persisted)lock()});
 lock();
 if(location.hash==='#broker')queueMicrotask(()=>tab.click());
}
