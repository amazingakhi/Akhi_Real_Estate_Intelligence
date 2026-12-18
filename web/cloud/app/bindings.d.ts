declare namespace Cloudflare { interface Env { DB: D1Database } }
declare module "*.html?raw" { const html: string; export default html; }
