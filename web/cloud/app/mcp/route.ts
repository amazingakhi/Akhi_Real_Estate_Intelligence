import { env } from 'cloudflare:workers';
import {append,historyDB,cities} from '../api/markets/reports.mjs';
export const dynamic='force-dynamic';
const tools=[
 {name:'arei_market_history',description:'Read the Delhi NCR market report history',inputSchema:{type:'object',properties:{},additionalProperties:false}},
 {name:'arei_add_report',description:'Owner only. Append one verified Knight Frank half-year report. Each city needs [weighted INR per sq ft, 12 month percent change, 6 month percent change]. Existing periods are never replaced.',inputSchema:{
  type:'object',required:['period','source','rates'],additionalProperties:false,properties:{
   period:{type:'string',description:'YYYY-H1 or YYYY-H2'},source:{type:'string',description:'Official Knight Frank PDF URL'},
   rates:{type:'object',required:cities,additionalProperties:false,properties:Object.fromEntries(cities.map(c=>[c,{type:'array',items:{type:'number'},minItems:3,maxItems:3}]))}
  }}}
];
export async function POST(req:Request){
 const {method,params,id}=await req.json() as any;
 const done=(result:unknown)=>Response.json({id,jsonrpc:'2.0',result});
 if(method==='server/discover')return done({supportedVersions:['2026-07-28'],capabilities:{tools:{}}});
 if(method==='tools/list')return done({tools});
 const answer=(data:unknown,isError=false)=>done({isError,content:[{type:'text',text:JSON.stringify(data)}]});
 if(method!=='tools/call')return Response.json({id,jsonrpc:'2.0',error:{code:-32601,message:'Unsupported method'}});
 if(!env.AREI_REVIEWER||req.headers.get('oai-authenticated-user-email')?.toLowerCase()!==env.AREI_REVIEWER.toLowerCase())return answer('Owner sign-in required',true);
 try{
  if(params.name==='arei_market_history')return answer(await historyDB(env.DB));
  if(params.name==='arei_add_report')return answer(await append(env.DB,params.arguments));
  return answer('Unknown tool',true)
 }catch{return answer('Could not save. Verify report data and read back the current period.',true)}
}
