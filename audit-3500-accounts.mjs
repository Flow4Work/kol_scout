import fs from 'node:fs';
for(const [region,file] of [['TW','./data/core-makers.json'],['JP','./data/fixup.json']]){
 const o=JSON.parse(fs.readFileSync(file,'utf8'));
 const items=o.items||[];
 console.log('\n=== '+region+' total '+items.length+' ===');
 const start=Math.max(0,Number(process.argv[2]||0));const end=Math.min(items.length,start+Number(process.argv[3]||100));
 if(region!==String(process.argv[4]||'TW'))continue;
 for(let i=start;i<end;i++){
 const x=items[i];
 const ev=(x.evidenceSummary||x.koreaEvidenceSummary||'').replaceAll('|','/');
 console.log([String(i).padStart(3,'0'),x.handle,(x.name||'').slice(0,38).replaceAll('|','/'),x.followers||'',x.reviewDecision||'',(x.categories||[]).slice(0,2).join(',').replaceAll('|','/'),ev].join(' | '));
 }
}