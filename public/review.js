const $=selector=>document.querySelector(selector);
let entries=[],cursor='',busy=false;
const time=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
const dateParts=value=>{const p=Object.fromEntries(time.formatToParts(new Date(value)).map(x=>[x.type,x.value]));return {date:p.year+'.'+p.month+'.'+p.day,hour:p.hour+':'+p.minute+':'+p.second}};
const messages={invalid_password:'비밀번호가 맞지 않습니다.',rate_limited:'시도가 많습니다. 잠시 후 다시 시도해 주세요.',admin_not_configured:'서버에 관리자 비밀번호를 설정해야 합니다.',storage_unavailable:'내역 저장소에 연결하지 못했습니다. 잠시 후 새로고침해 주세요.'};
function notice(text=''){$('#message').textContent=text;$('#message').hidden=!text}
function locked(){entries=[];cursor='';$('#records').replaceChildren();$('#records-panel').hidden=true;$('#login-panel').hidden=false;$('#password').value=''}
function loading(value){busy=value;for(const id of ['login','refresh','more','logout'])$('#'+id).disabled=value}
function textCell(value,className=''){const td=document.createElement('td');td.className=className;td.textContent=value||'—';return td}
function render(){
 const query=$('#search').value.trim().toLowerCase();
 const filtered=entries.filter(item=>[item.request,item.reply,item.region?.label,item.status,item.model].join(' ').toLowerCase().includes(query));
 const rows=filtered.map(item=>{
  const tr=document.createElement('tr'),when=dateParts(item.createdAt),dateCell=document.createElement('td'),clock=document.createElement('time'),hour=document.createElement('span');
  clock.dateTime=item.createdAt;clock.textContent=when.date;hour.textContent=when.hour;clock.append(hour);dateCell.append(clock);
  const region=textCell(item.region?.label),note=document.createElement('small');note.textContent=item.region?.source==='ip-city'?'IP 기반 도시':item.region?.source==='local'?'로컬 개발 환경':'위치 정보 없음';region.append(note);
  const status=document.createElement('td'),badge=document.createElement('span');badge.className='badge'+(item.status==='local'?' local':item.status==='success'?'':' error');badge.textContent=item.status==='success'?'답변 완료':item.status==='local'?'후보 필터':'처리 오류';
  const model=document.createElement('small');model.textContent=item.status==='local'?'추가 AI 호출 없음':(item.model||'Auto')+' · '+(item.elapsedMs/1000).toFixed(1)+'초';status.append(badge,model);
  tr.append(dateCell,region,textCell(item.request,'request'),textCell(item.reply),status);return tr;
 });
 $('#records').replaceChildren(...rows);$('#empty').hidden=rows.length>0;$('#empty').textContent=query?'검색 조건에 맞는 기록이 없습니다.':'아직 기록된 이용 내역이 없습니다.';
 $('#loaded-count').replaceChildren(document.createTextNode(String(entries.length)),Object.assign(document.createElement('span'),{textContent:'건'}));
 $('#result-count').textContent='표시 '+filtered.length+'건 · 불러온 기록 '+entries.length+'건';$('#more').hidden=!cursor;$('#export').disabled=entries.length===0;
}
async function load(append=false){
 if(busy)return;loading(true);notice();
 try{
  const response=await fetch('/api/review'+(append&&cursor?'?cursor='+encodeURIComponent(cursor):''),{cache:'no-store'});
  const data=await response.json();
  if(response.status===401){locked();return}
  if(!response.ok)throw Error(messages[data.error]||'내역을 불러오지 못했습니다.');
  $('#login-panel').hidden=true;$('#records-panel').hidden=false;
  const merged=append?[...entries,...data.events]:data.events;entries=[...new Map(merged.map(item=>[item.id,item])).values()];cursor=data.nextCursor||'';$('#storage').textContent=data.storage;render();
 }catch(error){notice(error.message)}finally{loading(false)}
}
$('#login-form').addEventListener('submit',async event=>{
 event.preventDefault();if(busy)return;loading(true);notice();
 try{
  const response=await fetch('/api/review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'login',password:$('#password').value})});
  $('#password').value='';const data=await response.json();
  if(!response.ok)throw Error(messages[data.error]||'로그인하지 못했습니다.');
  loading(false);await load();
 }catch(error){notice(error.message)}finally{loading(false)}
});
$('#logout').addEventListener('click',async()=>{
 if(busy)return;loading(true);
 try{const response=await fetch('/api/review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})});if(!response.ok)throw Error('로그아웃하지 못했습니다.');locked();notice()}
 catch(error){notice(error.message)}finally{loading(false)}
});
$('#refresh').addEventListener('click',()=>load());$('#more').addEventListener('click',()=>load(true));$('#search').addEventListener('input',render);
function csvCell(value){let text=String(value??'');if(/^\s*[=+@-]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"'}
$('#export').addEventListener('click',()=>{
 const rows=[['일시 (한국 시간)','대략 지역','유형','요청 (최대 200자)','응답·결과 (최대 200자)','상태','모델','처리시간(ms)'],...entries.map(item=>{const when=dateParts(item.createdAt);return [when.date+' '+when.hour,item.region?.label,item.kind,item.request,item.reply,item.status,item.model,item.elapsedMs]})];
 const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const link=document.createElement('a');link.href=url;link.download='scout-activity-'+dateParts(new Date().toISOString()).date+'.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
});
load();
