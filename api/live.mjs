const BASELINE='2026-10-22T15:00:00.000Z'; // 2026-10-23 00:00 KST
const MAX_ITEMS=20;
const allowedOrigin='https://influencer-scout-ten.vercel.app';
export default async function handler(req,res){
 res.setHeader('Content-Type','application/json; charset=utf-8');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'method_not_allowed'});}
 const url=process.env.SCOUT_FIXUP_URL;
 const key=process.env.SCOUT_FIXUP_SERVICE_KEY;
 if(!url||!key)return res.status(503).json({available:false,reason:'feed_not_configured',items:[]});
 try{
   const endpoint=new URL('/rest/v1/creator_candidates',url);
   endpoint.searchParams.set('select','normalized_handle,handle,profile_url,category,followers,reel_average,verification_status,discovery_status,created_at');
   endpoint.searchParams.set('created_at','gt.'+BASELINE);
   endpoint.searchParams.set('order','created_at.desc');
   endpoint.searchParams.set('limit',String(MAX_ITEMS));
   const upstream=await fetch(endpoint,{
     headers:{'apikey':key,'Authorization':'Bearer '+key,'Accept':'application/json','Accept-Profile':'fixup','Prefer':'count=exact'},
     signal:AbortSignal.timeout(7000)
   });
   if(!upstream.ok)throw new Error('upstream_status_'+upstream.status);
   const rows=await upstream.json();
   if(!Array.isArray(rows))throw new Error('unexpected_payload');
   const items=rows.filter(r=>/^[a-zA-Z0-9._]{2,30}$/.test(String(r.normalized_handle||r.handle||'')))
     .map(r=>({
       handle:String(r.normalized_handle||r.handle).toLowerCase(),
       name:String(r.handle||r.normalized_handle||'').slice(0,80),
       profileUrl:'https://www.instagram.com/'+encodeURIComponent(String(r.normalized_handle||r.handle))+'/',
       followers:Number.isFinite(Number(r.followers))?Number(r.followers):null,
       reels:Number.isFinite(Number(r.reel_average))&&r.reel_average!==null?Number(r.reel_average):null,
       categories:typeof r.category==='string'?[r.category]:[],
       createdAt:r.created_at||null,
       reviewDecision:'UNKNOWN',
       origin:'live',
     }));
   const range=upstream.headers.get('content-range')||'';
   const match=range.match(/\/(\d+)$/);
   const count=match?Number(match[1]):items.length;
   res.setHeader('Cache-Control','public, s-maxage=40, stale-while-revalidate=50');
   return res.status(200).json({available:true,source:'japan',count,items,checkedAt:new Date().toISOString()});
 }catch(err){
   return res.status(502).json({available:false,reason:'source_temporarily_unavailable',items:[]});
 }
}
