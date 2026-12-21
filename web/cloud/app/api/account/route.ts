import { env } from 'cloudflare:workers';
import { account } from './account.mjs';
export const dynamic='force-dynamic';
export function GET(request:Request){return account(request,env)}
export function POST(request:Request){return account(request,env)}
