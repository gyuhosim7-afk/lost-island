'use strict';
/* ===== 펫 포획 · 동행 · 거점 작업 (기존 야생 생물 스프라이트 재사용) ===== */
const PET_NETS=[
 {id:'pet_net_fiber',name:'섬유 포획망',tier:0,cost:{fiber:8,rope:3,wood:2}},
 {id:'pet_net_stone',name:'돌테 포획망',tier:1,cost:{stone:8,rope:4,fiber:4}},
 {id:'pet_net_iron',name:'철테 포획망',tier:2,cost:{iron:4,leather:2,rope:4}},
 {id:'pet_net_gold',name:'황금 포획망',tier:3,cost:{gold:3,iron:2,leather:3}},
 {id:'pet_net_crystal',name:'수정 포획망',tier:4,cost:{polished_crystal:2,gold:2,rope:4}},
 {id:'pet_net_meteor',name:'운철 포획망',tier:5,cost:{steel:3,meteor_ore:4,polished_crystal:1}},
 {id:'pet_net_void',name:'공허 포획망',tier:6,cost:{c_void_crystal:2,steel:4,polished_crystal:2}},
 /* 전설의 올가미: 연구 Lv.8 이상, 전설 탈것(고대 용·불사조·태초의 새·오로라 순록)을 잡을 수 있는 유일한 도구. 성공률 낮음, 실패해도 소모 */
 {id:'pet_net_legend',name:'전설의 올가미',tier:7,rl:8,legend:true,ic:'lasso',cost:{c_void_crystal:3,c_meteor_iron:4,c_guardian_core:2,steel:6,gold:4}}
];
for(const n of PET_NETS){
 if(!ITEMS[n.id])TOOL(n.id,n.name,n.ic||'net:iron','petnet',n.tier,{stack:20,desc:'체력이 낮아진 야생 생물에게 던져 포획한다. 20개까지 한 칸에 겹쳐 든다.'});
 Object.assign(ITEMS[n.id],{petNet:true,netTier:n.tier,legendNet:!!n.legend,desc:n.legend?'연구 Lv.'+n.rl+' 이상에서 만든다. 전설의 탈것(고대 용·불사조·태초의 새·오로라 순록)을 체력 35% 이하에서 낮은 확률로 포획한다. 다른 생물에게도 쓸 수 있다.':'야생 생물의 체력이 35% 이하일 때 포획을 시도한다.'});
}
/* ---- 작업 키 ---- */
const JOBS=['wood','mine','farm','carry','craft','fire','gather'];
const JOBN={wood:'벌목',mine:'채광',farm:'농사',carry:'운반',craft:'제작',fire:'점화',gather:'채집'};
/* 전설 탈것: 전설의 올가미로만 포획, 작업·거점 배치 불가 */
const PET_LEGENDS=['고대 용','불사조','태초의 새','오로라 순록'];
/* 탈것 목록 (생물 이름 → 종류·속도 배율·탑승 높이 px) */
const PET_MOUNTS={
 '별빛 사슴':{kind:'ground',spd:1.5,h:12},'서리 늑대':{kind:'ground',spd:1.5,h:11},'그림자 표범':{kind:'ground',spd:1.6,h:10},
 '갈기 사자':{kind:'ground',spd:1.4,h:12},'유니콘':{kind:'ground',spd:1.7,h:13},'오로라 순록':{kind:'ground',spd:1.8,h:13},
 '해룡 새끼':{kind:'swim',spd:1.3,h:8},'고대 거북':{kind:'swim',spd:1.1,h:14},
 '보라 비룡':{kind:'fly',spd:1.7,h:16},'고대 용':{kind:'fly',spd:2,h:18},'불사조':{kind:'fly',spd:2.1,h:12},'태초의 새':{kind:'fly',spd:2.2,h:16}
};
const PET_TASKS=Object.assign({auto:'자동'},JOBN); // 옛 UI 호환 (키는 작업 키)
const PET_LVCAP=20;
/* ===== PETS: 적성·속도·배고픔·경험치·이전 ===== */
const PETS={
 OLD:{idle:'auto',logging:'wood',mining:'mine',farming:'farm',gathering:'carry'},
 _apt:{},
 /* 전설 탈것 여부 (종 이름으로 판정 → 저장 데이터에 따로 두지 않는다) */
 isLegend(c){return !!(c&&c.cre&&PET_LEGENDS.includes(c.n));},
 mountOnly(p){return this.isLegend(COLL_BY_ID[p&&p.speciesId]);},
 /* 탈것 정보: sp 는 생물(COLL) 또는 펫 또는 speciesId. {kind,spd,h} 또는 null */
 mountOf(sp){
  const c=typeof sp=='string'?COLL_BY_ID[sp]:sp&&sp.speciesId?COLL_BY_ID[sp.speciesId]:sp&&sp.cre?sp:sp&&sp.c&&sp.c.cre?sp.c:null;
  const m=c&&PET_MOUNTS[c.n];return m?{kind:m.kind,spd:m.spd,h:m.h}:null;
 },
 /* 거점 배치 가능 여부 (탈것 전용이면 토스트) */
 canStation(p,quiet){if(this.mountOnly(p)){if(!quiet)UI.toast('이 펫은 탈것 전용이다.','warn');return false;}return true;},
 /* 포획 가능 여부: 전설 탈것은 전설의 올가미(it.legendNet)로만.
    그 밖에 전설(rar>=6), 유성/오로라/섬의 기원 조건 생물, 생물이 아닌 것은 제외 */
 capturable(c,it){if(this.isLegend(c))return !it||!!it.legendNet;return !!(c&&c.cre&&c.rar<6&&!(c.cond||[]).some(k=>k=='meteor'||k=='aurora'||k=='origin'));},
 /* 적성 공식 (종마다 고정, 같은 종은 항상 같은 값)
    1) 특성에서 작업별 원점수를 계산한다:
       wood  = 몸집(W16/24/32 → 0/1/2) + 사나움(dmg 6+ → 0.8, 12+ → 1.6) + 영역/적대 성향 0.3 + 엄니·뿔·갈기 0.4
       mine  = 골렘 2.5 · 광물 식성 1.5 · 집게/껍질 0.7 · 거북 0.5 · 몸집*0.5 · 가시 0.3
       farm  = 초식 1.5 · 과일 식성 1.1 · 얌전/호기심 0.5 · 작은 몸 0.3 · 슬라임류 0.4 · 느릿한 걸음(spd<1) 0.3
       carry = 날개 1.6 · 빠르기 (spd-1)*2.2 · 작은 몸 0.4 · 얌전한 큰 짐승(낙타·들소류) 0.9 · 호기심 0.2
       craft = 희귀도*0.45 · 호기심 0.8 · 꼬리/손재주(longtail+호기심) 0.6 · 후광 0.5 · 왕관 0.5 · 부엉이/앵무 0.3
       fire  = 후광 0.7 · 이름에 불·용암·태양·불꽃 1.8 · 희귀도*0.3 · 빛무늬 0.5 · 용/뱀류 0.6 · 열을 쓰는 용암·사막 조건 0.4
       gather= 작은 몸 1.0 · 빠르기 (spd-1)*1.2 · 과일/곤충/풀 식성 0.6 · 호기심/얌전 0.4 · 긴 귀·복슬 꼬리·기는 몸 0.4 · 날개 0.3
       + 종 고유 해시 ±0.25 (같은 특성의 종도 서로 다르게)
    2) 포인트 예산을 희귀도로 정한다: [2,3,4,5,6,8][rar] (rar5 가 상한, 종당 작업별 최대 3)
    3) 예산을 한 점씩 탐욕적으로 배분: 매번 (원점수 - 0.85*현재 적성)이 가장 큰 작업에 +1.
       전문가형(한 작업 3)과 만능형(고루 1~2)이 특성에 따라 갈리고, 희귀할수록 합계가 크다. 합계≥2 이므로 최소 한 작업은 반드시 1 이상. */
 _raw(c){
  const k=c.cre,f=k.feat||'',has=t=>f.includes(t),W=k.W,big=W>=32?2:W>=24?1:0,sm=W<=16,dmg=k.dmg||0,spd=k.spd||1;
  const fierce=dmg>=12?1.6:dmg>=6?.8:0,hot=/불|용암|태양|화염/.test(c.n),dragon=/용|히드라|웜/.test(c.n);
  const h=j=>{let x=((c.seed|0)^(j*0x9E3779B1))>>>0;x=Math.imul(x^(x>>>15),2246822519)>>>0;x=(x^(x>>>13))>>>0;return(x%1000)/1000*.5-.25;};
  const calm=k.beh=='calm'||k.beh=='shy',cur=k.beh=='curious';
  return{
   wood:big+fierce+((k.beh=='territorial'||k.beh=='hostile')?.3:0)+((has('tusks')||has('horns')||has('mane'))?.4:0)+h(1),
   mine:(k.arch=='golem'?2.5:0)+(k.diet=='mineral'?1.5:0)+((has('claws')||has('shell'))?.7:0)+(k.arch=='turtle'?.8:0)+(k.arch=='crawl'?.5:0)+big*.5+(has('spikes')?.3:0)+h(2),
   farm:(k.diet=='plant'?1.5:0)+(k.diet=='fruit'?1.1:0)+((calm||cur)?.5:0)+(sm?.3:0)+(k.arch=='blob'?.4:0)+(spd<1?.3:0)+h(3),
   carry:(has('flyer')?1.6:0)+Math.max(0,(spd-1)*2.2)+(sm?.4:0)+((k.beh=='calm'&&big>=1)?.9:0)+(cur?.2:0)+h(4),
   craft:c.rar*.45+(cur?.8:0)+((has('longtail')&&cur)?.6:0)+(has('aura')?.5:0)+(has('crown')?.5:0)+(/부엉이|앵무/.test(c.n)?.3:0)+h(5),
   fire:(has('aura')?.7:0)+(hot?1.8:0)+c.rar*.3+(has('glowmark')?.5:0)+((dragon||k.arch=='snake')?.6:0)+((c.cond||[]).some(x=>x=='depth3'||x=='d')&&hot?.4:0)+h(6),
   gather:(sm?1:0)+Math.max(0,(spd-1)*1.2)+((k.diet=='fruit'||k.diet=='insect'||k.diet=='plant')?.6:0)+((cur||calm)?.4:0)+((has('longears')||has('bushy')||k.arch=='crawl')?.4:0)+(has('flyer')?.3:0)+h(7)
  };
 },
 _aptOf(c){
  if(this._apt[c.id])return this._apt[c.id];
  const raw=this._raw(c),B=[2,3,4,5,6,8][Math.min(5,c.rar)],a={wood:0,mine:0,farm:0,carry:0,craft:0,fire:0,gather:0};
  for(let i=0;i<B;i++){let bj=null,bv=-1e9;for(const j of JOBS){if(a[j]>=3)continue;const v=raw[j]-.85*a[j];if(v>bv){bv=v;bj=j;}}if(!bj)break;a[bj]++;}
  return this._apt[c.id]=Object.freeze(a);
 },
 _apt0:Object.freeze({wood:0,mine:0,farm:0,carry:0,craft:0,fire:0,gather:0}),
 /* 종별로 캐시된 동결 객체를 그대로 돌려준다 (수정 금지). 탈것 전용 전설은 모두 0 */
 apt(p){const c=COLL_BY_ID[p&&p.speciesId];if(!c||!c.cre||this.isLegend(c))return this._apt0;const a=this._aptOf(c);return Object.isFrozen(a)?a:Object.freeze(a);},
 speed(p,job){const a=this.apt(p)[job]|0;if(!a)return 0;return .5*(.6+.25*a)*(1+.05*((p.level||1)-1));},
 tier(p,job){return Math.min(3,this.apt(p)[job]|0);},
 /* 경험치: 레벨 L 에서 다음 레벨까지 필요한 양 */
 need(p){return 4+2*(p.level||1);},
 exp(p,n=1){
  if(!p)return;p.level=p.level||1;if(p.level>=PET_LVCAP){p.exp=0;return;}
  p.exp=(p.exp||0)+n;
  while(p.level<PET_LVCAP&&p.exp>=this.need(p)){p.exp-=this.need(p);p.level++;UI.toast(p.name+' 레벨 업! Lv.'+p.level,'ok');if(typeof sfx=='function')sfx('pick');}
  if(p.level>=PET_LVCAP)p.exp=0;
  if(UI.tab=='pets'||UI.tab=='base')UI.dirty();
 },
 /* 배고픔: 일하는 동안(walk/work) 분당 3, 쉬면 1. 따라오는 펫은 50 아래로 내려가지 않는다.
    거점 펫은 full<40 이면 상자(BASE.takeFood 가 하나를 꺼내 돌려준다)에서 하나 먹는다. full<=0 이면 hungry. */
 needs(p,dt){
  const based=!!p.base,busy=p.state=='work'||p.state=='walk';
  p.full=Math.max(0,Math.min(100,p.full==null?100:p.full));
  p.full-=(busy&&based?3:1)/60*dt;
  if(!based&&p.full<50)p.full=50;
  if(based&&p.full<40&&typeof BASE!='undefined'&&BASE.takeFood){
   p.eatT=(p.eatT||0)-dt;
   if(p.eatT<=0){p.eatT=2;
    const id=BASE.takeFood(); // 이미 상자에서 1개를 꺼냈다 (다시 take 하지 않는다)
    if(id&&ITEMS[id]){const hun=(ITEMS[id].food&&ITEMS[id].food.hun)||6;p.full=Math.min(100,p.full+Math.max(8,hun*1.5));p.hungToast=0;
     if(typeof floatText=='function'&&p.x!=null)try{floatText(p.name+' 냠냠','#9fd');}catch(e){}}}
  }
  if(p.full<=0){p.full=0;if(p.state!='hungry'){p.state='hungry';if(!p.hungToast){p.hungToast=1;UI.toast(p.name+'이(가) 배고파서 일하지 않는다.','warn');}}}
  else if(p.state=='hungry')p.state='idle';
 },
 /* 옛 데이터 이전 + 빠진 필드 기본값 (G 가 바뀔 때마다 한 번) */
 fix(p){
  if(p.base==null)p.base=false;if(!p.job)p.job='auto';if(p.full==null)p.full=100;if(!p.state)p.state='idle';if(p.cur===undefined)p.cur=null;
  p.level=Math.min(PET_LVCAP,p.level||1);p.exp=p.exp||0;
 },
 migratePet(p){
  if('task' in p){const j=this.OLD[p.task]||(JOBS.includes(p.task)?p.task:'auto');p.job=j;p.base=false;p.full=100;p.state='idle';p.cur=null;delete p.task;delete p.workT;}
  this.fix(p);
  if(this.mountOnly(p)){if(p.base){p.base=false;p.follow=true;p.state='idle';}p.job='auto';p.cur=null;}
  if(p.base)p.follow=false;
 },
 /* BASE.station 을 감싸 탈것 전용 펫의 배치를 막는다 (base.js 는 pets.js 뒤에 로드되므로 첫 tick 에서 한 번) */
 hookBase(){
  if(typeof BASE=='undefined'||!BASE.station||BASE.station._pets)return;
  const orig=BASE.station,self=this;
  BASE.station=function(petId,on){const p=(G.pets||[]).find(x=>x.id==petId);if(on&&p&&!self.canStation(p))return false;return orig.apply(this,arguments);};
  BASE.station._pets=1;
 },
 migrate(){for(const p of(G.pets||[]))this.migratePet(p);this._g=G;this.hookBase();}
};
function petChance(c,tier){
 if(PETS.isLegend(c))return c.rar>=6?8:12; // 전설의 올가미로만: 전설 8%, 오로라 순록 12%
 const base=[88,74,58,40,24,12,1][c.rar]||1;
 const bonus=[0,2,3,4,5,6,4][c.rar]||0;
 return Math.min(95,base+bonus*tier/6);
}
function tryCapture(cre,it){
 if(!cre||!it||!it.petNet)return false;
 if(!PETS.capturable(cre.c,it)){UI.toast(PETS.isLegend(cre.c)?'전설의 생물이다. 전설의 올가미로만 포획할 수 있다.':'이 생물은 포획할 수 없다.','warn');return true;}
 const max=cre.sp.hp||1,ratio=cre.hp/max;
 if(ratio>.35){UI.toast('아직 생물이 강하다. 체력을 35% 이하로 낮춰야 한다.','warn');return true;}
 const tier=it.netTier||0,chance=petChance(cre.c,tier);
 INV.remove(it.id,1);
 if(Math.random()*100<chance){
  const id='pet_'+(G.petSeq||1);G.petSeq=(G.petSeq||1)+1;
  G.pets=G.pets||[];
  const pet={id,speciesId:cre.c.id,name:cre.c.n,level:1,exp:0,follow:true,x:cre.x,y:cre.y,lk:cre.lk,dir:cre.dir||0,f:0,ft:0,base:false,job:'auto',full:100,state:'idle',cur:null};
  G.pets.push(pet);
  RT.cre.splice(RT.cre.indexOf(cre),1);
  if(!G.dex[cre.c.id])discover(cre.c.id);
  UI.toast(cre.c.n+(PETS.isLegend(cre.c)?' 포획 성공! 탈것 전용 전설의 펫이다.':' 포획 성공! 펫 관리에서 작업을 지정할 수 있다.'),'big');sfx('pick');
  if(typeof PETUI!='undefined'&&PETUI.firstCapture)PETUI.firstCapture(pet);
 }else{
  UI.toast('포획망이 빗나갔다! ('+Math.round(chance)+'%)','warn');sfx('swish');
 }
 UI.dirty();return true;
}
function craftPetNet(id){
 const n=PET_NETS.find(x=>x.id==id);if(!n)return;
 if(n.rl&&rlvl()<n.rl){UI.toast('연구 Lv.'+n.rl+' 이상이어야 만들 수 있다.','warn');return;}
 if(!INV.has(n.cost)){UI.toast('재료가 부족하다.','warn');return;}
 for(const[k,v]of Object.entries(n.cost))INV.remove(k,v);
 INV.add(n.id,1);UI.toast(n.name+' 제작 완료','ok');sfx('craft');
}
/* task: 작업 키(wood…fire·auto) 또는 옛 키(logging…idle) */
function petTask(id,task){const p=(G.pets||[]).find(x=>x.id==id);if(!p)return;if(PETS.mountOnly(p)){p.job='auto';UI.toast('이 펫은 탈것 전용이다.','warn');return;}const j=PETS.OLD[task]||task;if(j!='auto'&&!JOBS.includes(j))return;p.job=j;p.cur=null;UI.toast(p.name+' · '+(j=='auto'?'자동':JOBN[j]));if(UI.tab=='pets'||UI.tab=='base')UI.dirty();}
function petFollow(id){const p=(G.pets||[]).find(x=>x.id==id);if(!p)return;if(p.base){if(typeof BASE!='undefined'&&BASE.station)BASE.station(id,false);p.base=false;}p.follow=!p.follow;UI.toast(p.name+(p.follow?'이(가) 따라온다.':'이(가) 제자리에 머문다.'));}
function petReleaseNow(id){const i=(G.pets||[]).findIndex(x=>x.id==id);if(i<0)return false;const p=G.pets[i];p.base=false;p.cur=null;G.pets.splice(i,1);UI.toast('펫을 야생으로 돌려보냈다.');UI.dirty();return true;}
function petRelease(id){const p=(G.pets||[]).find(x=>x.id==id);if(!p)return;if(!confirm(p.name+'을(를) 야생으로 돌려보낼까?'))return;petReleaseNow(id);}
function petFollowTick(p,c,dt){
 const near=G.p.dead;if(near)return;
 let dx=G.p.x-p.x,dy=G.p.y-p.y,d=Math.hypot(dx,dy);
 if(p.lk!=G.lk||d>12*TS){p.lk=G.lk;p.x=G.p.x-14;p.y=G.p.y+10;p.state='idle';return;}
 if(d>30){const sp=Math.min(d-22,Math.max(0,c.cre.spd*22))*dt,vx=dx/d*sp,vy=dy/d*sp;moveEnt(p,vx,vy,Math.max(3,c.cre.W*.18),'cre');p.dir=Math.abs(vx)>Math.abs(vy)?(vx<0?1:3):(vy<0?2:0);p.ft=(p.ft||0)+dt*7;p.f=Math.floor(p.ft)%2;p.state='walk';}
 else p.state='idle';
}
function petsTick(dt){
 if(!G||!G.pets)return;
 if(PETS._g!==G)PETS.migrate();
 if(typeof NET!='undefined'&&NET.room){ // 멀티플레이 방에서는 펫 로직을 돌리지 않는다 (거점 펫은 한 번만 따라오게 바꾼다)
  for(const p of G.pets)if(p.base){p.base=false;p.follow=true;p.state='idle';p.cur=null;}
  return;}
 const hasCore=typeof BASE!='undefined'&&BASE.core;
 for(const p of G.pets){
  const c=COLL_BY_ID[p.speciesId];if(!c||!c.cre)continue;
  if('task' in p||p.job===undefined)PETS.migratePet(p);
  if(p.base&&hasCore&&!BASE.core())p.base=false; // 거점이 없으면 따라온다
  if(p.base&&!PETS.canStation(p,1)){p.base=false;p.follow=true;p.state='idle';p.cur=null;} // 탈것 전용
  if(p.base)p.follow=false;
  if(!p.base){if(p.follow)petFollowTick(p,c,dt);else if(p.state!='idle')p.state='idle';}
  PETS.needs(p,dt);
  if(p.base&&p.state!='hungry'&&typeof PETWORK!='undefined'&&PETWORK.tick)PETWORK.tick(p,dt);
 }
}
UI.P_pets=function(){
 const pets=G.pets||[];let h='<p class="dim">기존 섬 생물을 포획해 동행시키거나 거점 작업을 맡길 수 있다. 포획은 생물 체력이 35% 이하일 때 포획망으로 시도한다.</p>';
 h+='<div class="sub">포획망 제작</div><div class="list">';
 for(const n of PET_NETS){const have=INV.count(n.id);h+=`<div class="row"><div class="rinfo"><b>${n.name}</b><div class="ings">${insHTML(n.cost)}</div><div class="dim">등급 ${n.tier+1} · 보유 ${have}</div></div><div class="rbtn"><button data-act="petcraft" data-v="${n.id}" ${INV.has(n.cost)&&(!n.rl||rlvl()>=n.rl)?'':'disabled'}>제작</button></div></div>`;}
 h+='</div><div class="sub">보유 펫 ('+pets.length+')</div>';
 if(!pets.length)h+='<p class="dim">아직 포획한 펫이 없다. 야생 생물의 체력을 낮춘 뒤 포획망을 사용해 보자.</p>';
 for(const p of pets){const c=COLL_BY_ID[p.speciesId],rar=c?c.rar:0;h+=`<div class="row petrow"><div>${img('cre:'+p.speciesId+':0:0',48)}</div><div class="rinfo"><b style="color:${RARC[rar]}">${esc(p.name)}</b><div class="dim">${RARN[rar]} · Lv.${p.level||1} · 경험치 ${p.exp||0}/${PETS.need(p)}</div><div class="dim">작업: ${p.job=='auto'?'자동':JOBN[p.job]||'자동'} · ${p.follow?'따라오는 중':'대기 위치 유지'}</div><div class="btns">${Object.entries(PET_TASKS).map(([k,n])=>`<button class="mini" data-act="pettask" data-v="${p.id}" data-task="${k}">${n}</button>`).join('')}</div><div class="btns"><button class="mini" data-act="petfollow" data-v="${p.id}">${p.follow?'따라오기 끄기':'따라오기'}</button><button class="mini danger" data-act="petrelease" data-v="${p.id}">야생으로 돌려보내기</button></div></div></div>`;}
 return h;
};
addEventListener('load',()=>PETS.hookBase());
