import fs from 'node:fs';import path from 'node:path';
const root=process.cwd();
const vals={};for(const line of fs.readFileSync('C:/Users/동호/freelancing/.env.local','utf8').split(/\r?\n/)){const m=line.match(/^([A-Z_0-9]+)=(.*)$/);if(m)vals[m[1]]=m[2].trim().replace(/^['"]|['"]$/g,'');}
if(!vals.NEXT_PUBLIC_SUPABASE_URL||!vals.SUPABASE_SERVICE_ROLE_KEY)throw Error('Missing configured read credentials');
const file=path.join(root,'data/fixup.json');const doc=JSON.parse(fs.readFileSync(file,'utf8'));
const handles=doc.items.map(x=>x.handle);
const enriched=new Map();
const fields='normalized_handle,handle,evidence_url,evidence_text,korea_signals,korea_affinity,verification_note,bio,verification_status';
for(let i=0;i<handles.length;i+=40){
 const portion=handles.slice(i,i+40);const url=new URL('/rest/v1/creator_candidates',vals.NEXT_PUBLIC_SUPABASE_URL);
 url.searchParams.set('select',fields);
 url.searchParams.set('normalized_handle','in.('+portion.join(',')+')');
 url.searchParams.set('limit','50');
 const response=await fetch(url,{headers:{apikey:vals.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+vals.SUPABASE_SERVICE_ROLE_KEY,'Accept-Profile':'fixup'},signal:AbortSignal.timeout(24000)});
 if(!response.ok)throw Error('Read failed '+response.status+' for batch '+i);
 const rows=await response.json();if(!Array.isArray(rows))throw Error('Unexpected response for batch '+i);
 for(const x of rows)if(x.normalized_handle)enriched.set(x.normalized_handle.toLowerCase(),x);
 console.log('matched',Math.min(i+40,handles.length),'/',handles.length,'retrieved',rows.length);
}
function brief(row){
 if(!row)return{summary:'방한 근거 미확인',kind:'unverified'};
 const raw=[row.bio,row.evidence_text].filter(Boolean).join(' ').slice(0,12000);
 // Korea-themed content by itself does not establish an actual visit. Use appropriately cautious labels.
 const signal=Array.isArray(row.korea_signals)?row.korea_signals:[];
 const resident=/(?:韓国在住|ソウル在住|釜山在住|韓国暮らし|韓国生活|韓国留学|한국 거주|한국 유학|서울 거주|부산 거주)/i;
 const visit=/(?:渡韓|訪韓|韓国旅行|韓国旅|韓国ひとり旅|ひとり韓国|ソウル旅行|釜山旅行|韓国に行(?:って|きま|った)|韓国へ行(?:って|きま|った)|한국 여행|한국 방문|방한|서울 여행|부산 여행|서울 방문|부산 방문)/i;
 const clean=raw.replace(/韓国に行きたくなる[^。]*。?/g,'');
 if(resident.test(clean))return{summary:'한국 거주·체류 소개 확인',kind:'residence'};
 if(visit.test(clean)){
   if(/ソウル旅行|서울 여행/i.test(clean))return{summary:'서울 여행 콘텐츠 확인',kind:'visit'};
   if(/釜山旅行|부산 여행/i.test(clean))return{summary:'부산 여행 콘텐츠 확인',kind:'visit'};
   if(/渡韓|訪韓|방한/i.test(clean))return{summary:'방한 관련 게시물 확인',kind:'visit'};
   return{summary:'한국 여행·방문 관련 게시물 확인',kind:'visit'};
 }
 if(signal.some(s=>/한국 거주|한국 유학/.test(s)))return{summary:'한국 거주 관련 단서 확인',kind:'signal'};
 if(signal.includes('방한'))return{summary:'방한 관련 단서 확인',kind:'signal'};
 if(signal.includes('한국 여행'))return{summary:'한국 여행 관련 단서 확인',kind:'signal'};
 return{summary:'방한 근거 미확인',kind:'unverified'};
}
let matched=0,proven=0;const types={};
for(const row of doc.items){
 const source=enriched.get(String(row.handle).toLowerCase());
 if(!source){row.koreaEvidenceSummary='방한 근거 미확인';row.koreaEvidenceKind='unverified';continue;}
 matched++;
 const result=brief(source);
 row.koreaEvidenceSummary=result.summary;
 row.koreaEvidenceKind=result.kind;
 // Source URL only, never fabricate a direct Reel or post.
 row.koreaEvidenceUrl=typeof source.evidence_url==='string'&&/^https:\/\/www\.instagram\.com\//.test(source.evidence_url)?source.evidence_url:'';
 types[result.kind]=(types[result.kind]||0)+1;
 if(result.kind!=='unverified')proven++;
}
if(matched<300)throw Error('Matched fewer than 300 existing source records; aborting file update');
const backupDir=path.join(root,'data','backup-before-evidence-20261023');fs.mkdirSync(backupDir,{recursive:true});
if(!fs.existsSync(path.join(backupDir,'fixup.json')))fs.copyFileSync(file,path.join(backupDir,'fixup.json'));
fs.writeFileSync(file,JSON.stringify(doc,null,2)+'\n','utf8');
fs.copyFileSync(file,path.join(root,'public/data/fixup.json'));
console.log('ENRICHED',matched,'NON_EMPTY',proven,'KINDS',types);
console.log('FIRST_EXAMPLES',doc.items.slice(0,30).map(x=>x.handle+': '+x.koreaEvidenceSummary).join(' | '));
