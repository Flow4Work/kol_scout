import {createHash,createHmac,timingSafeEqual,randomBytes} from 'node:crypto';
const attempts=new Map();
const COOKIE='scout_review';
const MAX_AGE=8*3600;
const digest=value=>createHash('sha256').update(String(value)).digest();
export const equal=(a,b)=>timingSafeEqual(digest(a),digest(b));
export function sameOrigin(req){
 if(req.headers['sec-fetch-site']==='cross-site')return false;
 if(!req.headers.origin)return true;
 try{return new URL(req.headers.origin).host===req.headers.host}catch{return false}
}
export function rateLimit(req,scope,limit=12,windowMs=600_000){
 const ip=String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0];
 const key=scope+digest(ip).toString('hex'),now=Date.now();
 const recent=(attempts.get(key)||[]).filter(time=>now-time<windowMs);
 if(recent.length>=limit)return false;
 if(attempts.size>5000)attempts.clear();
 recent.push(now);attempts.set(key,recent);return true;
}
function sign(value){return createHmac('sha256',process.env.SCOUT_LOG_ADMIN_PASSWORD||'').update('scout-review-v1:'+value).digest('base64url')}
export function sessionCookie(){
 const value=Buffer.from(JSON.stringify({expires:Date.now()+MAX_AGE*1000,nonce:randomBytes(16).toString('hex')})).toString('base64url');
 return cookie(value+'.'+sign(value),MAX_AGE);
}
function cookie(value,maxAge){return COOKIE+'='+value+'; HttpOnly; SameSite=Strict; Path=/api/review; Max-Age='+maxAge+(process.env.VERCEL==='1'?'; Secure':'')}
export const clearCookie=()=>cookie('',0);
export function authenticated(req){
 if(!process.env.SCOUT_LOG_ADMIN_PASSWORD)return false;
 const raw=String(req.headers.cookie||'').split(';').map(part=>part.trim()).find(part=>part.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';
 const [value,signature]=raw.split('.');
 if(!value||!signature||!equal(signature,sign(value)))return false;
 try{return JSON.parse(Buffer.from(value,'base64url').toString()).expires>Date.now()}catch{return false}
}
