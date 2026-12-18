import { env } from 'cloudflare:workers';
import {historyDB} from './reports.mjs';
export const dynamic='force-dynamic';
export async function GET(){
 return Response.json(await historyDB(env.DB),{headers:{'Cache-Control':'no-store'}});
}
