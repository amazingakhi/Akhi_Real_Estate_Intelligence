'use strict';
// Small multilingual nearest-neighbour classifier. Numeric constraints always
// run against the archive, never against a generated price.
const samples={
 compare:['compare prices','compare cities','city comparison','which city can i afford','compare delhi and noida','versus','vs','तुलना करो','कौन सा शहर','kaunsa city sasta hai'],
 rate:['median price','price per square foot','rate kya hai','average price','what is the rate','कीमत क्या है','भाव','रेट','price trend','growth','कितना महंगा है'],
 find:['show homes','find property','apartment under','flats below','house for sale','budget flat','bhk','buy homes','villa','घर दिखाओ','फ्लैट','मकान','ghar dikhao','chahiye','batao','plot']
};
function grams(s){
 const set=new Set();
 for(const word of s.toLowerCase().split(/[^\p{L}\p{M}]+/u).filter(Boolean)){
  const w=' '+word+' ';
  for(let i=0;i<w.length-2;i++)set.add(w.slice(i,i+3));
 }
 return set;
}
const neighbours=Object.entries(samples).flatMap(([intent,words])=>words.map(w=>[intent,grams(w)]));
function classify(text){
 const x=grams(text);let label='',best=.24;
 for(const [intent,y] of neighbours){
  const score=[...y].filter(v=>x.has(v)).length/Math.sqrt(x.size*y.size);
  if(score>best){label=intent;best=score}
 }
 return label
}
function norm(text){
 return text.toLowerCase().replace(/[०-९]/g,d=>String('०१२३४५६७८९'.indexOf(d))).replace(/,/g,'').replace(/सेक्टर|\bsec(?:tor)?(?=[\s\d-])/g,'sector ').replace(/[-\s]+/g,' ').trim()
}
function placeMatch(s,q){
 const key=norm(q),name=norm(s);
 if(/^sector \d+[a-z]?$/.test(key))return name===key||name.startsWith(key+' ');
 return name.includes(key)
}
function constraints20(q,data){
 const aliases=[['Greater Noida',/greater noida|ग्रेटर नोएडा/],['Noida',/noida|नोएडा/],['Gurugram',/gurugram|gurgaon|गुरुग्राम|गुड़गांव|गुड़गाँव/],['Delhi',/delhi|दिल्ली/],['Ghaziabad',/ghaziabad|गाजियाबाद|गाज़ियाबाद/],['Faridabad',/faridabad|फरीदाबाद/]];
 let rest=q.replace(/delhi ncr|दिल्ली एनसीआर/,'');
 const cities=aliases.filter(([,pattern])=>{if(!pattern.test(rest))return false;rest=rest.replace(pattern,'');return true}).map(x=>x[0]);
 const sector=q.match(/sector *(\d+)([a-z]?)(?!\d)/);
 const locality=sector?'Sector '+sector[1]+sector[2].toUpperCase():[...new Set(data.map(r=>r[1]))].sort((a,b)=>b.length-a.length).find(s=>!cities.includes(s)&&(' '+q+' ').includes(' '+norm(s)+' '))||'';
 const bedrooms=q.match(/(\d+)\s*(?:bhk|bedrooms?|बीएचके|बी एच के|बेडरूम)/)?.[1]??'';
 const area=Number(q.match(/(\d+)\s*(?:sq\.?\s*(?:ft|feet)|square feet|वर्ग (?:फुट|फीट)|sqft)/)?.[1]||0);
 const amount=q.match(/(\d+(?:\.\d+)?)\s*(crores?|cr\b|करोड़|करोड|लाख|lakhs?|lacs?|l\b)/);
 const cap=amount?+amount[1]*(/cro|cr|करो/.test(amount[2])?100:1):Number(q.match(/(?:₹|rs\.?|inr)\s*(\d{5,})/)?.[1]||0)/100000;
 const kind=[['Villa',/villa|विला/],['Penthouse',/penthouse|पेंटहाउस/],['Independent Floor',/builder floor|independent floor/],['Plot',/plot|प्लॉट/],['Studio',/studio|स्टूडियो/],['Apartment',/flat|apartment|फ्लैट|अपार्टमेंट/]].find(x=>x[1].test(q))?.[0]||'';
 return {cities,locality,bedrooms,area,amount,cap,kind}
}
function interpret(text,data,markets){
 const q=norm(text), lang=typeof hindi!=='undefined'&&hindi;
 const say=(en,hi)=>lang?hi:en;
 const response=(message,more={})=>({message,...more});
 if(!q||/rent|lease|kiraya|किरा|emi\b|mortgage|loan|guarantee|return|future|forecast|predict|भविष्य|लोन|गारंटी|live|today|current|आज|अभी/.test(q))return response(say('I can search historical asking prices and city benchmarks. I cannot verify current availability, rents or future returns.','मैं पुराने बिक्री विज्ञापन और शहरों के औसत भाव देख सकता हूँ। आज की उपलब्धता, किराया या भविष्य का रिटर्न सत्यापित नहीं कर सकता।'));
 const {cities,locality,bedrooms,area,amount,cap,kind}=constraints20(q,data);
 const intent=classify(q),isRate=/\brate\b|median|average price|per sq|growth|भाव|रेट|कीमत क्या/.test(q)||intent==='rate';
 if(/\b(?:above|over|between)\b|से ज्यादा|से अधिक|के बीच/.test(q)||[...q.matchAll(/\d+(?:\.\d+)?\s*(?:cr\b|crores?|लाख|करोड़|lakhs?|lacs?)/g)].length>1||[...q.matchAll(/sector *\d+/g)].length>1)
  return response(say('Use one maximum budget and one sector. Compare multiple sectors in Research.','एक अधिकतम बजट और एक सेक्टर लिखें। कई सेक्टर की तुलना रिसर्च में करें।'));
 if((amount&&cap<=0)||cap>100000||area>100000||(!cap&&/under|below|budget|बजट|से कम/.test(q)))return response(say('Give a maximum budget with units, e.g. ₹80 lakh or 1.5 Cr.','अधिकतम बजट यूनिट के साथ लिखें, जैसे 80 लाख या 1.5 करोड़।'));
 if(cities.length>1||(!locality&&(intent==='compare'||(isRate&&bedrooms===''&&!kind)||(!cap&&!area&&!kind&&bedrooms===''&&cities.length)))){
  const targets=cities.length?cities:Object.keys(markets);
  const estimates=targets.map(c=>[c,markets[c][0]]).sort((a,b)=>a[1]-b[1]);
  const label=(typeof reportPeriod==='undefined'?'H1 2026':reportPeriod)+say(' · City averages per sq ft.',' · शहर का औसत प्रति वर्ग फुट।');
  return response(label+' '+estimates.map(([c,r])=>c+' ₹'+fmt(r)+(area?' · '+lakh(area*r):cap?' · '+fmt(Math.floor(cap*100000/r))+' sq ft':'')).join('  /  '),{benchmark:true,area,cap,cities})
 }
 if(!locality&&!cap&&!area&&!kind&&bedrooms===''&&!cities.length)return response(say('Try a city, sector, BHK or budget. For example, “Sector 79, 2 BHK under 1.5 Cr”.','शहर, सेक्टर, BHK या बजट लिखें। जैसे, “सेक्टर 79 में 1.5 करोड़ तक 2 BHK”।'));
 if(!cities.length&&!locality&&/\b(?:in|near|at) [a-z]{3,}|पुणे|मुंबई|लखनऊ|जयपुर/.test(q))return response(say('Please specify a Gurugram sector. Other cities only have city benchmarks.','गुरुग्राम का सेक्टर बताएं। बाकी शहरों के लिए केवल शहर स्तर का डेटा है।'));
 const city=cities[0]||'Gurugram';
 if(!data.some(r=>r[0]===city))return response(say('No individual listings for ','इस शहर के अलग-अलग घरों के रिकॉर्ड नहीं हैं। ')+city+(typeof reportPeriod==='undefined'?'H1 2026':reportPeriod)+say(' city average ',' औसत ')+ '₹'+fmt(markets[city][0])+' / sq ft.',{benchmark:true,cities:[city],cap,area});
 const hits=data.filter(r=>r[0]===city&&placeMatch(r[1],locality)&&(!kind||r[2]===kind)&&(bedrooms===''||r[3]===+bedrooms)&&(!cap||r[5]<=cap*1e5)&&r[4]>=area);
 const filters={city,query:locality,kind,bhk:bedrooms,cap:cap||'',minarea:area||''};
 const summary=[city,locality,kind,bedrooms!==''?bedrooms+' BHK':'',area?'≥ '+area+' sq ft':'',cap?'≤ ₹'+cap+' L':''].filter(Boolean).join(' · ');
 if(!hits.length)return response(summary+say(' — No archive matches. Try a wider budget or fewer filters.',' — कोई रिकॉर्ड नहीं मिला। बजट बढ़ाकर या फ़िल्टर घटाकर देखें।'));
 const rates=hits.map(r=>r[5]/r[4]).sort((a,b)=>a-b);
 return response(summary+' — '+fmt(hits.length)+say(' archived records. ',' पुराने रिकॉर्ड। ')+(hits.length>=5?say('Median asking rate ','माध्यिका मांग दर ')+'₹'+fmt(Math.round(percentile(rates,.5)))+' / sq ft.':say('Too few records for a median.','माध्यिका के लिए रिकॉर्ड कम हैं।')),{filters})
}
// Archive records lack property photos. Never imply these city views are unit photos.
document.addEventListener('error',e=>{
 if(e.target.matches?.('.pic img'))e.target.parentElement.classList.add('missing')
},true);
// Each archive page uses a permutation of 12 distinct city views.
// The selected record keeps its assigned image when the detail dialog opens.
const cityViews=[
 '1775582336512-8d79600fa7d5', // https://unsplash.com/photos/apartment-buildings-under-a-cloudy-sky-vGV8U2CuA-8
 '1643194928486-f215bfb93fe7', // https://unsplash.com/photos/the-sun-is-setting-over-a-city-skyline-o1uiJqoFRdM
 '1787303278832-4b952a3c5183', // https://unsplash.com/photos/apartment-buildings-overlooking-green-railway-corridor-x2i-8elwwjo
 '1644777824525-9ac417a0674e', // https://unsplash.com/photos/a-couple-of-tall-buildings-sitting-next-to-each-other-sLCYuVx0TqA
 '1514392181188-8f5d54262fa5', // https://unsplash.com/photos/buildings-and-road-lights-during-nighttime-e27tbyMyCJU
 '1715870251827-370ee823cab1', // https://unsplash.com/photos/a-group-of-tall-buildings-in-a-city-ASyIRHeFHjM
 '1736885054686-de2f53b72c12', // https://unsplash.com/photos/a-view-of-a-city-at-night-with-the-moon-in-the-sky-N9Mv4ifmtio
 '1664283269262-2d65841c4f91', // https://unsplash.com/photos/an-aerial-view-of-a-city-5z2JuLSFF_Q
 '1589829973523-e4ddcbbd40e7', // https://unsplash.com/photos/city-skyline-under-blue-and-orange-sky-during-sunset-SCnQIUbtFIk
 '1666116013099-3afd217a1d5f', // https://unsplash.com/photos/a-building-with-many-lights-4JnpQ06s6Lc
 '1667330353574-2df2706f15a1', // https://unsplash.com/photos/a-highway-at-night-8bS5-X6FT14
 '1578422003301-3a527c537bad', // https://unsplash.com/photos/a-sunset-over-buildings-210qs6a3HTU
];
const viewSlots=new Map();
function photo(r,slot){
 if(Number.isInteger(slot))viewSlots.set(r.idx,(slot*[1,5,7,11][page%4]+page*5)%cityViews.length);
 const src=cityViews[viewSlots.get(r.idx)??0];
 return '<div class="pic"><img loading="lazy" referrerpolicy="no-referrer" alt="" src="https://images.unsplash.com/photo-'+src+'?auto=format&amp;fit=crop&amp;w=800&amp;q=78"><span>Gurugram city view · Not property photo</span></div>'
}
function homeCard(r,slot){
 return '<article class="tile listing">'+photo(r,slot)+'<div class="body"><small>'+esc(r[0])+' · #'+(r.idx+1)+'</small><h2>'+esc(r[1])+'</h2><strong>'+lakh(r[5])+'</strong><p>'+esc(r[2])+' · '+r[3]+' BHK · '+fmt(r[4])+' sq ft</p><p>₹'+fmt(Math.round(r[5]/r[4]))+' / sq ft</p><div class="between"><button class="action" data-open="'+r.idx+'">View details</button><button class="outline" data-save="'+r.idx+'">'+(saved.has(r.key)?'Remove':'Save')+'</button></div></div></article>'
}
function openRecord(r){
 $('spec').dataset.record=r.idx;
 $('spec').innerHTML=photo(r)+'<h2>'+esc(r[1])+', '+esc(r[0])+'</h2><p>'+esc(r[2])+' · '+r[3]+' BHK · '+fmt(r[4])+' sq ft</p><h2>'+lakh(r[5])+'</h2><p>₹'+fmt(Math.round(r[5]/r[4]))+' / sq ft</p><small>'+esc(r[6]||'Archive')+' · '+esc(r[7]||'Undated')+' · #'+(r.idx+1)+'</small><p>Historical asking price. Availability is unconfirmed. No property photo on file.</p>';
 $('homeDetail').showModal()
}
function loan20(price,down,rate,term,rent,cost,limit){
 if(![price,down,rate,term,rent,cost,limit].every(Number.isFinite)||price<=0||price>1e12||down<0||down>100||rate<0||rate>50||term<1||term>40||!Number.isInteger(term)||Math.min(rent,cost,limit)<0)throw RangeError('Invalid scenario');
 const calc=analyseHome({price,down:price*down/100,rate,term,rent,expenses:cost,fees:0,vacancy:0,years:1,growth:0,selling:0});
 return {...calc,deposit:price*down/100,headroom:limit-calc.emi,ceiling:down===100?null:limit*(price/calc.emi)}
}
function planner20(q){
 const values=[...norm(q).matchAll(/(\d+(?:\.\d+)?)\s*(crores?|cr\b|करोड़|करोड|लाख|lakhs?|lacs?|l\b)/g)].map(x=>+x[1]*(/cro|cr|करो/.test(x[2])?100:1));
 const text=norm(q);
 const down=text.match(/(\d+(?:\.\d+)?)\s*%\s*(?:down|डाउन)/);
 const loan=/\bloan\b|लोन|mortgage/.test(text)&&!down;
 const rate=text.replace(down?.[0]||'','').match(/(\d+(?:\.\d+)?)\s*%/);
 return {a:values[0]??80,b:values[1]??100,down:down?+down[1]:loan?0:20,loan,rate:rate?+rate[1]:8.5,term:+(text.match(/(\d+)\s*(?:years?|yrs?|साल|वर्ष)/)?.[1]??20)}
}
function match20(text,cards){
 const q=norm(text);
 const {cities,locality,bedrooms,area,cap,kind,amount}=constraints20(q,cards.map(c=>[c.city,c.place]));
 const owner=/owner|मालिक/.test(q),broker=/broker|ब्रोकर/.test(q);
 const side=owner&&!broker?'Owner':broker&&!owner?'Broker':'';
 if(!q||/rent|kiraya|किरा|forecast|भविष्य|guarantee|गारंटी|above|between|से अधिक|के बीच/.test(q)||
   (amount&&cap<=0)||(!cap&&/budget|under|below|बजट|से कम/.test(q))||
   [...q.matchAll(/\d+(?:\.\d+)?\s*(?:cr\b|crores?|लाख|करोड़|lakhs?|lacs?)/g)].length>1||
   [...q.matchAll(/sector *\d+/g)].length>1||
   (!cities.length&&!locality&&(/\b(?:in|near|at) [a-z]{3,}|पुणे|मुंबई|लखनऊ|जयपुर/.test(q)||(!cap&&!kind&&!area&&bedrooms===''&&!side))))return null;
 const scope=cards.filter(c=>c.status==='Approved'&&c.fresh&&!c.mine&&!c.represented&&(!cities.length||cities.includes(c.city))&&
  (!locality||placeMatch(c.place,locality))&&(!kind||kind===c.kind)&&(!side||side===c.representation)&&
  (bedrooms===''||+bedrooms===+c.beds)&&+c.area>=area);
 const hits=scope.filter(c=>!cap||c.price<=Math.round(cap*1e5)).sort((a,b)=>a.price-b.price);
 const summary=[cities.join(' / ')||'Delhi NCR',locality,kind,side,bedrooms!==''?bedrooms+' BHK':'',area?'≥ '+area+' sq ft':'',cap?'≤ ₹'+cap+' L':''].filter(Boolean).join(' · ');
 return {summary,hits,scope}
}
function initPlan20(){
 const t=(en,hi)=>hindi?hi:en;
 const box=$('plan20');
 const input=(id,name,value,min,max,step='any')=>`<label>${name}<input type="number" required id="${id}20" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
 function open(q='',pair=[]){
  const p=planner20(q);
  const slot=(id,name,value)=>`<fieldset><legend>${name}</legend>
   ${input(id,'₹ '+t('lakh · home price','लाख · घर की कीमत'),value,.01,1e7)}
   ${input('rent'+id,t('Rent / month ₹','मासिक किराया ₹'),0,0,1e9)}
   ${input('cost'+id,t('Costs / month ₹','मासिक खर्च ₹'),0,0,1e9)}</fieldset>`;
  box.hidden=false;
  box.innerHTML=`<div class="between"><h2>${t('EMI & rental comparison','EMI और किराये की तुलना')}</h2><button class="outline" id="close20">${t('Close','बंद करें')}</button></div>
   <p>${t('Compare two purchase prices. Edit the example inputs below. Enter the EMI you want to stay within.','दो कीमतों की तुलना करें। उदाहरण बदलें और अपनी मासिक EMI सीमा डालें।')}</p>
   ${p.loan?'<p>'+t('Loan amount entered as the price with 0% down for this calculation.','गणना के लिए लोन की राशि को कीमत और अग्रिम को शून्य माना है।')+'</p>':''}
   <form id="loan20"><div class="numbers20">
   ${input('down',t('Down payment %','अग्रिम भुगतान %'),p.down,0,100)}
   ${input('rate',t('Annual interest %','सालाना ब्याज %'),p.rate,0,50)}
   ${input('term',t('Years','वर्ष'),p.term,1,40,1)}
   ${input('limit',t('EMI limit ₹','EMI सीमा ₹'),50000,0,1e9)}
   </div><div class="pair20">${['a','b'].map((id,i)=>slot(id,(i?'B':'A')+' · '+(pair[i]?esc(pair[i].place):t('Example','उदाहरण')),pair[i]?pair[i].price/1e5:p[id])).join('')}</div></form>
   <div id="answer20" aria-live="polite"></div>
   <small>${t('Illustration at a fixed rate and full occupancy. Yield uses rent minus monthly costs before financing. Excludes taxes, fees, brokerage and changes in value. This is not a loan offer or a forecast.','स्थिर ब्याज और पूरे साल किराये का उदाहरण। आय दर में मासिक खर्च घटे हैं, EMI नहीं। टैक्स, शुल्क, ब्रोकरेज और कीमत में बदलाव शामिल नहीं हैं। यह ऋण प्रस्ताव या भविष्यवाणी नहीं है।')}</small>`;
  $('close20').onclick=()=>{box.hidden=true;box.replaceChildren()};
  const form=$('loan20'),result=$('answer20'),val=id=>$(id+'20').valueAsNumber;
  const rupees=n=>(n<0?'−':'')+'₹'+fmt(Math.round(Math.abs(n)));
  function draw(){
   if(!form.checkValidity()){result.textContent=t('Check the highlighted values.','सभी मान जाँचें।');return}
   const pair=['a','b'].map(id=>loan20(val(id)*1e5,val('down'),val('rate'),val('term'),val('rent'+id),val('cost'+id),val('limit')));
   const metrics=[
    ['Down payment','अग्रिम भुगतान',x=>rupees(x.deposit)],
    ['Loan','ऋण',x=>rupees(x.principal)],['EMI / month','मासिक EMI',x=>rupees(x.emi)],
    ['EMI limit left','बची EMI सीमा',x=>rupees(x.headroom)],['Total interest','कुल ब्याज',x=>rupees(x.interest)],
    ['Net rental yield','शुद्ध किराया दर',x=>x.netYield.toFixed(2)+'%'],
    ['Monthly cash after EMI','EMI बाद मासिक शेष',x=>rupees(x.cash)]];
   result.innerHTML=`<p class="cap20">${pair[0].ceiling==null?t('Cash purchase · EMI is zero.','नकद खरीद · EMI शून्य है।'):t('Price at your EMI limit','EMI सीमा पर घर की कीमत')+' · '+rupees(pair[0].ceiling)}</p>
    <div class="scroll20"><table><thead><tr><th>${t('Estimate','अनुमान')}</th><th>A</th><th>B</th></tr></thead><tbody>${metrics.map(([en,hi,fn])=>'<tr><th>'+t(en,hi)+'</th>'+pair.map((x,i)=>'<td>'+fn(x,i)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
  }
  form.onsubmit=e=>e.preventDefault();form.oninput=draw;draw();box.scrollIntoView({block:'start'})
 }
 $('launch20').onclick=()=>open();
 return open
}
async function active20(text,box,open,valid){
 const t=(en,hi)=>hindi?hi:en;
 const note=box.querySelector('p'),foot=box.querySelector('small');
 note.textContent=t('Checking the listing board…','लिस्टिंग देख रहे हैं…');
 foot.textContent=t('Member listings · confirm availability and ownership.','सदस्यों की लिस्टिंग · उपलब्धता और स्वामित्व जाँचें।');
 try{
  const response=await fetch('/api/board',{cache:'no-store'});
  if(!response.ok)throw Error();
  const data=await response.json();
  if(!valid())return;
  const r=match20(text,data.cards);
  if(!r){note.textContent=t('Try one purchase budget, a city or sector and BHK. Example: Noida 2 BHK under ₹90 lakh.','शहर, सेक्टर या BHK और एक बजट लिखें। जैसे नोएडा 2 BHK 90 लाख तक।');return}
  note.textContent=r.summary+' · '+r.hits.length+t(' matching listings',' मिलती लिस्टिंग');
  const median=(list)=>{
   const x=list.map(c=>c.price/c.area).sort((a,b)=>a-b),i=Math.floor(x.length/2);
   return x.length%2?x[i]:(x[i]+x[i-1])/2
  };
  const groups=[...new Set(r.scope.map(c=>c.city))].map(city=>{
   const list=r.scope.filter(x=>x.city===city);
   return esc(city)+' · '+list.length+' · '+(list.length>=3?'₹'+fmt(Math.round(median(list)))+' / sq ft':t('Too few listings for a median','माध्यिका के लिए कम लिस्टिंग'))
  });
  if(groups.length)box.insertAdjacentHTML('beforeend','<p>'+t('City medians before the budget filter','बजट फ़िल्टर से पहले शहर की माध्यिका')+'<br>'+groups.join('<br>')+'</p>');
  if(!r.hits.length)box.insertAdjacentHTML('beforeend','<p>'+t('No matching homes on this board. Change the filters or save a search in Buy / Sell.','अभी कोई मिलान नहीं। फ़िल्टर बदलें या खरीदें / बेचें में खोज सेव करें।')+'</p>');
  const picks=r.hits.slice(0,3);
  for(const c of picks){
   const item=document.createElement('article');item.className='option20';
   const group=r.scope.filter(x=>x.city===c.city&&x.kind===c.kind&&x.id!==c.id);
   const gap=group.length>=3?100*(c.price/c.area/median(group)-1):null;
   item.innerHTML=`<div><b>${esc(c.place)}, ${esc(c.city)}</b><br>${esc(c.kind)} · ${esc(c.beds)} BHK · ${fmt(+c.area)} sq ft · ${esc(c.representation||'—')}</div>
    <div><b>${lakh(c.price)}</b><br>₹${fmt(Math.round(c.price/c.area))} / sq ft</div>
    ${gap==null?'':'<small>'+ (gap>0?'+':'')+gap.toFixed(1)+'% '+t('vs median ₹/sq ft of other matching homes of this type in this city, before budget filter','समान प्रकार के अन्य मिलते घरों की प्रति वर्ग फुट माध्यिका से, बजट फ़िल्टर से पहले')+' ('+group.length+')</small>'}
    <button class="outline">${t('Estimate EMI','EMI देखें')}</button>`;
   item.querySelector('button').onclick=()=>open('',[c]);box.append(item)
  }
  if(picks.length>=2){
   const b=document.createElement('button');b.className='action';b.textContent=t('Compare two lowest asks','दो सबसे कम कीमतों की तुलना करें');b.onclick=()=>open('',picks.slice(0,2));box.append(b)
  }
  const board=document.createElement('button');board.className='outline';board.textContent=t('Open Buy / Sell','खरीदें / बेचें खोलें');board.onclick=()=>document.querySelector('[data-tab=desk]').click();box.append(board)
 }catch{if(valid())note.textContent=t('Listing board unavailable. Open Buy / Sell or choose historical data.','लिस्टिंग उपलब्ध नहीं। खरीदें / बेचें खोलें या पुराने आँकड़े चुनें।')}
}
function initAdvisor(){
 Object.assign(ui,{'Search member listings':'सदस्य लिस्टिंग खोजें','EMI & investment comparison':'EMI और निवेश तुलना','Search source':'खोज का स्रोत','Archive & benchmarks':'पुराने आँकड़े और शहर दरें','Member listings':'सदस्य लिस्टिंग','Ask about price, BHK or EMI':'कीमत, BHK या EMI पूछें'});
 $('askForm').insertAdjacentHTML('beforebegin',`<div class="tools20"><label><span>Search source</span> <select id="source20"><option value="archive">Archive &amp; benchmarks</option><option value="members">Member listings</option></select></label><button type="button" class="outline" id="launch20">EMI &amp; investment comparison</button></div>`);
 $('reply').insertAdjacentHTML('afterend','<section class="panel" hidden id="plan20"></section>');
 $('askForm').nextElementSibling.insertAdjacentHTML('beforeend','<button type="button">EMI ₹60 lakh loan 8% 20 years</button>');
 const open=initPlan20();let query=0;
 $('source20').onchange=()=>{query++;$('reply').hidden=true};
 $('language').addEventListener('click',()=>{
  if($('plan20').hidden)return;
  const values=Array.from($('loan20').querySelectorAll('input'),el=>[el.id,el.value]);
  open();for(const [id,v] of values)$(id).value=v;
  $('loan20').oninput()
 });

 [...new Set(rows.map(r=>r[2]))].sort().forEach(x=>$('kind').add(new Option(x,x)));
 $('exitHome').onclick=()=>$('homeDetail').close();
 all('.examples button').forEach(b=>b.onclick=()=>{$('ask').value=b.textContent;$('askForm').requestSubmit()});
 $('askForm').onsubmit=e=>{
  e.preventDefault();
  const token=++query,text=$('ask').value;
  if(/\bemi\b|ईएमआई|ई एम आई|mortgage|affordability|लोन|\bloan\b|rental yield|निवेश|investment/i.test(text)){
   $('reply').hidden=true;open(text);return
  }
  const box=$('reply');box.hidden=false;
  box.innerHTML='<div class="between"><h2>Ask AKHI</h2><button class="outline">Close</button></div><p></p><small>Runs on this device · Historical data only</small>';
  box.querySelector('button').onclick=()=>{query++;box.hidden=true};
  if($('source20').value==='members'){
   box.scrollIntoView({block:'nearest'});active20(text,box,open,()=>token===query);return
  }
  const r=interpret(text,rows,markets);
  box.querySelector('p').textContent=r.message;
  if(r.filters||r.benchmark){
   const a=document.createElement('button');a.className='action';a.textContent=r.filters?'View matches':'Open comparison';
   a.onclick=()=>{
    if(r.filters){
     document.querySelector('[data-tab=archive]').click();
     for(const [id,v] of Object.entries(r.filters))$(id).value=v;
     listings()
    }else{
     $('group').value=r.cities.length===1?r.cities[0]:'';
     if(r.cap)$('budget').value=r.cap;if(r.area)$('area').value=r.area;
     chosen=r.cities[0]||'Gurugram';$('bars').click();document.querySelector('.layout').scrollIntoView({block:'start'})
    }
   };
   box.append(document.createElement('br'),a)
  }
  box.scrollIntoView({block:'nearest'})
 }
}
