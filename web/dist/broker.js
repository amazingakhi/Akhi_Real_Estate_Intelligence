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
 let state;
 try{
  state=JSON.parse(localStorage.getItem(key)||'{"homes":[],"requests":[]}');
  if(!Array.isArray(state.homes)||!Array.isArray(state.requests))throw Error();
 }catch{desk.textContent='Unable to read saved records.';return}
 desk.innerHTML=`
 <div class="sky"><div class="eyebrow">PRIVATE · DELHI NCR</div><h1>Broker desk</h1>
 <p>This browser only. Clearing site data removes your work. Nothing is posted publicly.</p>
 <button id="addStock">+ Add property</button></div>
 <div class="metrics" id="deskTotals"></div>
 <div class="columns"><div><div class="between"><h2>Inventory</h2><button class="outline" id="stockCsv">Export active CSV</button></div><div id="stockCards"></div><p>CSV includes active homes and sources only. Enquiries stay private.</p></div>
 <div><h2>Enquiries</h2><div id="requestCards"></div></div></div>
 <dialog id="entryBox" aria-labelledby="entryTitle"><form id="entryForm">
 <h2 id="entryTitle"></h2><p>Use only authorised data. Leave out names, phone numbers and exact addresses.</p>
 <div id="entryFields"></div><p id="entryError" role="alert"></p>
 <footer class="tools"><button class="solid">Save</button><button type="button" class="outline" id="quitEntry">Cancel</button><button type="button" id="removeEntry">Delete entry</button></footer>
 </form></dialog>`;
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
   try{localStorage.setItem(key,JSON.stringify(next))}catch{error.textContent='Cannot save. Check browser storage.';return}
   state=next;box.close();render()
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
 render()
}
