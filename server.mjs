import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import handleLive from './api/live.mjs';
import handleChat from './api/chat.mjs';
import handleModels from './api/models.mjs';
import handleReview from './api/review.mjs';
import handleActivity from './api/activity.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));
const allowed=new Map([
 ['/review','public/review.html'],['/review.html','public/review.html'],['/review.js','public/review.js'],['/review.css','public/review.css'],
 ['/assets/scout-standing.png','public/assets/scout-standing.png'],
 ['/','index.html'],['/index.html','index.html'],['/app.js','app.js'],['/styles.css','styles.css'],['/assets/scout-eagle.png','public/assets/scout-eagle.png'],
 ['/data/core-makers.json','data/core-makers.json'],['/data/fixup.json','data/fixup.json'],['/data/excluded-handles.json','data/excluded-handles.json']
]);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png'};
function loadLocalCredentials(){
 // Optional local credentials are never copied to the public portfolio.
 const home=process.env.USERPROFILE||process.env.HOME||'';
 const sources=[
   path.join(root,'.env.local'),
   ...(process.env.SCOUT_SOURCE_ENV_FILE?[process.env.SCOUT_SOURCE_ENV_FILE]:home?[path.join(home,'freelancing','.env.local')]:[])
 ];
 for(const envFile of sources){
   if(!fs.existsSync(envFile))continue;
   const kv={};
   for(const line of fs.readFileSync(envFile,'utf8').split(/\r?\n/)){
     const m=line.match(/^([A-Z_0-9]+)=(.*)$/);
     if(m)kv[m[1]]=m[2].trim().replace(/^['"]|['"]$/g,'');
   }
   const values={SCOUT_FIXUP_URL:kv.SCOUT_FIXUP_URL||kv.NEXT_PUBLIC_SUPABASE_URL,SCOUT_FIXUP_SERVICE_KEY:kv.SCOUT_FIXUP_SERVICE_KEY||kv.SUPABASE_SERVICE_ROLE_KEY,SCOUT_OPENROUTER_KEY:kv.SCOUT_OPENROUTER_KEY||kv.OPENROUTER_API_KEY};
   for(const name of ['SCOUT_LOG_ADMIN_PASSWORD','SCOUT_LOG_DIR','CRON_SECRET'])values[name]=kv[name];
   for(const [name,value] of Object.entries(values))if(value&&!process.env[name])process.env[name]=value;
 }
}
loadLocalCredentials();
const security="default-src 'self'; style-src 'self' https://fonts.googleapis.com https://cdn.jsdelivr.net; font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net; script-src 'self'; img-src 'self' https: data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
http.createServer(async(req,res)=>{
 try{
 const pathname=new URL(req.url||'/', 'http://localhost').pathname;
 res.setHeader('X-Content-Type-Options','nosniff');
 const apiHandlers={'/api/live':handleLive,'/api/chat':handleChat,'/api/models':handleModels,'/api/review':handleReview,'/api/activity':handleActivity};
 if(apiHandlers[pathname]){
   const facade={
     setHeader:(key,val)=>res.setHeader(key,val),
     status:(code)=>{res.statusCode=code;return facade},
     json:(obj)=>{if(!res.hasHeader('Content-Type'))res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(obj));return facade}
   };
   if(req.method==='POST'){
     let raw='';
     for await(const chunk of req){
       raw+=chunk.toString();
       if(raw.length>30_000){res.writeHead(413);res.end('Request too large');return;}
     }
     try{req.body=JSON.parse(raw)}catch{res.writeHead(400);res.end('Invalid JSON');return;}
   }
   await apiHandlers[pathname](req,facade);
   return;
 }
 const name=allowed.get(pathname);
 if(!name||req.method!=='GET'){res.writeHead(404);res.end('Not found');return;}
 const file=path.join(root,name);
 const data=await fs.promises.readFile(file);
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','Content-Security-Policy':security});
 res.end(data);
 }catch(error){if(!res.headersSent)res.writeHead(500);res.end('Internal Error');}
}).listen(Number(process.env.PORT||3500),'127.0.0.1',()=>console.log(`kol_scout: http://127.0.0.1:${Number(process.env.PORT||3500)}`));
