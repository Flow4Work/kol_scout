const priority=[
 ['google/gemma-4-31b-it:free','Gemma 4'],
 ['nvidia/nemotron-3-super-120b-a12b:free','Nemotron 3'],
 ['nvidia/nemotron-3.5-lightning:free','Nemotron Lightning'],
 ['cohere/north-mini-code:free','North Mini']
];
let cached=null;
let expiresAt=0;
export async function getAvailableModels(){
 if(cached&&Date.now()<expiresAt)return cached;
 const fallback=[{id:'openrouter/free',name:'Auto'}];
 try{
  const response=await fetch('https://openrouter.ai/api/v1/models',{signal:AbortSignal.timeout(7000)});
  if(!response.ok)throw new Error('model_list_unavailable');
  const payload=await response.json();
  const free=new Set((Array.isArray(payload.data)?payload.data:[])
   .filter(x=>x&&Number(x.pricing?.prompt)===0&&Number(x.pricing?.completion)===0&&x.id?.endsWith(':free'))
   .map(x=>x.id));
  cached=[...fallback,...priority.filter(([id])=>free.has(id)).map(([id,name])=>({id,name}))];
  expiresAt=Date.now()+15*60*1000;
 }catch(e){
  if(cached)return cached;
  cached=fallback;
  expiresAt=Date.now()+60*1000;
 }
 return cached;
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'method_not_allowed'});}
 return res.status(200).json({models:await getAvailableModels()});
}
