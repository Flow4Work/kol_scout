import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {appendActivity,makeActivity,readActivities,pruneActivities,shortText,requestRegion} from '../lib/activity-store.mjs';
import {authenticated,sessionCookie,sameOrigin} from '../lib/review-auth.mjs';
import review from '../api/review.mjs';
import activity from '../api/activity.mjs';
import chat from '../api/chat.mjs';
function response(){return {headers:{},code:200,body:null,setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(v){this.body=v;return this}}}
const req=(body,extra={})=>({method:'POST',url:'/api/review',headers:{host:'localhost:3500',origin:'http://localhost:3500'},socket:{remoteAddress:'test'},body,...extra});
test('private activity recording and administration',async t=>{
 const savedEnv={...process.env},savedFetch=globalThis.fetch;
 const folder=await mkdtemp(path.join(tmpdir(),'scout-log-test-'));
 delete process.env.VERCEL;process.env.SCOUT_LOG_DIR=folder;process.env.SCOUT_LOG_ADMIN_PASSWORD='test-only-long-random-password';
 t.after(async()=>{globalThis.fetch=savedFetch;for(const name of Object.keys(process.env))if(!(name in savedEnv))delete process.env[name];Object.assign(process.env,savedEnv);await rm(folder,{recursive:true,force:true})});
 await t.test('minimal records redact contact data and use trusted city headers only',()=>{
  assert.equal(shortText('hello me@example.com 010-1234-5678'),'hello [이메일] [전화번호]');
  assert.equal(shortText('a'.repeat(400)).length,200);
  assert.deepEqual(requestRegion(req({city:'서울 강남구'})),{label:'로컬 접속',source:'local'});
  process.env.VERCEL='1';
  const event=makeActivity({headers:{'x-vercel-ip-city':'Seoul','x-vercel-ip-country':'KR','x-forwarded-for':'203.0.113.1'}},{request:'test'});
  assert.equal(event.region.label,'서울특별시');assert.equal(JSON.stringify(event).includes('203.0.113.1'),false);
  delete process.env.VERCEL;
 });
 await t.test('concurrent file writes survive rereading, with newest-first pagination',async()=>{
  const events=Array.from({length:25},(_,i)=>({...makeActivity(req(),{request:'request '+i}),createdAt:new Date(Date.now()+i).toISOString()}));
  await Promise.all(events.map(appendActivity));
  const first=await readActivities();assert.equal(first.events.length,20);assert.equal(first.events[0].request,'request 24');
  const second=await readActivities(first.nextCursor);assert.equal(second.events.length,5);assert.equal(second.nextCursor,'');
  assert.equal(new Set([...first.events,...second.events].map(x=>x.id)).size,25);
 });
 await t.test('expired records are removed without touching unrelated files',async()=>{
  await appendActivity({...makeActivity(req(),{request:'old'}),createdAt:new Date(Date.now()-31*86400_000).toISOString()});
  await writeFile(path.join(folder,'keep.txt'),'keep');assert.equal(await pruneActivities(),1);assert.ok((await readdir(folder)).includes('keep.txt'));
 });
 await t.test('admin requests deny anonymous, wrong-password, cross-origin and tampered sessions',async()=>{
  let res=response();await review(req(null,{method:'GET'}),res);assert.equal(res.code,401);
  res=response();await review(req({action:'login',password:'wrong'}),res);assert.equal(res.code,401);
  res=response();await review(req({action:'login',password:process.env.SCOUT_LOG_ADMIN_PASSWORD},{headers:{host:'localhost:3500',origin:'https://evil.example'}}),res);assert.equal(res.code,403);
  res=response();await review(req({action:'login',password:process.env.SCOUT_LOG_ADMIN_PASSWORD}),res);assert.equal(res.code,200);assert.match(res.headers['Set-Cookie'],/HttpOnly; SameSite=Strict/);
  const cookie=res.headers['Set-Cookie'].split(';')[0];assert.equal(authenticated(req(null,{headers:{cookie}})),true);
  assert.equal(authenticated(req(null,{headers:{cookie:cookie+'x'}})),false);
  res=response();await review(req(null,{method:'GET',headers:{cookie}}),res);assert.equal(res.code,200);assert.equal(res.body.events.length,20);
  assert.equal(sameOrigin(req(null,{headers:{host:'a.test',origin:'https://b.test'}})),false);
  const password=process.env.SCOUT_LOG_ADMIN_PASSWORD;delete process.env.SCOUT_LOG_ADMIN_PASSWORD;assert.equal(authenticated(req(null,{headers:{cookie}})),false);process.env.SCOUT_LOG_ADMIN_PASSWORD=password;
 });
 await t.test('local filter logging validates inputs and cannot claim a chat reply',async()=>{
  let res=response();await activity(req({request:'일본 20K 이상 찾아줘',region:'fixup',amount:20000,status:'success',reply:'forged'}),res);assert.equal(res.code,200);
  const logged=(await readActivities()).events.find(item=>item.request==='일본 20K 이상 찾아줘');assert.equal(logged.kind,'filter');assert.equal(logged.status,'local');assert.notEqual(logged.reply,'forged');
  res=response();await activity(req({request:'bad',region:'unknown',amount:20}),res);assert.equal(res.code,400);
 });
 await t.test('chat replies and failures are recorded without calling a live model',async()=>{
  process.env.SCOUT_OPENROUTER_KEY='test-key';let calls=0;
  globalThis.fetch=async url=>{calls++;if(String(url).endsWith('/models'))return {ok:true,json:async()=>({data:[]})};assert.equal(String(url),'https://openrouter.ai/api/v1/chat/completions');return {ok:true,json:async()=>({choices:[{message:{content:'mock answer'}}]})}};
  let res=response();await chat(req({messages:[{role:'user',content:'mock-only hello'}],model:'openrouter/free'}),res);
  assert.equal(res.code,200);assert.equal(res.body.reply,'mock answer');assert.equal(res.headers['X-Scout-Activity'],'saved');assert.equal(calls,2);
  assert.ok((await readActivities()).events.some(x=>x.request==='mock-only hello'&&x.reply==='mock answer'));
  globalThis.fetch=async()=>{throw Error('mock failure')};res=response();await chat(req({messages:[{role:'user',content:'mock-only failure'}]}),res);assert.equal(res.code,502);assert.equal(res.headers['X-Scout-Activity'],'saved');
  const badFile=path.join(folder,'file-not-directory');await writeFile(badFile,'x');process.env.SCOUT_LOG_DIR=badFile;
  globalThis.fetch=async()=>({ok:true,json:async()=>({choices:[{message:{content:'answer preserved'}}]})});
  res=response();await chat(req({messages:[{role:'user',content:'unavailable logging'}]}),res);assert.equal(res.code,200);assert.equal(res.body.reply,'answer preserved');assert.equal(res.headers['X-Scout-Activity'],'unavailable');
  process.env.SCOUT_LOG_DIR=folder;
 });
 await t.test('cron prune requires a separate secret',async()=>{
  process.env.CRON_SECRET='test-cron';let res=response();await review(req(null,{method:'GET',url:'/api/review?prune=1'}),res);assert.equal(res.code,401);
  res=response();await review(req(null,{method:'GET',url:'/api/review?prune=1',headers:{authorization:'Bearer test-cron'}}),res);assert.equal(res.code,200);
 });
});
