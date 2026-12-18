import { env } from 'cloudflare:workers';
import { handleDesk } from './service.mjs';
export const dynamic = 'force-dynamic';
export function GET(request: Request) { return handleDesk(request, env.DB) }
export function PUT(request: Request) { return handleDesk(request, env.DB) }
