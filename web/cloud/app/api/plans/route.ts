import { env } from 'cloudflare:workers';
import { plans } from './plans.mjs';
export const dynamic='force-dynamic';
export function GET(request:Request){return plans(request,env)}
export function POST(request:Request){return plans(request,env)}
