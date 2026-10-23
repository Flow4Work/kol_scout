import fs from 'node:fs';import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const reasons={
 core:{
  '플랫폼·언론·미디어':[
   'tag','ulifestylehk','travelyam','popdaily','cavatw','plainlaw.me','commonwealth_magazine','cool_magazine_taiwan','elta_sports','juksy_mag',
   'poponote_tw','beauty321','cosmopolitan_hk','searchome_tw','poplady.mag','topbeautyhk','popular','ettodaytw','girlstyle.mag',
   'wazaiii','sorra.beauty','chinatimessocial','cw_parenting','womanqueen42','nownews','tripmoment','mixfitmag_snap',
   'cnanews_tw','aiposthub','ettodaytravel','teeprkpop','mirror_media','the_femin','bios_monthly','hkepc','hanypick_seoul',
   'kismetw.mag','sofi.life_official','4foodie','incrediville_tw','museacg'
  ],
  '브랜드·쇼핑몰·소매점':[
   'eslite_global','pchome24h','mascool_studio','uniqlo_hk_macau','maylaclassic','poyabeauty','pxmart','fwee_makeup','dafshoes',
   'gracegifttw','ilovepinkoi','plainme_life','minimatterstw','feliz_selectshop','costco.taiwan','fashionforyes_','momoclothinglab',
   'rhinoshieldtw','j3collections','wwww_korea','bringtolight.hs','dora.selectshop','asper_shoes','store_marais','aoucosmetics',
   'the_uninhabited_island','coupangtaiwan','limelight988','hopi_market','dwilapparels','usa_kerker','sweesatw',
   'little_wonders_tw','c99.studio','buttonshop_1215','harper_officialtw','wear2morrow_tw','carinalee1105','tasteful_tw',
   'girl__secrets8888','relove_care','hola.taiwan','immemetaiwan','bonjour.shoes','ashchic','dreambox.2022',
   'sheeper__official','miustar_official','aoi.tokyo','ur_living_','modori_tw','flommarket','crossal1_official',
   'youzistore','puzzlestore_18','vecsgardenia_official','mamayotw','scheming_gg'
  ],
  '기관·관광지·이벤트·공식 단체':[
   'taipeitravel','taiwan','taoyuantravel','kaohsiung_city','taiwanbeerleopards','illustration_taipei',
   'goldenhorsefilmfestival','taiwanmusicfest','funtime.travel','trip.com_tw','colatour_tw'
  ],
  '명백한 비대상 유명인·플랫폼':[
   'meta.ai','tsai_ingwen','leandroruschel','ellalangleymusic','shopping','herculezg'
  ]
 },
 fixup:{
  '명백한 비대상 글로벌 유명인':[
   'kimkardashian','champagnepapi','billieeilish','dualipa','theweeknd','momo','shoheiohtani','gwynethpaltrow',
   'simonsquibb','reinyourheart','mosseri','tanaka_tatsuya','jooshica','jihoon','steph_shep','naoyainoue_410',
   'kikuo_sound','edwardzo','sean_wotherspoon'
  ],
  '언론·매체·플랫폼·정보 채널':[
   'lipsjp','bitekicom','vocemagazine','mery.jp','popdaily','girlstyle.tw','like.japan',
   'as1.entertainment','creatrip.tw','orangenewshk','magazine_hangururi','ray.magazine','artart.jp','creatrip.jp',
   'nikkei','sucle_cosme','talkacemedia','konestagrammer','gourmet_tiktok','powderroom_jp','nippon_walker',
   'junction__magazine','bibinews_beauty','kto.kantabi','dailyfashion_news_jp','creatrip.hk',
   'kyodonews','follow','kbeautybestsellers','octobee_film'
  ],
  '브랜드·화장품·기업·매장':[
   'stylekorean_global','canmaketokyo','shiseido_onlinestore','cosmetic_jolse','disneyplustw','kiehlsjp',
   'milbon.japan','rakuten_korea_cosme','ichiran_jp','wowpass_jp','klookjp','oceantokyonet',
   'thebodyshopjp','skin1004_japan','environ_jp','koreanair.jp','beautyworldjapanofficial',
   'zozocosme','gelato_pique_cafe','oraclejp','shiseido_parlour','asclojapan','chunshuitang.jp',
   'ebetsu_tsutayabooks','skinfood_japan','manara_japan','yokohama_museum_of_art','iki_espresso',
   'yatahk','tabikobo','panasonic_beauty_omotesando','korea_plaza_ktohk','sakura_machi_kumamoto',
   'trip_travelkorea','lienjang.japan','doctormijapan','caffe.verdi','heum_spa','remake_official',
   'unove.jp','shinagawa.biyou','naturie_imju','alblanc_jp','recruit___official','clearturn_jp',
   'kvillagetokyo','beautyplay_jp','kisocare','hankyubeauty','wonjin_japan','hatou_coffee_shibuya',
   'beauty_studio.s___','pureal_official','cafedecrie','visitseoul_official_jp','sakanouecafe',
   'terrace_roppongi','fumikonail'
  ]
 }
};
const all={},audit={date:'2026-10-23',scope:'localhost:3500 only',method:'exact handle allowlisted removal of obvious irrelevant accounts',removed:{core:[],fixup:[]}};
const expectedUnknown=[];
for(const region of ['core','fixup']){
 const source=path.join(root,'data',region==='core'?'core-makers.json':'fixup.json');
 all[region]={file:source,doc:JSON.parse(fs.readFileSync(source,'utf8'))};
 const known=new Set(all[region].doc.items.map(x=>String(x.handle).toLowerCase()));
 const used=new Map();
 for(const [reason,handles] of Object.entries(reasons[region])){
  for(const raw of handles){
   const h=raw.toLowerCase();
   if(h.includes('?'))continue;
   if(used.has(h))throw Error('Duplicate in '+region+': '+h);
   used.set(h,reason);
   if(!known.has(h))expectedUnknown.push(region+':'+h);
  }
 }
 const removed=all[region].doc.items.filter(x=>used.has(String(x.handle).toLowerCase()));
 const retained=all[region].doc.items.filter(x=>!used.has(String(x.handle).toLowerCase()));
 if(!removed.some(x=>x.handle===(region==='core'?'meta.ai':'kimkardashian')))throw Error('Expected sample handle missing for '+region);
 if(removed.length>180)throw Error('Overbroad removals: '+region+' '+removed.length);
 all[region].removed=removed;all[region].kept=retained;
 audit.removed[region]=removed.map(x=>({handle:x.handle,name:x.name,followers:x.followers,reason:used.get(x.handle.toLowerCase())}));
 console.log(region,'original',all[region].doc.items.length,'removed',removed.length,'retained',retained.length);
 for(const [reason,handles] of Object.entries(reasons[region]))console.log(' ',reason+':',removed.filter(x=>used.get(x.handle.toLowerCase())===reason).length);
}
console.log('unknown rule handles',expectedUnknown);
if(process.argv.includes('--check'))process.exit(0);
const backup=path.join(root,'data','backup-before-prune-20261023');
fs.mkdirSync(backup,{recursive:true});
for(const region of ['core','fixup']){const {file}=all[region];const dest=path.join(backup,path.basename(file));if(!fs.existsSync(dest))fs.copyFileSync(file,dest);}
for(const region of ['core','fixup']){
 const item=all[region],data={...item.doc,items:item.kept,displayCount:item.kept.length};
 fs.writeFileSync(item.file,JSON.stringify(data,null,2)+'\n');
 fs.copyFileSync(item.file,path.join(root,'public','data',path.basename(item.file)));
}
fs.writeFileSync(path.join(root,'data','excluded-handles.json'),JSON.stringify({core:audit.removed.core.map(x=>x.handle),fixup:audit.removed.fixup.map(x=>x.handle)},null,2)+'\n');
fs.copyFileSync(path.join(root,'data','excluded-handles.json'),path.join(root,'public','data','excluded-handles.json'));
fs.writeFileSync(path.join(backup,'removal-audit.json'),JSON.stringify(audit,null,2)+'\n');
console.log('DONE: original JSONs backed up and local/public data synchronized. Audit: '+path.join(backup,'removal-audit.json'));
