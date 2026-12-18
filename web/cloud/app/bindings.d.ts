declare namespace Cloudflare { interface Env { DB: D1Database; BUCKET: R2Bucket; AREI_REVIEWER?: string } }
declare module "*.html?raw" { const html: string; export default html; }
