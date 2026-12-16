'use strict';
/* ===== 온라인: 계정 · 클라우드 저장 · 함께하기(멀티플레이) =====
   서버 주소는 SERVER_URL(배포 후 설정) 또는 ?server= 로 바꿀 수 있다. */
const SERVER_URL='https://lost-island-server.arcanetower.workers.dev';
const NET={url:(new URLSearchParams(location.search).get('server')||localStorage.getItem('li_server')||SERVER_URL).replace(/\/$/,''),
 token:localStorage.getItem('li_token')||'',name:localStorage.getItem('li_name')||'',room:null,ws:null,peers:{},shadow:{},bsig:{},fsig:{},pend:{},leader:false,sendT:0,diffT:0,clockT:0,cloudT:0,chat:[]};
const netOn=()=>!!NET.url;
async function api(path,o={}){if(!NET.url)throw new Error('서버 주소가 없다.');const h=Object.assign({},o.headers||{});if(NET.token)h.Authorization='Bearer '+NET.token;
 let r;try{r=await fetch(NET.url+path,{...o,headers:h});}catch(e){throw new Error('서버에 연결할 수 없다.');}
 if(!r.ok){let m='오류 '+r.status;try{m=(await r.json()).error||m;}catch{}const e=new Error(m);e.status=r.status;throw e;}return r;}
async function netAuth(kind,name,pass){const r=await api('/api/'+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,pass})});const d=await r.json();
 NET.token=d.token;NET.name=d.name;localStorage.setItem('li_token',d.token);localStorage.setItem('li_name',d.name);return d;}
function netLogout(){NET.token='';NET.name='';localStorage.removeItem('li_token');localStorage.removeItem('li_name');}
/* 저장 묶기: 타입 배열은 base64로, 전체는 gzip */
const b64e=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s);};
const b64d=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
async function packSnapshot(snapshot){const j=JSON.stringify(snapshot,(k,v)=>v instanceof Uint8Array?{__u8:b64e(v)}:v);return await new Response(new Blob([j]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();}
async function packSave(){return packSnapshot(serialize());}
async function unpackSave(buf){const j=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();return JSON.parse(j,(k,v)=>v&&v.__u8!=null?b64d(v.__u8):v);}
async function cloudSaveSnapshot(snapshot,slot,quiet){if(!NET.token||!snapshot)return false;try{await api('/api/save?slot='+encodeURIComponent(slot),{method:'PUT',headers:{'Content-Type':'application/octet-stream'},body:await packSnapshot(snapshot)});if(!quiet)UI.toast('계정에 저장했다.','ok');return true;}catch(e){if(!quiet)UI.toast('계정에 저장하지 못했다. '+e.message,'warn');return false;}}
async function cloudSave(slot,quiet){if(!NET.token||!G)return false;try{await api('/api/save?slot='+encodeURIComponent(slot),{method:'PUT',headers:{'Content-Type':'application/octet-stream'},body:await packSave()});if(!quiet)UI.toast('계정에 저장했다.','ok');return true;}
 catch(e){if(!quiet)UI.toast('계정에 저장하지 못했다. '+e.message,'warn');return false;}}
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
 ws.onerror=()=>{if(!ok)rej(new Error('방에 연결할 수 없다.'));};
 ws.onclose=e=>{if(NET.ws!==ws)return;NET.ws=null;if(!ok)return;if(e.code==4000){UI.toast('다른 곳에서 같은 닉네임으로 접속해 연결이 끊겼다.','warn');return;}
  /* 운영자 조치: 다시 연결하지 않는다 (4001 내보내기·4003 다시 로그인 필요는 계정 저장도 멈춘다) */
  if(e.code==4001||e.code==4002||e.code==4003){NET.room=null;NET.peers={};if(e.code!=4002)netLogout();UI.toast(e.code==4002?'운영자가 방을 닫았다. 혼자 계속한다.':e.code==4001?'운영자가 방에서 내보냈다. 계정 저장을 멈췄다.':'계정에서 로그아웃됐다. 다시 로그인해야 한다.','big');return;}UI.toast('서버 연결이 끊겼다. 다시 연결한다.','warn');setTimeout(()=>{if(NET.room&&!NET.ws)netConnect().then(()=>UI.toast('다시 연결했다.','ok')).catch(()=>{});},3000);};});}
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
  rebuildBmap();netSnapshot();UI.dirty();UI.toast(`방 ${m.code}에 들어왔다. 접속 중: ${[NET.name,...m.players.map(p=>p.name)].join(', ')}`,'big');break;}
 case'join':NET.peers[m.id]={name:m.name,x:0,y:0,lk:'-',rx:0,ry:0};UI.toast(`${m.name} 님이 섬에 왔다.`,'ok');sfx('chest');break;
 case'leave':delete NET.peers[m.id];UI.toast(`${m.name} 님이 떠났다.`);break;
 case'leader':NET.leader=true;break;
 case'pos':{const p=NET.peers[m.id]||(NET.peers[m.id]={name:'?',rx:m.x,ry:m.y});const jump=p.lk!=m.lk;Object.assign(p,m);if(!m.mt){p.mt=null;p.mk=null;}if(!m.pp)p.pp=null;if(jump){p.rx=m.x;p.ry=m.y;}break;}
 case'obj':for(const[k,v]of m.l)applyObj(k,v);break;
 case'bld':{const i=G.blds.findIndex(x=>x.id==m.b.id);if(i>=0)G.blds[i]=m.b;else G.blds.push(m.b);NET.bsig[m.b.id]=bldSig(m.b);if(BLD[m.b.t]&&BLD[m.b.t].house)G.flags.house=1;rebuildBmap();UI.dirty();break;}
 case'bldx':{G.blds=G.blds.filter(b=>b.id!=m.id);delete NET.bsig[m.id];rebuildBmap();UI.dirty();break;}
 case'farm':{if(m.f)G.farms[m.k]=m.f;else delete G.farms[m.k];NET.fsig[m.k]=farmSig(m.f);break;}
 case'clock':{if(NET.leader)break;if(Math.abs(G.time-m.time)>3)G.time=m.time;if(m.weather)G.weather=m.weather;if(m.ev)G.ev.active=m.ev;break;}
 case'chat':{NET.chat.push({name:m.name,s:m.s,t:RT.time});if(NET.chat.length>30)NET.chat.shift();const p=NET.peers[m.id];if(p){p.say=m.s;p.sayT=RT.time;}else if(m.name==NET.name){RT.say=m.s;RT.sayT=RT.time;}
  UI.toast(`${m.name}: ${m.s}`,'chat');break;}
 case'admin':netAdmin(m);break;}}
/* 운영자 조작: 방 서버가 보낸 t:'admin'만 받는다 (다른 플레이어가 보낸 메시지는 서버가 이 형식으로 넘기지 않는다).
   정해진 조작만 처리하고, 처리 후 계정에 바로 저장한 뒤 결과를 알린다. */
const ADMIN_OPS={
 give(a){const id=String(a.id),n=a.n|0;if(!ITEMS[id]||!(n>=1&&n<=9999))return{ok:false,msg:'잘못된 아이템'};const left=stackPut(G.p.inv,G.p.cap,id,n);if(ITEMS[id].coll&&left<n)discover(id);
  if(left<n)UI.toast(`운영자가 ${ITEMS[id].name} ×${n-left}을(를) 넣었다.`,'ok');return{ok:left<n,left,msg:left?`${n-left}개 넣었다. ${left}개는 자리가 없다`:`${n}개 넣었다`};},
 take(a){if(a.slot!=null){const i=a.slot|0;if(i<0||i>=G.p.inv.length)return{ok:false,msg:'잘못된 칸'};const s=G.p.inv[i];G.p.inv[i]=null;return{ok:!!s,msg:s?`${i}번 칸 비웠다 (${s.id} ×${s.n})`:'빈 칸이다'};}
  const id=String(a.id),n=a.n|0;if(!ITEMS[id]||n<1)return{ok:false,msg:'잘못된 아이템'};const k=Math.min(INV.count(id),n);if(k>0)INV.remove(id,k);return{ok:k>0,left:n-k,msg:`${k}개 뺐다`};},
 clear(){G.p.inv.fill(null);G.p.sel=0;return{ok:true,msg:'가방을 비웠다'};},
 heal(){Object.assign(G.p,{hp:100,hun:100,thi:100,fat:0,tmp:50,sick:0});UI.toast('운영자가 회복시켰다.','ok');return{ok:true,msg:'회복했다'};},
 notice(a){const s=String(a.s||'').slice(0,200);if(!s)return null;NET.chat.push({name:'운영자',s,t:RT.time});if(NET.chat.length>30)NET.chat.shift();UI.toast('[운영자] '+s,'big');return null;},
};
/* 조작 검사·적용 규칙은 js/adminops.js (서버 Worker와 같은 코드). 서버가 검사한 것을 여기서 한 번 더 검사한다. */
let AOPS=null;
function adminOps(){if(!AOPS)AOPS=ADMINOPS_LIB.create(ADMINOPS_LIB.catalogFrom({ITEMS,BLD,COLLS,PERISH,PET_LEGENDS,PET_MOUNTS,TECHS,RECIPES,QUESTS,WEATHERS,JOBN,REG,LVLT,PET_LVCAP,BASE_LV,DAY,TS,T,OID}));return AOPS;}
/* 공통 적용 + 게임 화면 쪽 뒷정리 (지도·건물 칸·장신구 효과·펫 상태) */
function adminLive(o){const P=G.p;if((o.op=='tp'||o.op=='spawn')&&P.mount&&typeof MOUNT!='undefined')MOUNT.off(true);
 const r=adminOps().apply(G,o);
 if(r.tp){RT.cre=[];RT.bugs=[];RT.fish=null;RT.obs=null;RT.fade=1;if(typeof AMB!='undefined'&&AMB.reset)AMB.reset();if(typeof repairCaveLandings=='function')repairCaveLandings(curL());for(const pt of G.pets||[])if(pt.follow&&!pt.base){pt.lk=G.lk;pt.x=P.x-14;pt.y=P.y+10;}}
 if(o.op.startsWith('bld')){rebuildBmap();if(typeof BASE!='undefined')BASE._cc=null;}
 if(r.acc&&typeof accDirty=='function')accDirty();
 if(o.op.startsWith('pet')&&typeof PETS!='undefined')PETS._g=null;
 if(r.map&&typeof MAPCACHE!='undefined')MAPCACHE.clear();
 if(r.ok)UI.toast('[운영자] '+r.msg,o.op=='tp'||o.op=='spawn'?'warn':'ok');return r;}
/* 실시간 전용: 생물 소환·치우기 (생물은 저장되지 않는 RT.cre). 게임의 spawnCre로 만들어 포획·전투가 평소대로 된다 */
ADMIN_OPS.cre_spawn=function(o){const c=COLL_BY_ID[o.sp];if(!c||!c.cre)return{ok:false,msg:'없는 생물이다'};const P=G.p,L=curL(),out=[];
 for(let k=0;k<o.n;k++){let x=P.x,y=P.y;for(let t=0;t<40;t++){const a=Math.random()*Math.PI*2,d=(2+Math.random()*3)*TS,nx=P.x+Math.cos(a)*d,ny=P.y+Math.sin(a)*d;if(boxFree(nx,ny,4,'cre')){x=nx;y=ny;break;}}
  const e=spawnCre(c,x,y);e.hp=Math.max(1,Math.round(e.sp.hp*o.hp/100));e.adminT=1;if(o.aggro){e.aggro=30;e.hurtT=4;}out.push(e);}
 UI.toast(`[운영자] ${c.n} ${o.n}마리가 나타났다!`,'big');return{ok:true,msg:`${c.n} ${o.n}마리를 ${L.depth?'지하 '+L.depth+'층':'지상'}에 소환했다 (체력 ${o.hp}%${o.aggro?', 공격적':''})`,n:out.length};};
ADMIN_OPS.cre_clear=function(o){const P=G.p,b=RT.cre.length;RT.cre=RT.cre.filter(e=>e.lk!=G.lk||Math.hypot(e.x-P.x,e.y-P.y)>o.r*TS);return{ok:true,msg:`주변 ${o.r}칸 안의 생물 ${b-RT.cre.length}마리를 치웠다`};};
function netAdmin(m){if(!G||typeof m.op!='string')return;
 if(m.op=='notice'){ADMIN_OPS.notice(m.a||{});return;}
 let o;try{o=adminOps().check(Object.assign({},m.a&&typeof m.a=='object'?m.a:{},{op:m.op}));}catch(e){o='검사 실패: '+e.message;}
 if(typeof o=='string'){if(m.id!=null)netSend({t:'adminAck',id:m.id,ok:false,msg:'게임이 거부했다: '+o,left:0,saved:false});return;}
 let r;try{r=Object.prototype.hasOwnProperty.call(ADMIN_OPS,o.op)?ADMIN_OPS[o.op](o):adminLive(o);}catch(e){r={ok:false,msg:'처리 실패: '+e.message};}
 if(!r||m.id==null)return;UI.dirty();const code=NET.room&&NET.room.code;
 Promise.all([code?cloudSave('room:'+code,true):true,cloudSave('solo',true)]).then(v=>netSend({t:'adminAck',id:m.id,ok:r.ok,msg:r.msg,left:r.left|0,saved:v.every(Boolean)}));}
/* 매 프레임: 내 위치 전송(10Hz), 월드 변경 비교(2Hz), 시간 동기 및 계정 자동 저장 */
function netTick(dt){if(!G)return;
 if(!NET.room){if(NET.token&&!G.hard){NET.cloudT+=dt;if(NET.cloudT>15){NET.cloudT=0;cloudSave('solo',true);}}return;}
 for(const id in NET.peers){const p=NET.peers[id];const k=Math.min(1,dt*12);p.rx+=(p.x-p.rx)*k;p.ry+=(p.y-p.ry)*k;}
 if(!NET.ws)return;const P=G.p;
 NET.sendT-=dt;if(NET.sendT<=0){NET.sendT=.1;const s=INV.sel();const o={t:'pos',x:Math.round(P.x),y:Math.round(P.y),dir:P.dir,anim:P.anim,af:Math.round(P.af*10)/10,lk:G.lk,it:s?s.id:'',cos:accVis(G.p.acc)};if(typeof MOUNT!='undefined')MOUNT.pkt(o);const pp=[];for(const q of (G.pets||[])){if(pp.length>=12)break;if(q.lk!=G.lk||G.p.mount==q.id||q.x==null)continue;pp.push([q.speciesId,Math.round(q.x),Math.round(q.y),q.dir|0,q.f|0]);}if(pp.length)o.pp=pp;netSend(o);}
 NET.diffT-=dt;if(NET.diffT<=0){NET.diffT=.5;netDiff();}
 if(NET.leader){NET.clockT-=dt;if(NET.clockT<=0){NET.clockT=3;netSend({t:'clock',time:G.time,weather:G.weather,ev:G.ev.active});}}
 NET.cloudT+=dt;if(NET.cloudT>30){NET.cloudT=0;cloudSave('room:'+NET.room.code,true);cloudSave('solo',true);}}
function netDiff(){const l=[];for(const k in G.layers){const L=G.layers[k];let sh=NET.shadow[k];if(!sh){applyPending(k);NET.shadow[k]=L.o.slice();continue;}
  const o=L.o;for(let i=0;i<o.length;i++)if(o[i]!==sh[i]){sh[i]=o[i];l.push([objKey(k,i),o[i]]);}}
 for(let i=0;i<l.length;i+=1500)netSend({t:'obj',l:l.slice(i,i+1500)});
 const seen=new Set();for(const b of G.blds){seen.add(String(b.id));const s=bldSig(b);if(NET.bsig[b.id]!==s){NET.bsig[b.id]=s;netSend({t:'bld',b});}}
 for(const id in NET.bsig)if(!seen.has(String(id))){delete NET.bsig[id];netSend({t:'bldx',id:isNaN(+id)?id:+id});}
 const fs=new Set();for(const k in G.farms){fs.add(k);const s=farmSig(G.farms[k]);if(NET.fsig[k]!==s){NET.fsig[k]=s;netSend({t:'farm',k,f:G.farms[k]});}}
 for(const k in NET.fsig)if(!fs.has(k)){delete NET.fsig[k];netSend({t:'farm',k,f:null});}}
/* 다른 플레이어 그리기 */
function drawPeers(ents){if(!NET.room)return;for(const id in NET.peers){const p=NET.peers[id];if(p.lk!=G.lk)continue;
 if(p.pp)for(const q of p.pp){const pc=typeof COLL_BY_ID!='undefined'&&COLL_BY_ID[q[0]];if(!pc||!pc.cre)continue;const sp=pc.cre;
  ents.push([q[2],()=>{CX.drawImage(SPR.get('shadow'),Math.round(q[1]-8*sp.W/16),Math.round(q[2]-4*sp.W/16),16*sp.W/16,8*sp.W/16);drawAt(SPR.get('cre:'+q[0]+':'+(q[3]||0)+':'+(q[4]||0)),q[1],q[2]);}]);}ents.push([p.ry,()=>{
  const an=PIDX[p.anim]?p.anim:'idle',n=PIDX[an].n,f=Math.floor(p.af||0)%n,[sx,sy]=playerFrame(an,p.dir||0,f);const x=Math.round(p.rx-12),y=Math.round(p.ry-28);
  const mo=typeof MOUNT!='undefined'&&MOUNT.peer(p);let ty=y;
  if(mo){const mv=an=='walk'||an=='run';MOUNT.drawOn(p.rx,p.ry,p.dir||0,mv?Math.floor((p.af||0)*.9)%2:0,mo.c,mo.m,null,dy=>{const yy=Math.round(p.ry-dy-28);ty=yy;CX.drawImage(SPR.get('player'),sx,sy,24,28,x,yy,24,28);drawAccOn(x,yy,p.dir||0,an,p.cos);});}
  else{CX.drawImage(SHD(),Math.round(p.rx-8),Math.round(p.ry-3),16,6);CX.drawImage(SPR.get('player'),sx,sy,24,28,x,y,24,28);drawAccOn(x,y,p.dir||0,an,p.cos);}
  nameTag(p.name,p.rx,ty-2,'#9ae0ff');if(p.say&&RT.time-p.sayT<5)bubble(p.say,p.rx,ty-12);}]);}
 if(RT.say&&RT.time-RT.sayT<5){const P=G.p;ents.push([P.y+.1,()=>bubble(RT.say,P.x,P.y-42)]);}}
function nameTag(s,x,y,col){CX.save();CX.font='5px "Galmuri11",monospace';CX.textAlign='center';const w=CX.measureText(s).width+4;CX.fillStyle='rgba(14,16,25,.72)';CX.fillRect(Math.round(x-w/2),y-6,Math.ceil(w),7);CX.fillStyle=col;CX.fillText(s,Math.round(x),y);CX.restore();}
function bubble(s,x,y){CX.save();CX.font='5px "Galmuri11",monospace';CX.textAlign='center';const w=Math.min(90,CX.measureText(s).width+6);CX.fillStyle='#f6f0dc';CX.fillRect(Math.round(x-w/2),y-8,Math.ceil(w),9);CX.fillRect(Math.round(x)-1,y+1,3,2);CX.fillStyle='#0e1019';CX.fillText(s.length>24?s.slice(0,23)+'…':s,Math.round(x),y-1);CX.restore();}
/* 채팅 입력 */
function openChat(){if(!NET.room)return false;let el=$('#chatin');if(!el){el=document.createElement('input');el.id='chatin';el.maxLength=120;el.placeholder='메시지';document.body.appendChild(el);
  el.addEventListener('keydown',e=>{e.stopPropagation();if(e.key=='Enter'){const s=el.value.trim();if(s)netSend({t:'chat',s});el.value='';el.classList.remove('show');el.blur();}else if(e.key=='Escape'){el.value='';el.classList.remove('show');el.blur();}});}
 el.classList.add('show');el.focus();return true;}
/* 방 정보 표시 (미니맵 아래) */
function roomBadge(){let el=$('#roombadge');if(!NET.room){if(el)el.remove();return;}if(!el){el=document.createElement('div');el.id='roombadge';$('#game-ui').appendChild(el);}
 const names=[NET.name,...Object.values(NET.peers).map(p=>p.name)];el.innerHTML=`<b>방 ${NET.room.code}</b> ${NET.ws?'':'<span class="warn">연결 끊김</span>'}<br>${names.map(esc).join(', ')}<br><small>Enter: 채팅</small>`;}
/* 로그인 후 새 게임/이어하기는 항상 새 멀티플레이 방에 연결 */
async function startAccountRoom(mode,seed){
 if(!NET.token)throw new Error('먼저 로그인해야 한다.');
 const room=await roomCreate();NET.room={code:room.code,seed:room.seed};NET.peers={};
 if(mode==='continue'){
  let sv=await cloudLoad('solo');if(!sv)sv=await loadSave();
  if(!sv)throw new Error('이어할 저장이 없다. 새 게임을 시작한다.');
  G=restore(sv);beginGame();G.room=room.code;
 }else{startNew(seed||room.seed);G.room=room.code;}
 if(!G.nextB||G.nextB<1e6)G.nextB=1e6+Math.floor(Math.random()*9e8);
 await netConnect();UI.toast(`방 ${room.code}에 연결했다.`,'big');
}
/* 시작 화면: 로그인하면 계정 저장을 자동으로 복구 */
async function restoreAccountSave(){
 const cloud=await cloudLoad('solo');
 const local=await loadSave();
 const cloudAt=cloud&&(+cloud.savedAt||0),localAt=local&&(+local.savedAt||0);
 if(cloud&&(!local||cloudAt>=localAt)){
  G=restore(cloud);beginGame();UI.toast(`계정 저장을 불러왔다. (${gDay()+1}일차)`,'ok');return true;
 }
 if(local){
  G=restore(local);beginGame();
  const ok=await cloudSaveSnapshot(local,'solo',true);
  UI.toast(ok?'기기 저장을 계정에 동기화했다.':'기기 저장을 불러왔다. 계정 동기화에는 실패했다.','warn');return true;
 }
 return false;
}
function onlineUI(){const box=$('#online');if(!box)return;if(!netOn()){box.innerHTML='<p class="omsg err">서버에 연결할 수 없다.</p>';return;}
 const msg=(t,bad)=>{const m=box.querySelector('.omsg');if(m){m.textContent=t;m.classList.toggle('err',!!bad);}};
 if(!NET.token){box.innerHTML=`<div class="osub">로그인</div><div class="orow"><input id="o-name" placeholder="닉네임" maxlength="12" autocomplete="username" aria-label="닉네임"><input id="o-pass" type="password" placeholder="비밀번호" maxlength="64" autocomplete="current-password" aria-label="비밀번호"></div>
  <div class="orow"><button id="o-login">로그인</button><button id="o-reg">가입</button></div><div class="omsg"></div>`;
  $('#btn-new').disabled=true;$('#btn-cont').disabled=true;
  const go=kind=>async()=>{const name=$('#o-name').value.trim(),pass=$('#o-pass').value;if(!name||!pass){msg('닉네임과 비밀번호를 입력해야 한다.',1);return;}msg('로그인하는 중이다.');$('#o-login').disabled=$('#o-reg').disabled=true;
   try{await netAuth(kind,name,pass);onlineUI();const sv=await cloudLoad('solo');$('#btn-new').disabled=false;$('#btn-cont').disabled=!sv;$('#btn-cont').textContent=sv?`이어하기 · ${Math.floor(sv.time/DAY)+1}일차`:'이어하기';msg('');}
   catch(e){msg(e.message,1);$('#o-login').disabled=$('#o-reg').disabled=false;}};
  $('#o-login').onclick=go('login');$('#o-reg').onclick=go('register');return;}
 box.innerHTML=`<div class="osub"><b>${esc(NET.name)}</b> · 계정에 자동 저장</div><div class="orow"><button id="o-out">다른 계정으로 로그인</button></div><div class="omsg"></div>`;
 $('#o-out').onclick=()=>{netLogout();onlineUI();};
 $('#btn-new').disabled=false;$('#btn-cont').disabled=true;
 cloudLoad('solo').then(sv=>{if($('#btn-cont')){$('#btn-cont').disabled=!sv;$('#btn-cont').textContent=sv?`이어하기 · ${Math.floor(sv.time/DAY)+1}일차`:'이어하기';}}).catch(e=>{if(e.status==401||e.status==403){netLogout();onlineUI();const m=$('#online .omsg');if(m){m.textContent=e.status==403?e.message:'로그인이 끝났거나 없는 계정이다. 다시 로그인한다.';m.classList.add('err');}return;}const m=box.querySelector('.omsg');if(m){m.textContent='저장을 확인하지 못했다. '+e.message;m.classList.add('err');};});
}
