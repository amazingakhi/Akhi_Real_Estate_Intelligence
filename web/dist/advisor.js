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
function interpret(text,data,markets){
 const q=norm(text), lang=typeof hindi!=='undefined'&&hindi;
 const say=(en,hi)=>lang?hi:en;
 const response=(message,more={})=>({message,...more});
 if(!q||/rent|lease|kiraya|किरा|emi\b|mortgage|loan|guarantee|return|future|forecast|predict|भविष्य|लोन|गारंटी|live|today|current|आज|अभी/.test(q))return response(say('I can search historical asking prices and city benchmarks. I cannot verify current availability, rents or future returns.','मैं पुराने बिक्री विज्ञापन और शहरों के औसत भाव देख सकता हूँ। आज की उपलब्धता, किराया या भविष्य का रिटर्न सत्यापित नहीं कर सकता।'));
 const aliases=[['Greater Noida',/greater noida|ग्रेटर नोएडा/],['Noida',/noida|नोएडा/],['Gurugram',/gurugram|gurgaon|गुरुग्राम|गुड़गांव|गुड़गाँव/],['Delhi',/delhi|दिल्ली/],['Ghaziabad',/ghaziabad|गाजियाबाद|गाज़ियाबाद/],['Faridabad',/faridabad|फरीदाबाद/]];
 let rest=q.replace(/delhi ncr|दिल्ली एनसीआर/,'');
 const cities=aliases.filter(([,pattern])=>{if(!pattern.test(rest))return false;rest=rest.replace(pattern,'');return true}).map(x=>x[0]);
 const sector=q.match(/sector *(\d+)([a-z]?)(?!\d)/);
 const locality=sector?'Sector '+sector[1]+sector[2].toUpperCase():[...new Set(data.map(r=>r[1]))].sort((a,b)=>b.length-a.length).find(s=>(' '+q+' ').includes(' '+norm(s)+' '))||'';
 const bedrooms=q.match(/(\d+)\s*(?:bhk|bedrooms?|बीएचके|बी एच के|बेडरूम)/)?.[1]??'';
 const area=Number(q.match(/(\d+)\s*(?:sq\.?\s*(?:ft|feet)|square feet|वर्ग (?:फुट|फीट)|sqft)/)?.[1]||0);
 const amount=q.match(/(\d+(?:\.\d+)?)\s*(crores?|cr\b|करोड़|करोड|लाख|lakhs?|lacs?|l\b)/);
 const cap=amount?+amount[1]*(/cro|cr|करो/.test(amount[2])?100:1):Number(q.match(/(?:₹|rs\.?|inr)\s*(\d{5,})/)?.[1]||0)/100000;
 const kind=[['Villa',/villa|विला/],['Penthouse',/penthouse|पेंटहाउस/],['Independent Floor',/builder floor|independent floor/],['Plot',/plot|प्लॉट/],['Studio',/studio|स्टूडियो/],['Apartment',/flat|apartment|फ्लैट|अपार्टमेंट/]].find(x=>x[1].test(q))?.[0]||'';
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
function initAdvisor(){
 [...new Set(rows.map(r=>r[2]))].sort().forEach(x=>$('kind').add(new Option(x,x)));
 $('exitHome').onclick=()=>$('homeDetail').close();
 all('.examples button').forEach(b=>b.onclick=()=>{$('ask').value=b.textContent;$('askForm').requestSubmit()});
 $('askForm').onsubmit=e=>{
  e.preventDefault();
  const r=interpret($('ask').value,rows,markets);
  const box=$('reply');box.hidden=false;
  box.innerHTML='<div class="between"><h2>Ask AKHI</h2><button class="outline">Close</button></div><p></p><small>Runs on this device · Historical data only</small>';
  box.querySelector('p').textContent=r.message;
  box.querySelector('button').onclick=()=>{box.hidden=true};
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
