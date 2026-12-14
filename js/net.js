'use strict';
/* ===== 온라인: 계정 · 클라우드 저장 · 함께하기(멀티플레이) =====
   서버 주소는 SERVER_URL(배포 후 설정) 또는 ?server= 로 바꿀 수 있다. */
const SERVER_URL='https://lost-island-server.arcanetower.workers.dev';
const NET={url:(new URLSearchParams(location.search).get('server')||localStorage.getItem('li_server')||SERVER_URL).replace(/\/$/,''),
 token:localStorage.getItem('li_token')||'',name:localStorage.getItem('li_name')||'',room:null,ws:null,peers:{},shadow:{},bsig:{},fsig:{},pend:{},leader:false,sendT:0,diffT:0,clockT:0,cloudT:0,chat:[]};
const netOn=()=>!!NET.url;
async function api(path,o={}){if(!NET.url)throw new Error('서버 주소가 설정되지 않았습니다');const h=Object.assign({},o.headers||{});if(NET.token)h.Authorization='Bearer '+NET.token;
 let r;try{r=await fetch(NET.url+path,{...o,headers:h});}catch(e){throw new Error('서버에 연결할 수 없습니다');}
 if(!r.ok){let m='오류 '+r.status;try{m=(await r.json()).error||m;}catch{}const e=new Error(m);e.status=r.status;throw e;}return r;}
async function netAuth(kind,name,pass){const r=await api('/api/'+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,pass})});const d=await r.json();
 NET.token=d.token;NET.name=d.name;localStorage.setItem('li_token',d.token);localStorage.setItem('li_name',d.name);return d;}
function netLogout(){NET.token='';NET.name='';localStorage.removeItem('li_token');localStorage.removeItem('li_name');}
/* 저장 묶기: 타입 배열은 base64로, 전체는 gzip */
const b64e=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s);};
const b64d=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
async function packSave(){const j=JSON.stringify(serialize(),(k,v)=>v instanceof Uint8Array?{__u8:b64e(v)}:v);return await new Response(new Blob([j]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();}
async function unpackSave(buf){const j=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();return JSON.parse(j,(k,v)=>v&&v.__u8!=null?b64d(v.__u8):v);}
async function cloudSave(slot,quiet){if(!NET.token||!G)return false;try{await api('/api/save?slot='+encodeURIComponent(slot),{method:'PUT',headers:{'Content-Type':'application/octet-stream'},body:await packSave()});if(!quiet)UI.toast('클라우드에 저장했습니다','ok');return true;}
 catch(e){if(!quiet)UI.toast('클라우드 저장 실패: '+e.message,'warn');return false;}}
async function cloudLoad(slot){try{const r=await api('/api/save?slot='+encodeURIComponent(slot));if(r.status==204)return null;return await unpackSave(await r.arrayBuffer());}catch(e){if(e.status==404)return null;throw e;}}
/* ---------- 함께하기 ---------- */
async function roomCreate(){const r=await api('/api/room/new',{method:'POST'});return await r.json();}
async function roomJoin(code){code=code.trim().toUpperCase();const info=await(await api('/api/room/'+code)).json();
 const sv=await cloudLoad('room:'+code);NET.room={code,seed:info.seed};NET.peers={};
 if(sv){G=restore(sv);beginGame();}else{startNew(info.seed);}G.room=code;
 if(!G.nextB||G.nextB<1e6)G.nextB=1e6+Math.floor(Math.random()*9e8);
 await netConnect();}
function netConnect(){return new Promise((res,rej)=>{const ws=new WebSocket(NET.url.replace(/^http/,'ws')+'/ws/'+NET.room.code+'?token='+NET.token);NET.ws=ws;let ok=false;
 ws.onopen=()=>{ws.send(JSON.stringify({t:'hello'}));};ws.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch{return;}if(m.t=='init'&&!ok){ok=true;res();}netMsg(m);};
 ws.onerror=()=>{if(!ok)rej(new Error('방에 연결할 수 없습니다'));};
 ws.onclose=e=>{if(NET.ws!==ws)return;NET.ws=null;if(!ok)return;if(e.code==4000){UI.toast('다른 곳에서 같은 닉네임으로 접속해 연결이 끊겼습니다.','warn');return;}UI.toast('서버 연결이 끊겼습니다. 다시 연결 중...','warn');setTimeout(()=>{if(NET.room&&!NET.ws)netConnect().then(()=>UI.toast('다시 연결되었습니다','ok')).catch(()=>{});},3000);};});}
function netSend(o){if(NET.ws&&NET.ws.readyState==1)NET.ws.send(JSON.stringify(o));}
function objKey(lk,i){return lk+':'+i;}
function applyObj(k,v){const c=k.lastIndexOf(':'),lk=k.slice(0,c),i=+k.slice(c+1);const L=G.layers[lk];
 if(!L){(NET.pend[lk]=NET.pend[lk]||{})[i]=v;return;}const prev=L.o[i];if(prev==v)return;L.o[i]=v;if(NET.shadow[lk])NET.shadow[lk][i]=v;L.hp.delete(i);
 const d=OBJ[prev];if(d&&d.resp&&(!v||v==OID[d.leave]))L.resp.push({i,o:prev,t:G.time+d.resp*(0.8+Math.random()*.4)});}
function applyPending(lk){const p=NET.pend[lk];if(!p||!G.layers[lk])return;delete NET.pend[lk];for(const i in p)applyObj(objKey(lk,i),p[i]);}
const bldSig=b=>JSON.stringify({...b,data:{...b.data,fuel:Math.ceil((b.data&&b.data.fuel||0)/30)}});
const farmSig=f=>f?f.c+'|'+f.st+'|'+(f.prot?1:0):'';
function netSnapshot(){NET.shadow={};for(const k in G.layers)NET.shadow[k]=G.layers[k].o.slice();NET.bsig={};for(const b of G.blds)NET.bsig[b.id]=bldSig(b);NET.fsig={};for(const k in G.farms)NET.fsig[k]=farmSig(G.farms[k]);}
function netMsg(m){if(!G)return;switch(m.t){
 case'init':{NET.leader=m.leader;NET.myId=m.id;for(const p of m.players)NET.peers[p.id]={name:p.name,...(p.pos||{x:0,y:0,lk:'-'}),rx:p.pos?p.pos.x:0,ry:p.pos?p.pos.y:0};
  for(const k in m.objs)applyObj(k,m.objs[k]);
  // 건물·밭은 방의 기록이 기준
  G.blds=m.blds.slice();G.farms=Object.assign({},m.farms);if(G.blds.some(b=>BLD[b.t]&&BLD[b.t].house))G.flags.house=1;
  if(m.clock&&!m.leader){if(m.clock.time)G.time=Math.max(G.time,m.clock.time);if(m.clock.weather)G.weather=m.clock.weather;}
  rebuildBmap();netSnapshot();UI.dirty();UI.toast(`방 ${m.code}에 들어왔습니다. 접속 중: ${[NET.name,...m.players.map(p=>p.name)].join(', ')}`,'big');break;}
 case'join':NET.peers[m.id]={name:m.name,x:0,y:0,lk:'-',rx:0,ry:0};UI.toast(`${m.name} 님이 섬에 왔습니다`,'ok');sfx('chest');break;
 case'leave':delete NET.peers[m.id];UI.toast(`${m.name} 님이 떠났습니다`);break;
 case'leader':NET.leader=true;break;
 case'pos':{const p=NET.peers[m.id]||(NET.peers[m.id]={name:'?',rx:m.x,ry:m.y});const jump=p.lk!=m.lk;Object.assign(p,m);if(jump){p.rx=m.x;p.ry=m.y;}break;}
 case'obj':for(const[k,v]of m.l)applyObj(k,v);break;
 case'bld':{const i=G.blds.findIndex(x=>x.id==m.b.id);if(i>=0)G.blds[i]=m.b;else G.blds.push(m.b);NET.bsig[m.b.id]=bldSig(m.b);if(BLD[m.b.t]&&BLD[m.b.t].house)G.flags.house=1;rebuildBmap();UI.dirty();break;}
 case'bldx':{G.blds=G.blds.filter(b=>b.id!=m.id);delete NET.bsig[m.id];rebuildBmap();UI.dirty();break;}
 case'farm':{if(m.f)G.farms[m.k]=m.f;else delete G.farms[m.k];NET.fsig[m.k]=farmSig(m.f);break;}
 case'clock':{if(NET.leader)break;if(Math.abs(G.time-m.time)>3)G.time=m.time;if(m.weather)G.weather=m.weather;if(m.ev)G.ev.active=m.ev;break;}
 case'chat':{NET.chat.push({name:m.name,s:m.s,t:RT.time});if(NET.chat.length>30)NET.chat.shift();const p=NET.peers[m.id];if(p){p.say=m.s;p.sayT=RT.time;}else if(m.name==NET.name){RT.say=m.s;RT.sayT=RT.time;}
  UI.toast(`${m.name}: ${m.s}`,'chat');break;}}}
/* 매 프레임: 내 위치 전송(10Hz), 월드 변경 비교(2Hz), 시간 동기(리더, 3초), 클라우드 저장(3분) */
function netTick(dt){if(!G)return;
 if(!NET.room){if(NET.token&&!G.hard){NET.cloudT+=dt;if(NET.cloudT>180){NET.cloudT=0;cloudSave('solo',true);}}return;}
 for(const id in NET.peers){const p=NET.peers[id];const k=Math.min(1,dt*12);p.rx+=(p.x-p.rx)*k;p.ry+=(p.y-p.ry)*k;}
 if(!NET.ws)return;const P=G.p;
 NET.sendT-=dt;if(NET.sendT<=0){NET.sendT=.1;const s=INV.sel();netSend({t:'pos',x:Math.round(P.x),y:Math.round(P.y),dir:P.dir,anim:P.anim,af:Math.round(P.af*10)/10,lk:G.lk,it:s?s.id:'',cos:accVis(G.p.acc)});}
 NET.diffT-=dt;if(NET.diffT<=0){NET.diffT=.5;netDiff();}
 if(NET.leader){NET.clockT-=dt;if(NET.clockT<=0){NET.clockT=3;netSend({t:'clock',time:G.time,weather:G.weather,ev:G.ev.active});}}
 NET.cloudT+=dt;if(NET.cloudT>120){NET.cloudT=0;cloudSave('room:'+NET.room.code,true);}}
function netDiff(){const l=[];for(const k in G.layers){const L=G.layers[k];let sh=NET.shadow[k];if(!sh){applyPending(k);NET.shadow[k]=L.o.slice();continue;}
  const o=L.o;for(let i=0;i<o.length;i++)if(o[i]!==sh[i]){sh[i]=o[i];l.push([objKey(k,i),o[i]]);}}
 for(let i=0;i<l.length;i+=1500)netSend({t:'obj',l:l.slice(i,i+1500)});
 const seen=new Set();for(const b of G.blds){seen.add(String(b.id));const s=bldSig(b);if(NET.bsig[b.id]!==s){NET.bsig[b.id]=s;netSend({t:'bld',b});}}
 for(const id in NET.bsig)if(!seen.has(String(id))){delete NET.bsig[id];netSend({t:'bldx',id:isNaN(+id)?id:+id});}
 const fs=new Set();for(const k in G.farms){fs.add(k);const s=farmSig(G.farms[k]);if(NET.fsig[k]!==s){NET.fsig[k]=s;netSend({t:'farm',k,f:G.farms[k]});}}
 for(const k in NET.fsig)if(!fs.has(k)){delete NET.fsig[k];netSend({t:'farm',k,f:null});}}
/* 다른 플레이어 그리기 */
function drawPeers(ents){if(!NET.room)return;for(const id in NET.peers){const p=NET.peers[id];if(p.lk!=G.lk)continue;ents.push([p.ry,()=>{
  const an=PIDX[p.anim]?p.anim:'idle',n=PIDX[an].n,f=Math.floor(p.af||0)%n,[sx,sy]=playerFrame(an,p.dir||0,f);const x=Math.round(p.rx-12),y=Math.round(p.ry-28);
  CX.drawImage(SHD(),Math.round(p.rx-8),Math.round(p.ry-3),16,6);CX.drawImage(SPR.get('player'),sx,sy,24,28,x,y,24,28);drawAccOn(x,y,p.dir||0,an,p.cos);
  nameTag(p.name,p.rx,y-2,'#9ae0ff');if(p.say&&RT.time-p.sayT<5)bubble(p.say,p.rx,y-12);}]);}
 if(RT.say&&RT.time-RT.sayT<5){const P=G.p;ents.push([P.y+.1,()=>bubble(RT.say,P.x,P.y-42)]);}}
function nameTag(s,x,y,col){CX.save();CX.font='5px "Galmuri11",monospace';CX.textAlign='center';const w=CX.measureText(s).width+4;CX.fillStyle='rgba(0,0,0,.55)';CX.fillRect(Math.round(x-w/2),y-6,Math.ceil(w),7);CX.fillStyle=col;CX.fillText(s,Math.round(x),y);CX.restore();}
function bubble(s,x,y){CX.save();CX.font='5px "Galmuri11",monospace';CX.textAlign='center';const w=Math.min(90,CX.measureText(s).width+6);CX.fillStyle='#fff8e8';CX.fillRect(Math.round(x-w/2),y-8,Math.ceil(w),9);CX.fillRect(Math.round(x)-1,y+1,3,2);CX.fillStyle='#3a2418';CX.fillText(s.length>24?s.slice(0,23)+'…':s,Math.round(x),y-1);CX.restore();}
/* 채팅 입력 */
function openChat(){if(!NET.room)return false;let el=$('#chatin');if(!el){el=document.createElement('input');el.id='chatin';el.maxLength=120;el.placeholder='메시지 입력 후 Enter (Esc 취소)';document.body.appendChild(el);
  el.addEventListener('keydown',e=>{e.stopPropagation();if(e.key=='Enter'){const s=el.value.trim();if(s)netSend({t:'chat',s});el.value='';el.classList.remove('show');el.blur();}else if(e.key=='Escape'){el.value='';el.classList.remove('show');el.blur();}});}
 el.classList.add('show');el.focus();return true;}
/* 방 정보 표시 (미니맵 아래) */
function roomBadge(){let el=$('#roombadge');if(!NET.room){if(el)el.remove();return;}if(!el){el=document.createElement('div');el.id='roombadge';$('#game-ui').appendChild(el);}
 const names=[NET.name,...Object.values(NET.peers).map(p=>p.name)];el.innerHTML=`<b>방 ${NET.room.code}</b> ${NET.ws?'':'<span class="warn">연결 끊김</span>'}<br>${names.map(esc).join(', ')}<br><small>Enter: 채팅</small>`;}
/* 시작 화면: 온라인 패널 */
function onlineUI(){const box=$('#online');if(!box)return;if(!netOn()){box.innerHTML='';return;}
 const msg=t=>{const m=box.querySelector('.omsg');if(m)m.textContent=t;};
 if(!NET.token){box.innerHTML=`<div class="osub">온라인 (클라우드 저장 · 친구와 함께)</div><div class="orow"><input id="o-name" placeholder="닉네임" maxlength="12"><input id="o-pass" type="password" placeholder="비밀번호" maxlength="64"></div>
  <div class="orow"><button id="o-login">로그인</button><button id="o-reg">처음이에요 (가입)</button></div><div class="omsg"></div>`;
  const go=kind=>async()=>{msg('잠시만요...');try{await netAuth(kind,$('#o-name').value.trim(),$('#o-pass').value);onlineUI();}catch(e){msg(e.message);}};
  $('#o-login').onclick=go('login');$('#o-reg').onclick=go('register');return;}
 box.innerHTML=`<div class="osub">온라인 · <b>${esc(NET.name)}</b> 님 <button class="mini" id="o-out">로그아웃</button></div>
  <button id="o-cloud" class="big">☁ 클라우드에서 이어하기</button>
  <div class="orow"><button id="o-new">👥 방 만들기</button><input id="o-code" placeholder="방 코드" maxlength="5"><button id="o-join">참가</button></div><div class="omsg"></div>`;
 $('#o-out').onclick=()=>{netLogout();onlineUI();};
 $('#o-cloud').onclick=async()=>{initAudio();msg('불러오는 중...');try{const sv=await cloudLoad('solo');if(!sv){msg('클라우드에 저장된 게임이 없습니다. 게임 중 설정 → 클라우드 저장을 눌러 올려두세요.');return;}G=restore(sv);beginGame();UI.toast(`클라우드에서 불러왔습니다 (${gDay()+1}일차)`,'ok');}catch(e){msg(e.message);}};
 const join=async code=>{initAudio();msg('섬으로 가는 중...');try{await roomJoin(code);}catch(e){NET.room=null;msg(e.message);}};
 $('#o-new').onclick=async()=>{msg('방을 만드는 중...');try{const r=await roomCreate();await join(r.code);UI.toast(`방 코드 ${r.code} — 친구에게 알려주세요!`,'big');}catch(e){msg(e.message);}};
 $('#o-join').onclick=()=>{const c=$('#o-code').value.trim().toUpperCase();if(!/^[A-Z0-9]{5}$/.test(c)){msg('방 코드 5자리를 입력하세요');return;}join(c);};}
