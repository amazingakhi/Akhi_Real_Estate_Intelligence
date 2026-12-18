import { env } from 'cloudflare:workers';
import { handleDesk } from './service.mjs';
import { membership } from '../board/access.mjs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
 const member = await membership(request,env);
 if(member.canList || member.role==='Guest')return handleDesk(request,env.DB);
 return Response.json({identity:request.headers.get('oai-authenticated-user-email')||'ChatGPT',revision:0,state:{homes:[],requests:[]},buyer:true},{headers:{'Cache-Control':'private, no-store'}});
}
export async function PUT(request: Request) {
 const member = await membership(request,env);
 if(!member.canList)return Response.json({error:'Broker approval required'},{status:403});
 return handleDesk(request,env.DB);
}
