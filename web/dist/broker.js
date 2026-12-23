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
 <section id="listingBoard"><div class="between"><h2>Listing board</h2><button class="outline" id="refreshOffers">Refresh board</button></div>
 <p>Invited members can post directly. Verify ownership, photos and prices independently.</p><p>Contact details are not shared automatically.</p>
 <b role="status" id="boardNotice"></b><div id="boardContent"></div></section>
 <div class="columns"><div><div class="between"><h2>Inventory</h2><button class="outline" id="stockCsv">Export active CSV</button></div><div id="stockCards"></div><p>CSV includes active homes and sources only. Enquiries stay private.</p></div>
 <div><h2>Private follow-ups</h2><div id="requestCards"></div></div></div>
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
  if(chat.open)chat.close();
  if(gallery23.open)gallery23.close();
  budget25={};picks19.clear();extra19={};lastAccount="";
  clearBoard();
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
    for(const el of panel.querySelectorAll('.metrics,.columns,#addStock'))el.hidden=!!data.buyer;
    if(data.buyer)old=null;
    old=data.buyer?null:readLocal();
   }
   render();$('deskUser').textContent=identity;
   $('transfer').hidden=local||state.homes.length>0||!old?.homes.length;
   $('copyLocal').textContent='Import browser records';$('copyLocal').dataset.ready='';
   notice.textContent=local?'Local preview only':'Online · Private';
   $('signOutDesk').hidden=local;gate.hidden=true;panel.hidden=false;refreshBoard()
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
   state=next;box.close();render();refreshBoard();$('transfer').hidden=true;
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
 window.addEventListener('profile13',()=>{if(!panel.hidden)loadDesk()});
 $('deskLock').onclick=lock;
 $('signOutDesk').onclick=lock;
 box.oncancel=e=>{if(busy)e.preventDefault()};
 const tab=document.querySelector('[data-tab="desk"]');
 tab.addEventListener('click',()=>{if(panel.hidden)loadDesk()});
 window.addEventListener('pageshow',e=>{if(e.persisted)lock()});
 Object.assign(ui,{
 'Listing board':'लिस्टिंग बोर्ड','Review queue':'समीक्षा सूची','Approved homes':'मंज़ूर घर',
 'My submissions':'मेरी लिस्टिंग','No listings yet.':'अभी कोई लिस्टिंग नहीं है।',
 'Only invited members can see approved homes. Approval does not verify price or availability.':'मंज़ूर घर सिर्फ़ आमंत्रित सदस्यों को दिखेंगे। कीमत और उपलब्धता की पुष्टि खुद करें।',
 'Add an active property first.':'पहले एक सक्रिय प्रॉपर्टी जोड़ें।','Photo & review':'फ़ोटो और समीक्षा',
 'Submit for review':'समीक्षा के लिए भेजें','Choose an active home':'सक्रिय घर चुनें',
 'Use only a photo you can share. Avoid faces, documents and addresses.':'केवल अनुमति वाली फ़ोटो डालें। चेहरे, दस्तावेज़ और पता शामिल न करें।',
 'Photo (JPEG, PNG or WebP)':'फ़ोटो (JPEG, PNG या WebP)','I have permission to share this listing and photo.':'मुझे लिस्टिंग और फ़ोटो साझा करने की अनुमति है।',
 'Refresh board':'बोर्ड रीफ़्रेश करें','Approve':'मंज़ूर करें','Decline':'अस्वीकार करें','Withdraw':'वापस लें',
 'Pending':'लंबित','Approved':'मंज़ूर','Declined':'अस्वीकृत','Hidden or expired':'बदलाव के बाद छिपा हुआ',
 'Ask broker':'ब्रोकर से पूछें','Reply':'उत्तर दें','Waiting':'उत्तर का इंतज़ार','Check availability':'उपलब्धता पूछें','Request a visit':'विज़िट का अनुरोध','Ask about price':'कीमत पूछें',
 'Available':'उपलब्ध','Unavailable':'अनुपलब्ध','Visit possible':'विज़िट संभव है','Price negotiable':'कीमत पर बात हो सकती है','Fixed price':'कीमत तय है',
 'Cancel enquiry':'पूछताछ हटाएँ','No contact details are shared.':'संपर्क विवरण साझा नहीं किए जाते।',
 'Choose a valid image under 8 MB.':'8 MB से छोटी सही फ़ोटो चुनें।',
 'Open the private site to upload photos and send enquiries.':'फ़ोटो और पूछताछ के लिए निजी साइट खोलें।',
 'Open AREI':'AREI खोलें','Loading…':'लोड हो रहा है…','Could not update. Refresh and try again.':'अपडेट नहीं हुआ। रीफ़्रेश करके फिर कोशिश करें।',
 'Withdrawn listings lose their photo and board enquiries.':'वापस लेने पर फ़ोटो और संबंधित पूछताछ हट जाएँगी।',
 'Photo preview':'फ़ोटो प्रीव्यू','Select a property':'प्रॉपर्टी चुनें'
 });
 const boardPanel=$('listingBoard'),content=$('boardContent'),notice5=$('boardNotice');
 let sequence=0,photo=null;
 function clearBoard(){
  sequence++;content.replaceChildren();notice5.textContent='';photo=null
 }
 const action=(op,id,text)=>`<button type="button" class="outline" data-op="${op}" data-item="${id}">${text}</button>`;
 const menu=items=>'<select>'+items.map(v=>'<option value="'+v+'">'+v+'</option>').join('')+'</select>';
 Object.assign(ui,{'Buyer':'खरीदार','Admin':'प्रशासक','Suspended':'निलंबित','Broker applications':'ब्रोकर आवेदन','Agency name':'एजेंसी का नाम','Apply as broker':'ब्रोकर आवेदन करें','Grant access':'अनुमति दें','Suspend':'निलंबित करें','Restore':'बहाल करें','Request pending':'आवेदन लंबित है','Buyer desk':'खरीदार डैशबोर्ड','Search active homes':'मंज़ूर घर खोजें','City markers are approximate. Select a city to filter homes.':'शहर के चिह्न अनुमानित हैं। घर देखने के लिए शहर चुनें।','All cities':'सभी शहर','Maximum ₹ lakh':'अधिकतम लाख रुपये','All BHK':'सभी BHK','No matches':'कोई परिणाम नहीं','Only homes checked in the last 30 days are shown.':'सिर्फ़ पिछले 30 दिन में जाँचे गए घर दिखते हैं।','Hidden or expired':'छिपा या समय समाप्त','Agency name is shared with the administrator for review.':'एजेंसी का नाम समीक्षा के लिए प्रशासक को भेजा जाएगा।','Browse homes and talk to sellers directly.':'खरीदार घर देख सकते हैं और ब्रोकर से पूछ सकते हैं।','Street map':'सड़क का नक्शा','No applications':'कोई आवेदन नहीं','Account':'खाता'});
 function roles(data){
  const listing=data.canList;
  for(const el of panel.querySelectorAll('.metrics,.columns,#addStock,#sendOffer'))el.hidden=!listing;
  if(!listing)$('transfer').hidden=true;
  panel.querySelector('.sky h1').textContent=data.role==='Seller'?'Seller desk':listing?'Broker desk':'Buyer desk';
  panel.querySelector('.sky p').textContent=listing?'Private inventory and follow-ups. Refresh to see changes from your other devices.':'Browse homes and talk to sellers directly.';
  const place=$('membership');
  place.innerHTML='<b class="tagline">'+data.role+'</b>';
  if(data.admin){
   place.innerHTML+=`<details><summary>Broker applications</summary>${data.applications.map(a=>`<article><b>${esc(a.agency)}</b> · <span>${a.status}</span><small>${a.requested} UTC</small><div class="tools">${a.status==='Pending'?action('grant',a.ticket,'Grant access')+action('deny',a.ticket,'Decline'):a.status==='Broker'?action('suspend',a.ticket,'Suspend'):a.status==='Suspended'?action('restore',a.ticket,'Restore'):''}</div></article>`).join('')||'<p>No applications</p>'}</details>`
  }else if(data.role==='Buyer'||data.role==='Declined'){
   place.innerHTML+='<form id="join"><p>Agency name is shared with the administrator for review.</p><label><span>Agency name</span><input required name="agency" minlength="2" maxlength="60"></label><button class="solid">Apply as broker</button></form>';
   $('join').onsubmit=e=>{e.preventDefault();changeBoard('apply','',e.target.elements.agency.value.trim())}
  }else if(data.role==='Pending')place.innerHTML+='<p>Request pending</p>';
 }
 let searchCity='',searchPlace='',maxPrice='',bedrooms='';
 Object.assign(ui,{
  'Watch this budget':'बजट अलर्ट लगाएँ','Show matches':'मिलते घर देखें','Stop alert':'अलर्ट हटाएँ',
  'Enter a positive budget':'सही बजट लिखें','New matches':'नए विकल्प','Checked':'आखिरी जाँच',
  'Matches':'विकल्प','Lowest ask':'न्यूनतम माँग','Listing photo':'प्रॉपर्टी की फ़ोटो',
  'Admin-approved broker':'प्रशासक से मंज़ूर ब्रोकर','Owner listing':'साइट मालिक की लिस्टिंग',
  'Verify ownership and credentials independently.':'सिर्फ़ AREI खाते को मंज़ूरी मिली है। दस्तावेज़ खुद जाँचें।',
  'This browser checks every 2 minutes while the board is visible and idle.':'इस ब्राउज़र में बोर्ड खुला हो और आप कोई बदलाव न कर रहे हों तो हर दो मिनट पर जाँच होती है।'
 });
 const matches=(c,w)=>(!w.city||c.city===w.city)&&c.place.toLowerCase().includes(w.place.toLowerCase().trim())&&
   (!w.max||c.price<=Math.round(Number(w.max)*100000))&&(!w.beds||c.beds==w.beds)&&
   (!w.kind||c.kind===w.kind)&&(!w.side||c.representation===w.side)&&(!w.area||+c.area>=+w.area)&&(!w.min||c.price>=Math.round(+w.min*100000));
 let lastAccount='';
 function wallet23(data){
  const p=data.paymentSummary,t=wording23;
  if(!data.canList&&!p.count&&!p.completed&&!p.brokerage&&!data.attempts.length)return '';
  return `<section id="wallet23" class="pay23"><h3>${t('My fees · Test mode','मेरे शुल्क · टेस्ट मोड')}</h3>
   <div class="stats18">${[[t('Estimated brokerage','अनुमानित ब्रोकरेज'),p.brokerage],[t('Pending AREI fees','बाकी AREI शुल्क'),p.pending],[t('Completed tests','सफल टेस्ट'),p.completed],[t('Actual transfers','असली ट्रांसफ़र'),0]].map(([k,v])=>'<div><small>'+k+'</small><b>'+inr14(v)+'</b></div>').join('')}</div>
   ${p.count?`<button class="outline" data-alert="history">${t('Review pending test fees','बाकी टेस्ट शुल्क देखें')} · ${p.count}</button>`:''}
   ${data.attempts.length?`<details><summary>${t('Recent simulator attempts','हाल के भुगतान टेस्ट')}</summary>${data.attempts.map(x=>`<article>#${esc(x.listing.slice(0,8))} · ${esc(x.outcome)} · ${inr14(x.fee_paise)}<br><small>${ist(x.created.replace(' ','T')+'Z')}</small></article>`).join('')}</details>`:''}
   <small>${t('No payments or payouts. These amounts are for testing only.','कोई लेनदेन नहीं। ये रकम सिर्फ़ टेस्ट के लिए हैं।')}</small></section>`
 }
 function payment23(d,data){
  const t=wording23;
  if(!d.selling||!d.fee_paise)return '';
  if(d.test_paid_at)return `<div class="pay23"><small>${d.receipt?'AREI simulator':'Gateway test'} · ${ist(d.test_paid_at.replace(' ','T')+'Z')}</small>
   <button type="button" class="outline" data-slip23="${d.listing}">${t('Download test receipt','टेस्ट रसीद डाउनलोड करें')}</button></div>`;
  if(data.testEnabled)return d.fee_paise>=100?`<button class="outline" data-testlink="${d.listing}">Open or check test payment</button><p role="status"></p>`:'';
  return `<details class="pay23" data-checkout23="${d.listing}"><summary>${t('Pending · Open test checkout','बाकी · टेस्ट भुगतान खोलें')} · ${inr14(d.fee_paise)}</summary>
   <p>${t('Simulator only. No bank details needed. A successful test closes this test fee.','सिर्फ़ टेस्ट। बैंक विवरण नहीं चाहिए। सफल टेस्ट के बाद यह शुल्क बंद होगा।')}</p>
   <div class="actions23">${options23()}</div><p role="status"></p></details>`
 }
 function connect23(data){
  const t=wording23;
  for(const b of content.querySelectorAll('[data-slip23]'))b.onclick=()=>slip23(data.sales.find(x=>x.listing===b.dataset.slip23));
  for(const node of content.querySelectorAll('[data-checkout23]')){
   const d=data.sales.find(x=>x.listing===node.dataset.checkout23);
   node.onclick=async e=>{
    const outcome=e.target.dataset.result23;if(!outcome||busy)return;
    const status=node.querySelector('[role=status]');
    busy=true;boardPanel.inert=true;
    try{
     const res=await fetch('/api/board?op=simulate&id='+d.listing,{method:'POST',headers:{'X-AREI-Board':'1','Content-Type':'application/json'},body:JSON.stringify({outcome,fee:d.fee_paise})});
     if(!res.ok)throw Error();
     await refreshBoard();
     notice5.textContent=outcome==='Success'?t('Test successful. Receipt available in sale history.','टेस्ट सफल। रसीद बिक्री इतिहास में है।'):t('Attempt recorded. Test fee still pending.','प्रयास दर्ज हुआ। टेस्ट शुल्क अभी बाकी है।');
     const target=content.querySelector('[data-checkout23="'+d.listing+'"]');
     if(target){target.open=true;target.querySelector('[role=status]').textContent=notice5.textContent}
     (target||content.querySelector('[data-slip23="'+d.listing+'"]'))?.scrollIntoView({block:'center'})
    }catch{status.textContent=t('Could not record the test. Refresh before retrying.','टेस्ट दर्ज नहीं हुआ। रिफ्रेश करें।')}
    finally{busy=false;boardPanel.inert=false}
   }
  }
 }
 function performance18(data){
  if(!data.performance||!['Broker','Admin'].includes(data.role))return '';
  const live=data.cards.filter(c=>c.mine&&c.representation==='Broker'&&c.fresh&&c.status==='Approved');
  const owned=new Set(live.map(c=>c.id)),leads=data.messages.filter(m=>!m.outgoing&&owned.has(m.listing));
  const p=data.performance;
  const stats=[
   [live.length,'Active listings','सक्रिय लिस्टिंग'],
   [leads.length,'Open enquiries','पूछताछ'],
   [leads.filter(m=>m.answer==='Waiting').length,'Awaiting reply','जवाब बाकी'],
   [leads.filter(m=>liveVisit(m)&&m.visit_state==='Confirmed').length,'Upcoming visits','तय विज़िट'],
   [p.deals,'Confirmed sales','पुष्ट बिक्री'],
   [p.ratings?p.rating+' / 5 ('+p.ratings+')':'—','Buyer rating','खरीदार रेटिंग'],
   [inr14(p.brokerage),'Estimated brokerage','अनुमानित ब्रोकरेज']
  ];
  return `<section class="desk18"><h3>${hindi?'ब्रोकर प्रदर्शन':'Broker performance'}</h3>
   <div class="stats18">${stats.map(([n,en,hi])=>`<div><small>${hindi?hi:en}</small><b>${n}</b></div>`).join('')}</div>
   <small>${hindi?'पूछताछ और विज़िट सक्रिय लिस्टिंग की हैं। बिक्री और ब्रोकरेज अब तक के हैं। भुगतान नहीं हुआ।':'Enquiries and visits cover active listings on this board. Sales, ratings and estimated fees are all-time. No payout.'}</small></section>`
 }
 function saved18(data){
  const cards=new Map(data.cards.map(c=>[c.id,c]));
  return `<section class="desk18"><div class="between"><h3>${hindi?'आपके लिए घर':'Homes for you'}</h3><b>${data.searches.length} / 5</b></div>
   <small>${hindi?'फ़िल्टर सेव करें। कीमत में गिरावट, नए घर और फिर कम कीमत को प्राथमिकता मिलती है।':'Save filters to match active homes. Price drops come first, then new matches, then lower asking prices.'}</small>
   ${data.searches.map(s=>{
    const w=s.filters,summary=[w.city||'NCR',w.place,w.kind,w.side,w.area&&'≥ '+w.area+' sq ft',w.min&&'≥ '+lakh(+w.min*100000),w.beds&&w.beds+' BHK',w.max&&'≤ '+lakh(Number(w.max)*100000)].filter(Boolean).map(esc).join(' · ');
    const fresh=s.matches.filter(x=>x.isNew).length,drops=s.matches.filter(x=>x.drop).length;
    return `<article><div class="between"><strong>${summary}</strong><b>${s.matches.length} ${hindi?'मिलान':'matches'}</b></div>
     <p>${fresh} ${hindi?'नए':'new'} · ${drops} ${hindi?'कीमत घटी':'price drops'} · ${hindi?'तुलना की तारीख':'Compared with'} ${ist(s.checked.replace(' ','T')+'Z')}</p>
     ${s.matches.slice(0,3).map(m=>{
      const c=cards.get(m.id);
      return `<button class="pick18" type="button" data-pick18="${m.id}" data-search18="${s.id}"><img loading="lazy" src="/api/board?id=${m.id}" alt=""><span>${title(c)}<small>${esc(c.beds)} BHK · ${fmt(+c.area)} sq ft</small></span><span>${lakh(m.price)}<small>${m.drop?'↓ ₹'+fmt(m.drop):m.isNew?(hindi?'नया':'New'):''}</small></span></button>`
     }).join('')||`<p>${hindi?'अभी कोई मिलान नहीं। खोज सेव है।':'No matches yet. This search stays saved.'}</p>`}
     <div class="tools"><button class="outline" data-search18="${s.id}">${hindi?'सभी मिलान':'View matches'}</button>
     ${fresh||drops?action('markSearch',s.id,hindi?'अभी की कीमत से तुलना शुरू करें':'Reset comparison to now'):''}
     ${action('deleteSearch',s.id,hindi?'खोज हटाएँ':'Remove search')}</div></article>`
   }).join('')}</section>`
 }
 let extra19={},order19='low',layer19='count';
 const picks19=new Set();
 let budget25={};
 const t19=(en,hi)=>hindi?hi:en;
 function advanced19(){
  return `<label>${t19('Minimum ₹ lakh','न्यूनतम ₹ लाख')}<input id="min19" type="number" min="0.00001" max="10000000" step="any"></label>
  <label>${t19('Minimum sq ft','न्यूनतम वर्ग फुट')}<input id="area19" type="number" min="1" max="10000000" step="1"></label>
  <label>${t19('Property type','प्रॉपर्टी का प्रकार')}<select id="kind19"><option value="">${t19('All types','सभी प्रकार')}</option>${['Apartment','Villa','Independent Floor','Penthouse','Studio'].map(x=>'<option value="'+x+'">'+x+'</option>').join('')}</select></label>
  <label>${t19('Listed by','विज्ञापनदाता')}<select id="side19"><option value="">${t19('Everyone','सभी')}</option><option value="Owner">${t19('Owner','मालिक')}</option><option value="Broker">${t19('Broker','ब्रोकर')}</option></select></label>`
 }
 const unit19=c=>c.price/Number(c.area);
 function map19(list){
  return Object.entries(points).map(([city,[lat,lng]])=>{
   const prices=list.filter(c=>c.city===city).map(c=>c.price).sort((a,b)=>a-b);
   const n=prices.length,median=n?(prices[Math.floor((n-1)/2)]+prices[Math.floor(n/2)])/2:0;
   const value=layer19==='count'?n:median?lakh(median):'—';
   return `<button type="button" class="city19" data-city="${city}" aria-pressed="${searchCity===city}" style="left:${21+(lng-77.0263)*121}%;top:${16+(28.6791-lat)*265}%"><b>${city}</b><span>${value}</span></button>`
  }).join('')
 }
 function compare19(approved){
  const chosen=[...picks19].map(id=>approved.find(c=>c.id===id)).filter(Boolean);
  const node=$('compare19');
  const rows=[
   ['Asking price','माँगी कीमत',c=>'₹'+fmt(c.price)],
   ['Price / sq ft','₹ प्रति वर्ग फुट',c=>'₹'+fmt(Math.round(unit19(c)))],
   ['Area','क्षेत्रफल',c=>fmt(+c.area)+' sq ft'],
   ['Home','घर',c=>esc(c.kind)+' · '+esc(c.beds)+' BHK'],
   ['Listed by','विज्ञापनदाता',c=>esc(c.representation||'—')],
   ['Brokerage','ब्रोकरेज',c=>c.representation==='Broker'?c.brokerage_bps/100+'% · '+esc(c.brokerage_from):c.representation==='Owner'?'₹0':'—'],
   ['Buyer brokerage estimate','खरीदार का अनुमानित शुल्क',c=>!c.representation?'—':c.brokerage_from==='Buyer'?inr14(Math.round(c.price*c.brokerage_bps/100)):'₹0'],
   ['Broker rating','ब्रोकर रेटिंग',c=>c.ratings?'★ '+c.rating+' ('+c.ratings+')':'—'],
   ['Listing date','लिस्टिंग की तारीख',c=>esc(c.date)],
   ['Active through (IST)','इस तारीख तक सक्रिय (IST)',c=>esc(c.validThrough||'—')]
  ];
  node.innerHTML=`<div class="between"><strong>${t19('Compare homes','घरों की तुलना')} · ${chosen.length}/3</strong>
   ${chosen.length?'<button class="outline" id="clear19">'+t19('Clear comparison','तुलना हटाएँ')+'</button>':''}</div>
   <div class="tools">${chosen.map(c=>`<button class="outline" data-remove19="${c.id}">${title(c)} ×</button>`).join('')}</div>
   ${chosen.length<2?'<small>'+t19('Choose two or three listings, even across different searches.','अलग-अलग खोजों से भी दो या तीन घर चुनें।')+'</small>':`<details open><summary>${t19('Side-by-side comparison','साथ में तुलना')}</summary>
     <div class="scroll19" tabindex="0"><table><thead><tr><th>${t19('Property','प्रॉपर्टी')}</th>${chosen.map(c=>`<th scope="col"><img loading="lazy" src="/api/board?id=${c.id}" alt="">${title(c)}</th>`).join('')}</tr></thead>
     <tbody>${rows.map(([en,hi,val])=>`<tr><th scope="row">${t19(en,hi)}</th>${chosen.map(c=>'<td>'+val(c)+'</td>').join('')}</tr>`).join('')}</tbody></table></div>
     <small>${t19('Brokerage uses the asking price. Check final charges and ownership independently.','ब्रोकरेज माँगी कीमत पर आधारित है। शुल्क व स्वामित्व अलग से जाँचें।')}</small></details>`}`
  if(chosen.length)mount25(node,chosen,budget25);
  for(const b of $('hits6').querySelectorAll('[data-compare19]')){
   const on=picks19.has(b.dataset.compare19);
   b.setAttribute('aria-pressed',String(on));b.disabled=!on&&chosen.length>=3;
   b.textContent=on?t19('Remove from comparison','तुलना से हटाएँ'):t19('Compare','तुलना करें')
  }
 }
 function searchBoard(data){
  if(lastAccount!==identity){budget25={};searchCity=searchPlace=maxPrice=bedrooms='';lastAccount=identity;extra19={};picks19.clear();order19='low'}
  const watchKey='arei.budget.1.'+identity;
  let watch=null;
  try{
   const a=JSON.parse(localStorage.getItem(watchKey));
   if(a&&typeof a.place==='string'&&Array.isArray(a.seen)&&Number(a.max)>0&&(!a.city||Object.hasOwn(points,a.city)))watch=a
  }catch{}
  const checked=new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'});
  const approved=data.cards.filter(c=>c.fresh&&c.status==='Approved');
  for(const id of picks19)if(!approved.some(c=>c.id===id))picks19.delete(id);
  const zone=$('approvedSearch');
  zone.innerHTML=`${saved18(data)}<h3>Search active homes</h3><p>Only homes checked in the last 30 days are shown.</p>
  <div class="filterNcr"><label><span>City</span><select id="region6"><option value="">All cities</option>${Object.keys(points).map(city=>'<option value="'+city+'">'+city+'</option>').join('')}</select></label>
  <label><span>Locality</span><input id="place6" type="search" maxlength="65"></label>
  <label><span>Maximum ₹ lakh</span><input id="price6" type="number" min="0.00001" max="10000000" step="any"></label>
  <label>BHK<select id="beds6"><option value="">All BHK</option>${[...new Set([1,2,3,4,5,...approved.map(c=>Number(c.beds)),Number(watch?.beds),Number(bedrooms),...data.searches.map(s=>Number(s.filters.beds))].filter(Boolean))].sort((a,b)=>a-b).map(b=>'<option value="'+b+'">'+b+'</option>').join('')}</select></label>${advanced19()}</div>
  <div class="tools"><label>${t19('Sort results','क्रम चुनें')}<select id="sort19">
  <option value="low">${t19('Lowest price','सबसे कम कीमत')}</option><option value="high">${t19('Highest price','सबसे अधिक कीमत')}</option>
  <option value="unit">${t19('Lowest ₹ per sq ft','सबसे कम ₹ प्रति वर्ग फुट')}</option><option value="large">${t19('Largest first','बड़ा क्षेत्रफल पहले')}</option><option value="new">${t19('Newest first','सबसे नए पहले')}</option><option value="match" disabled>${t19('Recommended','सुझाए गए')}</option></select></label>
  <button class="outline" id="reset19">${t19('Reset filters','फ़िल्टर हटाएँ')}</button></div><p id="error19" role="status"></p>
  <div class="watch10"><div class="tools"><button type="button" id="save18" class="solid">${hindi?'खाते में खोज सेव करें':'Save search to account'}</button>
   <button type="button" id="watch10" class="outline">${hindi?'इस ब्राउज़र में बजट देखें':'Watch budget in this browser'}</button>
   <span><span>Checked</span> · ${checked} IST</span></div>
   <div role="status" id="alerts10"></div><small>This browser checks every 2 minutes while the board is visible and idle.</small></div>
  <div class="between"><h3>${t19('Delhi NCR map','दिल्ली एनसीआर नक्शा')}</h3>
  <select id="layer19" aria-label="Map metric"><option value="count">${t19('Matching homes','मिलते घर')}</option><option value="price">${t19('Median asking price','मध्य माँग मूल्य')}</option></select></div>
  <div class="geo" id="map6"></div><p>${t19('Approximate city locations only. Select a city to filter results. Prices reflect matching listings on this board.','सिर्फ़ शहर की अनुमानित स्थिति। फ़िल्टर के लिए शहर चुनें। कीमतें यहाँ की मिलती लिस्टिंग पर आधारित हैं।')}</p><div id="street6"></div><section id="compare19" class="desk18"></section><div class="offers" id="hits6"></div>`;
  $('region6').value=searchCity;$('place6').value=searchPlace;$('price6').value=maxPrice;$('beds6').value=bedrooms;
  const keys=['kind','side','area','min'];
  function restore19(w){for(const k of keys)$(k+'19').value=w[k]||''}
  restore19(extra19);$('sort19').value=order19;$('layer19').value=layer19;
  const filters=()=>({...extra19,city:searchCity,place:searchPlace,max:maxPrice,beds:bedrooms});
  let selected18=null;
  $('save18').onclick=()=>{
   const w=filters();
   if(![w.city,w.place.trim(),w.beds,w.max,...Object.values(extra19)].some(Boolean)||w.max&&Number(w.max)<=0){
    $('alerts10').textContent=hindi?'पहले कोई फ़िल्टर चुनें।':'Choose a filter or enter a positive budget first.';return
   }
   changeBoard('saveSearch','','',JSON.stringify(w),{'Content-Type':'application/json'})
  };
  zone.onclick=e=>{
   const cmp=e.target.closest('[data-compare19],[data-remove19],#clear19');
   if(cmp){
    const id=cmp.dataset.compare19||cmp.dataset.remove19;
    if(!id)picks19.clear();else if(picks19.has(id))picks19.delete(id);else if(picks19.size<3)picks19.add(id);
    compare19(approved);
    if(id&&picks19.size>=2&&cmp.dataset.compare19)$('compare19').scrollIntoView({block:'start'});
    return
   }
   const btn=e.target.closest('[data-search18]');if(!btn)return;
   selected18=data.searches.find(x=>x.id===btn.dataset.search18);
   const w=selected18.filters;restore19(w);$('sort19').value='match';
   $('region6').value=w.city;$('place6').value=w.place;$('price6').value=w.max;$('beds6').value=w.beds;
   draw();
   const target=btn.dataset.pick18?$('hits6').querySelector('[data-home18="'+btn.dataset.pick18+'"]'):$('street6');
   target?.scrollIntoView({block:'center'})
  };
  const ids=w=>approved.filter(c=>matches(c,w)).map(c=>c.id);
  const alertBox=$('alerts10');
  function showWatch(){
   alertBox.replaceChildren();
   if(!watch)return;
   const count=ids(watch).filter(id=>!watch.seen.includes(id)).length;
   alertBox.innerHTML=`<p>${esc(watch.city||'NCR')} · ${esc(watch.place)} ${watch.beds?esc(watch.beds)+' BHK · ':''}≤ ${lakh(Number(watch.max)*100000)} · <b><span>New matches</span> ${count}</b></p>
    <div class="tools"><button class="outline" id="matches10">Show matches</button><button class="outline" id="stop10">Stop alert</button></div>`;
   $('matches10').onclick=()=>{
    $('region6').value=watch.city;$('place6').value=watch.place;$('price6').value=watch.max;$('beds6').value=watch.beds;
    restore19(watch);selected18=null;draw();watch.seen=ids(watch);persist();$('street6').scrollIntoView({block:'center'})
   };
   $('stop10').onclick=()=>{watch=null;persist()}
  }
  function persist(){
   try{if(watch)localStorage.setItem(watchKey,JSON.stringify(watch));else localStorage.removeItem(watchKey);showWatch()}
   catch{alertBox.textContent='Browser storage unavailable.'}
  }
  $('watch10').onclick=()=>{
   draw();
   if(!(Number(maxPrice)>0)) {alertBox.textContent='Enter a positive budget';$('price6').focus();return}
   watch={...filters(),seen:ids(filters())};persist()
  };
  showWatch();
  function draw(){
   searchCity=$('region6').value;searchPlace=$('place6').value;maxPrice=$('price6').value;bedrooms=$('beds6').value;
   extra19=Object.fromEntries(keys.map(k=>[k,$(k+'19').value]));
   $('sort19').querySelector('[value=match]').disabled=!selected18;
   if(!selected18&&$('sort19').value==='match')$('sort19').value=order19;
   const invalid=[...zone.querySelectorAll('.filterNcr input')].some(el=>!el.validity.valid)||(maxPrice&&(+maxPrice<=0||+maxPrice>1e7||+extra19.min>+maxPrice));
   $('error19').textContent=invalid?t19('Check the price range and area. Minimum cannot exceed maximum.','कीमत और क्षेत्रफल जाँचें। न्यूनतम कीमत अधिकतम से बड़ी नहीं हो सकती।'):'';
   $('watch10').disabled=$('save18').disabled=!!invalid;
   const list=invalid?[]:approved.filter(c=>matches(c,{...filters(),city:''}));
   $('map6').innerHTML=map19(list);
   const sorters={low:(a,b)=>a.price-b.price,high:(a,b)=>b.price-a.price,unit:(a,b)=>unit19(a)-unit19(b),large:(a,b)=>b.area-a.area,new:(a,b)=>b.date.localeCompare(a.date)};
   $('street6').innerHTML=searchCity?'<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/#map=12/'+points[searchCity].join('/')+'">Street map</a>':'';
   const found=selected18?selected18.matches.map(m=>approved.find(c=>c.id===m.id)).filter(Boolean):list.filter(c=>!searchCity||c.city===searchCity);
   if($('sort19').value!=='match')found.sort(sorters[order19]);
   $('street6').insertAdjacentHTML('afterbegin',`<b>${esc(searchCity||'NCR')}</b> · <span>Matches</span> ${found.length} ${found.length?' · <span>Lowest ask</span> '+lakh(Math.min(...found.map(c=>c.price))):''} `);
   $('hits6').innerHTML=found.map(c=>card(c,data)).join('')||'<p>No matches</p>';
   compare19(approved)
  }
  $('reset19').onclick=()=>{
   for(const el of zone.querySelectorAll('.filterNcr input,.filterNcr select'))el.value='';
   selected18=null;order19=$('sort19').value='low';draw()
  };
  $('layer19').onchange=()=>{layer19=$('layer19').value;draw()};
  $('sort19').onchange=()=>{if($('sort19').value!=='match')order19=$('sort19').value;draw()};
  zone.querySelector('.filterNcr').oninput=()=>{selected18=null;draw()};
  $('map6').onclick=e=>{const b=e.target.closest('[data-city]');if(b){selected18=null;$('region6').value=searchCity===b.dataset.city?'':b.dataset.city;draw()}};
  draw()
 }
 setInterval(()=>{
  if(!local&&!document.hidden&&current==='desk'&&!gallery23.open&&!chat.open&&!panel.hidden&&!busy&&!box.open&&!photo&&!content.querySelector('details[open]')&&!content.querySelector('[data-confirm]')&&![...content.querySelectorAll('#inbox12 input[type=datetime-local]')].some(el=>el.value)&&!content.contains(document.activeElement)&&!$('join')?.elements.agency.value)refreshBoard()
 },120000);
 Object.assign(ui,{
  'Enquiry inbox':'पूछताछ इनबॉक्स','All enquiries':'सभी पूछताछ','Sent':'भेजी गई','Received':'मिली हुई',
  'Needs action':'कार्रवाई बाकी','Visits':'विज़िट','Upcoming':'आने वाली','Proposed':'प्रस्तावित','Confirmed':'तय','Cancelled':'रद्द',
  'Suggest visit':'समय भेजें','Visit time (IST)':'विज़िट का समय (IST)','Confirm visit':'समय स्वीकार करें',
  'Cancel visit':'विज़िट रद्द करें','Confirm cancellation':'रद्द करने की पुष्टि करें','Past slot':'समय बीत गया',
  'No enquiries in this view.':'यहाँ कोई पूछताछ नहीं है।','Search by city or locality':'शहर या इलाके से खोजें',
  'Choose a future time within 30 days.':'अगले 30 दिनों में कोई समय चुनें।',
  'Only active listings appear here. Times are in IST.':'केवल सक्रिय लिस्टिंग दिखती हैं। समय भारतीय मानक समय में है।',
  'Reply or schedule visits here.':'यहाँ जवाब दें या विज़िट तय करें।','View inbox':'इनबॉक्स देखें',
  'Private follow-ups':'निजी फॉलो-अप','Awaiting confirmation':'पुष्टि बाकी','Reset filters':'फ़िल्टर हटाएँ'
 });
 let view='all',query12='',lastInboxUser='';
 const local30=ms=>new Date(ms+330*60000).toISOString().slice(0,16);
 const cutoff30=m=>Date.parse(m.validThrough+'T23:30:00+05:30');
 const scheduled30=m=>['Proposed','Confirmed'].includes(m.visit_state)&&Date.parse(m.visit_at)>Date.now();
 const liveVisit=m=>scheduled30(m)&&Date.parse(m.visit_at)<=cutoff30(m);
 function suggestions30(m,busyTimes,now){
  const slots=[],end=cutoff30(m);
  // Construct local calendar days independently of the device time zone.
  for(let i=0;i<30&&slots.length<3;i++){
   const date=local30(now+i*86400000).slice(0,10);
   for(const hour of [10,14,17]){
    const when=Date.parse(date+'T'+hour+':00:00+05:30');
    if(when>end||slots.length===3)return slots;
    if(when>now&&!busyTimes.some(x=>Math.abs(x-when)<1800000))slots.push(when)
   }
  }
  return slots
 }
 function picker30(m,busyTimes,moving=false){
  const now=Date.now(),t=wording23,end=cutoff30(m);
  if(!(end>now))return '<small>'+t('No time left for a full visit. Ask the owner to renew.','पूरी विज़िट का समय नहीं बचा। मालिक से नवीनीकरण के लिए कहें।')+'</small>';
  const choices=suggestions30(m,busyTimes,now);
  const buttons=choices.map(ms=>'<button type="button" class="outline" data-slot30="'+local30(ms)+'">'+new Date(ms).toLocaleString(hindi?'hi-IN':'en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true})+'</button>').join('');
  return '<div class="pick30"><small>'+t('Last start','अंतिम समय')+' · '+ist(end)+'</small>'+
   (buttons?'<small>'+t('Suggested times (IST) · Select to fill','सुझाए समय (IST) · भरने के लिए चुनें')+'</small><div>'+buttons+'</div>':'')+
   '<label><span>Visit time (IST)</span><input type="datetime-local" min="'+local30(now+60000)+'" max="'+local30(end)+'" required></label>'+
   (moving?action('moveVisit',m.id,t('Send time request','समय का अनुरोध भेजें')):action('propose',m.id,'Suggest visit'))+'</div>'
 }
 const movePending31=m=>liveVisit(m)&&m.visit_state==='Confirmed'&&m.move&&Date.parse(m.move.time)>Date.now();
 const moveReply31=m=>!!movePending31(m)&&!m.move.mine;
 function movePanel31(m,busyTimes){
  const t=wording23;
  if(!movePending31(m))return '<details class="move31"><summary>'+t('Request a new time','नया समय सुझाएँ')+'</summary><p>'+
   t('The current booking stays confirmed until the other person accepts.','दूसरे पक्ष की सहमति तक पुराना समय तय रहेगा।')+'</p>'+
   picker30(m,busyTimes,true)+'</details>';
  const buttons=m.move.mine?action('withdrawMove',m.id,t('Withdraw request','अनुरोध वापस लें')):
   action('acceptMove',m.id,t('Accept new time','नया समय स्वीकारें'))+action('declineMove',m.id,t('Keep original time','पुराना समय रखें'));
  return '<section class="move31" data-key31="'+esc(m.move.key)+'"><strong>'+
   (m.move.mine?t('Waiting for a reply','जवाब का इंतज़ार'):t('New time requested','नए समय का अनुरोध'))+
   '</strong><p>'+t('Proposed','प्रस्तावित')+' · '+ist(m.move.time)+'</p><small>'+
   t('Still confirmed','अभी तय है')+' · '+ist(m.visit_at)+'</small><div class="tools">'+buttons+'</div></section>'
 }
 const open28=m=>!m.reported_price&&['open','counter'].includes(m.offer?.action);
 const respond28=m=>open28(m)&&!m.offer.mine;
 const visit28=m=>liveVisit(m)&&m.visit_state==='Proposed'&&!!m.outgoing;
 const agreed28=m=>!m.reported_price&&m.offer?.action==='agree';
 const todo=m=>moveReply31(m)?true:m.reported_price?!!m.outgoing:respond28(m)||visit28(m)||
  (!m.outgoing&&!liveVisit(m)&&((!m.offer&&m.answer==='Waiting')||(m.purpose==='Request a visit'&&m.answer==='Visit possible'&&!m.visit_at)));
 function stage28(m){
  const t=wording23;
  let status='';
  if(m.reported_price)status=m.outgoing?t('Your turn · Check the reported sale','आपकी बारी · बिक्री की जाँच करें'):t('Waiting for buyer confirmation','खरीदार की पुष्टि बाकी');
  else if(open28(m))status=(respond28(m)?t('Your turn · Reply to price','आपकी बारी · कीमत का जवाब दें'):t('Waiting for a price reply','कीमत पर जवाब बाकी'));
  else if(agreed28(m))status=t('Price agreed in principle · Sale unconfirmed','कीमत पर सहमति · बिक्री की पुष्टि बाकी');
  else if(m.offer)status=m.offer.action==='withdraw'?t('Offer withdrawn','प्रस्ताव वापस लिया'):t('Offer declined','प्रस्ताव अस्वीकार');
  if(!status)return '';
  return '<div class="stage28"><strong>'+status+'</strong><b>₹'+fmt(m.reported_price||m.offer.price)+'</b></div>'
 }
 const filters28=[
  ['reply28','Offers to answer','प्रस्ताव का जवाब दें',respond28],
  ['waiting28','Awaiting reply','जवाब का इंतज़ार',m=>open28(m)&&m.offer.mine],
  ['agreement28','Price agreed','कीमत तय',agreed28],
  ['move31','Time changes to review','समय बदलाव की समीक्षा',moveReply31],
  ['visit28','Check visit time','समय की पुष्टि करें',visit28],
  ['sale28','Sale reports','बिक्री की रिपोर्ट',m=>!!m.reported_price]
 ];
 const ist=s=>new Date(s).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})+' IST';
 Object.assign(ui,{
  'Buy / Sell':'खरीदें / बेचें','Seller':'विक्रेता','Seller desk':'विक्रेता डैशबोर्ड','Contact seller':'विक्रेता से बात करें',
  'Private chat':'निजी चैट','Send message':'संदेश भेजें','Type a message':'संदेश लिखें','Chat & sale':'चैट और बिक्री',
  'I reviewed this test fee. No payment is authorized.':'मैंने टेस्ट शुल्क देखा। भुगतान की अनुमति नहीं दी है।',
  'Report completed sale':'पूरी हुई बिक्री दर्ज करें','Final price (₹)':'अंतिम कीमत (₹)','Confirm amount':'राशि की पुष्टि करें',
  'Confirm report':'रिपोर्ट की पुष्टि करें','Reject amount':'राशि अस्वीकार करें','Withdraw report':'रिपोर्ट वापस लें',
  'Seller reported':'विक्रेता ने दर्ज किया','Sale history':'बिक्री का इतिहास','Post property':'प्रॉपर्टी पोस्ट करें',
  'Publish listing':'लिस्टिंग प्रकाशित करें','How it works':'कैसे काम करता है','Unverified listing':'सीधी लिस्टिंग · अप्रमाणित',
  'Hide listing':'लिस्टिंग छिपाएँ','Confirm hide':'छिपाने की पुष्टि करें','No messages yet.':'अभी कोई संदेश नहीं है।',
  'Buyer':'खरीदार','Seller account':'विक्रेता खाता','Your message':'आपका संदेश','Sale reported by both parties':'दोनों पक्षों ने बिक्री दर्ज की'
 });
 const chat=document.createElement('dialog');
 chat.id='chat13';chat.setAttribute('aria-labelledby','chatTitle');panel.append(chat);
 let currentBps=0;
 let activeChat=null,tick13=0,writing=false;
 chat.onclose=()=>{activeChat=null;tick13++;chat.replaceChildren()};
 async function readChat(){
  const item=activeChat,token=++tick13;
  if(!item||!chat.open)return;
  try{
   const res=await fetch('/api/board?op=thread&id='+item.id,{cache:'no-store'});
   if(!res.ok)throw Error();
   const entries=await res.json();
   if(token!==tick13||!chat.open)return;
   const log=$('chatLog');
   if(log.dataset.count===String(entries.length)&&!item.unread)return;
   log.dataset.count=entries.length;
   const box=$('quote26'),event=entries.filter(x=>x.offer_event).at(-1)?.offer_event||'';
   const latest=event?JSON.parse(event):null;
   const next=latest&&!item.reported_price?{action:latest.action,price:latest.price,mine:!!latest.buying===!!item.outgoing}:null;
   if(JSON.stringify(item.offer)!==JSON.stringify(next)){
    item.offer=next;
    updateAlerts17?.()
   }
   box.hidden=!!item.reported_price||entries.length>=100;
   if(!box.hidden&&box.dataset.event!==event){
    box.dataset.event=event;
    quote26(box,!!item.outgoing,event?JSON.parse(event):null,data=>post13('offer',data))
   }
   log.innerHTML=entries.map(x=>`<article class="${!!x.buyer_side===!!item.outgoing?'mine13':''}"><small><b>${x.buyer_side?'Buyer':item.representation==='Broker'?'Broker':'Seller'}</b> · ${ist(x.posted.replace(' ','T')+'Z')}</small><div translate="no">${esc(x.body)}</div></article>`).join('')||'<p>No messages yet.</p>';
   log.scrollTop=log.scrollHeight;
   const received=entries.filter(x=>!!x.buyer_side!==!!item.outgoing).length;
   if(received&&!document.hidden&&item.seen17!==received){
    const seen=await fetch('/api/board?'+new URLSearchParams({op:'seen',id:item.id,value:received}),{method:'POST',headers:{'X-AREI-Board':'1'}});
    if(seen.ok&&token===tick13&&activeChat===item){
     item.unread=0;item.seen17=received;
     const rows=content.querySelectorAll('[data-unread-for="'+item.id+'"]');
     for(const row of rows)row.remove();
     updateAlerts17?.()
    }
   }
   if(entries.length>=100){$('msgForm').hidden=true;$('chatNote').textContent='Thread limit reached (100 messages).'}
  }catch{if(token===tick13&&chat.open)$('chatNote').textContent='Chat unavailable. Refresh the listing board.'}
 }
 setInterval(()=>{if(chat.open&&!writing&&!document.hidden)readChat()},15000);
 async function post13(op,data){
  if(writing||!activeChat)return;
  const item=activeChat;writing=true;chat.inert=true;
  try{
   const res=await fetch('/api/board?op='+op+'&id='+item.id,{method:'POST',headers:{'Content-Type':'application/json','X-AREI-Board':'1'},body:JSON.stringify(data)});
   if(!res.ok&&op==='reportSale'&&item===activeChat){
    $('review27').checked=false;
    $('chatNote').textContent=wording23('Report not saved. Refresh the board and review the latest price and rate.','रिपोर्ट सेव नहीं हुई। बोर्ड रिफ्रेश करें और कीमत व दर फिर जाँचें।');
    return
   }
   if(!res.ok)throw Error();
   if(item!==activeChat)return;
   if(op==='offer'){$('chatNote').textContent='';await readChat()}
   else if(op==='chat'){$('message13').value='';$('chatNote').textContent='';await readChat()}
   else{chat.close();await refreshBoard();if(op==='confirmSale')$('history13')?.scrollIntoView({block:'center'})}
  }catch{if(chat.open&&item===activeChat){
   $('chatNote').textContent=wording23('Could not save. Check the latest reply before retrying.','सेव नहीं हुआ। फिर कोशिश करने से पहले नया जवाब देखें।');
   if(op==='offer')await readChat()
  }}
  finally{writing=false;chat.inert=false}
 }
 function role15(c,price=c.price){
  if(!c.representation)return '<small>'+(hindi?'भूमिका नहीं बताई गई':'Listing role unspecified')+'</small>';
  if(c.representation==='Owner')return '<p class="role15">'+(hindi?'मालिक · बिना ब्रोकरेज':'Owner · No brokerage')+'</p>';
  const payer=c.brokerage_from==='Buyer'?(hindi?'खरीदार':'Buyer'):(hindi?'मालिक':'Owner');
  const fee=c.brokerage_paise??Math.round(price*c.brokerage_bps/100);
  return '<p class="role15">'+(hindi?'ब्रोकर · अनुमानित ब्रोकरेज ':'Broker · Estimated brokerage ')+c.brokerage_bps/100+'% · '+inr14(fee)+' · '+payer+(hindi?' के हिस्से':' side')+'</p>'
 }
 function quote26(host,buyer,last,send,suggested){
  const t=wording23,pending=last&&['open','counter'].includes(last.action);
  const own=pending&&!!last.buying===buyer;
  const names={open:t('Offer','प्रस्ताव'),counter:t('Counteroffer','जवाबी प्रस्ताव'),agree:t('Price agreed in principle','कीमत पर शुरुआती सहमति'),decline:t('Offer declined','प्रस्ताव अस्वीकार'),withdraw:t('Offer withdrawn','प्रस्ताव वापस लिया')};
  const btn=(action,label)=>'<button class="outline" type="button" data-answer26="'+action+'">'+label+'</button>';
  const previous=last?.id||'';
  host.innerHTML='<strong>'+t('Price discussion','कीमत पर बातचीत')+'</strong>'+
   (last?'<p>'+names[last.action]+' · ₹'+fmt(last.price)+'</p>':'')+
   '<small>'+t('For discussion only. No sale, reservation, fee or payment.','सिर्फ़ बातचीत। बिक्री, बुकिंग या भुगतान नहीं होगा।')+'</small>';
  if(own)host.innerHTML+='<p>'+t('Waiting for a reply','जवाब का इंतज़ार')+'</p>'+btn('withdraw',t('Withdraw offer','प्रस्ताव वापस लें'));
  else if(pending||buyer){
   const action=pending?'counter':'open';
   host.innerHTML+='<form><label>'+t('Your price (₹)','आपकी कीमत (₹)')+'<input type="number" min="1000" max="1000000000000" step="1" required value="'+(suggested||'')+'"></label><button class="solid">'+(pending?t('Send counteroffer','जवाबी प्रस्ताव भेजें'):t('Send offer','प्रस्ताव भेजें'))+'</button></form>'+
    (pending?btn('agree',t('Agree on price','कीमत पर सहमत'))+btn('decline',t('Decline','अस्वीकार करें')):'');
   const form=host.querySelector('form'),input=form.querySelector('input');
   input.oninput=()=>input.setCustomValidity('');
   form.onsubmit=e=>{
    e.preventDefault();const price=input.valueAsNumber;
    if(pending&&price===last.price){input.setCustomValidity(t('Enter a different price or agree below.','दूसरी कीमत डालें या नीचे सहमति दें।'));input.reportValidity();return}
    send({price,action,previous})
   }
  }else host.innerHTML+='<p>'+t('The buyer can start a new offer.','खरीदार नया प्रस्ताव भेज सकता है।')+'</p>';
  for(const button of host.querySelectorAll('[data-answer26]'))button.onclick=()=>send({previous,action:button.dataset.answer26,price:last.price})
 }
 function breakdown27(price,bps,demo=false){
  const t=wording23;
  if(!Number.isSafeInteger(price)||price<1000||price>1e12||bps==null)return '';
  const row=(k,v)=>'<div><span>'+k+'</span><b>'+v+'</b></div>';
  return '<section class="break27"><strong>'+t(demo?'Example · Test fee':'AREI · Test fee',demo?'उदाहरण · टेस्ट शुल्क':'AREI · टेस्ट शुल्क')+'</strong>'+
   row(t('Property price outside AREI','AREI से बाहर प्रॉपर्टी कीमत'),'₹'+fmt(price))+
   row(t('Listing account fee','लिस्टिंग खाते का शुल्क')+' ('+bps/100+'%)',inr14(Math.round(price*bps/100)))+
   row(t('Actual charge through AREI','AREI पर असली शुल्क'),'₹0')+
   '<small>'+t('Brokerage is separate. No money moves through AREI.','ब्रोकरेज अलग है। AREI से कोई पैसा ट्रांसफ़र नहीं होता।')+'</small></section>'
 }
 function practice26(){
  const demo=document.createElement('details');
  demo.className='budget25';
  Object.assign(ui,{'Practice a price negotiation':'कीमत पर बातचीत का अभ्यास','Example only · Asking price ₹80 lakh · No messages sent':'सिर्फ़ उदाहरण · माँगी कीमत ₹80 लाख · कोई संदेश नहीं जाएगा','Restart demo':'फिर से शुरू करें','Your turn as buyer':'अब आप खरीदार हैं','Your turn as seller':'अब आप विक्रेता हैं'});
  demo.innerHTML='<summary>Practice a price negotiation</summary><p>Example only · Asking price ₹80 lakh · No messages sent</p><ol></ol><h3></h3><section class="quote26"></section><button class="outline" type="button">Restart demo</button>';
  $('reply').after(demo);
  const log=demo.querySelector('ol'),box=demo.querySelector('section');
  function turn(buyer,last){
   demo.querySelector('h3').textContent=buyer?'Your turn as buyer':'Your turn as seller';
   quote26(box,buyer,last,data=>{
    const line=document.createElement('li');
    const label={open:'Offer',counter:'Counteroffer',withdraw:'Withdrawn',agree:'Agreed in principle',decline:'Declined'};
    const hi={open:'प्रस्ताव',counter:'जवाबी प्रस्ताव',withdraw:'वापस लिया',agree:'शुरुआती सहमति',decline:'अस्वीकार'};
    line.textContent=(buyer?wording23('Buyer','खरीदार'):wording23('Seller','विक्रेता'))+' · '+wording23(label[data.action],hi[data.action])+' · ₹'+fmt(data.price);
    log.append(line);
    turn(['open','counter'].includes(data.action)?!buyer:true,{...data,buying:buyer,id:String(log.children.length)})
   },!last?7500000:last.action==='open'&&last.price!==7800000?7800000:null)
   if(last)box.insertAdjacentHTML('afterbegin',stage28({offer:{action:last.action,price:last.price,mine:buyer===last.buying}}));
   if(last?.action==='agree')box.insertAdjacentHTML('afterbegin',breakdown27(last.price,50,true))
  }
  demo.querySelector(':scope > button').onclick=()=>{log.replaceChildren();turn(true,null)};
  turn(true,null)
 }
 practice26();
 function openChat(m){
  activeChat=m;
  const amount=m.reported_price;
  const bps=amount?m.fee_bps:currentBps;
  chat.innerHTML=`<div class="between"><h2 id="chatTitle">Private chat</h2><button class="outline" id="close13">Close</button></div>
   <strong>${title(m)} · ${lakh(m.price)}</strong>${role15(m)}
   <p>${hindi?'पासवर्ड, OTP, पहचान पत्र या बैंक विवरण न भेजें।':'Keep passwords, OTPs, ID documents and bank details out of chat.'}</p>
   <div id="chatLog" role="log" aria-live="polite"></div>
   <form id="msgForm"><label><span>Your message</span><input id="message13" required maxlength="400" autocomplete="off"></label><button class="solid">Send message</button></form>
   <p role="status" id="chatNote"></p><section class="quote26" id="quote26" hidden></section>
   <details><summary>Report completed sale</summary>
   <p>${hindi?'केवल पूरी हो चुकी बिक्री दर्ज करें। दोनों की पुष्टि से लिस्टिंग बंद होगी। इससे भुगतान, कानूनी हस्तांतरण या शुल्क नहीं होता।':'Report only a completed sale. Matching confirmation closes this listing. This records no payment, transfers no title and charges no fee.'}</p>
   <div id="estimate15"></div><div id="saleFee14" role="status"></div>
   ${amount?`<p><span>${m.representation==='Broker'?'Broker reported':'Seller reported'}</span> · ₹${fmt(amount)}</p><div class="tools">
    ${m.outgoing?'<button id="confirm13" class="solid">Confirm amount</button>':''}
    <button id="reject13" class="outline">${m.outgoing?'Reject amount':'Withdraw report'}</button></div>`:
    m.outgoing?'<p>Waiting for the seller to report the final amount.</p>':'<form id="sell13"><label><span>Final price (₹)</span><input type="number" min="1000" max="1000000000000" required step="1" id="amount13"></label><label class="check27"><input id="review27" type="checkbox" required disabled><span>I reviewed this test fee. No payment is authorized.</span></label><button class="outline">Report completed sale</button></form>'}</details>`;
  $('close13').onclick=()=>chat.close();
  $('msgForm').onsubmit=e=>{e.preventDefault();const text=$('message13').value.trim();if(text)post13('chat',{text})};
  function showFee(){
   const price=amount||$('amount13')?.valueAsNumber;
   $('estimate15').innerHTML=m.representation==='Broker'&&Number.isSafeInteger(price)&&price>0?role15(m,price):'';
   const preview=breakdown27(price,bps);
   $('saleFee14').innerHTML=preview;
   if($('review27')){
    $('review27').checked=false;
    $('review27').disabled=!preview
   }
  }
  showFee();
  if($('sell13')){
   $('amount13').oninput=showFee;
   $('sell13').onsubmit=e=>{e.preventDefault();
    const price=$('amount13').valueAsNumber;
    if(!$('review27').checked||$('review27').disabled)return;
    post13('reportSale',{price,bps,reviewed:true,quotedPaise:Math.round(price*bps/100)})}
  }
  if($('reject13'))$('reject13').onclick=()=>post13('rejectSale',{price:amount});
  if($('confirm13'))$('confirm13').onclick=e=>{
   if(!e.target.dataset.ready){e.target.dataset.ready=1;e.target.textContent='Confirm report';return}
   post13('confirmSale',{price:amount,bps})
  };
  chat.showModal();readChat()
 }
 function calendar24(m){
  if(!m||!liveVisit(m)||m.visit_state!=='Confirmed')return;
  const stamp=n=>new Date(n).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const start=Date.parse(m.visit_at);
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AREI//Visit//EN','BEGIN:VEVENT',
   'UID:'+m.id+'-'+stamp(start)+'@arei.invalid','DTSTAMP:'+stamp(Date.now()),
   'DTSTART:'+stamp(start),'DTEND:'+stamp(start+1800000),'CLASS:PRIVATE',
   'SUMMARY:AREI property visit - '+m.city.replace(/[^a-zA-Z ]/g,'').slice(0,32),
   'DESCRIPTION:Check AREI inbox for visit '+m.id.slice(0,8)+' before leaving.',
   'BEGIN:VALARM','TRIGGER:-PT1H','ACTION:DISPLAY','DESCRIPTION:AREI visit in one hour',
   'END:VALARM','END:VEVENT','END:VCALENDAR',''];
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}));
  a.download='AREI-visit-'+m.id.slice(0,8)+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 function planner24(messages){
  const visits=messages.filter(m=>liveVisit(m)&&m.visit_state==='Confirmed').sort((a,b)=>a.visit_at.localeCompare(b.visit_at));
  const m=visits[0];if(!m)return '';
  return '<aside class="planner24"><strong>'+wording23('Next visit','अगली विज़िट')+' · '+title(m)+'</strong><p>'+ist(m.visit_at)+' · 30 min</p>'+
   '<button class="outline" data-alert="upcoming">'+wording23('View upcoming','आने वाली विज़िट')+' ('+visits.length+')</button></aside>'
 }
 function export24(m){
  return '<div class="planner24"><button class="outline" data-calendar24="'+m.id+'">'+wording23('Download calendar event','कैलेंडर फ़ाइल डाउनलोड करें')+'</button><small>'+
   wording23('Import the .ics file for a 1-hour reminder if supported. Update your calendar manually if plans change.','एक घंटे पहले रिमाइंडर के लिए .ics फ़ाइल अपने कैलेंडर में खोलें। समय बदलने पर इसे खुद अपडेट करें।')+'</small></div>'
 }
 function thread(m,busyTimes){
  const timed=liveVisit(m),visit=m.purpose==='Request a visit';
  let controls='';
  if(scheduled30(m)&&!timed){
   controls='<small>'+wording23('This visit is outside the active listing dates. Arrange a new time.','यह समय लिस्टिंग की तारीख से बाहर है। दूसरा समय तय करें।')+'</small>'+action('cancelVisit',m.id,'Cancel visit')
  }else if(timed){
   if(m.outgoing&&m.visit_state==='Proposed')controls=action('acceptVisit',m.id,'Confirm visit')+action('declineVisit',m.id,'Decline');
   else controls=action('cancelVisit',m.id,'Cancel visit')
  }else if(m.outgoing)controls=action('cancel',m.id,'Cancel enquiry');
  else {
   controls=menu(['Available','Unavailable','Visit possible','Price negotiable','Fixed price'])+action('reply',m.id,'Reply');
   if(visit)controls+=picker30(m,busyTimes)
  }
  return `<article class="thread12"><div class="between"><b>${m.outgoing?'Sent':'Received'}</b><small>#${esc(m.id.slice(0,8))}</small></div>
   <h4>${title(m)}</h4>${role15(m)}<p>${lakh(m.price)} · ${ist(m.created_at.replace(' ','T')+'Z')}</p>
   <strong>${esc(m.purpose)}</strong> · <span>${esc(m.answer)}</span>
   ${m.visit_at?`<p class="slot12"><b>${esc(m.visit_state)}</b> · ${ist(m.visit_at)} ${!timed&&Date.parse(m.visit_at)<=Date.now()?'<span>Past slot</span>':''}</p>`:''}
   ${stage28(m)}
   ${m.unread?'<b class="score17" data-unread-for="'+m.id+'">'+m.unread+(hindi?' नए संदेश':' unread')+'</b>':''}
   <button class="solid" data-chat="${m.id}" data-listing="${m.listing}">Chat &amp; sale</button>

   ${timed&&m.visit_state==='Confirmed'?movePanel31(m,busyTimes)+export24(m):visit?'<small>'+wording23('30-minute visits · Only confirmed times are reserved.','30 मिनट की विज़िट · पुष्टि के बाद ही समय आरक्षित होगा।')+'</small>':''}
   <div class="tools" data-time="${m.visit_at||''}">${controls}</div></article>`
 }
 function inbox(data){
  if(lastInboxUser!==identity){query12='';view='all';lastInboxUser=identity}
  const messages=data.messages;
  const filters=[['all','All enquiries',()=>true],['unread',hindi?'नए संदेश':'Unread',m=>m.unread>0],['todo','Needs action',todo],...filters28.map(([key,en,hi,fn])=>[key,wording23(en,hi),fn]),['sent','Sent',m=>m.outgoing],['received','Received',m=>!m.outgoing],['visits','Visits',m=>m.purpose==='Request a visit'],['upcoming','Upcoming',m=>liveVisit(m)&&m.visit_state==='Confirmed']];
  const zone=$('inbox12');
  zone.innerHTML=`<div class="between"><h3>Enquiry inbox</h3><b>${messages.length}</b></div>
   <small>Only active listings appear here. Times are in IST.</small>
   <div class="tools">${filters.map(([k,label,fn])=>`<button class="outline" data-view="${k}"><span>${label}</span> · ${messages.filter(fn).length}</button>`).join('')}</div>
   <div class="tools"><label><span>Search by city or locality</span><input type="search" maxlength="65" id="find12"></label><button class="outline" id="reset12">Reset filters</button></div>
   <div class="threads12" id="threads12"></div>`;
  const drafts28=new Map();
  const find=$('find12');find.value=query12;
  function draw(){
   // Preserve visit-time drafts when chat activity updates the filters.
   for(const field of zone.querySelectorAll('input[type=datetime-local]')){
    const id=field.closest('.thread12')?.querySelector('[data-chat]')?.dataset.chat;
    if(id)drafts28.set(id,field.value)
   }
   query12=find.value;
   for(const b of zone.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(view===b.dataset.view));
   const filter=filters.find(f=>f[0]===view)[2];
   const visible=messages.filter(m=>filter(m)&&(m.city+' '+m.place).toLowerCase().includes(query12.trim().toLowerCase()));
   if(view==='upcoming'||view==='visit28')visible.sort((a,b)=>a.visit_at.localeCompare(b.visit_at));
   const busyTimes=messages.filter(m=>m.visit_state==='Confirmed').map(m=>Date.parse(m.visit_at));
   $('threads12').innerHTML=visible.map(m=>thread(m,busyTimes)).join('')||'<p role="status">No enquiries in this view.</p>'
   for(const field of zone.querySelectorAll('input[type=datetime-local]')){
    const id=field.closest('.thread12')?.querySelector('[data-chat]')?.dataset.chat;
    if(drafts28.has(id))field.value=drafts28.get(id)
   }
  }
  zone.onclick=e=>{
   const quick=e.target.closest('[data-slot30]');
   if(quick){
    const input=quick.closest('.pick30').querySelector('input');
    input.value=quick.dataset.slot30;
    input.focus();return
   }
   const download=e.target.closest('[data-calendar24]');
   if(download){calendar24(messages.find(m=>m.id===download.dataset.calendar24));return}
   const b=e.target.closest('[data-chat]');if(b){const m=messages.find(x=>x.id===b.dataset.chat);if(m)openChat(m)}};
  find.oninput=draw;
  $('reset12').onclick=()=>{view='all';find.value='';draw()};
  for(const b of zone.querySelectorAll('[data-view]'))b.onclick=()=>{view=b.dataset.view;draw()};
  updateAlerts17=()=>{
   $('alerts17').innerHTML=alerts17(data);
   for(const [key,label,match] of filters){
    const button=zone.querySelector('[data-view="'+key+'"]');
    button.textContent=label+' · '+messages.filter(match).length
   }
   draw()
  };
  draw()
 }
 let updateAlerts17;
 const reasons17=['Misleading photo','Wrong price','Unavailable property','No permission','Payment demand','Duplicate listing'];
 const tags17=['Clear communication','Accurate listing','Helpful visits','Slow response','Unclear fees','Listing mismatch'];
 const hindi17=['भ्रामक फोटो','गलत कीमत','प्रॉपर्टी उपलब्ध नहीं','अनुमति नहीं','पैसे की माँग','डुप्लिकेट लिस्टिंग','स्पष्ट बातचीत','सही जानकारी','विज़िट में मदद','देर से जवाब','अस्पष्ट शुल्क','गलत विवरण'];
 const words17=Object.fromEntries([...reasons17,...tags17].map((k,i)=>[k,hindi17[i]]));
 const label17=k=>esc(hindi?words17[k]||k:k);
 const options17=items=>items.map(k=>`<option value="${k}">${label17(k)}</option>`).join('');
 function review17(d){
  if(d.representation!=='Broker')return '';
  if(d.stars)return `<p class="score17">★ ${d.stars}/5 · ${label17(d.feedback)}</p>`;
  if(d.selling)return '';
  return `<details class="trust17"><summary>${hindi?'ब्रोकर को रेट करें':'Review broker'}</summary>
   <p>${hindi?'रेटिंग और प्रतिक्रिया ब्रोकर की लिस्टिंग पर दिखेंगी। एक बार ही भेजें।':'Your rating and feedback will appear on broker listings. You can submit once.'}</p>
   <label>${hindi?'रेटिंग':'Rating'}<select required><option value="">—</option>${[5,4,3,2,1].map(n=>'<option value="'+n+'">'+n+' / 5</option>').join('')}</select></label>
   <label>${hindi?'प्रतिक्रिया':'Feedback'}<select required><option value="">—</option>${options17(tags17)}</select></label>
   ${action('review',d.listing,hindi?'रेटिंग भेजें':'Submit review')}</details>`
 }
 function report17(c){
  if(c.mine||!c.fresh||c.status!=='Approved')return '';
  if(c.flagged)return '<small>'+(hindi?'रिपोर्ट भेजी गई':'Report submitted')+'</small>';
  return `<details class="trust17"><summary>${hindi?'लिस्टिंग रिपोर्ट करें':'Report listing'}</summary>
   <label>${hindi?'कारण':'Reason'}<select required><option value="">—</option>${options17(reasons17)}</select></label>
   ${action('flag',c.id,hindi?'एडमिन को भेजें':'Send to admin')}</details>`
 }
 function alerts17(data){
  const items=[
   ['unread',data.messages.reduce((n,m)=>n+m.unread,0),'Unread messages','नए संदेश'],
   ['todo',data.messages.filter(todo).length,'Enquiries to handle','लंबित पूछताछ'],
   ...filters28.map(([key,en,hi,match])=>[key,data.messages.filter(match).length,en,hi]),
   ['upcoming',data.messages.filter(m=>liveVisit(m)&&m.visit_state==='Confirmed').length,'Upcoming visits','आने वाली विज़िट'],
   ['owner',data.cards.filter(c=>c.represented&&c.fresh&&c.status==='Pending').length,'Owner approvals','मंज़ूरी बाकी'],
   ['history',data.sales.filter(s=>!s.selling&&s.representation==='Broker'&&!s.stars).length,'Brokers to review','रेटिंग बाकी']
  ].filter(x=>x[1]);
  return items.length?`<section class="alerts17" aria-live="polite"><strong>${hindi?'सूचनाएँ':'Notifications'}</strong>${items.map(([key,n,en,hi])=>`<button class="outline" data-alert="${key}">${hindi?hi:en} · ${n}</button>`).join('')}</section>`:''
 }
 function through29(c){
  const t=wording23;
  if(!c.fresh||c.status!=='Approved'||!c.validThrough)return '';
  return '<small class="through29">'+(c.renewed_on?t('Availability reconfirmed','उपलब्धता की फिर पुष्टि हुई')+' · '+esc(c.renewed_on)+'<br>':'')+
   t('Active through','इस तारीख तक सक्रिय')+' '+esc(c.validThrough)+' IST</small>'
 }
 function renewal29(cards){
  const t=wording23;
  const due=cards.filter(c=>c.fresh&&c.status==='Approved'&&c.dueSoon&&(c.mine||c.represented))
   .sort((a,b)=>a.validThrough.localeCompare(b.validThrough));
  if(!due.length)return '';
  return '<section class="renew29"><h3>'+t('Expiring within 7 days','7 दिन में समाप्त होने वाली लिस्टिंग')+' · '+due.length+'</h3><p>'+
   t('Confirm only if the property is still available at the same price. The new 30 days start today.','घर इसी कीमत पर अभी भी उपलब्ध हो तभी पुष्टि करें। नए 30 दिन आज से शुरू होंगे।')+'</p>'+
   due.map(c=>{
    const owner=c.representation==='Owner'?c.mine:c.representation==='Broker'&&c.represented&&c.consent_at;
    const tool=c.pending29?t('Sale report pending. Renewal paused.','बिक्री रिपोर्ट लंबित है। नवीनीकरण रुका है।'):
     owner?action('renew',c.id,t('Still available','अभी उपलब्ध है')):t('Only the linked owner can renew.','केवल जुड़ा मालिक नवीनीकरण कर सकता है।');
    return '<article><div><b>'+title(c)+' · '+lakh(c.price)+'</b><small>'+esc(c.beds)+' BHK · '+fmt(+c.area)+' sq ft · #'+esc(c.id.slice(0,8))+'</small>'+through29(c)+'</div><div>'+tool+'</div></article>'
   }).join('')+'</section>'
 }
 function card(c,data){
  const messages=data.messages.filter(m=>m.listing===c.id);
  const tools=[];
  if(c.represented&&c.fresh){
   if(c.status==='Pending')tools.push(action('authorize',c.id,hindi?'मंज़ूर करें':'Approve & publish'),action('refuse',c.id,hindi?'अस्वीकार करें':'Reject'));
   if(c.status==='Approved')tools.push(action('revoke',c.id,hindi?'अनुमति वापस लें':'Revoke permission'))
  }
  if(data.admin&&!c.mine&&!c.represented&&c.direct&&c.status==='Approved')tools.push(action('hide',c.id,'Hide listing'));
  if(c.mine)tools.push(action('withdraw',c.id,'Withdraw'));
  if(c.status==='Pending'&&c.representation!=='Broker'&&data.admin&&c.fresh)tools.push(action('approve',c.id,'Approve'),action('decline',c.id,'Decline'));
  if(!c.mine&&!c.represented&&c.status==='Approved'&&!messages.length)tools.push(menu(['Check availability','Request a visit','Ask about price']),action('ask',c.id,c.representation==='Broker'?(hindi?'ब्रोकर से बात करें':'Contact broker'):'Contact seller'));
  return `<article class="offer" data-home18="${c.id}"><img loading="lazy" alt="Listing photo" src="/api/board?id=${c.id}"><div>
  ${c.represented?'<strong>'+esc(c.agent||'AREI admin')+'</strong>':''}
  ${c.fresh&&c.status==='Approved'&&(c.mine||c.represented||c.mediaCount||data.admin)?`<button class="outline" data-gallery23="${c.id}">${t19('Photos & videos','फ़ोटो और वीडियो')} · ${c.mediaCount}${c.mediaPending?' · '+c.mediaPending+t19(' pending',' लंबित'):''}</button>`:''}
  ${role15(c)}
  ${c.fresh&&c.status==='Approved'&&c.proofReviewed?'<p class="role15">'+t19('Document reviewed · Legal title unverified','दस्तावेज़ देखा गया · कानूनी स्वामित्व अपुष्ट')+'</p>':''}
  ${c.representation==='Broker'?(c.ratings?`<p class="score17">★ ${c.rating}/5 · ${c.ratings} ${hindi?'रेटिंग':'buyer ratings'}<br><small>${c.feedback.split('|').map(label17).join(' · ')}</small></p>`:'<small>'+(hindi?'अभी रेटिंग नहीं है':'No ratings yet')+'</small>'):''}
  ${c.representation==='Broker'&&c.fresh&&c.status==='Pending'?'<p>'+(hindi?'मालिक की मंज़ूरी बाकी है':'Awaiting owner approval')+'</p>':''}
  ${c.consent_at&&c.status==='Approved'?'<small>'+(hindi?'मालिक खाते की अनुमति मिली · स्वामित्व की जाँच बाकी है':'Owner account approved · Ownership unverified')+'</small>':''}
  <details class="profile10"><summary>${c.representation==='Broker'?'Broker listing':'Listing details'}</summary>
  <p>${esc(c.city)} · ${esc(c.place)} · ${esc(c.kind)}</p><small>Verify ownership and credentials independently.</small></details>
  <span class="tagline">${c.fresh?(c.direct&&c.status==='Approved'?'Unverified listing':c.status):'Hidden or expired'}</span><h3>${title(c)}</h3>
  <b>${lakh(c.price)}</b><p>${esc(c.kind)} · ${esc(c.beds)} BHK · ${fmt(+c.area)} sq ft</p><p>${esc(c.date)}</p>${through29(c)}
  <div class="tools">${tools.join('')}</div>
  ${c.fresh&&c.status==='Approved'&&!c.represented?'<button class="outline" data-compare19="'+c.id+'">Compare</button>':''}
  ${messages.length?'<button class="outline" data-inbox="1">View inbox</button>':''}${report17(c)}</div></article>`
 }
 function proofs22(data){
  const eligible=data.cards.filter(c=>!data.admin&&data.proofReady&&c.fresh&&c.status==='Approved'&&
   (c.represented||(c.mine&&c.representation==='Owner'))&&
   !data.myProofs.some(p=>p.listing===c.id&&p.status!=='Replace'));
  if(!eligible.length&&!data.myProofs.length&&!data.canList)return '';
  const state={Pending:t19('Awaiting review','समीक्षा बाकी'),Replace:t19('New image needed or review expired','नई तस्वीर चाहिए या समय समाप्त'),Reviewed:t19('Document reviewed','दस्तावेज़ देखा गया')};
  return `<section id="proof22" class="desk18"><h3>${t19('Ownership documents','मालिकाना दस्तावेज़')}</h3>
   <small>${t19('Only the owner can submit a redacted image for an active listing. A manual review is not proof of legal title.','सक्रिय लिस्टिंग पर केवल मालिक निजी विवरण छिपाकर फोटो भेज सकता है। समीक्षा कानूनी स्वामित्व का प्रमाण नहीं है।')}</small>
   ${data.admin?'<p>'+t19('Review submissions in Admin. You cannot review your own listing.','एडमिन में अनुरोध देखें। अपनी लिस्टिंग की समीक्षा नहीं कर सकते।')+'</p>':''}
   ${data.myProofs.map(p=>{
    const c=data.cards.find(x=>x.id===p.listing);
    return `<article><b>${c?title(c):'#'+esc(p.listing.slice(0,8))}</b> · ${state[p.status]}<p>${ist((p.reviewed||p.submitted).replace(' ','T')+'Z')}</p>
     ${action('removeProof',p.ticket,t19('Remove record and badge','रिकॉर्ड और बैज हटाएँ'))}</article>`
   }).join('')}
   ${eligible.length?`<details><summary>${t19('Submit private proof','निजी दस्तावेज़ भेजें')}</summary>
    <form id="proofForm22"><label>${t19('Property','प्रॉपर्टी')}<select name="listing" required><option value="">—</option>${eligible.map(c=>'<option value="'+c.id+'">'+title(c)+' · '+lakh(c.price)+' · #'+c.id.slice(0,8)+'</option>').join('')}</select></label>
    <label>${t19('Document','दस्तावेज़')}<select name="kind" required><option value="">—</option><option value="Deed">${t19('Sale deed excerpt','बिक्री विलेख का अंश')}</option><option value="Allotment">${t19('Allotment letter excerpt','आवंटन पत्र का अंश')}</option><option value="Other">${t19('Other property record','अन्य प्रॉपर्टी रिकॉर्ड')}</option></select></label>
    <p>${t19('Before uploading, cover ID numbers, signatures, bank details, QR codes, phone numbers and exact addresses. Never submit Aadhaar or PAN. Keep the locality, property type and area visible.','पहले पहचान संख्या, हस्ताक्षर, बैंक विवरण, QR कोड, फोन और पूरा पता छिपाएँ। आधार या PAN न भेजें। इलाका, प्रकार और क्षेत्रफल दिखने दें।')}</p>
    <label>${t19('One image · JPG, PNG or WebP · up to 8 MB','एक फोटो · JPG, PNG या WebP · 8 MB तक')}<input name="image" type="file" accept="image/jpeg,image/png,image/webp" required></label>
    <div class="preview22"></div><p role="status"></p>
    <small>${t19('Only an independent admin can open this image. Review ends after 7 days. The app clears the image at decision or on the next board refresh after expiry.','केवल अलग एडमिन यह फोटो देख सकता है। समीक्षा का समय सात दिन है। निर्णय के समय या समय समाप्ति के बाद बोर्ड रिफ्रेश पर फोटो हटेगी।')}</small>
    <label><input name="consent" type="checkbox" required> ${t19('I have hidden private details and consent to admin review.','मैंने निजी विवरण छिपा दिए हैं और समीक्षा की अनुमति देता हूँ।')}</label>
    <button class="solid" disabled>${t19('Submit for review','समीक्षा के लिए भेजें')}</button></form></details>`:''}</section>`
 }
 function connect22(){
  const f=$('proofForm22');if(!f)return;
  const file=f.elements.image,button=f.querySelector('button'),preview=f.querySelector('.preview22'),note=f.querySelector('p[role=status]');
  let blob=null;
  file.onchange=async()=>{
   const source=file.files[0];button.disabled=true;blob=null;preview.replaceChildren();f.elements.consent.checked=false;note.textContent='';
   try{
    const result=await compress(source);
    if(source!==file.files[0]||!f.isConnected)return;
    blob=result.blob;preview.append(result.canvas);button.disabled=false;
    note.textContent=t19('Check the preview before submitting.','भेजने से पहले फोटो जाँचें।')
   }catch{note.textContent=t19('Choose a valid image under 8 MB.','8 MB से छोटी सही फोटो चुनें।')}
  };
  f.onsubmit=e=>{
   e.preventDefault();
   if(blob&&f.elements.consent.checked)changeBoard('uploadProof',f.elements.listing.value,'',blob,{'Content-Type':'image/jpeg','X-AREI-Document':f.elements.kind.value,'X-AREI-Redacted':'1'})
  }
 }
 const gallery23=document.createElement('dialog');
 gallery23.id='gallery23';gallery23.setAttribute('aria-labelledby','galleryTitle23');document.body.append(gallery23);
 let current23=null;
 gallery23.onclose=()=>{
  const last=current23;current23=null;last?.dispose();gallery23.replaceChildren();
  if(last?.changed&&current==='desk'&&!panel.hidden)refreshBoard()
 };
 async function showGallery23(id){
  if(gallery23.open)return;
  let preview='',posts=[],index=0,working=false;
  const dispose=()=>{if(preview)URL.revokeObjectURL(preview);preview=''};
  const session={dispose,changed:false};current23=session;
  const alive=()=>current23===session&&gallery23.open;
  const url=(op,p={})=>'/api/board?'+new URLSearchParams({op,id,media:p.id||'',version:p.version||1});
  const t=t19;
  gallery23.innerHTML=`<div class="between"><h2 id="galleryTitle23">${t('Photos & videos','फ़ोटो और वीडियो')}</h2><button type="button" class="outline" id="exit23">${t('Close','बंद करें')}</button></div>
   <p id="msg23" role="status"></p><div id="feed23"></div><div id="upload23"></div>`;
  $('exit23').onclick=()=>gallery23.close();
  gallery23.showModal();
  const feed=$('feed23'),uploader=$('upload23'),msg=$('msg23');
  const button=(op,text)=>`<button type="button" class="outline" data-do23="${op}">${text}</button>`;
  const fail=()=>{msg.textContent=t('Could not save or load this post. Reopen the gallery and check the file or permissions.','पोस्ट सेव या लोड नहीं हुई। गैलरी दोबारा खोलें और फ़ाइल या अनुमति जाँचें।')};
  async function load(focus){
   const res=await fetch(url('gallery'),{cache:'no-store'});
   if(!res.ok)throw Error();
   const info=await res.json();if(!alive())return;
   posts=info.posts;
   index=Math.max(0,posts.findIndex(p=>p.id===focus));
   function draw(){
    const p=posts[index];
    if(!p){feed.innerHTML='<p>'+t('No extra posts yet.','अभी कोई अतिरिक्त पोस्ट नहीं है।')+'</p>';return}
    const photo=p.mime==='image/jpeg',src=url('media',p);
    feed.innerHTML=`<div class="stage23">${photo?`<img src="${src}" alt="${t('Property photo','प्रॉपर्टी फ़ोटो')}">`:`<video src="${src}" controls playsinline preload="metadata"></video>`}</div>
     <div class="between">${posts.length>1?button('back','← '+t('Previous','पिछला')):''}<b>${index+1} / ${posts.length}</b>${posts.length>1?button('next',t('Next','अगला')+' →'):''}</div>
     <p translate="no">${esc(p.caption)}</p>
     <small>${p.approved?p.cover?t('Cover photo','कवर फ़ोटो'):t('Published to members','सदस्यों को दिखाई दे रहा है'):t('Awaiting owner approval','मालिक की मंज़ूरी बाकी')} · ${ist(p.created.replace(' ','T')+'Z')}</small>
     <div class="tools">${p.approved&&!p.own?button(p.liked?'unlike':'like',(p.liked?'♥ ':'♡ ')+p.likes+' '+(p.liked?t('Unlike','लाइक हटाएँ'):t('Like','लाइक'))):'♥ '+p.likes}
     ${!p.approved&&info.owner?button('publishMedia',t('Approve & publish','मंज़ूर और प्रकाशित करें')):''}
     ${info.owner&&p.approved&&photo&&!p.cover?button('coverMedia',t('Set as cover','कवर बनाएं')):''}
     ${p.own||info.owner||info.admin?button('deleteMedia',!p.approved&&info.owner?t('Reject & delete','अस्वीकार करके हटाएँ'):t('Delete','हटाएँ')):''}</div>
     ${p.own&&info.canPost?`<details><summary>${t('Edit caption','कैप्शन बदलें')}</summary><input maxlength="180" id="edit23" aria-label="Caption">${!info.owner?'<small>'+t('Edits hide this post until the owner approves again.','बदलाव के बाद फिर मंज़ूरी मिलने तक पोस्ट छिपेगी।')+'</small>':''}${button('caption',t('Save caption','सेव करें'))}</details>`:''}`;
    if($('edit23'))$('edit23').value=p.caption;
    let start;
    const stage=feed.querySelector('.stage23');
    stage.ontouchstart=e=>{start=e.touches[0]?.clientX};
    stage.ontouchend=e=>{const delta=e.changedTouches[0].clientX-start;if(posts.length>1&&Math.abs(delta)>60&&!working)move(delta<0?1:-1)}
   }
   function move(n){index=(index+n+posts.length)%posts.length;draw()}
   draw();
   feed.onclick=e=>{
    const b=e.target.closest('[data-do23]');if(!b||working)return;
    const op=b.dataset.do23;
    if(op==='next'||op==='back'){move(op==='next'?1:-1);return}
    if(['deleteMedia','publishMedia'].includes(op)&&!b.dataset.confirm){
     b.dataset.confirm='1';b.textContent=t('Confirm · ','पुष्टि करें · ')+b.textContent;return
    }
    save(op,posts[index],op==='caption'?$('edit23').value:'')
   };
   if(!info.canPost)return;
   if(posts.length>=6){dispose();uploader.textContent=t('6 posts reached. Remove a post to add another.','6 पोस्ट पूरी हैं। नई पोस्ट के लिए एक हटाएँ।');return}
   if(uploader.querySelector('form'))return;
   uploader.innerHTML=`<details ${posts.length?'':'open'}><summary>＋ ${t('Post a photo or video','फ़ोटो या वीडियो पोस्ट करें')}</summary>
    <form><p>${t('Up to 6 posts. JPG, PNG, WebP, MP4 or WebM · 8 MB each. Remove private information and location metadata before posting. Never post documents.','अधिकतम 6 पोस्ट। JPG, PNG, WebP, MP4 या WebM · 8 MB तक। निजी जानकारी और लोकेशन मेटाडेटा पहले हटाएँ। दस्तावेज़ न डालें।')}</p>
    <input type="file" required name="upload" aria-label="Photo or video" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm">
    <div class="preview23"></div>
    <label>${t('Caption','कैप्शन')}<input name="caption" maxlength="180"></label>
    <label><input type="checkbox" name="consent" required> ${t('I have permission to share this property media with members.','मुझे यह फ़ोटो या वीडियो सदस्यों से साझा करने की अनुमति है।')}</label>
    <button class="solid" disabled>${info.owner?t('Publish post','पोस्ट करें'):t('Send to owner for approval','मंज़ूरी के लिए भेजें')}</button></form></details>`;
   const form=uploader.querySelector('form'),file=form.elements.upload,slot=form.querySelector('.preview23'),submit=form.querySelector('button');
   let blob;
   file.onchange=async()=>{
    const src=file.files[0];dispose();slot.replaceChildren();blob=null;submit.disabled=true;form.elements.consent.checked=false;
    if(!src)return;
    try{
     if(src.size>8000000)throw Error();
     if(['video/mp4','video/webm'].includes(src.type)){
      const video=document.createElement('video');preview=URL.createObjectURL(src);video.src=preview;video.controls=true;video.playsInline=true;
      video.onloadedmetadata=()=>{if(video.isConnected&&video.videoWidth>0){blob=src;submit.disabled=false}};
      video.onerror=()=>{if(video.isConnected){submit.disabled=true;slot.textContent=t('Cannot play this file. Try MP4.','वीडियो नहीं चला। MP4 चुनें।')}};
      slot.append(video)
     }else{
      const result=await compress(src);if(!alive()||file.files[0]!==src)return;
      blob=result.blob;slot.append(result.canvas);submit.disabled=false
     }
    }catch{slot.textContent=t('Choose a supported file under 8 MB.','8 MB से छोटी सही फ़ाइल चुनें।')}
   };
   form.onsubmit=e=>{e.preventDefault();if(blob&&form.elements.consent.checked)save('postMedia',{},form.elements.caption.value,blob)}
  }
  async function save(op,p,caption,blob){
   if(working)return;
   working=true;feed.inert=uploader.inert=true;msg.textContent=t('Saving…','सेव हो रहा है…');
   try{
    const res=await fetch(url(op,p),{method:'POST',headers:{'X-AREI-Board':'1','X-AREI-Share':'1','X-AREI-Caption':encodeURIComponent(caption),...(blob?{'Content-Type':blob.type}:{})},body:blob});
    if(!res.ok)throw Error();
    session.changed=true;
    if(!alive())return;
    const result=await res.json();
    if(blob){dispose();uploader.replaceChildren()}
    await load(result.id||p.id);
    msg.textContent=result.pending?t('Sent to owner','मालिक को भेजा गया'):t('Saved','सेव हो गया');
    gallery23.scrollTop=0
   }catch{fail()}
   finally{working=false;feed.inert=uploader.inert=false}
  }
  try{await load()}catch{fail()}
 }
 async function compress(file){
  if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8000000)throw Error('photo');
  const bitmap=await createImageBitmap(file);
  const canvas=document.createElement('canvas'),scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  for(const quality of [.82,.65,.45,.28]){
   const blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',quality));
   if(blob&&blob.size<=600000)return {blob,canvas}
  }
  throw Error('photo')
 }
 async function refreshBoard(){
  clearBoard();const token=sequence;
  if(local){
   content.innerHTML='<p>Open the private site to upload photos and send enquiries.</p><a target="_blank" rel="noopener" href="https://arei-delhi-ncr.akhilesh-kum-9811.chatgpt.site/#broker">Open AREI</a>';return
  }
  notice5.textContent='Loading…';
  try{
   const response=await fetch('/api/board',{cache:'no-store'});
   if(!response.ok)throw Error();
   const data=await response.json();
   if(token!==sequence)return;
   currentBps=data.policy.bps;
   const group=(label,cards)=>`<h3>${label}</h3><div class="offers">${cards.map(c=>card(c,data)).join('')||'<p>No listings yet.</p>'}</div>`;
   const homes=active().filter(h=>h.date>=new Date(Date.now()+19800000-29*86400000).toISOString().slice(0,10));
   content.innerHTML=`<div id="alerts17">${alerts17(data)}</div>${renewal29(data.cards)}${planner24(data)}${performance18(data)}${wallet23(data)}<details class="guide13"><summary>How it works</summary><p>${hindi?'बेचें · रजिस्टर में घर बेचना चुनें। प्रॉपर्टी जोड़ें और असली फ़ोटो के साथ पोस्ट करें। खरीदें · लिस्टिंग चुनें और विक्रेता से संपर्क करें। इनबॉक्स में चैट और विज़िट तय करें।':'To sell, choose Sell a home in your profile, add the property and post a real photo. To buy, choose a listing and contact the seller. Open Chat &amp; sale in your inbox to talk directly. Use a visit request to arrange a time.'}</p><p>${hindi?'ब्रोकर बनने के लिए खरीदार खाते से आवेदन करें। मंज़ूरी के बाद मालिक का कोड डालें। मालिक की मंज़ूरी के बाद ही पोस्ट दिखेगी।':'From a buyer account, select Apply as broker. Once approved, post on behalf of an owner with their permission. Buyers chat with the person who posted the home. Enter the seller’s owner code. The owner must then approve the listing.'}</p></details>
   ${!data.canList&&data.role==='Buyer'?'<button id="seller13" class="solid">Seller account</button>':''}
   <p class="rate14">${hindi?'AREI विक्रेता शुल्क (टेस्ट)':'AREI seller fee · Test mode'} · ${currentBps/100}% · ${hindi?'कोई शुल्क नहीं कटेगा।':'No money will be charged.'}</p>
   ${data.sales.length?`<section class="guide13" id="history13"><h3>Sale history</h3>${data.sales.map(d=>`<article><b>${d.selling?(d.representation==='Broker'?'Broker':'Seller'):'Buyer'}</b> · #${esc(d.listing.slice(0,8))} · ₹${fmt(d.price)} · ${ist(d.recorded.replace(' ','T')+'Z')}
    ${role15(d)}${review17(d)}${d.selling&&d.fee_paise!=null?`<p>AREI test fee · ${d.fee_bps/100}% · ${inr14(d.fee_paise)} · ${state14(d)}</p>
    ${d.fee_reviewed_at?'<small>'+wording23('Test fee reviewed','टेस्ट शुल्क देखा गया')+' · '+ist(d.fee_reviewed_at.replace(' ','T')+'Z')+'</small>':''}
    ${payment23(d,data)}`:''}</article>`).join('')}<small>Self-reported amounts. No real payment collected.</small></section>`:''}
   <section id="inbox12"></section><div id="membership"></div>${data.role==='Seller'||data.admin?`<section class="guide13">
   <h3>${hindi?'ब्रोकर को अनुमति दें':'Owner approvals'}</h3>
   <p>${hindi?'कोड सिर्फ अपने ब्रोकर को दें। यह 24 घंटे मान्य है। अनुरोध देखने के लिए रिफ्रेश करें। कीमत, फोटो और ब्रोकरेज जाँचकर ही मंज़ूरी दें।':'Share your 24-hour code only with your broker. Refresh for requests. Check the agency, price, photo and brokerage before approving publication to members.'}</p>
   ${data.ownerCode?'<input style="width:100%" aria-label="Owner code" readonly id="myCode16" value="'+esc(data.ownerCode)+'">':''}
   ${action('ownerCode','',data.ownerCode?(hindi?'कोड बदलें':'Replace code'):(hindi?'कोड बनाएँ':'Create owner code'))}
   </section>`:''}
   ${proofs22(data)}<div id="requests17"></div>${data.cards.some(c=>c.represented)?group(hindi?'ब्रोकर के अनुरोध':'Broker requests',data.cards.filter(c=>c.represented)):''}
   <details id="sendOffer"><summary>Post property</summary>
   ${homes.length?`<form id="photoForm">
   ${data.admin||data.role==='Broker'?`<label>${hindi?'भूमिका':'Listing as'}<select id="side15">${data.admin?'<option value="Owner">Property owner</option>':''}<option value="Broker" ${data.role==='Broker'?'selected':''}>${hindi?'ब्रोकर':'Broker for the owner'}</option></select></label>
   <fieldset id="terms15" disabled hidden><legend>${hindi?'ब्रोकरेज':'Proposed brokerage'}</legend>
   <label>${hindi?'मालिक का कोड':'Owner code'}<input id="code16" required autocomplete="off" pattern="[0-9a-fA-F\\-]{36}" maxlength="36"></label>
   <label>${hindi?'दर (%)':'Rate (%)'}<input id="rate15" type="number" min="0" max="10" step="0.01" required></label>
   <label>${hindi?'कौन देगा':'Paid by'}<select id="payer15"><option value="Owner">${hindi?'मालिक':'Owner'}</option><option value="Buyer">${hindi?'खरीदार':'Buyer'}</option></select></label>
   <label><input id="consent15" type="checkbox" required> ${hindi?'मालिक ने मुझे प्रॉपर्टी पोस्ट करने और ब्रोकरेज बताने की अनुमति दी है।':'The owner has authorised me to advertise this property and disclose the brokerage.'}</label>
   <small>${hindi?'यह AREI शुल्क से अलग है। भुगतान नहीं कटेगा।':'Separate from the AREI fee. No payment is collected.'}</small></fieldset>`:''}
   <label><span>Choose an active home</span><select name="home" required><option value="">Select a property</option>${homes.map(h=>'<option value="'+h.id+'">'+title(h)+' · '+esc(h.beds)+' BHK · '+lakh(h.price)+'</option>').join('')}</select></label>
   <label><span>Photo (JPEG, PNG or WebP)</span><input id="coverFile" type="file" accept="image/jpeg,image/png,image/webp" required></label>
   <p>Use a real photo of this property. No AI renders, people, documents or visible addresses.</p><div id="photoThumb"></div>
   <label><input type="checkbox" required> <span>I have permission to share this listing and photo.</span></label>
   <label><input type="checkbox" required> <span>${hindi?'मैं मालिक हूँ या अधिकृत ब्रोकर हूँ।':'I am the owner or their authorised broker.'}</span></label>
   <small>Up to 5 direct listings. Withdraw old submissions to free a slot. </small><small>${wording23('Listings last 30 days. Owners can reconfirm availability in the last 7 days before expiry.','लिस्टिंग 30 दिन चलती है। मालिक आखिरी 7 दिनों में उपलब्धता की दोबारा पुष्टि कर सकते हैं।')}</small>
   <button id="submitCover" disabled class="solid">${hindi?'लिस्टिंग भेजें':'Submit listing'}</button></form>`:'<p>Add an active property first.</p>'}</details>
   ${data.admin?group('Review queue',data.cards.filter(c=>c.status==='Pending'&&c.representation!=='Broker'&&c.fresh)):''}
   <div id="approvedSearch"></div>
   ${group('My submissions',data.cards.filter(c=>c.mine&&!(c.fresh&&(c.status==='Approved'||(c.status==='Pending'&&data.admin&&c.representation!=='Broker')))))}
   <p>Withdrawn listings lose their photo and board enquiries.</p>`;
   if($('myCode16'))$('myCode16').onclick=e=>e.target.select();
   if($('seller13'))$('seller13').onclick=()=>{$('accountBtn').dataset.sell='1';$('accountBtn').click()};
   for(const btn of content.querySelectorAll('[data-testlink]'))btn.onclick=async()=>{
    btn.disabled=true;const note=btn.nextElementSibling;
    try{
     const res=await fetch('/api/board?op=testPayment&id='+btn.dataset.testlink,{method:'POST',headers:{'X-AREI-Board':'1'}});
     if(!res.ok)throw Error();
     const payment=await res.json();
     if(payment.status==='paid'){await refreshBoard();return}
     const link=document.createElement('a');link.href=payment.url;link.rel='noreferrer';link.target='_blank';
     link.textContent='Continue to Razorpay test checkout';note.replaceChildren(link)
    }catch{note.textContent='Test payment unavailable. No real charge.'}
    finally{btn.disabled=false}
   };
   roles(data);inbox(data);searchBoard(data);connect22();connect23(data);
   window.dispatchEvent(new CustomEvent('arei-cards',{detail:data.cards}));
   notice5.textContent='';
   if(homes.length){
    const side=$('side15');
    if(side){
     side.onchange=()=>{$('terms15').hidden=$('terms15').disabled=side.value!=='Broker'};
     side.onchange()
    }
    $('coverFile').onchange=async e=>{
     const file=e.target.files[0];
     photo=null;$('submitCover').disabled=true;$('photoThumb').replaceChildren();
     try{
      const result=await compress(file);
      if(token!==sequence||file!==e.target.files[0])return;
      photo=result.blob;$('photoThumb').append(result.canvas);$('submitCover').disabled=false;notice5.textContent=''
     }catch{if(token===sequence)notice5.textContent='Choose a valid image under 8 MB.'}
    };
    $('photoForm').onsubmit=e=>{e.preventDefault();const headers={'X-AREI-Side':side?.value||'Owner'};
     if(side?.value==='Broker')Object.assign(headers,{'X-AREI-Owner-Code':$('code16').value.trim().toLowerCase(),'X-AREI-Mandate':$('consent15').checked?'1':'0','X-AREI-Brokerage':String(Math.round($('rate15').valueAsNumber*100)),'X-AREI-Payer':$('payer15').value});
     if(photo)changeBoard('submit',e.target.elements.home.value,'',photo,headers)}
   }
  }catch{if(token===sequence)notice5.textContent='Could not update. Refresh and try again.'}
 }
 async function changeBoard(op,id,value,body,listingHeaders={}){
  if(busy)return;
  busy=true;boardPanel.inert=true;notice5.textContent='Saving…';
  const params=new URLSearchParams({op,id,value,rev:String(revision)});
  try{
   const r=await fetch('/api/board?'+params,{method:'POST',headers:{'X-AREI-Board':'1',...listingHeaders,...(op==='submit'?{'X-AREI-Direct':'1'}:{})},body});
   if(op==='renew'&&!r.ok){
    notice5.textContent=wording23('Renewal unavailable. Refresh and check the listing, expiry date and pending sale reports.','नवीनीकरण उपलब्ध नहीं है। रिफ्रेश करके तारीख और बिक्री रिपोर्ट देखें।');
    notice5.scrollIntoView({block:'center'});return
   }
   if(!r.ok&&['moveVisit','acceptMove','declineMove','withdrawMove'].includes(op)){
    notice5.textContent=wording23('Time not changed. Check for conflicts or expired requests and refresh the board.','समय नहीं बदला। टकराव या अनुरोध की अवधि जाँचें और बोर्ड रिफ्रेश करें।');
    notice5.scrollIntoView({block:'center'});return
   }
   if(r.status===409&&['propose','acceptVisit'].includes(op)){
    notice5.textContent=wording23('Check the listing expiry and your confirmed visits. Refresh before suggesting another time.','लिस्टिंग की अंतिम तारीख और तय विज़िट जाँचें। दूसरा समय देने से पहले रिफ्रेश करें।');
    notice5.scrollIntoView({block:'center'});return
   }
   if(!r.ok&&op==='saveSearch'){
    $('alerts10').textContent=r.status===409?(hindi?'खोज पहले से सेव है या पाँच की सीमा पूरी है।':'Search already saved or all five slots are full.'):(hindi?'फ़िल्टर जाँचें।':'Check the filters and try again.');return
   }
   if(r.status===422){
    notice5.textContent=hindi?'कोड, फोटो और लिस्टिंग सीमा जाँचें।':'Check the owner code and listing limit. A photo already in use cannot be posted again.';
    notice5.scrollIntoView({block:'center'});return
   }
   if(!r.ok)throw Error();
   if(op==='ask'){view='sent';query12=''}
   const moving31=['moveVisit','acceptMove','declineMove','withdrawMove'].includes(op);
   if(op==='acceptVisit'||moving31){view='upcoming';query12=''}
   await refreshBoard();
   if(moving31){
    notice5.textContent=op==='acceptMove'?wording23('Time changed. Replace any old calendar entry with the new event.','समय बदल गया। कैलेंडर में पुरानी एंट्री हटाकर नई जोड़ें।'):
     op==='moveVisit'?wording23('Request sent. Original visit still confirmed.','अनुरोध भेजा। पुराना समय अभी तय है।'):wording23('Original visit retained.','पुराना समय रखा गया।');
    notice5.scrollIntoView({block:'center'})
   }
   if(op==='renew'){
    notice5.textContent=wording23('Availability confirmed for 30 days including today.','आज सहित 30 दिनों के लिए उपलब्धता की पुष्टि हुई।');
    notice5.scrollIntoView({block:'center'})
   }
   if(op==='review'||op==='flag'){
    notice5.textContent=op==='review'?(hindi?'रेटिंग दर्ज हुई':'Review saved'):(hindi?'रिपोर्ट भेजी गई':'Report sent to admin');
    notice5.scrollIntoView({block:'center'})
   }
   if(['removeProof','uploadProof'].includes(op))$('proof22')?.scrollIntoView({block:'center'});
   if(['markSearch','saveSearch','deleteSearch'].includes(op))$('approvedSearch').scrollIntoView({block:'start'});
   if(op==='ask')content.querySelector('[data-listing="'+id+'"]')?.click();
   if(['ask','reply','propose','acceptVisit','declineVisit','cancelVisit','cancel'].includes(op))$('inbox12')?.scrollIntoView({block:'start'})
  }catch{notice5.textContent='Could not update. Refresh and try again.'}
  finally{busy=false;boardPanel.inert=false}
 }
 content.onclick=e=>{
  const gallery=e.target.closest('[data-gallery23]');if(gallery){showGallery23(gallery.dataset.gallery23);return}
  const dest=e.target.closest('[data-alert]')?.dataset.alert;
  if(dest){
   if(dest==='owner'||dest==='history')$(dest==='owner'?'requests17':'history13')?.scrollIntoView({block:'start'});
   else{$('reset12').click();content.querySelector('[data-view="'+dest+'"]').click();$('inbox12').scrollIntoView({block:'start'})}
   return
  }
  if(e.target.closest('[data-inbox]')){$('reset12').click();$('inbox12').scrollIntoView({block:'start'});return}
  const b=e.target.closest('button[data-op]');if(!b)return;
  const {op,item}=b.dataset;
  if(['authorize','refuse','revoke','deleteSearch','markSearch','removeProof'].includes(op)&&!b.dataset.confirm){
   b.dataset.confirm='1';b.textContent=(hindi?'पुष्टि करें · ':'Confirm · ')+b.textContent;return
  }
  if(op==='renew'&&!b.dataset.confirm){
   b.dataset.confirm='1';b.textContent=wording23('Confirm 30 days from today','आज से 30 दिन की पुष्टि करें');return
  }
  if(op==='hide'&&!b.dataset.confirm){b.dataset.confirm='1';b.textContent='Confirm hide';return}
  if(['withdraw','cancel'].includes(op)&&!b.dataset.confirm){b.dataset.confirm='1';b.textContent='Confirm delete';return}
  if(op==='cancelVisit'&&!b.dataset.confirm){b.dataset.confirm='1';b.textContent='Confirm cancellation';return}
  let value=b.parentElement.querySelector('select')?.value||'';
  if(op==='review'||op==='flag'){
   const fields=[...b.parentElement.querySelectorAll('select')];
   if(!fields.every(x=>x.reportValidity()))return;
   value=fields.map(x=>x.value).join(':')
  }
  if(op==='propose'||op==='moveVisit'){
   const field=b.parentElement.querySelector('input');
   if(!field.reportValidity())return;
   const time=Date.parse(field.value+'+05:30');
   if(!Number.isFinite(time)||time<=Date.now()||time>Date.now()+30*86400000||field.value>field.max){
    notice5.textContent='Choose a future time within 30 days.';notice5.scrollIntoView({block:'center'});return
   }
   value=new Date(time).toISOString();
   if(op==='moveVisit'){
    const old=b.closest('.thread12').querySelector('[data-time]').dataset.time;
    if(value===old){field.setCustomValidity(wording23('Choose a different time.','दूसरा समय चुनें।'));field.reportValidity();field.setCustomValidity('');return}
    value=old+'|'+value
   }
  }
  if(['cancelVisit','acceptVisit','declineVisit'].includes(op))value=b.parentElement.dataset.time;
  if(['acceptMove','declineMove','withdrawMove'].includes(op))value=b.closest('[data-key31]').dataset.key31;
  changeBoard(op,item,value)
 };
 $('refreshOffers').onclick=refreshBoard;
 const browse=document.createElement('button');browse.className='solid';browse.textContent='Listing board';
 $('archiveTitle').parentElement.parentElement.append(browse);
 browse.onclick=()=>{tab.click();boardPanel.scrollIntoView({block:'start'})};
 lock();
 if(location.hash==='#broker')queueMicrotask(()=>tab.click());
}
