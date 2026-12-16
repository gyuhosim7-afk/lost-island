'use strict';
/* LOST ISLAND 관리자 콘솔. 서버 주소는 ?server= 로 바꿀 수 있다 (게임과 같음). */
const DEFAULT_API='https://lost-island-server.arcanetower.workers.dev';
const API=(new URLSearchParams(location.search).get('server')||DEFAULT_API).replace(/\/$/,'');
const TOKEN_KEY='li_admin_token:'+API;
const $=id=>document.getElementById(id);
let token=sessionStorage.getItem(TOKEN_KEY)||'',setup=false;
let ITEMS=[],ITEM={},cur=null,curSlot='';

function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const fmtTime=t=>t?new Date(t).toLocaleString('ko-KR'):'—';
const fmtSize=b=>b>=1048576?(b/1048576).toFixed(2)+'MB':Math.ceil(b/1024)+'KB';
async function call(path,opts={}){
 const headers={'Content-Type':'application/json',...(opts.headers||{})};if(token)headers.Authorization='Bearer '+token;
 let r;try{r=await fetch(API+path,{...opts,headers});}catch{throw Error('서버에 연결할 수 없다.');}
 let d={};try{d=await r.json();}catch{}
 if(r.status===401&&path!=='/api/admin/login'){token='';sessionStorage.removeItem(TOKEN_KEY);showAuth();}
 if(!r.ok)throw Error(d.error||'요청 실패 ('+r.status+')');return d;}
const post=(path,body)=>call(path,{method:'POST',body:JSON.stringify(body||{})});
const q=o=>Object.entries(o).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
function fail(e){alert(e.message||String(e));}

/* ----- 로그인 ----- */
function showAuth(){$('auth').classList.remove('hidden');$('dashboard').classList.add('hidden');}
function showDash(){$('auth').classList.add('hidden');$('dashboard').classList.remove('hidden');loadAll();loadItems();}
if(API!==DEFAULT_API)$('serverName').textContent='SERVER '+API.replace(/^https?:\/\//,'');
$('setupMode').onclick=()=>{setup=!setup;$('authTitle').textContent=setup?'마스터 관리자 등록':'관리자 로그인';
 $('authDesc').textContent=setup?'초기 설정 키와 새 마스터 비밀번호를 넣는다. 비밀번호는 12자 이상이다.':'게임 계정과 따로 쓰는 마스터 비밀번호를 넣는다.';
 $('setupKeyWrap').classList.toggle('hidden',!setup);$('adminPass').autocomplete=setup?'new-password':'current-password';
 $('authSubmit').textContent=setup?'관리자 만들기':'관리자 로그인';$('setupMode').textContent=setup?'로그인으로 돌아가기':'최초 관리자 등록';$('adminPass').minLength=setup?12:1;};
$('authForm').onsubmit=async e=>{e.preventDefault();$('authError').textContent='';
 try{const pass=$('adminPass').value;
  if(setup){await post('/api/admin/setup',{setupKey:$('setupKey').value,pass});$('setupMode').click();$('authError').textContent='관리자를 만들었다. 이제 로그인한다.';return;}
  const d=await post('/api/admin/login',{pass});token=d.token;sessionStorage.setItem(TOKEN_KEY,token);$('adminPass').value='';showDash();}
 catch(err){$('authError').textContent=err.message;}};
$('logout').onclick=async()=>{try{await post('/api/admin/logout');}catch{}token='';sessionStorage.removeItem(TOKEN_KEY);showAuth();};

/* ----- 대시보드 ----- */
let USERS=[];
async function loadAll(){try{
 const [o,u,l,a]=await Promise.all([call('/api/admin/overview'),call('/api/admin/users'),call('/api/admin/logs'),call('/api/admin/announcement')]);
 $('statUsers').textContent=o.users;$('statSaves').textContent=o.saves;$('statBans').textContent=o.bans;$('announcement').value=a.announcement.message||'';
 USERS=u.users;drawUsers();drawLogs(l.logs);loadRooms();}catch(e){if(token)fail(e);}}
function drawUsers(){const f=$('userFilter').value.trim().toLowerCase();const list=USERS.filter(x=>!f||x.name.toLowerCase().includes(f));
 $('users').innerHTML=list.map(x=>'<tr><td><b>'+esc(x.name)+'</b></td><td>'+esc(new Date(x.at).toLocaleDateString('ko-KR'))+'</td><td>'+esc(x.lastSave?fmtTime(x.lastSave):'—')+'</td><td class="numc">'+(x.saves|0)+'</td><td>'
  +(x.banned?'<span class="pill bad">제한</span>':'<span class="pill good">정상</span>')+(x.rooms?' <span class="pill info">접속 '+esc(x.rooms)+'</span>':'')+'</td><td><button class="mini" data-open="'+esc(x.name)+'">열기</button></td></tr>').join('')
  ||'<tr><td colspan="6">계정이 없다.</td></tr>';}
$('userFilter').oninput=drawUsers;
$('users').onclick=e=>{const b=e.target.closest('button[data-open]');if(b)openPlayer(b.dataset.open);};
function drawLogs(logs){$('logs').innerHTML=logs.map(x=>'<div class="log"><b>'+esc(x.action)+'</b><span>'+esc(x.target)+'</span><small>'+esc(x.detail)+' · '+esc(fmtTime(x.at))+'</small></div>').join('')||'<p class="hint">기록이 없다.</p>';}
async function reloadLogs(){try{drawLogs((await call('/api/admin/logs')).logs);}catch{}}
$('refresh').onclick=loadAll;
$('saveAnnouncement').onclick=async()=>{try{await post('/api/admin/announcement',{message:$('announcement').value});alert('공지를 저장했다.');loadAll();}catch(e){fail(e);}};

/* ----- 방 ----- */
async function loadRooms(){try{const d=await call('/api/admin/rooms');$('statRooms').textContent=d.rooms.length;
 $('rooms').innerHTML=d.rooms.map(r=>'<div class="room"><div><b>'+esc(r.code)+'</b> <small>방장 '+esc(r.owner)+' · '+esc(fmtTime(r.created))+'</small><div class="who">'
  +r.players.map(n=>'<button class="chip" data-open="'+esc(n)+'">'+esc(n)+'</button>').join('')+'</div></div><div class="row"><button class="mini secondary" data-msg="'+esc(r.code)+'">메시지</button><button class="mini danger" data-close="'+esc(r.code)+'">닫기</button></div></div>').join('')
  ||'<p class="hint">열린 방이 없다.</p>';}catch(e){$('rooms').innerHTML='<p class="error">'+esc(e.message)+'</p>';}}
$('roomsRefresh').onclick=loadRooms;
$('rooms').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.open)return openPlayer(b.dataset.open);
 if(b.dataset.msg){const s=prompt('방 '+b.dataset.msg+'에 보낼 메시지다.');if(!s)return;try{const r=await post('/api/admin/broadcast',{code:b.dataset.msg,message:s});alert(r.sent+'명에게 보냈다.');reloadLogs();}catch(err){fail(err);}}
 if(b.dataset.close){if(!confirm('방 '+b.dataset.close+'을 닫는다. 접속자는 모두 나가고 다시 들어올 수 없다.'))return;try{const r=await post('/api/admin/room/close',{code:b.dataset.close});alert(r.kicked+'명을 내보냈다.');loadRooms();reloadLogs();}catch(err){fail(err);}}};
$('bcAllSend').onclick=async()=>{const s=$('bcAll').value.trim();if(!s)return;if(!confirm('접속한 모든 플레이어에게 보낸다.'))return;try{const r=await post('/api/admin/broadcast',{code:'*',message:s});$('bcAll').value='';alert(r.sent+'명에게 보냈다.');reloadLogs();}catch(e){fail(e);}};

/* ----- 카탈로그 (아이템 · 생물 · 건물 · 연구 · 제작법 · 퀘스트 · 도감) ----- */
let CAT=null,CRE={},BLDC={},TECHC={},QC={},DEXC={};
async function loadItems(){if(CAT)return;try{CAT=await (await fetch('./catalog.json?t='+Date.now())).json();}catch{try{CAT=await call('/api/admin/catalog');}catch{$('itemList').innerHTML='<p class="error">catalog.json을 읽지 못했다.</p>';return;}}
 ITEMS=CAT.items;ITEM=Object.fromEntries(ITEMS.map(i=>[i.id,i]));CRE=Object.fromEntries(CAT.cre.map(c=>[c.id,c]));BLDC=Object.fromEntries(CAT.blds.map(b=>[b.id,b]));
 TECHC=Object.fromEntries(CAT.techs.map(t=>[t.id,t]));QC=Object.fromEntries(CAT.quests.map(x=>[x.id,x]));DEXC=Object.fromEntries(CAT.dex.map(x=>[x.id,x]));
 const jobs='<option value="auto">자동</option>'+Object.entries(CAT.jobs).map(([k,n])=>'<option value="'+esc(k)+'">'+esc(n)+'</option>').join('');
 $('petGiveForm').job.innerHTML=jobs;$('weatherForm').k.innerHTML=Object.entries(CAT.weathers).map(([k,n])=>'<option value="'+esc(k)+'">'+esc(n)+'</option>').join('');
 for(const p of PICKERS)p.draw();}
const RAR=['일반','고급','희귀','영웅','전설','신화','고대'];
/* 찾아 고르는 목록: 입력칸 + 버튼 목록 */
const PICKERS=[];
function picker(inputId,listId,src,onPick,opt={}){const P={sel:'',draw(){if(!CAT)return;const f=$(inputId).value.trim().toLowerCase(),all=src();const list=all.filter(x=>!f||x.id.toLowerCase().includes(f)||x.name.toLowerCase().includes(f)).slice(0,opt.max||80);
  $(listId).innerHTML=list.map(x=>'<button type="button" class="item'+(x.on?' on':'')+(P.sel===x.id?' sel':'')+'" data-id="'+esc(x.id)+'"><b>'+esc(x.name)+'</b><small>'+esc(x.sub||x.id)+'</small></button>').join('')||'<p class="hint">없다.</p>';}};
 $(inputId).addEventListener('input',()=>P.draw());$(listId).addEventListener('click',e=>{const b=e.target.closest('button[data-id]');if(!b)return;P.sel=b.dataset.id;onPick(b.dataset.id);P.draw();});
 PICKERS.push(P);return P;}
const ITYPE={tool:'도구',weapon:'무기',mat:'재료',res:'자원',food:'음식',drink:'마실 것',seed:'씨앗',acc:'장신구',coll:'수집품',misc:'기타'};
const itemSrc=()=>ITEMS.map(i=>({id:i.id,name:i.name,sub:(ITYPE[i.type]||i.type||'')+' · '+i.id+' · 묶음 '+i.stack}));
let itemCat='tool';
const itemP=picker('itemSearch','itemList',()=>ITEMS.filter(i=>itemCat==='all'||i.type===itemCat).map(i=>({id:i.id,name:i.name,sub:(ITYPE[i.type]||i.type||'')+' · '+i.id+' · 묶음 '+i.stack})),id=>{$('itemId').value=id;pickedHint();},{max:200});
(function(){const box=document.createElement('div');box.className='row chips';box.id='itemCats';box.innerHTML=[['tool','도구'],['weapon','무기'],['mat','재료'],['res','자원'],['food','음식'],['drink','마실 것'],['seed','씨앗'],['acc','장신구'],['coll','수집품'],['misc','기타'],['all','전체']].map(([k,n])=>'<button type="button" class="secondary'+(k===itemCat?' on':'')+'" data-cat="'+k+'">'+n+'</button>').join('');
 const pk=$('itemSearch').parentNode;pk.parentNode.insertBefore(box,pk);
 box.onclick=e=>{const b=e.target.closest('button[data-cat]');if(!b)return;itemCat=b.dataset.cat;for(const x of box.children)x.classList.toggle('on',x===b);itemP.draw();};})();
function pickedHint(){const it=ITEM[$('itemId').value.trim()];$('itemPicked').textContent=it?it.name+' · 묶음 '+it.stack:$('itemId').value?'없는 아이템 ID다.':'';}
$('itemId').oninput=pickedHint;
picker('accSearch','accList',()=>ITEMS.filter(i=>i.acc).map(i=>({id:i.id,name:i.name,sub:(CAT.accSlots[i.acc]||i.acc)})),id=>{const it=ITEM[id];if(confirm(it.name+'을(를) 씌운다.'))op({op:'acc',slot:it.acc,id},'장신구');});
const creP=picker('creSearch','creList',()=>CAT.cre.map(c=>({id:c.id,name:c.n,sub:RAR[c.rar]+(c.legend?' · 전설 탈것':c.mount?' · 탈것':'')})),id=>{const c=CRE[id];$('crePicked').textContent=c.n+' ('+id+') · '+RAR[c.rar]+(c.legend?' · 전설 탈것 (작업 불가)':c.mount?' · 탈 수 있다':'');});
const bldP=picker('bldSearch','bldList',()=>CAT.blds.map(b=>({id:b.id,name:b.n,sub:b.cat+' · '+b.w+'×'+b.h+(b.store?' · 보관 '+b.store:'')})),id=>{const b=BLDC[id];$('bldPicked').textContent=b.n+' ('+id+') · '+b.w+'×'+b.h;});
picker('binvSearch','binvList',itemSrc,id=>{$('binvId').value=id;});
picker('recSearch','recList',()=>CAT.recipes.map(r=>({id:r.id,name:(ITEM[r.out]?ITEM[r.out].name:r.out),sub:r.id+(r.tech?' · 연구 '+(TECHC[r.tech]?TECHC[r.tech].n:r.tech):' · 처음부터')})),id=>op({op:'recipes',ids:[id]},'제작법'));
const dexP=picker('dexSearch','dexList',()=>{const have=new Set((curSum()||{}).dexIds||[]);return CAT.dex.map(d=>({id:d.id,name:(have.has(d.id)?'✓ ':'')+d.n,sub:d.id+' · '+RAR[d.rar],on:have.has(d.id)}));},id=>{const have=((curSum()||{}).dexIds||[]).includes(id);op({op:'dex',ids:[id],on:!have},'도감');},{max:120});

/* ----- 플레이어 상세 ----- */
async function openPlayer(name,keepSlot){if(!keepSlot)$('opMsg').textContent='';try{const d=await call('/api/admin/player?'+q({name}));cur=d;
 $('player').classList.remove('hidden');$('pName').textContent=d.name;
 $('pMeta').textContent='가입 '+fmtTime(d.joined)+' · 로그인 토큰 '+d.tokens+'개 · '+(d.online.length?'접속 중 (방 '+d.online.join(', ')+')':'접속 안 함')+(d.banned?' · 정지됨: '+d.reason:'');
 $('pBan').textContent=d.banned?'정지 해제':'정지';$('pBan').className=d.banned?'secondary':'danger';
 for(const c of d.online||[])if(!d.slots.some(s=>s.slot==='room:'+c))d.slots.unshift({slot:'room:'+c,size:0,at:0,virt:true});
 $('pSlots').innerHTML=d.slots.map(s=>'<button class="slot" data-slot="'+esc(s.slot)+'"><b>'+esc(s.slot)+'</b><small>'+(s.virt?'아직 저장 전':esc(fmtSize(s.size))+' · '+esc(fmtTime(s.at)))+(s.summary?' · '+s.summary.day+'일차':'')+(isLive(s.slot)?' · 실시간':'')+'</small></button>').join('')||'<p class="hint">저장이 없다.</p>';
 const pick=keepSlot&&d.slots.some(s=>s.slot===curSlot)?curSlot:d.slots[0]&&d.slots[0].slot;
 if(pick)selectSlot(pick);else{curSlot='';$('pBody').classList.add('hidden');}
 if(!keepSlot)$('player').scrollIntoView({behavior:'smooth',block:'start'});}catch(e){fail(e);}}
const isLive=slot=>cur&&cur.online.some(c=>slot==='solo'||slot==='room:'+c);
const curSum=()=>{const s=cur&&cur.slots.find(x=>x.slot===curSlot);return s&&s.summary;};
$('pSlots').onclick=e=>{const b=e.target.closest('button[data-slot]');if(b)selectSlot(b.dataset.slot);};
$('pClose').onclick=()=>{$('player').classList.add('hidden');cur=null;};
$('pTabs').onclick=e=>{const b=e.target.closest('button[data-tab]');if(b)showTab(b.dataset.tab);};
function showTab(t){for(const b of $('pTabs').querySelectorAll('button'))b.classList.toggle('on',b.dataset.tab===t);for(const p of document.querySelectorAll('#pBody .tab'))p.classList.toggle('hidden',p.dataset.pane!==t);}
function selectSlot(slot){curSlot=slot;for(const b of $('pSlots').querySelectorAll('.slot'))b.classList.toggle('on',b.dataset.slot===slot);
 const s=cur.slots.find(x=>x.slot===slot);$('pBody').classList.remove('hidden');$('rawText').value='';
 $('pMode').innerHTML=isLive(slot)?'<span class="pill info">실시간</span> 접속 중이다. 조작은 게임에 바로 적용되고 저장된다.':'<span class="pill good">저장 파일</span> 접속 안 함. 저장 파일을 고친다. (생물 소환은 접속 중일 때만)';
 drawSummary(s&&s.summary,s&&s.error);
 const bk=cur.backups.filter(b=>b.slot===slot);
 $('pBackups').innerHTML=bk.map(b=>'<div class="bk"><span>#'+b.id+' · '+esc(b.why)+' · 백업 '+esc(fmtTime(b.bat))+' · 원래 저장 '+esc(fmtTime(b.at))+' · '+esc(fmtSize(b.size))+'</span><button class="mini secondary" data-restore="'+b.id+'">되돌리기</button></div>').join('')||'<p class="hint">백업이 없다.</p>';}
const opt=(v,n,sel)=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(n)+'</option>';
let binvTarget=null;
function drawSummary(s,error){const empty=['pInv','pAcc','pPets','pBlds','pTech','pQuests','pFlags','tpList'];
 if(!s){const v=cur&&cur.slots.find(x=>x.slot===curSlot&&x.virt);$('pSummary').innerHTML=v&&!error?'<p class="hint">아직 첫 저장 전이라 가방 내용은 안 보인다. 넣기·빼기와 다른 조작은 바로 된다.</p>':'<p class="error">'+esc(error||'요약이 없다.')+'</p>';for(const id of empty)$(id).innerHTML='';return;}
 const kv=[['날짜',s.day+'일차 '+s.hour+'시'+(s.hard?' · 하드코어':'')],['날씨',(CAT&&CAT.weathers[s.weather])||s.weather||'—'],['시드',s.seed+(s.variant?' · '+s.variant:'')],['위치',s.lk+' ('+s.tx+', '+s.ty+')'],['부활 지점',s.spawn?s.spawn.lk+' ('+s.spawn.x+', '+s.spawn.y+')':'시작 지점'],
  ['체력',s.hp],['배고픔',s.hun],['목마름',s.thi],['피로',s.fat],['체온',s.tmp],['병',s.sick],['무적',s.god?'켬':'끔'],['속도 배율',s.spd],['연구',s.rp+' (사용 '+s.rspent+') · Lv.'+s.level],['연구 완료',s.techs],['도감',s.dex+(s.dexN?'/'+s.dexN:'')],['퀘스트',s.quests+(s.qcur?' · 지금 '+s.qcur:' · 끝')],['열쇠',s.keys],['펫',(s.pets||[]).length],['건물',s.nblds!=null?s.nblds:s.blds],['가방 칸',s.cap],['저장 시각',fmtTime(s.savedAt)]];
 $('pSummary').innerHTML=kv.map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join('');
 $('pInv').innerHTML=s.inv.map(x=>'<div class="cell'+(x.i>=s.cap?' off':'')+'"><small>'+x.i+'</small><b title="'+esc(x.id)+'">'+esc(x.name)+'</b><span>×'+esc(x.n)+(x.f!=null?' · '+esc(x.f)+'%':'')+'</span><button class="mini secondary" data-take="'+x.i+'">빼기</button></div>').join('')||'<p class="hint">비었다.</p>';
 $('pAcc').innerHTML=['head','neck','ring'].map(k=>{const v=(s.acc||{})[k];return'<div class="cell"><small>'+esc(CAT?CAT.accSlots[k]:k)+'</small><b>'+esc(v?(ITEM[v]?ITEM[v].name:v):'없음')+'</b>'+(v?'<button class="mini secondary" data-unacc="'+k+'">벗기기</button>':'')+'</div>';}).join('');
 const jobs=CAT?Object.entries(CAT.jobs):[];
 $('pPets').innerHTML=(s.pets||[]).map(p=>'<div class="lrow" data-pid="'+esc(p.id)+'"><b>'+esc(p.name)+'</b><span class="grow">'+esc(p.id+' · '+p.spn+(p.legend?' · 전설 탈것':p.mount?' · 탈것':'')+(p.base?' · 거점':p.follow?' · 따라옴':' · 대기'))+'</span>'
  +'<label>이름 <input data-f="name" value="'+esc(p.name)+'" maxlength="16" style="width:110px"></label><label>Lv <input data-f="level" type="number" min="1" max="20" value="'+p.level+'"></label><label>경험치 <input data-f="exp" type="number" min="0" value="'+p.exp+'"></label><label>배부름 <input data-f="full" type="number" min="0" max="100" value="'+p.full+'"></label>'
  +'<select data-f="job">'+opt('auto','자동',p.job)+jobs.map(([k,n])=>opt(k,n,p.job)).join('')+'</select>'
  +'<button class="mini" data-pet="save">저장</button><button class="mini secondary" data-pet="base">'+(p.base?'거점에서 빼기':'거점에 두기')+'</button><button class="mini danger" data-pet="del">지우기</button></div>').join('')||'<p class="hint">펫이 없다.</p>';
 $('pBlds').innerHTML=(s.blds||[]).map(b=>'<div class="lrow" data-bid="'+b.id+'"><b>'+esc(b.n)+'</b><span class="grow">#'+esc(b.id)+' · ('+b.x+', '+b.y+') · 방향 '+b.rot+(b.level?' · Lv.'+b.level:'')+(b.store?' · 보관 '+esc(b.store):'')+(b.fuel!=null?' · 연료 '+b.fuel:'')+'</span>'
  +(b.store?'<button class="mini secondary" data-b="inv">보관함</button>':'')+(b.t==='basecore'?'<select data-f="level">'+[1,2,3].map(l=>opt(String(l),'Lv.'+l,String(b.level||1))).join('')+'</select><button class="mini secondary" data-b="level">레벨</button>':'')
  +(b.fuel!=null?'<input data-f="fuel" type="number" min="0" value="'+b.fuel+'"><button class="mini secondary" data-b="fuel">연료</button>':'')+'<button class="mini danger" data-b="del">철거</button></div>').join('')||'<p class="hint">건물이 없다.</p>';
 binvTarget=binvTarget&&(s.blds||[]).find(b=>b.id==binvTarget.id)||null;bldInvHint();
 const tset=new Set(s.techIds||[]);
 $('pTech').innerHTML=CAT?CAT.techs.map(t=>'<div class="lrow'+(tset.has(t.id)?' done':'')+'"><b>'+esc(t.n)+'</b><span class="grow">'+esc(t.id+' · Lv.'+t.lvl+' · '+t.cost+'점')+'</span>'+(tset.has(t.id)?'<span class="pill good">완료</span><button class="mini danger" data-tech="'+esc(t.id)+'" data-on="0">잠그기</button>':'<button class="mini" data-tech="'+esc(t.id)+'" data-on="1">풀기</button>')+'</div>').join(''):'';
 const qd=new Set(s.qdone||[]);
 $('pQuests').innerHTML=CAT?CAT.quests.map(x=>'<div class="lrow'+(qd.has(x.id)?' done':x.id===s.qcur?' cur':'')+'"><b>'+esc(x.id+' '+x.n)+'</b><span class="grow">'+esc(qd.has(x.id)?'완료':x.id===s.qcur?'지금 퀘스트':'아직')+'</span>'
  +'<button class="mini secondary" data-q="cur" data-id="'+esc(x.id)+'">지금으로</button>'+(qd.has(x.id)?'<button class="mini danger" data-q="undo" data-id="'+esc(x.id)+'">되돌리기</button>':'<button class="mini" data-q="done" data-id="'+esc(x.id)+'">완료</button><button class="mini secondary" data-q="reward" data-id="'+esc(x.id)+'">완료+보상</button>')+'</div>').join(''):'';
 $('pFlags').innerHTML=Object.entries(s.flags||{}).map(([k,v])=>'<div class="lrow"><b>'+esc(k)+'</b><span class="grow">'+esc(JSON.stringify(v))+'</span><button class="mini danger" data-flagdel="'+esc(k)+'">지우기</button></div>').join('')||'<p class="hint">깃발이 없다.</p>';
 const pl=s.places||{};let tl='';for(let i=0;i<(pl.ruins||0);i++)tl+='<button class="mini secondary" data-tp="ruin" data-i="'+i+'">유적 '+i+'</button>';for(let i=0;i<(pl.caves||0);i++)tl+='<button class="mini secondary" data-tp="cave" data-i="'+i+'">동굴 '+i+'</button>';$('tpList').innerHTML=tl;
 $('tpForm').lk.innerHTML=(s.layers||[{k:'s'}]).map(l=>opt(l.k,l.k==='s'?'지상 (s)':'지하 '+l.k+(l.w?' · '+l.w+'×'+l.h:''),s.lk)).join('');
 $('dexInfo').textContent='등록 '+s.dex+'/'+(s.dexN||'?')+'종';dexP.draw();}
function bldInvHint(){$('bldInvTarget').textContent=binvTarget?'고른 보관함: '+binvTarget.n+' #'+binvTarget.id+' ('+binvTarget.store+')':'고른 보관함이 없다.';}

/* ----- 저장 조작 ----- */
async function op(o,label){if(!cur||!curSlot)return;$('opMsg').textContent='보내는 중이다.';
 try{const r=await post('/api/admin/save/op',{name:cur.name,slot:curSlot,op:o});
  $('opMsg').textContent=(r.live?'[실시간 '+r.room+'] ':'[저장 파일] ')+(label?label+': ':'')+(r.msg||'끝났다.')+(r.live&&r.ack&&!r.ack.saved?' (저장 확인 실패)':'');
  if(!r.live&&r.summary){const s=cur.slots.find(x=>x.slot===curSlot);if(s)s.summary=r.summary;}
  await openPlayer(cur.name,true);reloadLogs();return r;}
 catch(e){$('opMsg').textContent=e.message;}}
function needItem(){const id=$('itemId').value.trim(),n=parseInt($('itemN').value,10);if(!ITEM[id]){alert('없는 아이템 ID다.');return null;}if(!(n>=1&&n<=9999)){alert('개수는 1~9999다.');return null;}return{id,n};}
const formVals=form=>{const f={};for(const el of form.elements)if(el.name&&el.type!=='checkbox'&&el.value!=='')f[el.name]=el.type==='number'?+el.value:el.value;return f;};
$('giveBtn').onclick=()=>{const v=needItem();if(v)op({op:'give',...v},ITEM[v.id].name+' 넣기');};
$('takeBtn').onclick=()=>{const v=needItem();if(v)op({op:'take',...v},ITEM[v.id].name+' 빼기');};
$('pInv').onclick=e=>{const b=e.target.closest('button[data-take]');if(b&&confirm(b.dataset.take+'번 칸을 비운다.'))op({op:'take',slot:+b.dataset.take},'칸 비우기');};
$('pAcc').onclick=e=>{const b=e.target.closest('button[data-unacc]');if(b&&confirm('장신구를 벗긴다.'))op({op:'acc',slot:b.dataset.unacc},'장신구 벗기기');};
$('healBtn').onclick=()=>op({op:'heal'},'회복');
$('spawnBtn').onclick=()=>{if(confirm('부활 지점으로 옮긴다.'))op({op:'spawn'},'이동');};
$('clearBtn').onclick=()=>{if(confirm(cur.name+'의 가방을 모두 비운다. 되돌리려면 백업을 쓴다.'))op({op:'clear'},'가방 비우기');};
$('setForm').onsubmit=e=>{e.preventDefault();const f=formVals(e.target);if(!Object.keys(f).length)return alert('바꿀 값을 넣는다.');op({op:'set',f},'값 바꾸기').then(()=>e.target.reset());};
$('rpForm').onsubmit=e=>{e.preventDefault();const f=formVals(e.target);if(!Object.keys(f).length)return alert('바꿀 값을 넣는다.');op({op:'set',f},'연구 점수').then(()=>e.target.reset());};
$('godOn').onclick=()=>op({op:'set',f:{god:1}},'무적');$('godOff').onclick=()=>op({op:'set',f:{god:0}},'무적');
/* 펫 */
$('petGiveForm').onsubmit=e=>{e.preventDefault();if(!creP.sel)return alert('먼저 생물을 고른다.');const f=formVals(e.target);op({op:'pet_give',sp:creP.sel,...f},'펫 주기');};
$('creSpawnForm').onsubmit=e=>{e.preventDefault();if(!creP.sel)return alert('먼저 생물을 고른다.');const f=formVals(e.target);f.aggro=e.target.aggro.checked;op({op:'cre_spawn',sp:creP.sel,...f},'생물 소환');};
$('creClear').onclick=()=>{if(confirm('플레이어 주변의 야생 생물을 모두 치운다.'))op({op:'cre_clear',r:+$('creClearR').value||20},'생물 치우기');};
$('petDelAll').onclick=()=>{if(confirm(cur.name+'의 펫을 모두 지운다. 되돌리려면 백업을 쓴다.'))op({op:'pet_del',all:true},'펫 모두 지우기');};
$('pPets').onclick=e=>{const b=e.target.closest('button[data-pet]');if(!b)return;const row=b.closest('[data-pid]'),pid=row.dataset.pid,act=b.dataset.pet;
 if(act==='del'){if(confirm(pid+' 펫을 지운다.'))op({op:'pet_del',pid},'펫 지우기');return;}
 if(act==='base'){const p=curSum().pets.find(x=>x.id===pid);op({op:'pet_edit',pid,f:{base:!p.base}},'거점 배치');return;}
 const f={};for(const el of row.querySelectorAll('[data-f]'))if(el.value!=='')f[el.dataset.f]=el.type==='number'?+el.value:el.value;op({op:'pet_edit',pid,f},'펫 고치기');};
/* 건물 */
$('bldForm').onsubmit=e=>{e.preventDefault();if(!bldP.sel)return alert('먼저 건물을 고른다.');const f=formVals(e.target);if((f.x==null)!==(f.y==null))return alert('x와 y를 같이 넣거나 둘 다 비운다.');if(bldP.sel!=='basecore')delete f.level;op({op:'bld_place',t:bldP.sel,...f},'짓기');};
$('pBlds').onclick=e=>{const b=e.target.closest('button[data-b]');if(!b)return;const row=b.closest('[data-bid]'),bid=+row.dataset.bid,act=b.dataset.b,info=curSum().blds.find(x=>x.id==bid);
 if(act==='del'){if(confirm(info.n+' #'+bid+'을(를) 철거한다. 보관함 물건은 가방으로 간다.'))op({op:'bld_del',bid},'철거');return;}
 if(act==='inv'){binvTarget=info;bldInvHint();$('binvSearch').focus();return;}
 const el=row.querySelector('[data-f="'+act+'"]');op({op:'bld_set',bid,f:{[act]:+el.value}},'건물 고치기');};
$('binvGive').onclick=()=>{if(!binvTarget)return alert('목록에서 보관함을 먼저 고른다.');const id=$('binvId').value.trim(),n=parseInt($('binvN').value,10);if(!ITEM[id])return alert('없는 아이템 ID다.');op({op:'bld_inv',bid:binvTarget.id,id,n},'보관함 넣기');};
$('binvClear').onclick=()=>{if(!binvTarget)return alert('목록에서 보관함을 먼저 고른다.');if(confirm(binvTarget.n+' 보관함을 비운다.'))op({op:'bld_inv',bid:binvTarget.id,clear:true},'보관함 비우기');};
/* 연구 */
$('pTech').onclick=e=>{const b=e.target.closest('button[data-tech]');if(!b)return;if(b.dataset.on==='0'&&!confirm('이 연구를 잠근다.'))return;op({op:'tech',ids:[b.dataset.tech],on:b.dataset.on==='1'},'연구');};
$('techAll').onclick=()=>op({op:'tech',all:true,on:true},'연구 모두 풀기');
$('techNone').onclick=()=>{if(confirm('연구를 모두 잠근다.'))op({op:'tech',all:true,on:false},'연구 모두 잠그기');};
$('recAll').onclick=()=>op({op:'recipes',all:true},'제작법 모두');
/* 퀘스트 · 열쇠 · 깃발 */
$('pQuests').onclick=e=>{const b=e.target.closest('button[data-q]');if(!b)return;const id=b.dataset.id,m=b.dataset.q;
 if(m==='cur'){if(confirm(id+'를 지금 퀘스트로 한다. 앞은 완료, 뒤는 안 한 것이 된다.'))op({op:'quest',mode:'cur',id},'퀘스트');return;}
 if(m==='undo'){if(confirm(id+'를 안 한 것으로 되돌린다.'))op({op:'quest',mode:'undo',ids:[id]},'퀘스트');return;}
 op({op:'quest',mode:'done',ids:[id],reward:m==='reward'},'퀘스트 완료');};
$('questAll').onclick=()=>op({op:'quest',mode:'done',all:true},'퀘스트 모두 완료');
$('questReset').onclick=()=>{if(confirm('퀘스트를 모두 안 한 것으로 되돌린다.'))op({op:'quest',mode:'undo',all:true},'퀘스트 되돌리기');};
$('keyBtns').onclick=e=>{const b=e.target.closest('button[data-key]');if(b)op({op:'key',src:b.dataset.key},'유적 열쇠');};
$('pFlags').onclick=e=>{const b=e.target.closest('button[data-flagdel]');if(b&&confirm('깃발 '+b.dataset.flagdel+'를 지운다.'))op({op:'flag',k:b.dataset.flagdel,v:null},'깃발');};
$('flagForm').onsubmit=e=>{e.preventDefault();const k=e.target.k.value.trim(),v=e.target.v.value;if(!k)return alert('깃발 이름을 넣는다.');if(v===''&&!confirm('값이 비었다. 깃발 '+k+'를 지운다.'))return;op({op:'flag',k,v:v===''?null:v},'깃발');};
/* 세계 */
$('timeForm').onsubmit=e=>{e.preventDefault();const f=formVals(e.target);if(!Object.keys(f).length)return alert('날짜나 시각을 넣는다.');op({op:'time',...f},'시간');};
$('weatherForm').onsubmit=e=>{e.preventDefault();op({op:'weather',...formVals(e.target)},'날씨');};
$('revealBtn').onclick=()=>op({op:'reveal',all:true},'지도');
$('respawnBtn').onclick=()=>op({op:'respawn',all:true},'다시 자라기');
const tpGo=(o,label)=>{if(confirm(label+'(으)로 옮긴다.'))op({op:'tp',...o},'순간 이동');};
$('tpPlaces').onclick=e=>{const b=e.target.closest('button[data-tp]');if(b)tpGo({place:b.dataset.tp},b.textContent);};
$('tpList').onclick=e=>{const b=e.target.closest('button[data-tp]');if(b)tpGo({place:b.dataset.tp,i:+b.dataset.i},b.textContent);};
$('tpForm').onsubmit=e=>{e.preventDefault();const f=formVals(e.target);tpGo({place:'xy',...f},f.lk+' ('+f.x+', '+f.y+')');};
/* 도감 */
$('dexAll').onclick=()=>op({op:'dex',all:true,on:true},'도감 모두 등록');
$('dexNone').onclick=()=>{if(confirm('도감을 모두 지운다.'))op({op:'dex',all:true,on:false},'도감 지우기');};
/* 고급 */
$('opJsonSend').onclick=()=>{let o;try{o=JSON.parse($('opJson').value);}catch(e){return alert('JSON 문법 오류다. '+e.message);}if(!confirm(curSlot+'에 이 조작을 한다: '+(o&&o.op)))return;op(o,'직접 조작');};
$('pBackups').onclick=async e=>{const b=e.target.closest('button[data-restore]');if(!b)return;if(!confirm('백업 #'+b.dataset.restore+'으로 되돌린다. 지금 저장도 백업으로 남는다.'))return;
 try{await post('/api/admin/save/restore',{name:cur.name,slot:curSlot,id:+b.dataset.restore});$('opMsg').textContent='백업 #'+b.dataset.restore+'으로 되돌렸다.';await openPlayer(cur.name,true);reloadLogs();}catch(err){fail(err);}};
$('rawLoad').onclick=async()=>{try{const d=await call('/api/admin/save/raw?'+q({name:cur.name,slot:curSlot}));$('rawText').value=JSON.stringify(d.json,null,1);reloadLogs();}catch(e){fail(e);}};
$('rawSave').onclick=async()=>{const t=$('rawText').value;let o;try{o=JSON.parse(t);}catch(e){return alert('JSON 문법 오류다. '+e.message);}
 if(!confirm(curSlot+' 저장을 이 내용으로 덮어쓴다.'))return;
 try{await post('/api/admin/save/raw',{name:cur.name,slot:curSlot,json:o});$('opMsg').textContent='직접 편집을 저장했다.';await openPlayer(cur.name,true);reloadLogs();}catch(e){fail(e);}};
/* ----- 한꺼번에 ----- */
$('bulkPresets').onclick=e=>{const b=e.target.closest('button[data-p]');if(b)$('bulkOp').value=b.dataset.p;};
$('bulkSend').onclick=async()=>{let o;try{o=JSON.parse($('bulkOp').value);}catch(e){return alert('JSON 문법 오류다. '+e.message);}
 const target=$('bulkTarget').value,code=$('bulkCode').value.trim().toUpperCase();if(target==='room'&&!/^[A-Z0-9]{5}$/.test(code))return alert('방 코드 5자를 넣는다.');
 if(!confirm((target==='all'?'모든 계정':'방 '+code+'의 모두')+'에게 "'+(o&&o.op)+'" 조작을 한다. 각자 백업은 남는다.'))return;
 $('bulkOut').innerHTML='<p class="hint">보내는 중이다.</p>';
 try{const r=await post('/api/admin/bulk/op',{target,code,op:o});$('bulkOut').innerHTML='<p class="hint">'+r.done+'/'+r.n+'명 성공</p>'+r.results.map(x=>'<div class="lrow"><b>'+esc(x.name)+'</b><span class="grow">'+esc(x.slot+' · '+(x.live?'실시간 · ':'')+x.msg)+'</span>'+(x.ok?'<span class="pill good">됨</span>':'<span class="pill bad">안 됨</span>')+'</div>').join('');reloadLogs();}
 catch(e){$('bulkOut').innerHTML='<p class="error">'+esc(e.message)+'</p>';}};

/* ----- 계정 조치 ----- */
$('pActions').onclick=async e=>{const b=e.target.closest('button[data-act]');if(!b||!cur)return;const name=cur.name;
 try{switch(b.dataset.act){
  case'reload':return openPlayer(name,true);
  case'kick':{if(!confirm(name+'을(를) 방에서 내보낸다. 게임의 계정 저장도 멈춘다.'))return;const r=await post('/api/admin/kick',{name});alert('연결 '+r.kicked+'개를 끊었다.');break;}
  case'logout':{if(!confirm(name+'의 로그인을 모두 끊는다.'))return;const r=await post('/api/admin/force-logout',{name});alert('토큰 '+r.tokens+'개를 지웠다. 연결 '+r.kicked+'개를 끊었다.');break;}
  case'password':{const p=prompt(name+'의 새 비밀번호다 (4~64자). 비우면 새로 만든다.','');if(p===null)return;const r=await post('/api/admin/password',{name,pass:p});alert(r.pass?'새 비밀번호: '+r.pass:'비밀번호를 바꿨다.');break;}
  case'rename':{const to=prompt(name+'의 새 닉네임이다 (한글·영문·숫자 2~12자).',name);if(!to||to===name)return;await post('/api/admin/rename',{name,to});alert('이름을 바꿨다. 다시 로그인해야 한다.');await loadAll();return openPlayer(to);}
  case'ban':{if(cur.banned){if(!confirm(name+'의 이용 제한을 푼다.'))return;await post('/api/admin/unban',{name});}else{const reason=prompt(name+'을(를) 정지하는 이유다.','운영 정책 위반');if(reason===null)return;await post('/api/admin/ban',{name,reason});}break;}
  case'delete':{const c=prompt('계정과 모든 저장·백업을 지운다. 되돌릴 수 없다.\n확인하려면 닉네임 "'+name+'"을 그대로 쓴다.');if(c===null)return;if(c!==name)return alert('닉네임이 다르다. 지우지 않았다.');
   await post('/api/admin/delete',{name,confirm:c});$('player').classList.add('hidden');cur=null;alert('지웠다.');return loadAll();}
 }await openPlayer(name,true);loadAll();}catch(err){fail(err);}};

if(token)showDash();else showAuth();
