export const cities=['Delhi','Gurugram','Noida','Greater Noida','Ghaziabad','Faridabad'];
export async function historyDB(db){
 const rows=await db.prepare('SELECT period,source,rates,recorded FROM market_reports ORDER BY period DESC LIMIT 40').all();
 return rows.results.map(r=>({...r,rates:JSON.parse(r.rates)}))
}
export async function append(db,{period,source,rates}){
 if(!/^20\d\d-H[12]$/.test(period)||period<'2026-H1')throw Error('Invalid period');
 const end=Date.UTC(Number(period.slice(0,4)),Number(period.at(-1))*6,1);
 if(end>Date.now())throw Error('Incomplete half-year');
 if(!/^https:\/\/(www\.knightfrank\.co\.in|content\.knightfrank\.com|www\.knightfrank\.com)\/[a-zA-Z0-9_./%-]+\.pdf(#page=\d+)?$/i.test(source))throw Error('Official report PDF required');
 const cleaned={};
 for(const name of cities){
  const triple=rates?.[name];
  if(!Array.isArray(triple)||triple.length!==3||!triple.every(Number.isFinite)||triple[0]<500||triple[0]>500000||triple.slice(1).some(x=>Math.abs(x)>100))throw Error('Check six city rates');
  cleaned[name]=triple
 }
 const saved=await db.prepare('INSERT OR IGNORE INTO market_reports(period,source,rates) VALUES(?,?,?)').bind(period,source,JSON.stringify(cleaned)).run();
 return {added:saved.meta.changes===1,records:await historyDB(db)}
}
