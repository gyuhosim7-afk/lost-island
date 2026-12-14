'use strict';
/* ===== 원석 · 감정 · 장신구 =====
   지하 동굴에서 바위·광맥을 캐면 등급 있는 원석이 나온다(깊을수록 좋은 등급). 아주 드물게 신비한 원석.
   보석 공방에서 금속을 내고 감정 → 보석(종류·품질). 보석으로 반지·목걸이·머리장식을 만들어 착용하면 효과 + 외형. */
const RGR=[{n:'하급',c:'#b8b8b8'},{n:'중급',c:'#6ad06a'},{n:'상급',c:'#5aa8ff'},{n:'최상급',c:'#c070ff'},{n:'신비한',c:'#ffb040'}];
const APPRAISE_COST=[['iron',1],['iron',2],['gold',1],['gold',2],['gold',3]];
const GEMK={
 ruby:{n:'루비',c:'e8404a',fx:'체력 자연 회복',k:'hpReg',v:.03},
 sapphire:{n:'사파이어',c:'4a86f0',fx:'목마름 감소',k:'thi',v:.05},
 emerald:{n:'에메랄드',c:'3ac870',fx:'배고픔 감소',k:'hun',v:.05},
 amethyst:{n:'자수정',c:'a060e8',fx:'피로 감소',k:'fat',v:.06},
 topaz:{n:'황옥',c:'f0c040',fx:'이동 속도',k:'spd',v:.025},
 star:{n:'별의 눈물',c:'fff2a0',fx:'빛 + 연구 점수 + 원석 행운',k:'star',v:1,rare:1},
 dragon:{n:'용의 심장',c:'ff6a1a',fx:'체온 유지 + 공격력',k:'dragon',v:1,rare:1}};
const GEMQ=['','거친','맑은','빛나는','완벽한','전설의'];
const ACCT={ring:{n:'반지',m:1,gems:1,cost:{iron:1}},neck:{n:'목걸이',m:1.3,gems:1,cost:{gold:1,rope:1}},head:{n:'머리장식',m:1.6,gems:2,cost:{gold:2}}};
const ACCSLOTS=['head','neck','ring'];
// 아이템 등록
RGR.forEach((r,i)=>IT('rough_'+i,r.n+' 원석','res','rough:'+i,{desc:`지하 광산에서 캔 ${r.n} 원석. 보석 공방에서 감정하면 어떤 보석인지 알 수 있다. 감정 비용: ${ITEMS[APPRAISE_COST[i][0]]?.name||APPRAISE_COST[i][0]} ${APPRAISE_COST[i][1]}개.`}));
for(const k in GEMK){const g=GEMK[k];for(let q=1;q<=5;q++){if(!g.rare&&q==5&&k!='ruby'&&k!='topaz'&&k!='sapphire'&&k!='emerald'&&k!='amethyst')continue;
 IT(`gem_${k}_${q}`,`${GEMQ[q]} ${g.n}`,'mat','gem:'+g.c+':'+q,{gem:{k,q},desc:`감정된 보석. 장신구로 만들면: ${g.fx}. 품질이 높을수록 효과가 크다.`});
 for(const s in ACCT)IT(`acc_${s}_${k}_${q}`,`${GEMQ[q]} ${g.n} ${ACCT[s].n}`,'acc','acc:'+s+':'+g.c+':'+q,{acc:{s,k,q},stack:1,desc:`착용: ${accDesc(s,k,q)}. 사용하면 착용한다.`});}}
BD('jewel','보석 공방','시설',2,1,{plank:10,stone:8,iron:3,crystal:1},{d:'원석 감정(금속 비용)과 보석 세공. 장신구를 만들어 착용하면 능력이 오른다.'});
/* 효과 계산 */
function accEff(s,k,q){const g=GEMK[k],m=ACCT[s].m*q,o={};
 if(g.k=='star'){o.light=1.2*m;o.rp=.03*m;o.luck=.15*m;}else if(g.k=='dragon'){o.warm=.08*m;o.dmg=Math.ceil(m/2);}else o[g.k]=g.v*m;return o;}
function accDesc(s,k,q){const o=accEff(s,k,q),t=[];const P=v=>Math.round(v*100)+'%';
 if(o.hpReg)t.push(`체력 회복 +${(o.hpReg*60).toFixed(1)}/분`);if(o.thi)t.push(`목마름 -${P(o.thi)}`);if(o.hun)t.push(`배고픔 -${P(o.hun)}`);if(o.fat)t.push(`피로 -${P(o.fat)}`);if(o.spd)t.push(`이동 속도 +${P(o.spd)}`);
 if(o.light)t.push(`빛 ${o.light.toFixed(1)}칸`);if(o.rp)t.push(`연구 점수 +${P(o.rp)}`);if(o.luck)t.push(`원석 행운 +${P(o.luck)}`);if(o.warm)t.push(`체온 유지 ${P(o.warm)}`);if(o.dmg)t.push(`공격력 +${o.dmg}`);return t.join(', ');}
let ACCST=null;
function accStats(){if(ACCST)return ACCST;const o={hpReg:0,thi:0,hun:0,fat:0,spd:0,light:0,rp:0,luck:0,warm:0,dmg:0};const a=G&&G.p.acc;
 if(a)for(const s of ACCSLOTS){const it=a[s]&&ITEMS[a[s]];if(!it)continue;const e=accEff(it.acc.s,it.acc.k,it.acc.q);for(const k in e)o[k]+=e[k];}
 for(const k of['thi','hun','fat'])o[k]=Math.min(.6,o[k]);o.warm=Math.min(.8,o.warm);return ACCST=o;}
function accDirty(){ACCST=null;}
/* 착용/해제 */
function equipAcc(id){const it=ITEMS[id];if(!it||!it.acc||!INV.count(id))return;const p=G.p;p.acc=p.acc||{};const s=it.acc.s,old=p.acc[s];INV.remove(id,1);p.acc[s]=id;
 if(old){const l=INV.add(old,1,true);if(l)dropItem(old,1);}accDirty();sfx('craft');UI.toast(`${it.name} 착용 — ${accDesc(s,it.acc.k,it.acc.q)}`,'ok');FXR.world('collectBurst',p.x,p.y-14,{palette:gemRamp(it.acc.k)});UI.dirty();}
function unequipAcc(s){const p=G.p;if(!p.acc||!p.acc[s])return;const id=p.acc[s];if(INV.add(id,1,true)){UI.toast('가방에 자리가 없습니다.','warn');return;}p.acc[s]=null;accDirty();UI.toast(`${ITEMS[id].name} 해제`);UI.dirty();}
function gemRamp(k){const c='#'+GEMK[k].c;return['#10101a',sh(c,.35),sh(c,.55),sh(c,.8),c,sh(c,1.3),sh(c,1.6),'#ffffff'];}
/* 채굴 → 원석 */
const ROUGH_SRC={rock:.2,bigrock:.45,ore_iron:.32,ore_coal:.25,ore_gold:.4,ore_crystal:.5,ore_void:.6,pillar_b:.2,icecryst:.15};
function mineRough(L,tx,ty,d){const ch=ROUGH_SRC[d.key];if(!L.depth||ch==null)return;const luck=accStats().luck;if(Math.random()>ch*(1+luck*.5))return;
 const dep=L.depth,rare=.009*(1+.5*(dep-1))*(1+luck);let g;
 if(Math.random()<rare)g=4;else{const w=[Math.max(10,60-dep*12),28+dep*2,10+dep*5,2+dep*2.5+luck*4];let r=Math.random()*w.reduce((a,b)=>a+b);g=0;while(r>w[g]){r-=w[g];g++;}}
 INV.add('rough_'+g,1);const x=tx*TS+8,y=ty*TS+8;
 if(g>=3){FXR.world('lootBeam',x,y+6,{palette:['#10101a',sh(RGR[g].c,.4),sh(RGR[g].c,.6),sh(RGR[g].c,.8),RGR[g].c,sh(RGR[g].c,1.3),sh(RGR[g].c,1.6),'#ffffff']},{life:2.5});sfx('rare');}
 else FXR.world('collectBurst',x,y,{palette:['#10101a',sh(RGR[g].c,.4),sh(RGR[g].c,.6),sh(RGR[g].c,.8),RGR[g].c,sh(RGR[g].c,1.3),sh(RGR[g].c,1.6),'#ffffff']});
 if(g==4){UI.toast('✨ 믿을 수 없어! 신비한 원석을 캐냈다! 보석 공방에서 감정해 보자.','big');FXR.screen('levelUp',{text:'MYSTERY ORE!'});}
 else if(g>=2)UI.toast(`${RGR[g].n} 원석을 캐냈다!`,g==3?'big':'ok');else floatText(RGR[g].n+' 원석','#ddd');}
/* 감정 */
function appraise(g){const id='rough_'+g;if(!INV.count(id))return;const[cm,cn]=APPRAISE_COST[g];if(INV.count(cm)<cn){UI.toast(`감정 비용이 부족합니다: ${ITEMS[cm].name} ${cn}개`,'warn');sfx('no');return;}
 INV.remove(cm,cn);INV.remove(id,1);let k,q;
 if(g==4){k=Math.random()<.5?'star':'dragon';q=Math.random()<.3?5:4;}
 else{if(g==0&&Math.random()<.15){INV.add('stone',2);UI.toast('감정 결과… 그냥 평범한 돌이었다. (돌 ×2)','warn');sfx('no');UI.dirty();return;}
  const ks=Object.keys(GEMK).filter(k=>!GEMK[k].rare);k=ks[Math.floor(Math.random()*ks.length)];q=g+1;const r=Math.random();if(r<.2)q--;else if(r>.85)q++;q=clamp(q,1,g==3?5:4);}
 const gid=`gem_${k}_${q}`;INV.add(gid,1,true);const P=G.p,pal=gemRamp(k);
 FXR.world(q>=4?'manaBurst':'collectBurst',P.x,P.y-14,{palette:pal});if(q>=4)FXR.world('lootBeam',P.x,P.y+2,{palette:pal},{life:3});
 sfx(q>=4?'rare':'disc');UI.toast(`감정 결과: ${ITEMS[gid].name}! (${GEMK[k].fx})`,q>=4?'big':'ok');gainRP(2+q*q,'appraise');UI.dirty();}
/* 세공 */
function accCost(s,gem){const c=Object.assign({},ACCT[s].cost);c[gem]=(c[gem]||0)+ACCT[s].gems;return c;}
function makeAcc(s,gem){const it=ITEMS[gem];if(!it||!it.gem)return;const c=accCost(s,gem);if(!INV.has(c)){UI.toast('재료가 부족합니다.','warn');sfx('no');return;}
 for(const k in c)INV.remove(k,c[k]);const id=`acc_${s}_${it.gem.k}_${it.gem.q}`;INV.add(id,1,true);sfx('craft');UI.toast(`${ITEMS[id].name} 완성! 사용하면 착용합니다.`,'ok');FXR.world('collectBurst',G.p.x,G.p.y-14,{palette:gemRamp(it.gem.k)});UI.dirty();}
/* 패널 */
UI.P_jewel=function(){const p=G.p,cnt=id=>INV.count(id);let h=`<div class="cols jw"><div><div class="sub">💎 원석 감정</div>`;let any=0;
 RGR.forEach((r,g)=>{const n=cnt('rough_'+g);if(!n)return;any=1;const[cm,cn]=APPRAISE_COST[g],ok=cnt(cm)>=cn;
  h+=`<div class="jwrow">${img('ic:rough:'+g,32)}<div><b style="color:${r.c}">${r.n} 원석</b> ×${n}<br><span class="dim">비용: ${ITEMS[cm].name} ${cn}개 (보유 ${cnt(cm)})</span></div><button data-act="jw" data-v="ap:${g}" ${ok?'':'disabled'}>감정</button></div>`;});
 if(!any)h+=`<p class="dim">원석이 없습니다. <b>지하 동굴</b>에서 바위나 광맥을 캐면 원석이 나와요. 깊은 층일수록 좋은 등급이 잘 나옵니다.</p>`;
 h+=`<p class="dim">등급: ${RGR.map(r=>`<span style="color:${r.c}">${r.n}</span>`).join(' · ')}<br>신비한 원석은 극히 드물게 나오며 전설급 보석이 됩니다.</p>`;
 h+=`<div class="sub">👑 착용 중</div>`;for(const s of ACCSLOTS){const id=p.acc&&p.acc[s],it=id&&ITEMS[id];
  h+=`<div class="jwrow">${it?img(it.ic,32):'<div class="jwempty"></div>'}<div><b>${ACCT[s].n}</b> ${it?esc(it.name):'<span class="dim">비어 있음</span>'}${it?`<br><span class="dim">${accDesc(s,it.acc.k,it.acc.q)}</span>`:''}</div>${it?`<button data-act="jw" data-v="un:${s}">해제</button>`:''}</div>`;}
 h+=`</div><div><div class="sub">🔨 보석 세공</div>`;const gems=[...new Set(p.inv.filter(s=>s&&ITEMS[s.id]&&ITEMS[s.id].gem).map(s=>s.id))];
 if(!gems.length)h+=`<p class="dim">감정한 보석이 없습니다.</p>`;
 for(const gid of gems){const it=ITEMS[gid];h+=`<div class="jwgem">${img(it.ic,32)}<div><b>${esc(it.name)}</b> ×${cnt(gid)}<br><span class="dim">${GEMK[it.gem.k].fx}</span></div></div><div class="jwmk">`;
  for(const s in ACCT){const c=accCost(s,gid),ok=INV.has(c);h+=`<button data-act="jw" data-v="mk:${s}:${gid}" ${ok?'':'disabled'} title="${esc(accDesc(s,it.gem.k,it.gem.q))}">${ACCT[s].n}<small>${Object.entries(c).map(([k,n])=>`${k==gid?'보석':ITEMS[k].name} ${n}`).join(', ')}</small></button>`;}h+='</div>';}
 h+=`<p class="dim">반지 ×1 · 목걸이 ×1.3 · 머리장식 ×1.6 배의 효과. 같은 부위는 하나만 착용됩니다.</p></div></div>`;return h;};
function jewelAct(v){const[a,b,c]=v.split(':');if(a=='ap')appraise(+b);if(a=='un')unequipAcc(b);if(a=='mk')makeAcc(b,c);UI.keepScroll=true;UI.renderPanel();}
/* 캐릭터 위 장신구 그리기 (x,y = 캐릭터 그림 왼쪽 위) */
function accVis(acc){if(!acc)return'';return ACCSLOTS.map(s=>{const it=acc[s]&&ITEMS[acc[s]];return it?s[0]+GEMK[it.acc.k].c+it.acc.q:'';}).join('|');}
function drawAccOn(x,y,dir,an,vis){if(!vis)return;const hy=an=='sleep'?y+10:y;for(const v of vis.split('|')){if(!v)continue;const s=v[0],c='#'+v.slice(1,7),q=+v[7],gold='#ffd84a',gd='#b88a1a';
 if(s=='h'){const cx=x+12,ty=hy+2;R(CX,gd,cx-4,ty+2,9,1);R(CX,gold,cx-4,ty+1,9,1);Pp(CX,gold,cx-4,ty);Pp(CX,gold,cx,ty-1);Pp(CX,gold,cx+4,ty);Pp(CX,gold,cx-2,ty);Pp(CX,gold,cx+2,ty);R(CX,c,cx,ty,1,2);if(q>=4&&Math.sin(RT.time*3)>.7)Pp(CX,'#fff',cx+1,ty-1);}
 else if(s=='n'&&dir!=2&&an!='sleep'){const cx=x+12+(dir==1?-1:dir==3?1:0),ny=hy+13;Pp(CX,gold,cx-2,ny-1);Pp(CX,gold,cx+2,ny-1);Pp(CX,gold,cx-1,ny);Pp(CX,gold,cx+1,ny);R(CX,c,cx,ny,1,2);}
 else if(s=='r'&&Math.sin(RT.time*2.3+x)>.85){Pp(CX,'#fff',x+(dir==1?7:17),hy+18);Pp(CX,c,x+(dir==1?7:17),hy+19);}
 if(q>=5&&Math.random()<.04)spawnParts(x+12+(Math.random()-.5)*14,hy+6+Math.random()*16,c,1,'star');}}
/* 아이콘 */
ICONS.rough=(g,gr)=>{const c=RGR[+gr].c;E(g,'#6a6a72',8,10,6,4.5);E(g,'#8a8a94',7,9,5,3.6);E(g,'#a8a8b2',6,8,2.5,1.6);Tri(g,c,9,5,7,10,12,10);Tri(g,sh(c,1.35),9,5,8,8,10,8);Pp(g,'#fff',9,6);if(+gr>=3){Pp(g,c,3,4);Pp(g,c,13,3);Pp(g,'#fff',12,13);}if(+gr==4){Pp(g,'#fff',2,10);Pp(g,c,14,8);}};
ICONS.gem=(g,c,q)=>{c='#'+c;Tri(g,sh(c,.6),8,14,2,6,14,6);R(g,c,4,3,8,3);Tri(g,c,2,6,4,3,4,6);Tri(g,c,14,6,12,3,12,6);Tri(g,sh(c,.8),8,14,5,6,11,6);R(g,sh(c,1.4),5,4,6,1);Pp(g,'#fff',6,4);if(+q>=3)Pp(g,'#fff',10,7);if(+q>=4){Pp(g,sh(c,1.6),1,2);Pp(g,sh(c,1.6),14,12);}if(+q>=5){Pp(g,'#fff',1,12);Pp(g,'#fff',14,1);}};
ICONS.acc=(g,s,c,q)=>{c='#'+c;const gold='#ffd84a',gd='#b88a1a';
 if(s=='ring'){E(g,gd,8,10,5,4);E(g,'rgba(0,0,0,0)',8,10,3,2);g.clearRect(5,9,6,3);R(g,gold,3,8,2,4);R(g,gold,11,8,2,4);R(g,gold,5,13,6,1);Tri(g,c,8,2,5,6,11,6);Tri(g,sh(c,.7),8,8,5,6,11,6);Pp(g,'#fff',7,4);}
 else if(s=='neck'){for(let i=0;i<9;i++){const a=Math.PI*(.15+i*.0875);Pp(g,i%2?gold:gd,8+Math.cos(a)*6,2+Math.sin(a)*6);}R(g,gold,7,8,2,2);Tri(g,c,8,9,5,12,11,12);Tri(g,sh(c,.7),8,15,5,12,11,12);Pp(g,'#fff',7,11);}
 else{R(g,gd,2,11,12,2);R(g,gold,2,10,12,1);Tri(g,gold,2,10,2,4,5,10);Tri(g,gold,6,10,8,2,10,10);Tri(g,gold,11,10,14,4,14,10);R(g,c,7,7,2,3);Pp(g,'#fff',7,7);Pp(g,c,3,8);Pp(g,c,12,8);}
 if(+q>=4){Pp(g,'#fff',1,1);Pp(g,'#fff',14,14);}};
/* 공방 건물 그림 */
BGEN.jewel=(rot)=>mkS(32,24,g=>{R(g,WDD,3,12,3,11);R(g,WDD,26,12,3,11);planks(g,1,8,30,6);R(g,WDD,1,13,30,1);
 R(g,'#3a2a4a',3,4,10,4);R(g,'#5a4a6a',3,4,10,1);E(g,'#e8404a',5,6,1.2,1);E(g,'#4a86f0',8,6,1.2,1);E(g,'#3ac870',11,6,1.2,1);
 R(g,MET,20,2,2,6);R(g,METD,18,7,6,1);E(g,'#bfe8ff',23,3,2.4,2.4);E(g,'#ffffff',22,2,.8,.8);R(g,'#c8b070',15,6,3,2);Pp(g,'#fff2a0',16,5);R(g,WDL,4,15,5,5);R(g,WD,24,15,5,5);});
/* ===== 뜻밖의 보석: 낚시·곤충채집·삽질·거대 고목·발굴 흔적에서 극히 드물게 감정된 보석이 바로 나온다 =====
   품질: 거친 50% · 맑은 30% · 빛나는 14% · 완벽한 5% · 전설의 1%, 종류: 기본 5종 (4%는 별의 눈물/용의 심장) */
const GEM_SRC={fish:.006,net:.006,dig:.003,bigtree:.012,spot:.03,crack:.35};
function rollGemQ(){const r=Math.random();return r<.5?1:r<.8?2:r<.94?3:r<.99?4:5;}
function rareGem(src,x,y){const ch=(GEM_SRC[src]||0)*(1+accStats().luck);if(!(Math.random()<ch))return null;
 let k;if(Math.random()<.04)k=Math.random()<.5?'star':'dragon';else{const ks=Object.keys(GEMK).filter(k=>!GEMK[k].rare);k=ks[Math.floor(Math.random()*ks.length)];}
 const q=rollGemQ(),id=`gem_${k}_${q}`;if(!ITEMS[id])return null;INV.add(id,1,true);const pal=gemRamp(k);G.flags.luckyGems=(G.flags.luckyGems||0)+1;
 FXR.world('lootBeam',x,y+6,{palette:pal},{life:3});FXR.world('manaBurst',x,y,{palette:pal});FXR.screen('levelUp',{text:q>=4?'LEGENDARY GEM!':'RARE GEM!'});sfx('rare');RT.shakeScreen=Math.max(RT.shakeScreen||0,.2);G.p.cheerT=1.6;
 const where={fish:'낚싯바늘에',net:'채집망 속에',dig:'흙 속에',bigtree:'고목의 옹이 속에',spot:'흙 속 깊이',crack:'잊힌 상자 속에'}[src]||'';
 UI.toast(`💎 믿을 수 없어! ${where} ${ITEMS[id].name}이(가) 반짝이고 있었다! (${GEMK[k].fx})`,'big');UI.dirty();return id;}
