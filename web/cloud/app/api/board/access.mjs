export async function membership(req,env){
 const actor=req.headers.get('oai-authenticated-user-id');
 if(!actor)return {role:'Guest',canList:false};
 if(env.AREI_REVIEWER&&req.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.AREI_REVIEWER.toLowerCase())
  return {role:'Admin',canList:true};
 const result=await env.DB.prepare('SELECT status FROM broker_applications WHERE actor=?').bind(actor).first();
 return {role:result?.status||'Buyer',canList:result?.status==='Broker'};
}
