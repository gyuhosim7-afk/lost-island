'use strict';
/* ===== 초반 길잡이 튜토리얼 =====
   단계마다 할 일 + 화면 화살표(가장 가까운 대상) + 조작법. 첫 퀘스트(돌도끼+모닥불)까지 이끈다.
   G.tut: 현재 단계 번호, 'off' = 끝남/건너뜀 */
const TUT=[
 {n:'난파선 뒤지기',d:'바로 옆 난파선 잔해에 다가가 <b>E</b>를 눌러 쓸만한 물건을 챙기세요.',done:g=>g.flags.wreck,obj:['wreck']},
 {n:'나무 모으기',d:'바닥의 <b>유목</b>은 맨손으로 주울 수 있어요. 다가가서 <b>Space</b>(태블릿: <b>사용</b>)를 누르세요.',goal:['wood',3],obj:['driftwood','bush']},
 {n:'섬유 모으기',d:'<b>풀</b>이나 <b>덤불</b>을 맨손으로 뜯으면 섬유가 나와요.',goal:['fiber',2],obj:['grass','bush','reed']},
 {n:'돌 모으기',d:'바닥의 회색 <b>돌멩이</b>를 주우세요. 큰 바위는 나중에 곡괭이로 캘 수 있어요.',goal:['stone',3],obj:['pebble']},
 {n:'돌도끼 만들기',d:'<b>C</b>(또는 오른쪽 <b>제작</b> 버튼)를 눌러 <b>돌도끼</b>를 만드세요.',done:g=>g.flags.crafted_axe_stone||INV.count('axe_stone')>0,menu:'craft'},
 {n:'도끼 들기',d:'아래 단축칸에서 <b>돌도끼</b>를 누르거나 숫자키로 고르세요.',done:g=>{const s=INV.sel();return s&&s.id=='axe_stone';},skipIf:g=>!INV.count('axe_stone')},
 {n:'나무 베기',d:'도끼를 든 채 <b>나무</b> 앞에서 <b>Space</b>를 여러 번! 모닥불에 나무 5개가 필요해요.',goal:['wood',5],obj:['tree','palm','jungletree','pine']},
 {n:'돌 더 모으기',d:'모닥불에는 돌 3개가 필요해요. 돌멩이를 더 주우세요.',goal:['stone',3],obj:['pebble']},
 {n:'모닥불 짓기',d:'<b>B</b>(또는 <b>건축</b> 버튼) → 모닥불을 고르고 땅을 눌러 지으세요. 밤의 추위와 어둠을 막아줘요.',done:g=>g.blds.some(b=>b.t=='campfire'),menu:'build'},
 {n:'먹고 마시기',d:'배고픔·목마름 막대를 지켜보세요. <b>열매 덤불</b>에서 열매를 따고, 연못 앞에서 <b>E</b>로 물을 마실 수 있어요.',done:g=>g.tutAte,obj:['berrybush'],note:'열매나 음식을 한 번 먹으면 끝나요'},
];
const TUTX={arrow:null};
function tutCur(){if(!G||G.tut=='off'||G.tut==null)return null;return TUT[G.tut]||null;}
function tutStart(){G.tut=0;G.tutAte=0;}
function tutSkip(){G.tut='off';UI.dirty();UI.toast('튜토리얼을 껐습니다. 퀘스트 안내는 계속 보여요.');}
function tutTick(){const s=tutCur();if(!s)return;
 if(s.skipIf&&s.skipIf(G)){G.tut++;UI.dirty();return;}
 const ok=s.done?s.done(G):INV.count(s.goal[0])>=s.goal[1];
 if(ok){sfx('disc');G.tut++;const nx=tutCur();if(nx)UI.toast(`✓ ${s.n} — 다음: ${nx.n}`,'ok');else{G.tut='off';UI.toast('튜토리얼 완료! 이제 섬을 자유롭게 탐험하세요. 왼쪽 위 퀘스트가 다음 목표를 알려줘요.','big');FXR.screen('questComplete',{text:'TUTORIAL CLEAR'});}UI.dirty();}}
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
