import {recordActivity} from '../lib/activity-store.mjs';
import {rateLimit,sameOrigin} from '../lib/review-auth.mjs';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'method_not_allowed'})}
 if(!sameOrigin(req))return res.status(403).json({error:'invalid_origin'});
 if(!rateLimit(req,'local_filter',12))return res.status(429).json({error:'rate_limited'});
 let body=req.body;
 if(typeof body==='string'){try{body=JSON.parse(body)}catch{body=null}}
 if(!body||typeof body.request!=='string'||body.request.length>1000||!['fixup','core'].includes(body.region)||!Number.isFinite(body.amount)||body.amount<1000||body.amount>1e8)return res.status(400).json({error:'invalid_event'});
 const saved=await recordActivity(req,{kind:'filter',status:'local',request:body.request,reply:(body.region==='fixup'?'일본':'대만')+' 후보 팔로워 '+body.amount+' 이상 필터',model:'local'});
 return res.status(saved?200:503).json({saved});
}
