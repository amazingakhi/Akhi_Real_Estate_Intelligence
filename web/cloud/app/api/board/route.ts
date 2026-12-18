import { env } from 'cloudflare:workers';
import { board } from './board.mjs';
export const dynamic = 'force-dynamic';
export function GET(req: Request) { return board(req, env) }
export function POST(req: Request) { return board(req, env) }
