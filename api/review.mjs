import {readActivities,pruneActivities} from '../lib/activity-store.mjs';
import {authenticated,clearCookie,equal,rateLimit,sameOrigin,sessionCookie} from '../lib/review-auth.mjs';
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('X-Robots-Tag','noindex, nofollow');
 res.setHeader('Content-Type','application/json; charset=utf-8');
 const url=new URL(req.url||'/api/review','http://localhost');
 if(req.method==='GET'&&url.searchParams.get('prune')==='1'){
  const secret=process.env.CRON_SECRET;
  if(!secret||!equal(req.headers.authorization||'','Bearer '+secret))return res.status(401).json({error:'unauthorized'});
  try{return res.status(200).json({removed:await pruneActivities()})}catch{return res.status(503).json({error:'storage_unavailable'})}
 }
 if(!process.env.SCOUT_LOG_ADMIN_PASSWORD)return res.status(503).json({error:'admin_not_configured'});
 if(req.method==='POST'){
  if(!sameOrigin(req))return res.status(403).json({error:'invalid_origin'});
  let body=req.body;
  if(typeof body==='string'){try{body=JSON.parse(body)}catch{body=null}}
  if(body?.action==='logout'){res.setHeader('Set-Cookie',clearCookie());return res.status(200).json({ok:true})}
  if(body?.action!=='login')return res.status(400).json({error:'invalid_action'});
  if(!rateLimit(req,'login',5,900_000))return res.status(429).json({error:'rate_limited'});
  if(typeof body.password!=='string'||body.password.length>200||!equal(body.password,process.env.SCOUT_LOG_ADMIN_PASSWORD))return res.status(401).json({error:'invalid_password'});
  res.setHeader('Set-Cookie',sessionCookie());return res.status(200).json({ok:true});
 }
 if(req.method!=='GET'){res.setHeader('Allow','GET, POST');return res.status(405).json({error:'method_not_allowed'})}
 if(!authenticated(req))return res.status(401).json({error:'unauthorized'});
 try{return res.status(200).json(await readActivities(url.searchParams.get('cursor')||''))}
 catch{return res.status(503).json({error:'storage_unavailable'})}
}
