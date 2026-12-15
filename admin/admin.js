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

/* ----- 아이템 목록 ----- */
async function loadItems(){if(ITEMS.length)return;try{ITEMS=await (await fetch('./items.json')).json();ITEM=Object.fromEntries(ITEMS.map(i=>[i.id,i]));drawItems();}catch{$('itemList').innerHTML='<p class="error">items.json을 읽지 못했다.</p>';}}
function drawItems(){const f=$('itemSearch').value.trim().toLowerCase();const list=ITEMS.filter(i=>!f||i.id.toLowerCase().includes(f)||i.name.toLowerCase().includes(f)).slice(0,80);
 $('itemList').innerHTML=list.map(i=>'<button class="item" data-id="'+esc(i.id)+'"><b>'+esc(i.name)+'</b><small>'+esc(i.id)+'</small></button>').join('')||'<p class="hint">없다.</p>';}
$('itemSearch').oninput=drawItems;
$('itemList').onclick=e=>{const b=e.target.closest('button[data-id]');if(b){$('itemId').value=b.dataset.id;pickedHint();}};
function pickedHint(){const it=ITEM[$('itemId').value.trim()];$('itemPicked').textContent=it?it.name+' · 묶음 '+it.stack:$('itemId').value?'없는 아이템 ID다.':'';}
$('itemId').oninput=pickedHint;

/* ----- 플레이어 상세 ----- */
async function openPlayer(name,keepSlot){if(!keepSlot)$('opMsg').textContent='';try{const d=await call('/api/admin/player?'+q({name}));cur=d;
 $('player').classList.remove('hidden');$('pName').textContent=d.name;
 $('pMeta').textContent='가입 '+fmtTime(d.joined)+' · 로그인 토큰 '+d.tokens+'개 · '+(d.online.length?'접속 중 (방 '+d.online.join(', ')+')':'접속 안 함')+(d.banned?' · 정지됨: '+d.reason:'');
 $('pBan').textContent=d.banned?'정지 해제':'정지';$('pBan').className=d.banned?'secondary':'danger';
 $('pSlots').innerHTML=d.slots.map(s=>'<button class="slot" data-slot="'+esc(s.slot)+'"><b>'+esc(s.slot)+'</b><small>'+esc(fmtSize(s.size))+' · '+esc(fmtTime(s.at))+(s.summary?' · '+s.summary.day+'일차':'')+(isLive(s.slot)?' · 실시간':'')+'</small></button>').join('')||'<p class="hint">저장이 없다.</p>';
 const pick=keepSlot&&d.slots.some(s=>s.slot===curSlot)?curSlot:d.slots[0]&&d.slots[0].slot;
 if(pick)selectSlot(pick);else{curSlot='';$('pBody').classList.add('hidden');}
 $('player').scrollIntoView({behavior:'smooth',block:'start'});}catch(e){fail(e);}}
const isLive=slot=>cur&&cur.online.some(c=>slot==='solo'||slot==='room:'+c);
$('pSlots').onclick=e=>{const b=e.target.closest('button[data-slot]');if(b)selectSlot(b.dataset.slot);};
$('pClose').onclick=()=>{$('player').classList.add('hidden');cur=null;};
function selectSlot(slot){curSlot=slot;for(const b of $('pSlots').querySelectorAll('.slot'))b.classList.toggle('on',b.dataset.slot===slot);
 const s=cur.slots.find(x=>x.slot===slot);$('pBody').classList.remove('hidden');$('rawText').value='';
 $('pMode').innerHTML=isLive(slot)?'<span class="pill info">실시간</span> 접속 중이다. 조작은 게임에 바로 적용되고 저장된다.':'<span class="pill good">저장 파일</span> 접속 안 함. 저장 파일을 고친다.';
 drawSummary(s&&s.summary,s&&s.error);
 const bk=cur.backups.filter(b=>b.slot===slot);
 $('pBackups').innerHTML=bk.map(b=>'<div class="bk"><span>#'+b.id+' · '+esc(b.why)+' · 백업 '+esc(fmtTime(b.bat))+' · 원래 저장 '+esc(fmtTime(b.at))+' · '+esc(fmtSize(b.size))+'</span><button class="mini secondary" data-restore="'+b.id+'">되돌리기</button></div>').join('')||'<p class="hint">백업이 없다.</p>';}
function drawSummary(s,error){if(!s){$('pSummary').innerHTML='<p class="error">'+esc(error||'요약이 없다.')+'</p>';$('pInv').innerHTML='';$('pPets').textContent='';return;}
 const kv=[['날짜',s.day+'일차'+(s.hard?' · 하드코어':'')],['시드',s.seed+(s.variant?' · '+s.variant:'')],['위치',s.lk+' ('+s.tx+', '+s.ty+')'],['부활 지점',s.spawn?s.spawn.lk+' ('+s.spawn.x+', '+s.spawn.y+')':'시작 지점'],
  ['체력',s.hp],['배고픔',s.hun],['목마름',s.thi],['피로',s.fat],['체온',s.tmp],['병',s.sick],['연구',s.rp+' (사용 '+s.rspent+') · Lv.'+s.level],['연구 완료',s.techs],['도감',s.dex],['퀘스트',s.quests],['건물',s.blds],['가방 칸',s.cap],['저장 시각',fmtTime(s.savedAt)]];
 $('pSummary').innerHTML=kv.map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join('');
 $('pInv').innerHTML=s.inv.map(x=>'<div class="cell'+(x.i>=s.cap?' off':'')+'"><small>'+x.i+'</small><b title="'+esc(x.id)+'">'+esc(x.name)+'</b><span>×'+esc(x.n)+(x.f!=null?' · '+esc(x.f)+'%':'')+'</span><button class="mini secondary" data-take="'+x.i+'">빼기</button></div>').join('')||'<p class="hint">비었다.</p>';
 const acc=Object.entries(s.acc||{}).filter(([,v])=>v).map(([k,v])=>k+': '+((ITEM[v]&&ITEM[v].name)||v));
 $('pPets').textContent=(s.pets.map(p=>p.name+' Lv.'+p.level+(p.base?' (기지)':'')).join(', ')||'없다.')+(acc.length?' · 장신구 '+acc.join(', '):'');}

/* ----- 저장 조작 ----- */
async function op(o,label){if(!cur||!curSlot)return;$('opMsg').textContent='보내는 중이다.';
 try{const r=await post('/api/admin/save/op',{name:cur.name,slot:curSlot,op:o});
  $('opMsg').textContent=(r.live?'[실시간 '+r.room+'] ':'[저장 파일] ')+(label?label+': ':'')+(r.msg||'끝났다.')+(r.live&&r.ack&&!r.ack.saved?' (저장 확인 실패)':'');
  if(!r.live&&r.summary){const s=cur.slots.find(x=>x.slot===curSlot);if(s)s.summary=r.summary;}
  await openPlayer(cur.name,true);reloadLogs();}
 catch(e){$('opMsg').textContent=e.message;}}
function needItem(){const id=$('itemId').value.trim(),n=parseInt($('itemN').value,10);if(!ITEM[id]){alert('없는 아이템 ID다.');return null;}if(!(n>=1&&n<=9999)){alert('개수는 1~9999다.');return null;}return{id,n};}
$('giveBtn').onclick=()=>{const v=needItem();if(v)op({op:'give',...v},ITEM[v.id].name+' 넣기');};
$('takeBtn').onclick=()=>{const v=needItem();if(v)op({op:'take',...v},ITEM[v.id].name+' 빼기');};
$('pInv').onclick=e=>{const b=e.target.closest('button[data-take]');if(b&&confirm(b.dataset.take+'번 칸을 비운다.'))op({op:'take',slot:+b.dataset.take},'칸 비우기');};
$('healBtn').onclick=()=>op({op:'heal'},'회복');
$('spawnBtn').onclick=()=>{if(confirm('부활 지점으로 옮긴다.'))op({op:'spawn'},'이동');};
$('clearBtn').onclick=()=>{if(confirm(cur.name+'의 가방을 모두 비운다. 되돌리려면 백업을 쓴다.'))op({op:'clear'},'가방 비우기');};
$('setForm').onsubmit=e=>{e.preventDefault();const f={};for(const el of e.target.elements)if(el.name&&el.value!=='')f[el.name]=+el.value;
 if(!Object.keys(f).length)return alert('바꿀 값을 넣는다.');op({op:'set',f},'값 바꾸기').then(()=>e.target.reset());};
$('pBackups').onclick=async e=>{const b=e.target.closest('button[data-restore]');if(!b)return;if(!confirm('백업 #'+b.dataset.restore+'으로 되돌린다. 지금 저장도 백업으로 남는다.'))return;
 try{await post('/api/admin/save/restore',{name:cur.name,slot:curSlot,id:+b.dataset.restore});$('opMsg').textContent='백업 #'+b.dataset.restore+'으로 되돌렸다.';await openPlayer(cur.name,true);reloadLogs();}catch(err){fail(err);}};
$('rawLoad').onclick=async()=>{try{const d=await call('/api/admin/save/raw?'+q({name:cur.name,slot:curSlot}));$('rawText').value=JSON.stringify(d.json,null,1);reloadLogs();}catch(e){fail(e);}};
$('rawSave').onclick=async()=>{const t=$('rawText').value;let o;try{o=JSON.parse(t);}catch(e){return alert('JSON 문법 오류다. '+e.message);}
 if(!confirm(curSlot+' 저장을 이 내용으로 덮어쓴다.'))return;
 try{await post('/api/admin/save/raw',{name:cur.name,slot:curSlot,json:o});$('opMsg').textContent='직접 편집을 저장했다.';await openPlayer(cur.name,true);reloadLogs();}catch(e){fail(e);}};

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
