import fs from 'node:fs';import path from 'node:path';
const filepath='data/core-makers.json';const doc=JSON.parse(fs.readFileSync(filepath,'utf8'));
const names=[
 [/T-?shirt|T恤|短袖|棉T|棉料.*寬鬆|短T/i,'티셔츠'],
 [/童裝|童鞋|童襪|小童|兒童服/i,'아동복'],
 [/內衣|內褲|Bra|胸罩/i,'속옷'],
 [/壓力襪|機能襪|襪子|襪款/i,'양말'],
 [/鞋|球鞋|涼鞋|拖鞋/i,'신발'],
 [/外套|西裝|上衣|襯衫|服飾|穿搭|長褲|寬褲|女裝|衣服|洋裝/i,'의류'],
 [/口紅|唇釉|唇膏|唇彩|唇刷/i,'립 메이크업'],
 [/腮紅|胭脂/i,'블러셔'],
 [/粉底|底妝|彩妝|眼影|遮瑕|化妝品/i,'메이크업'],
 [/面膜|保濕|精華液|乳液|保養品|護膚|面霜|防曬|精華/i,'스킨케어'],
 [/卸妝|洗卸|潔面|洗面|洗臉/i,'클렌징'],
 [/美妝|美容|韓系品牌/i,'뷰티 제품'],
 [/香水|香氛|擴香/i,'향수·향기 제품'],
 [/洗髮|護髮|頭髮|髮膜/i,'헤어케어'],
 [/購物袋推車|購物袋|推車/i,'장바구니 카트'],
 [/行李箱|收納袋|旅行袋/i,'여행용품'],
 [/風扇|電風扇|冷風機/i,'선풍기'],
 [/優格機|優格|酸奶/i,'요거트 제품'],
 [/肯德基|KFC|蛋撻|咔啦脆雞/i,'KFC 할인 상품'],
 [/地瓜酥|薯條|餅乾|零食|伴手禮/i,'간식'],
 [/咖啡|拿鐵/i,'커피'],
 [/甜點|蛋糕|巧克力|餅乾/i,'디저트'],
 [/益生菌|酵素|保健品|維生素/i,'건강식품'],
 [/嬰兒|育兒|奶瓶|尿布/i,'육아용품'],
 [/洗衣|清潔劑|洗碗/i,'생활 세제'],
 [/耳環|項鍊|戒指|飾品/i,'액세서리'],
 [/手機殼|手機|行動電源|充電器/i,'휴대폰 액세서리'],
 [/餐具|鍋具|不沾鍋|餐盒|保溫杯/i,'주방용품'],
 [/玩具|積木|娃娃/i,'장난감'],
 [/口罩|濕紙巾|衛生紙/i,'생활용품'],
 [/寢具|枕頭|床墊/i,'침구'],
 [/住宿|飯店|民宿|旅館/i,'숙박'],
 [/韓國旅遊|韓國旅行|日本旅行|旅遊行程/i,'여행'],
];
const manual={
 chickimmiu_official:'Instagram에서 크리에이터 프로필 확인',
 'bringtolight.hs':'Quokka 여행 가방 소개 게시물 확인',
 korea_moos:'타이중·신주 오프라인 매장 안내 확인',
 penguin_healthy:'간편 육수를 활용한 요리 소개 확인',
 imhaven84:'타이중 음식점 방문 후기 확인',
 taiwan:'대만 관광청 계정 확인',
 huahua1130:'공동구매 판매 페이지 연결 확인',
 piggyteammates:'Instagram·YouTube 활동 링크 확인',
 'pokoko.welcome':'공동구매 판매 페이지 연결 확인',
 abbybigeat:'공동구매 판매 페이지 연결 확인',
 son_of_chao:'피부 미백 크림 제품 소개 확인',
 xiaoyu_8180:'생크림 롤케이크 소개 게시물 확인',
 '5.tung_':'상품 주문 마감 안내 게시물 확인',
 yvieyoyo:'Instagram 프로필에서 계정 확인',
 black54399:'매장 정기 운영 안내 게시물 확인',
 'colly.ourhome':'주방 세정제 증정 행사 안내 확인',
 drinking_mama:'아동용 백팩 신제품 소개 확인',
 ilisa_liu:'공동구매 판매 페이지 연결 확인'
};
function summarize(x){
 if(Object.hasOwn(manual,x.handle))return manual[x.handle];
 const raw=String(x.evidence||'').replace(/\\n/g,' ').replace(/\s+/g,' ').trim();
 if(!raw)return '';
 if(/^Ownerbe\s*빠른\s*수동\s*검증/i.test(raw))return '수동 검증으로 연락 후보 확인';
 if(/^Instagram (?:Reel|Reels)(?:\s|$)/i.test(raw)&&raw.length<60)return 'Instagram Reel에서 연락 근거 확인';
 if(/^Instagram (?:Post|Photo)(?:\s|$)/i.test(raw)&&raw.length<60)return 'Instagram Post에서 연락 근거 확인';
 if(/Threads, Say more/i.test(raw)&&raw.length<115)return 'Threads에서 연락 근거 확인';
 if(/^Instagram (?:public )?profile/i.test(raw)&&raw.length<95)return 'Instagram 프로필에서 계정 확인';
 if(/Instagram photos and videos/i.test(raw)&&raw.length<115)return 'Instagram 프로필에서 계정 확인';
 const buy=/團購|開團|首團|已結團|結團|收團|成團|跟團|團購時間|開團時間|團購連結/i.test(raw);
 const preOrder=/預購|正式開賣|下單|購買連結|限時優惠|訂購/i.test(raw);
 const product=names.map(([pattern,label],index)=>({hit:raw.match(pattern),label,index})).filter(x=>x.hit).sort((a,b)=>a.hit.index-b.hit.index||a.index-b.index)[0]?.label;
 if(product){
  if(buy)return product+' 공동구매 게시물 확인';
  if(preOrder)return product+' 판매·할인 게시물 확인';
  return product+' 소개 게시물에서 연락 근거 확인';
 }
 if(buy)return '공동구매 진행 게시물 확인';
 if(preOrder)return '상품 판매·할인 게시물 확인';
 if(/\bInstagram Reel\b/i.test(raw))return 'Instagram Reel에서 연락 근거 확인';
 if(/\bInstagram Post\b/i.test(raw))return 'Instagram Post에서 연락 근거 확인';
 if(/Threads/i.test(raw))return 'Threads에서 연락 근거 확인';
 if(/韓國|韓国|한국/i.test(raw))return '한국 관련 콘텐츠에서 연락 근거 확인';
 if(/合作|廣告|業配|#ad|#PR/i.test(raw))return '브랜드 협업 게시물 확인';
 if(/[一-龥]/.test(raw))return '중국어 게시물에서 활동 근거 확인';
 if(/Instagram/i.test(raw))return 'Instagram에서 연락 근거 확인';
 return '계정 활동 관련 근거 확인';
}
const kinds={};
for(const x of doc.items){x.evidenceSummary=summarize(x);const key=x.evidenceSummary||'(기존 공구기록)';kinds[key]=(kinds[key]||0)+1}
const backup='data/backup-before-evidence-20261023';fs.mkdirSync(backup,{recursive:true});
if(!fs.existsSync(path.join(backup,'core-makers.json')))fs.copyFileSync(filepath,path.join(backup,'core-makers.json'));
fs.writeFileSync(filepath,JSON.stringify(doc,null,2)+'\n','utf8');fs.copyFileSync(filepath,'public/data/core-makers.json');
console.log('rows',doc.items.length,'summarized',doc.items.filter(x=>x.evidenceSummary).length);
console.log('examples',Object.entries(kinds).sort((a,b)=>b[1]-a[1]).slice(0,25));
for(const handle of ['kyunghoon_gil','girlstyle.mag','dafshoes','bdfoodies_','min218_','laurenveur','mypink0911']){const x=doc.items.find(y=>y.handle===handle);console.log(handle,x?.evidenceSummary);}
