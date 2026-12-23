'use strict';
// All amounts are rupees. Cash flow assumes rent and operating costs stay flat.
function analyseHome({price,down,rate,term,rent,vacancy,expenses,fees,years,growth,selling}){
 if(![price,down,rate,term,rent,vacancy,expenses,fees,years,growth,selling].every(Number.isFinite)||
    price<=0||down<0||down>price||rate<0||!Number.isInteger(term)||term<1||term>40||
    !Number.isInteger(years)||years<1||years>40||growth<=-100||vacancy<0||vacancy>12||
    Math.min(rent,fees,expenses,selling)<0||selling>100)throw RangeError('Invalid inputs');
 const principal=price-down,months=term*12,i=rate/1200;
 const emi=i?principal*i/-Math.expm1(-months*Math.log1p(i)):principal/months;
 const interest=Math.max(0,emi*months-principal);
 const net=rent*(12-vacancy)-expenses*12;
 const grossYield=1200*rent/price,netYield=100*net/(price+fees);
 const sale=price*(1+growth/100)**years;
 let balance=principal,charged=0;
 const schedule=[];
 for(let m=1;m<=months;m++){
  const charge=balance*i;
  charged+=charge;
  balance=m===months?0:Math.max(0,balance+charge-emi);
  if(m%12===0)schedule.push({year:m/12,principal:principal-balance,interest:charged,remaining:balance});
 }
 const outstanding=schedule[Math.min(years,term)-1].remaining;
 const proceeds=sale*(1-selling/100)-outstanding;
 const profit=proceeds+net*years-emi*Math.min(months,years*12)-down-fees;
 return {principal,emi,interest,net,grossYield,netYield,sale,outstanding,proceeds,profit,
  cash:net/12-emi,breakEven:vacancy===12?null:(expenses+emi)*12/(12-vacancy),schedule}
}

// Nearest-neighbour regression on unique historical asking prices.
function similarHomes(data,place,type,beds,area,exclude){
 const unique=new Map();
 for(const r of data){
  if(r[0]!=='Gurugram'||r[1]!==place||r[2]!==type||r[3]!==beds||!(r[4]>0&&r[5]>0))continue;
  const distance=Math.abs(r[4]-area)/area,key=r[4]+'|'+r[5];
  if(distance>.2||key===exclude)continue;
  unique.set(key,{distance,rate:r[5]/r[4],size:r[4]});
 }
 const all=[...unique.values()].sort((a,b)=>a.distance-b.distance);
 if(all.length<8)return null;
 const pool=all.filter(c=>c.distance<=all[Math.min(14,all.length-1)].distance);
 const prices=pool.map(c=>c.rate*area).sort((a,b)=>a-b);
 const q=p=>{const k=(prices.length-1)*p;return prices[Math.floor(k)]+(k%1)*(prices[Math.ceil(k)]-prices[Math.floor(k)])};
 return {n:pool.length,low:q(.25),price:q(.5),high:q(.75)}
}

function initFinance(){
 const lab25=document.createElement("div");$("reply").after(lab25);mount25(lab25,[],{});
 const fields=[
 ['price','Purchase price (₹ lakh)',100,.01,1000000,.00001,'खरीद मूल्य (₹ लाख)'],
 ['down','Down payment (%)',20,0,100,.01,'डाउन पेमेंट (%)'],
 ['rate','Annual interest (%)',8.5,0,50,.01,'सालाना ब्याज (%)'],
 ['term','Loan years',20,1,40,1,'ऋण अवधि (वर्ष)'],
 ['rent','Monthly rent (₹)',30000,0,10000000,1,'मासिक किराया (₹)'],
 ['expenses','Monthly expenses (₹)',3000,0,10000000,1,'मासिक खर्च (₹)'],
 ['vacancy','Vacant months / year',1,0,12,.5,'साल में खाली महीने'],
 ['fees','Purchase costs (₹ lakh)',5,0,100000,.01,'खरीद खर्च (₹ लाख)'],
 ['years','Holding years',5,1,40,1,'निवेश अवधि (वर्ष)'],
 ['growth','Annual price change (%)',0,-50,50,.1,'सालाना मूल्य बदलाव (%)'],
 ['selling','Sale costs (%)',1,0,100,.1,'बिक्री खर्च (%)']
 ];
 Object.assign(ui,Object.fromEntries(fields.map(f=>[f[1],f[6]])),{
 'Price & EMI':'कीमत और EMI','Home investment calculator':'घर का निवेश कैलकुलेटर',
 'Gurugram price estimate':'गुरुग्राम का अनुमानित भाव','Use estimate':'अनुमान लगाएँ',
 'Loan details':'लोन का विवरण','Rental income':'किराये की आय','Sale scenario':'बिक्री का अनुमान',
 'Monthly EMI':'मासिक EMI','Loan amount':'ऋण राशि','Total interest':'कुल ब्याज','Total repayment':'कुल भुगतान',
 'Gross yield':'सकल किराया प्रतिफल','Net yield':'शुद्ध किराया प्रतिफल','Monthly cash flow':'मासिक नकदी शेष',
 'Rent to break even':'खर्च बराबर करने का किराया','Estimated sale price':'अनुमानित बिक्री मूल्य',
 'Outstanding loan at sale':'बिक्री पर शेष ऋण','Cash after sale costs and loan':'खर्च व ऋण के बाद बिक्री से मिली राशि',
 'Profit or loss before tax':'टैक्स से पहले लाभ या हानि','Initial cash needed':'शुरुआती नकद ज़रूरत',
 'Annual loan balance':'हर साल शेष ऋण','Year':'वर्ष','Principal paid':'चुकाया मूलधन','Interest paid':'चुकाया ब्याज','Balance':'बकाया',
 'Download schedule':'भुगतान तालिका डाउनलोड करें','Reset example':'उदाहरण रीसेट करें','Close':'बंद करें',
 'Enter valid values in all fields.':'सभी जगह सही मान भरें।','Not possible':'संभव नहीं',
 'Example inputs only. Edit them to match your loan and property.':'ये उदाहरण हैं। अपने ऋण और प्रॉपर्टी के अनुसार बदलें।',
 'Comparable records':'मिलते-जुलते रिकॉर्ड','Middle 50%':'बीच के 50%','Not enough comparable records. Change locality, BHK or size.':'पर्याप्त मिलते-जुलते रिकॉर्ड नहीं हैं। इलाका, BHK या क्षेत्रफल बदलें।',
 'Historical asking prices only. Same locality, type and BHK, within 20% of the target area. At least 8 distinct matches required.':'केवल पुराने माँगे गए भाव। वही इलाका, प्रकार और BHK, क्षेत्रफल में अधिकतम 20% अंतर। कम से कम 8 अलग रिकॉर्ड ज़रूरी हैं।',
 'Fixed monthly payments. Rent and expenses stay constant. Net yield includes purchase costs and excludes financing. Profit includes operating income, loan payments and sale proceeds less initial cash. Taxes and inflation excluded.':'मासिक EMI, किराया और खर्च स्थिर माने हैं। शुद्ध प्रतिफल में खरीद खर्च शामिल है, ऋण का खर्च नहीं। लाभ में किराया, खर्च, किस्तें, बिक्री और शुरुआती नकदी शामिल हैं। टैक्स व महंगाई शामिल नहीं हैं।',
 'How the estimate works':'अनुमान की विधि','Nearest 15 matches plus ties, using the median price per square foot. The range covers the middle half of comparable asking prices scaled to your area. It is not a current valuation.':'क्षेत्रफल में सबसे नज़दीकी 15 और बराबर दूरी वाले रिकॉर्ड का प्रति वर्ग फुट मध्य भाव। दायरा आपके क्षेत्रफल के अनुसार बीच के आधे रिकॉर्ड दिखाता है। यह आज का मूल्यांकन नहीं है।',
 'Price from archive':'आर्काइव का भाव','Price from comparable homes':'मिलते घरों का अनुमान','Custom price':'आपका मूल्य','Sample price':'उदाहरण मूल्य','Cumulative payments at each year end':'हर साल के अंत तक कुल भुगतान'
 });
 const dlg=document.createElement('dialog');dlg.id='financeBox';dlg.setAttribute('aria-labelledby','finHeading');
 const controls=(start,end)=>fields.slice(start,end).map(([k,label,value,min,max,step])=>
  `<label><span>${label}</span><input type="number" id="fin_${k}" required min="${min}" max="${max}" step="${step}" value="${value}"></label>`).join('');
 const categories=[[0,4,'Loan details'],[4,8,'Rental income'],[8,11,'Sale scenario']];
 dlg.innerHTML=`<div class="finHead"><h2 id="finHeading">Home investment calculator</h2><button class="outline" id="finExit">Close</button></div>
 <div class="finBody"><section class="finEstimate"><div class="between"><h3>Gurugram price estimate</h3><button id="finApply">Use estimate</button></div>
 <div class="finControls"><label><span>Locality</span><select id="finPlace"></select></label><label><span>Property type</span><select id="finType"></select></label>
 <label>BHK<select id="finBhk"></select></label><label><span>Area (sq ft)</span><input id="finSize" type="number" value="1500" min="100" max="100000" required></label></div>
 <div id="finBand" role="status"></div><p>Historical asking prices only. Same locality, type and BHK, within 20% of the target area. At least 8 distinct matches required.</p>
 <details><summary>How the estimate works</summary><p>Nearest 15 matches plus ties, using the median price per square foot. The range covers the middle half of comparable asking prices scaled to your area. It is not a current valuation.</p></details></section>
 <div class="finIntro"><span>Example inputs only. Edit them to match your loan and property.</span><button class="outline" id="finReset">Reset example</button></div>
 <div class="finLayout"><form id="finInputs">${categories.map(([start,end,name])=>`<h3>${name}</h3><div class="finControls">${controls(start,end)}</div>`).join('')}</form>
 <section class="finResults"><span class="eyebrow" id="finOrigin">Sample price</span><div id="finNumbers" aria-live="polite"></div>
 <p>Fixed monthly payments. Rent and expenses stay constant. Net yield includes purchase costs and excludes financing. Profit includes operating income, loan payments and sale proceeds less initial cash. Taxes and inflation excluded.</p></section></div>
 <details class="finTable"><summary>Annual loan balance</summary><p>Cumulative payments at each year end</p><button id="finCsv" class="outline">Download schedule</button><div id="finRows"></div></details></div>`;
 document.body.append(dlg);
 const money=n=>(Math.round(n)<0?'−':'')+'₹'+fmt(Math.abs(Math.round(n)));
 const pct=n=>n.toFixed(2)+'%';
 const homes=rows.filter(r=>r[0]==='Gurugram');
 let quote=null,exclude=null,result=null;
 const options=(id,values,preferred)=>{
  const control=$(id);
  control.replaceChildren(...[...new Set(values)].sort((a,b)=>String(a).localeCompare(String(b),'en',{numeric:true})).map(x=>new Option(x,x)));
  if([...control.options].some(o=>o.value===String(preferred)))control.value=preferred;
 };
 function estimate(){
  quote=$('finSize').validity.valid?similarHomes(homes,$('finPlace').value,$('finType').value,+$('finBhk').value,+$('finSize').value,exclude):null;
  $('finApply').disabled=!quote;
  $('finBand').innerHTML=quote?`<strong>${lakh(quote.price)}</strong><span>Middle 50%</span> ${lakh(quote.low)} – ${lakh(quote.high)} · <span>Comparable records</span> ${quote.n}`:'<span>Not enough comparable records. Change locality, BHK or size.</span>';
 }
 function choices(type,beds){
  const same=homes.filter(r=>r[1]===$('finPlace').value);
  options('finType',same.map(r=>r[2]),type);
  options('finBhk',same.filter(r=>r[2]===$('finType').value).map(r=>r[3]),beds);
  estimate()
 }
 function calculate(){
  const form=$('finInputs'),valid=form.checkValidity();
  $('finCsv').disabled=!valid;
  if(!valid){result=null;$('finNumbers').textContent='Enter valid values in all fields.';$('finRows').replaceChildren();return}
  const args=Object.fromEntries(fields.map(([k])=>[k,+$('fin_'+k).value]));
  args.price=Math.round(args.price*100000);args.down=args.price*args.down/100;args.fees*=100000;
  result=analyseHome(args);
  const r=result,payment=r.principal+r.interest;
  const metric=(key,val)=>`<div><span>${key}</span><b>${val}</b></div>`;
  $('finNumbers').innerHTML=`<div class="finKpis">${metric('Monthly EMI',money(r.emi))}${metric('Monthly cash flow',money(r.cash))}</div>
  <div class="finBar" style="display:${payment?'block':'none'}" aria-hidden="true"><i style="width:${payment?100*r.principal/payment:0}%"></i></div>
  ${metric('Loan amount',money(r.principal))}${metric('Total interest',money(r.interest))}${metric('Total repayment',money(payment))}
  ${metric('Initial cash needed',money(args.down+args.fees))}${metric('Gross yield',pct(r.grossYield))}${metric('Net yield',pct(r.netYield))}
  ${metric('Rent to break even',r.breakEven===null?'Not possible':money(r.breakEven))}
  ${metric('Estimated sale price',money(r.sale))}${metric('Outstanding loan at sale',money(r.outstanding))}
  ${metric('Cash after sale costs and loan',money(r.proceeds))}${metric('Profit or loss before tax',money(r.profit))}`;
  $('finRows').innerHTML='<table><thead><tr><th>Year</th><th>Principal paid</th><th>Interest paid</th><th>Balance</th></tr></thead><tbody>'+r.schedule.map(x=>`<tr><td>${x.year}</td><td>${money(x.principal)}</td><td>${money(x.interest)}</td><td>${money(x.remaining)}</td></tr>`).join('')+'</tbody></table>';
 }
 function price(n,source){
  $('fin_price').value=Math.round(n)/100000;$('finOrigin').textContent=source;calculate()
 }
 function reset(){
  $('finInputs').reset();$('finOrigin').textContent='Sample price';exclude=null;
  $('finPlace').value='Sector 79';$('finSize').value=1500;choices('Apartment',3);calculate()
 }
 options('finPlace',homes.map(r=>r[1]),'Sector 79');
 $('finPlace').onchange=$('finType').onchange=()=>choices($('finType').value,$('finBhk').value);
 $('finBhk').onchange=$('finSize').oninput=estimate;
 $('finApply').onclick=()=>{if(quote){price(quote.price,'Price from comparable homes');$('fin_price').scrollIntoView({block:'center'})}};
 $('finInputs').oninput=e=>{if(e.target.id==='fin_price')$('finOrigin').textContent='Custom price';calculate()};
 $('finInputs').onsubmit=e=>e.preventDefault();
 $('finCsv').onclick=()=>{
  if(!result)return;
  const csv=['Year,Cumulative principal INR,Cumulative interest INR,Remaining INR',...result.schedule.map(x=>[x.year,x.principal.toFixed(2),x.interest.toFixed(2),x.remaining.toFixed(2)].join(','))].join('\r\n');
  const a=document.createElement('a');a.download='AREI-loan.csv';a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 };
 $('finExit').onclick=()=>dlg.close();$('finReset').onclick=reset;
 function launch(record){
  if(record){
   exclude=record[4]+'|'+record[5];$('finPlace').value=record[1];$('finSize').value=record[4];
   choices(record[2],record[3]);price(record[5],'Price from archive')
  }
  dlg.querySelector('.finEstimate').hidden=!!record&&record[0]!=='Gurugram';
  dlg.showModal();dlg.scrollTop=0
 }
 const button=()=>{const b=document.createElement('button');b.type='button';b.className='solid finButton';b.textContent='Price & EMI';b.onclick=()=>launch();return b};
 document.querySelector('.lens .between').append(button());
 document.querySelector('#lab .heading').append(button());
 $('homeDetail').addEventListener('toggle',()=>{
  if(!$('homeDetail').open)return;
  const r=rows[+$('spec').dataset.record];
  if(!r)return;
  const b=button();b.onclick=()=>{$('homeDetail').close();launch(r)};$('spec').append(b)
 });
 reset()
}

// Compare upfront cash and monthly limits separately. Amounts are in INR.
function cost25(c,{cash,limit,down,rate,term,extra}){
 const price=Number(c.price),bps=c.brokerage_bps;
 if(![price,cash,limit,down,rate,term,extra].every(Number.isFinite)||price<=0||
    Math.min(cash,limit,down,rate,extra)<0||down>100||rate>50||!Number.isInteger(term)||term<1||term>40)throw RangeError('Invalid budget');
 const known=c.representation==='Owner'||(c.representation==='Broker'&&
  ['Owner','Buyer'].includes(c.brokerage_from)&&Number.isInteger(bps)&&bps>=0&&bps<=10000);
 const fee=!known?null:c.representation==='Broker'&&c.brokerage_from==='Buyer'?Math.round(price*bps/100)/100:0;
 const deposit=price*(down/100);
 const loan=analyseHome({price,down:deposit,rate,term,rent:0,vacancy:0,expenses:0,fees:0,years:1,growth:0,selling:0});
 const upfront=deposit+extra+(fee??0),emi=Math.round(loan.emi*100)/100;
 const gap=Math.max(0,Math.round((upfront-cash)*100)/100),over=Math.max(0,Math.round((emi-limit)*100)/100);
 return {fee,upfront,emi,gap,over,fit:known&&!gap&&!over,total:price+extra+(fee??0)+loan.interest}
}
function mount25(host,homes,state){
 const demo=!homes.length;
 const fields=[
  ['cash','Cash available (₹ lakh)','उपलब्ध नकद (₹ लाख)',20,0,1000000],
  ['limit','Monthly EMI limit (₹)','मासिक EMI सीमा (₹)',55000,0,100000000],
  ['down','Down payment (%)','अग्रिम भुगतान (%)',20,0,100],
  ['rate','Annual rate (%)','सालाना ब्याज (%)',8.5,0,50],
  ['term','Loan years','लोन की अवधि (वर्ष)',20,1,40],
  ['extra','Other one-time costs (₹ lakh)','अन्य एकमुश्त खर्च (₹ लाख)',0,0,1000000]
 ];
 if(demo)fields.push(['a','Home A (₹ lakh)','घर A (₹ लाख)',75,0.01,1000000],['b','Home B (₹ lakh)','घर B (₹ लाख)',85,0.01,1000000],['fee','B buyer brokerage (%)','B का खरीदार शुल्क (%)',1,0,10]);
 const labels={
  'Buyer budget check':'खरीदार का बजट जाँचें','Reset inputs':'इनपुट रीसेट करें',
  'Examples only · A is owner-listed. B includes buyer brokerage.':'सिर्फ़ उदाहरण · A मालिक का घर है। B में खरीदार ब्रोकरेज देता है।',
  'Cash needed now':'अभी ज़रूरी नकद','Buyer fee included':'शामिल खरीदार शुल्क','Monthly instalment':'मासिक किस्त',
  'Total with interest':'ब्याज समेत कुल खर्च','Within both limits':'दोनों सीमाओं में','Cash shortfall':'नकद की कमी','Over monthly limit':'मासिक सीमा से अधिक',
  'Brokerage unknown · Minimum costs only':'ब्रोकरेज अज्ञात · न्यूनतम खर्च',
  'Check the highlighted inputs.':'चिह्नित इनपुट जाँचें।',
  'Fixed rate estimate. Add taxes and other costs yourself. Actual fees and loan approval may vary.':'स्थिर ब्याज का अनुमान। टैक्स और अन्य खर्च ख़ुद जोड़ें। असली शुल्क व ऋण स्वीकृति अलग हो सकते हैं।'
 };
 for(const [,en,hi] of fields)labels[en]=hi;
 Object.assign(ui,labels);
 const details=document.createElement('details');details.className='budget25';details.open=!!state.open;
 details.innerHTML='<summary>Buyer budget check</summary>'+(demo?'<p>Examples only · A is owner-listed. B includes buyer brokerage.</p>':'')+
 '<div class="inputs25">'+fields.map(([key,en,hi,val,min,max])=>'<label><span>'+en+'</span><input type="number" required min="'+min+'" max="'+max+'" step="'+(['term','limit'].includes(key)?1:0.01)+'" data-key25="'+key+'" value="'+val+'"></label>').join('')+
 '</div><button type="button" class="outline">Reset inputs</button><div class="results25" aria-live="polite"></div><small>Fixed rate estimate. Add taxes and other costs yourself. Actual fees and loan approval may vary.</small>';
 const inputs=[...details.querySelectorAll('input')],out=details.querySelector('.results25');
 const money=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2});
 const row=(label,n)=>'<div><span>'+label+'</span><b>'+money(n)+'</b></div>';
 function render(){
  const v={};
  for(const el of inputs){
   const key=el.dataset.key25;
   state[key]=el.value;v[key]=el.valueAsNumber;
   el.setAttribute('aria-invalid',String(!el.validity.valid))
  }
  if(inputs.some(el=>!el.validity.valid)){out.innerHTML='<p role="alert">Check the highlighted inputs.</p>';return}
  v.cash=Math.round(v.cash*1e5);v.extra=Math.round(v.extra*1e5);
  const list=demo?[{price:Math.round(v.a*1e5),representation:'Owner'},{price:Math.round(v.b*1e5),representation:'Broker',brokerage_from:'Buyer',brokerage_bps:Math.round(v.fee*100)}]:homes;
  out.innerHTML=list.map((c,i)=>{
   const r=cost25(c,v);
   const name=String.fromCharCode(65+i)+(demo?'':' · '+esc(c.place)+', '+esc(c.city));
   return '<article><h3>'+name+' · '+money(+c.price)+'</h3>'+
    (r.fit?'<strong>Within both limits</strong>':'')+(r.fee===null?'<strong>Brokerage unknown · Minimum costs only</strong>':'')+
    (r.gap?row('Cash shortfall',r.gap):'')+(r.over?row('Over monthly limit',r.over):'')+
    row('Cash needed now',r.upfront)+(r.fee===null?'':row('Buyer fee included',r.fee))+row('Monthly instalment',r.emi)+row('Total with interest',r.total)+'</article>'
  }).join('')
 }
 for(const el of inputs)el.value=state[el.dataset.key25]??el.defaultValue;
 details.oninput=render;details.ontoggle=()=>{state.open=details.open};
 details.querySelector('button').onclick=()=>{for(const el of inputs)el.value=el.defaultValue;render()};
 host.append(details);render()
}
