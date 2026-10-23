import {randomUUID} from 'node:crypto';
import {mkdir,readFile,writeFile,readdir,unlink} from 'node:fs/promises';
import path from 'node:path';

const PREFIX='scout-activity/v1/';
const MAX_TIME=9_999_999_999_999;
const PAGE_SIZE=20;
const RETENTION_MS=30*86400_000;
const localDirectory=()=>process.env.SCOUT_LOG_DIR||path.resolve('.local/scout-activity');
const remote=()=>process.env.VERCEL==='1';
const compact=(value,length)=>String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,length);
export function shortText(value,length=200){
 return compact(value,4000)
  .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,'[이메일]')
  .replace(/(?:\+?82[- .]?)?0?1[016789][- .]?\d{3,4}[- .]?\d{4}/g,'[전화번호]')
  .slice(0,length);
}
export function requestRegion(req){
 // These headers are supplied by Vercel; never accept a location from request bodies.
 if(!remote())return {label:'로컬 접속',source:'local'};
 const decode=value=>{try{return compact(decodeURIComponent(String(value||'')),60)}catch{return ''}};
 const city=decode(req.headers['x-vercel-ip-city']);
 const region=decode(req.headers['x-vercel-ip-country-region']);
 const country=decode(req.headers['x-vercel-ip-country']);
 const cities={Seoul:'서울특별시',Busan:'부산광역시',Incheon:'인천광역시',Daegu:'대구광역시',Daejeon:'대전광역시',Gwangju:'광주광역시',Ulsan:'울산광역시',Sejong:'세종특별자치시'};
 return {label:city?(cities[city]||[country,region,city].filter(Boolean).join(' · ')):'지역 확인 불가',source:city?'ip-city':'unavailable'};
}
export function makeActivity(req,{request,reply='',kind='chat',status='success',model='',elapsedMs=0}){
 return {id:randomUUID(),createdAt:new Date().toISOString(),kind,status,
  request:shortText(request),reply:shortText(reply),model:compact(model,100),
  elapsedMs:Math.max(0,Math.min(120_000,Math.round(elapsedMs)||0)),region:requestRegion(req)};
}
function nameFor(event){return String(MAX_TIME-Date.parse(event.createdAt)).padStart(13,'0')+'-'+event.id+'.json'}
function isName(name){return /^\d{13}-[0-9a-f-]{36}\.json$/.test(name)}
function timeFromName(name){return MAX_TIME-Number(name.slice(0,13))}
async function blob(){
 if(!process.env.BLOB_STORE_ID&&!process.env.BLOB_READ_WRITE_TOKEN)throw Error('activity_store_not_configured');
 return import('@vercel/blob');
}
export async function appendActivity(event){
 const name=nameFor(event);
 if(remote()){
  const {put}=await blob();
  await put(PREFIX+name,JSON.stringify(event),{access:'private',addRandomSuffix:false,contentType:'application/json',abortSignal:AbortSignal.timeout(2500)});
 }else{
  await mkdir(localDirectory(),{recursive:true});
  await writeFile(path.join(localDirectory(),name),JSON.stringify(event),{flag:'wx',mode:0o600});
 }
 return event.id;
}
export async function recordActivity(req,details){
 try{await appendActivity(makeActivity(req,details));return true}
 catch{console.error('activity_write_failed');return false}
}
export async function readActivities(cursor=''){
 if(cursor.length>2000)throw Error('invalid_cursor');
 let events,nextCursor='';
 if(remote()){
  const {list,get}=await blob();
  const result=await list({prefix:PREFIX,limit:PAGE_SIZE,cursor:cursor||undefined,abortSignal:AbortSignal.timeout(6000)});
  events=await Promise.all(result.blobs.map(async item=>{
   const file=await get(item.pathname,{access:'private',abortSignal:AbortSignal.timeout(6000)});
   if(!file||file.statusCode!==200)throw Error('activity_read_failed');
   return new Response(file.stream).json();
  }));
  nextCursor=result.hasMore?result.cursor:'';
 }else{
  await mkdir(localDirectory(),{recursive:true});
  const names=(await readdir(localDirectory())).filter(isName).sort();
  const available=names.filter(name=>!cursor||name>cursor);
  const page=available.slice(0,PAGE_SIZE);
  events=await Promise.all(page.map(async name=>JSON.parse(await readFile(path.join(localDirectory(),name),'utf8'))));
  if(available.length>PAGE_SIZE)nextCursor=page.at(-1);
 }
 return {events,nextCursor,storage:remote()?'Vercel 비공개 저장소':'로컬 파일',retentionDays:30};
}
export async function pruneActivities(now=Date.now()){
 const cutoff=now-RETENTION_MS;
 let removed=0;
 if(remote()){
  const {list,del}=await blob();
  let cursor;
  do{
   const result=await list({prefix:PREFIX,limit:1000,cursor,abortSignal:AbortSignal.timeout(8000)});
   const expired=result.blobs.filter(item=>{
    const name=item.pathname.slice(PREFIX.length);return isName(name)&&timeFromName(name)<cutoff;
   });
   if(expired.length)await del(expired.map(item=>item.url),{abortSignal:AbortSignal.timeout(8000)});
   removed+=expired.length;cursor=result.hasMore?result.cursor:undefined;
  }while(cursor);
 }else{
  await mkdir(localDirectory(),{recursive:true});
  const expired=(await readdir(localDirectory())).filter(name=>isName(name)&&timeFromName(name)<cutoff);
  for(const name of expired){await unlink(path.join(localDirectory(),name));removed++}
 }
 return removed;
}
