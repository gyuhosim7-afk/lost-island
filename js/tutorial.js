'use strict';
/* ===== 초반 길잡이 튜토리얼 =====
   단계마다 할 일 + 화면 화살표(가장 가까운 대상) + 조작법. 첫 퀘스트(돌곡괭이+모닥불)와 먹기·물 끓이기까지 이끈다.
   G.tut: 현재 단계 번호, 'off' = 끝남/건너뜀 */
const TUT=[
 {n:'난파선 뒤지기',d:'바로 옆 난파선 잔해에 다가가 <b>E</b>를 눌러 쓸만한 물건을 챙기세요.',done:g=>g.flags.wreck,obj:['wreck']},
 {n:'나무 모으기',d:'바닥의 <b>유목</b>은 맨손으로 주울 수 있어요. 다가가서 <b>Space</b>(태블릿: <b>사용</b>)를 누르세요.',goal:['wood',2],obj:['driftwood','bush']},
 {n:'섬유 모으기',d:'<b>풀</b>이나 <b>덤불</b>을 맨손으로 뜯으면 섬유가 나와요.',goal:['fiber',2],obj:['grass','bush','reed']},
 {n:'돌멩이 줍기',d:'바닥의 회색 <b>돌멩이</b>를 맨손으로 주우세요. (<b>Space</b>)',goal:['stone',3],obj:['pebble']},
 {n:'돌곡괭이 만들기',d:'<b>C</b>(또는 <b>제작</b> 버튼)를 눌러 <b>돌곡괭이</b>를 만드세요.',done:g=>g.flags.crafted_pick_stone||INV.count('pick_stone')>0,menu:'craft'},
 {n:'곡괭이 들기',d:'아래 단축칸에서 <b>돌곡괭이</b>를 누르거나 숫자키로 고르세요.',done:g=>{const s=INV.sel();return s&&s.id=='pick_stone';},skipIf:g=>!INV.count('pick_stone')},
 {n:'바위 캐기',d:'곡괭이를 든 채 <b>바위</b> 앞에서 <b>Space</b>를 여러 번! 돌이 듬뿍 나와요.',done:g=>g.flags.minedRock,obj:['rock','bigrock']},
 {n:'나무 더 모으기',d:'모닥불에 나무 5개가 필요해요. 유목을 줍거나, <b>돌도끼</b>를 만들어 <b>나무</b>를 베세요.',goal:['wood',5],obj:['driftwood','tree','palm','jungletree']},
 {n:'모닥불 짓기',d:'<b>B</b>(또는 <b>건축</b> 버튼) → 모닥불을 고르고 땅을 눌러 지으세요. 밤의 추위와 어둠을 막아줘요.',done:g=>g.blds.some(b=>b.t=='campfire'),menu:'build'},
 {n:'음식 먹기',d:'단축칸에서 <b>열매</b> 같은 음식을 숫자키나 클릭으로 고르고 <b>Space</b>(<b>사용</b>)를 누르면 먹어요. 배고픔 막대가 차요.',enter:g=>{g.tutAte=0;},done:g=>g.tutAte,obj:['berrybush']},
 {n:'물 뜨기',d:'<b>빈 병</b>을 들고 <b>연못</b>(민물)을 바라본 채 <b>Space</b> → <b>떠온 물</b>.',goal:['water_raw',1],note:'바닷물은 못 마셔요. 떠온 물을 그냥 마시면 배탈이 날 수 있어요.'},
 {n:'물 끓이기',d:'<b>모닥불</b> 옆에 서서 <b>C</b> → <b>음식</b> → <b>끓인 물</b>을 만드세요.',done:g=>g.flags.crafted_water_clean,menu:'craft'},
 {n:'끓인 물 마시기',d:'단축칸에서 <b>끓인 물</b>을 고르고 <b>Space</b>로 마시세요. 빈 병은 돌아와요.',enter:g=>{g.tutW=INV.count('water_clean');},done:g=>INV.count('water_clean')<(g.tutW||0),skipIf:g=>g.tutE===g.tut&&!g.tutW&&!INV.count('water_clean')},
];
/* 예전 저장(10단계 튜토리얼) 단계 번호 → 새 번호 */
const TUT_OLD=[0,1,2,3,4,4,7,7,8,9];
const TUTX={arrow:null};
function tutCur(){if(!G||G.tut=='off'||G.tut==null)return null;if(G.tutV!==2){G.tutV=2;if(typeof G.tut=='number')G.tut=TUT_OLD[G.tut]??Math.min(G.tut,TUT.length-1);}return TUT[G.tut]||null;}
function tutStart(){G.tut=0;G.tutAte=0;G.tutV=2;}
function tutSkip(){G.tut='off';UI.dirty();UI.toast('튜토리얼을 껐습니다. 퀘스트 안내는 계속 보여요.');}
function tutTick(){const s=tutCur();if(!s)return;
 if(G.tutE!==G.tut){G.tutE=G.tut;if(s.enter)s.enter(G);}
 if(s.skipIf&&s.skipIf(G)){G.tut++;UI.dirty();return;}
 const ok=s.done?s.done(G):INV.count(s.goal[0])>=s.goal[1];
 if(ok){sfx('disc');G.tut++;const nx=tutCur();if(nx){G.tutE=G.tut;if(nx.enter)nx.enter(G);}if(nx)UI.toast(`✓ ${s.n} — 다음: ${nx.n}`,'ok');else{G.tut='off';UI.toast('튜토리얼 완료! 이제 섬을 자유롭게 탐험하세요. 왼쪽 위 퀘스트가 다음 목표를 알려줘요.','big');FXR.screen('questComplete',{text:'TUTORIAL CLEAR'});}UI.dirty();}}
/* 가장 가까운 대상 오브젝트 */
function tutTarget(){const s=tutCur();if(!s||!s.obj||G.lk!='s')return null;const L=curL(),[px,py]=pTile(),ids=s.obj.map(k=>OID[k]).filter(v=>v!=null);let best=null,bd=1e9;
 for(let r=1;r<=30&&!best;r++)for(let y=py-r;y<=py+r;y++)for(let x=px-r;x<=px+r;x++){if(Math.max(Math.abs(x-px),Math.abs(y-py))!=r||!L.in(x,y))continue;if(ids.includes(L.o[L.i(x,y)])){const d=Math.hypot(x-px,y-py);if(d<bd){bd=d;best={x,y,d};}}}
 return best;}
/* 월드 위 표시: 대상 위 통통 튀는 화살표, 멀면 화면 가장자리 방향 화살표 */
function drawTutArrow(ctx){const s=tutCur();if(!s||!s.obj||G.p.sleeping||UI.blocking())return;if(!TUTX.t||RT.time-TUTX.t>.5){TUTX.t=RT.time;TUTX.arrow=tutTarget();}const a=TUTX.arrow;if(!a)return;
 const tx=a.x*TS+8,ty=a.y*TS-4+Math.sin(RT.time*5)*2,c=RT.cam,on=tx>c.x+6&&tx<c.x+VW-6&&ty>c.y+10&&ty<c.y+VH-6;
 ctx.fillStyle='#ffd84a';ctx.strokeStyle='#3a2200';ctx.lineWidth=1;
 if(on){ctx.beginPath();ctx.moveTo(tx,ty+4);ctx.lineTo(tx-5,ty-2);ctx.lineTo(tx-2,ty-2);ctx.lineTo(tx-2,ty-8);ctx.lineTo(tx+2,ty-8);ctx.lineTo(tx+2,ty-2);ctx.lineTo(tx+5,ty-2);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.globalAlpha=.35+.25*Math.sin(RT.time*5);ctx.strokeStyle='#ffd84a';ctx.strokeRect(a.x*TS+.5,a.y*TS+.5,TS-1,TS-1);ctx.globalAlpha=1;}
 else{const px=G.p.x,py=G.p.y-10,ang=Math.atan2(ty-py,tx-px),r=26,ax=px+Math.cos(ang)*r,ay=py+Math.sin(ang)*r;ctx.save();ctx.translate(ax,ay);ctx.rotate(ang);ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-3,-5);ctx.lineTo(-1,0);ctx.lineTo(-3,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}}
/* HUD 안내 상자 */
function tutHTML(){const s=tutCur();if(!s)return'';const i=G.tut,n=TUT.length;let prog='';if(s.goal){const k=INV.count(s.goal[0]);prog=` <span class="tutn">${Math.min(k,s.goal[1])}/${s.goal[1]} ${esc(ITEMS[s.goal[0]].name)}</span>`;}
 const a=TUTX.arrow;const dist=s.obj&&a&&a.d>3?`<div class="dim">↗ 노란 화살표를 따라가세요 (${Math.round(a.d)}칸)</div>`:'';
 return`<div id="tut"><div class="tuth">🧭 길잡이 ${i+1}/${n}<button id="tutx" title="튜토리얼 끄기">✕</button></div><b>${esc(s.n)}</b>${prog}<div>${s.d}</div>${dist}${s.note?`<div class="dim">${esc(s.note)}</div>`:''}<div class="tutbar"><i style="width:${Math.round(i/n*100)}%"></i></div></div>`;}
/* 안내 상자는 HUD와 따로 (내용이 바뀔 때만 다시 그림) */
function tutBox(){let el=$('#tutbox');const h=G&&$('#game-ui').classList.contains('show')?tutHTML():'';if(!el){if(!h)return;el=document.createElement('div');el.id='tutbox';$('#game-ui').appendChild(el);el.addEventListener('click',e=>{if(e.target.id=='tutx')tutSkip();});}
 if(el._h!==h){el._h=h;el.innerHTML=h;el.style.display=h?'':'none';}}
