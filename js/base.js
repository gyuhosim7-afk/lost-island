'use strict';
/* ===== 거점: 거점 핵심 건물, 레벨, 구역, 상자, 펫 배치 ===== */
BD('basecore','거점 핵심','기본',2,2,{plank:30,stone:20,rope:8,iron:3},{req:{tech:'iron'},store:48,anim:1,fps:3,frames:2,light:4,lightc:'#ffb060',shd:30,
 d:'펫을 배치하는 거점의 중심. 섬에 하나만 지을 수 있고, 레벨을 올리면 구역과 배치 한도가 늘어난다. 자체 상자 48칸. E: 거점 관리.'});
/* 펫을 배치할 수 있는 구역 반경(타일) / 한도 / 레벨업 재료 */
const BASE_LV={radius:[12,16,20],pets:[3,5,8],cost:[null,{plank:40,stone:30,rope:8,iron:8},{brick:20,iron:15,gear:6,glass:6}]};
/* 천막 + 깃발 + 화덕. rot 0..2 = 레벨 1..3, f = 깃발/불꽃 프레임 */
BGEN.basecore=(rot,f)=>{const lv=Math.min(2,Math.max(0,+rot|0)),fr=+f||0,gold='#e8c040';
 return mkS(32,46,g=>{
  // 돌 바닥
  R(g,STN,1,36,30,9);R(g,STL,1,36,30,2);R(g,STD,1,43,30,2);for(let x=5;x<30;x+=9)R(g,STD,x,38,1,5);R(g,STD,1,40,30,1);
  // 천막 본체
  Tri(g,'#e0d0a4',16,9,2,37,30,37);Tri(g,'#bca878',16,9,16,37,30,37);
  Ln(g,'#8a7448',16,9,2,37);Ln(g,'#6a5632',16,9,30,37);
  for(let i=1;i<4;i++){const y=9+i*7;Ln(g,'rgba(110,90,50,.55)',16-(y-9)*.5+1,y,16+(y-9)*.5-1,y);}
  // 입구
  Tri(g,'#3a2a1a',16,21,10,37,22,37);Tri(g,'#5a4026',16,23,12,37,20,37);
  R(g,WDD,9,34,1,3);R(g,WDD,22,34,1,3);
  // 중앙 기둥과 깃발
  R(g,WDD,15,1,2,10);R(g,WDL,15,1,1,10);Pp(g,gold,15,0);Pp(g,gold,16,0);
  const fc=lv>=2?'#3a6aa0':'#c8483a',fl=lv>=2?'#6a9ad8':'#e8786a';
  for(let i=0;i<9;i++){const w=Math.round(Math.sin(fr*3.1+i*.7)*1.2);R(g,fc,17+i,2+w,1,6-(i>>1));R(g,fl,17+i,2+w,1,1);}
  if(lv>=1){ // 레벨 2: 양옆 기둥과 작은 깃발, 나무 테두리
   R(g,WDD,3,24,2,13);R(g,WDL,3,24,1,13);R(g,WDD,27,24,2,13);R(g,WDL,27,24,1,13);
   for(let i=0;i<4;i++){const w=Math.round(Math.sin(fr*3.1+i)*.8);R(g,'#c8483a',5+i,24+w,1,4-(i>>1));R(g,'#c8483a',23+i,24+w,1,4-(i>>1));}
   R(g,WD,2,35,28,1);}
  if(lv>=2){ // 레벨 3: 금빛 테두리, 매단 등불, 두 번째 깃발
   Ln(g,gold,16,9,2,37);Ln(g,gold,16,9,30,37);R(g,gold,1,36,30,1);R(g,gold,14,0,4,1);
   R(g,WDD,6,20,1,6);E(g,'#ffe8a0',6,27,2,2);Pp(g,'#fff6d0',6,27);R(g,WDD,25,20,1,6);E(g,'#ffe8a0',25,27,2,2);Pp(g,'#fff6d0',25,27);
   for(let i=0;i<6;i++){const w=Math.round(Math.sin(fr*3.1+i*.9+1)*1);R(g,gold,10-i,5+w,1,3-(i>>2));}}
  // 화덕 불꽃 (입구 앞)
  const o=fr?1:0;R(g,STD,12,41,8,3);R(g,STL,12,41,8,1);E(g,'#ff6a1a',16,40-o,2.2,2.6+o);E(g,'#ffa82a',16,41,1.4,1.8);Pp(g,'#ffe680',16,41);
 });};
const BASE={
 /* 핵심 조회 캐시: 같은 프레임(RT.time)이고 G·G.blds.length·캐시한 칸이 그대로면 재탐색하지 않는다 (외곽선이 프레임당 ~1800번 inZone 을 부른다) */
 _cc:null,
 core(){const bl=G.blds,t=RT.time,c=this._cc;
  if(c&&c.g===G&&c.t===t&&c.n===bl.length&&(c.i<0?true:bl[c.i]===c.b))return c.b;
  let i=-1;for(let k=0;k<bl.length;k++)if(bl[k].t=='basecore'&&this.mine(bl[k],bl)){i=k;break;}
  this._cc={g:G,t,n:bl.length,i,b:i<0?null:bl[i]};return this._cc.b;},
 /* 멀티 방: 거점 핵심은 플레이어마다 하나. owner=계정 이름. 주인 없는 옛 핵심은 방장 것으로 본다 */
 room(){return typeof NET!=='undefined'&&NET&&NET.room?NET:null;},
 mine(b,bl){const N=this.room();if(!N)return true;if(b.owner)return b.owner==N.name;bl=bl||G.blds;return !!N.leader&&!bl.some(x=>x.t=='basecore'&&x.owner==N.name);},
 init(b){const d=b.data;const N=this.room();if(N&&!b.owner)b.owner=N.name;if(!d.inv)d.inv=Array(BLD.basecore.store).fill(null);if(!d.level)d.level=1;if(!d.orders)d.orders=[];b.rot=d.level-1;return b;},
 level(){const c=this.core();return c?Math.min(3,Math.max(1,c.data.level||1)):1;},
 radius(){return BASE_LV.radius[this.level()-1];},
 maxPets(){return BASE_LV.pets[this.level()-1];},
 zoneTiles(){const c=this.core();return c?{x:c.x+1,y:c.y+1,r:this.radius()}:null;},
 inZone(px,py){const c=this.core();if(!c)return false;return Math.hypot(px/TS-(c.x+1),py/TS-(c.y+1))<=BASE_LV.radius[this.level()-1];},
 inv(){const c=this.core();if(!c)return null;if(!c.data.inv)this.init(c);return c.data.inv;},
 have(id){const inv=this.inv();if(!inv)return 0;let n=0;for(const s of inv)if(s&&s.id==id)n+=s.n;return n;},
 add(id,n,f){const inv=this.inv();if(!inv)return n;const left=storeAdd(inv,id,n,f);this._dirty();return left;},
 take(id,n=1){const inv=this.inv();if(!inv)return 0;let got=0;for(let i=inv.length-1;i>=0&&got<n;i--){const s=inv[i];if(s&&s.id==id){const k=Math.min(n-got,s.n);s.n-=k;got+=k;if(!s.n)inv[i]=null;}}if(got)this._dirty();return got;},
 /* 상자 화면이 열려 있을 때만 UI 를 다시 그린다 */
 _dirty(){if(UI.tab=='base'||(UI.tab=='store'&&UI.st&&UI.st.store&&UI.st.store===this.core()))UI.dirty();},
 /* 먹을 수 있는 아이템 id (거름·씨앗·마실 것 제외). 상자에서 1개를 꺼내(소모) 그 id 를 돌려준다. 없으면 null. 호출자는 따로 take 하지 않는다. 안전한 것을 우선하고 영양이 작은 것부터. */
 takeFood(){const inv=this.inv();if(!inv)return null;let best=null,bk=1e9;
  for(const s of inv){if(!s||s.id=='rot')continue;const it=ITEMS[s.id];if(!it||!it.food||it.crop||it.type=='drink'||!(it.food.hun>0))continue;
   const unsafe=(it.food.hp<0||it.sick)?1000:0,k=unsafe+(it.food.hun<5?500:0)+it.food.hun;if(k<bk){bk=k;best=s.id;}}
  if(best&&this.take(best,1))return best;return null;},
 upgradeCost(){const c=this.core();if(!c||this.level()>=3)return null;return BASE_LV.cost[this.level()];},
 upgrade(){const c=this.core();if(!c){UI.toast('거점 핵심이 없다.','warn');return false;}if(this.level()>=3){UI.toast('이미 최고 레벨이다.','warn');return false;}
  const cost=this.upgradeCost();if(!INV.has(cost)){UI.toast('재료가 부족하다.','warn');sfx('no');return false;}
  INV.take(cost);c.data.level=this.level()+1;c.rot=c.data.level-1;sfx('build');
  FXR.world('collectBurst',(c.x+1)*TS,(c.y+2)*TS,{palette:rarRamp(2)});UI.toast(`거점 레벨 ${c.data.level}: 구역 반경 ${this.radius()}칸, 펫 ${this.maxPets()}마리다.`,'ok');UI.dirty();return true;},
 stationed(){if(!this.core()){for(const p of G.pets)if(p.base)p.base=false;return[];}return G.pets.filter(p=>p.base);},
 station(petId,on){const p=G.pets.find(x=>x.id==petId);if(!p)return false;
  if(!on){if(p.base){p.base=false;p.follow=true;p.state='idle';p.cur=null;UI.dirty();}return true;}
  if(!this.core()){UI.toast('거점 핵심을 먼저 지어야 한다.','warn');return false;}
  if(p.base)return true;if(this.stationed().length>=this.maxPets()){UI.toast(`거점 레벨 ${this.level()}: 펫은 최대 ${this.maxPets()}마리까지 배치할 수 있다.`,'warn');return false;}
  p.base=true;p.follow=false;p.state='idle';p.cur=null;UI.dirty();return true;},
 isWorkHour(){const h=gHour();return h>=6&&h<21;},
 /* 철거: 상자 내용을 플레이어에게 돌려주고(가방이 차면 INV.add 가 바닥에 떨어뜨린다), 배치된 펫을 모두 따라오게 한다 */
 onRemove(b){const inv=b.data&&b.data.inv;if(inv){for(let i=0;i<inv.length;i++){const s=inv[i];if(!s)continue;INV.add(s.id,s.n,true,s.f);inv[i]=null;}}
  for(const p of G.pets)if(p.base){p.base=false;p.follow=true;p.state="idle";p.cur=null;}UI.dirty();}
};
