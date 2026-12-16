'use strict';
/* ===== 펫 거점 작업 AI (B) : 일 찾기 → 걸어가기 → 작업 → 상자에 넣기 → 반복, 밤에는 수면 =====
   p.cur 는 JSON 으로 저장되는 작은 객체: {ph:'idle'|'walk'|'work'|'wander'|'sleep', job, kind, key, tx,ty, o, prog, t, ...}
   p.state: walk|work|sleep|idle (hungry 는 PETS.needs 와 공유), p.bob: 일하는 동안 위아래 흔들림(px, 음수=위). */
const PETWORK={
 claims:{},bad:{},clk:0,_cache:null,_cacheT:-9,_claimT:0,_warned:{},
 JOBS:['wood','mine','farm','carry','craft','fire','gather'],
 /* ---------- 공통 보조 ---------- */
 ok(){return typeof BASE!=='undefined'&&typeof PETS!=='undefined'&&BASE&&PETS&&BASE.core&&BASE.inZone&&BASE.add&&BASE.take&&BASE.have&&BASE.isWorkHour&&PETS.speed&&PETS.apt&&PETS.tier&&typeof G!=='undefined'&&G&&G.layers&&G.layers.s;},
 spd(p,job){try{const v=Math.max(0,PETS.speed(p,job)||0);if(v>0||job!='gather')return v;
  // M1 gather: pets.js 에 'gather' 적성이 아직 없으면 같은 공식으로 대체 적성(운반·농사 중 큰 값)을 쓴다
  const ap=PETS.apt(p)||{};if(ap.gather!=null)return 0;const a=this.apt(p,'gather');return a?.5*(.6+.25*a)*(1+.05*((p.level||1)-1)):0;}catch(e){return 0;}},
 /* 적성: pets.js 에 gather 가 없으면 운반·농사 중 큰 값으로 대신한다 */
 apt(p,job){const ap=PETS.apt(p)||{};if(job=='gather'&&ap.gather==null)return Math.max(ap.carry|0,ap.farm|0);return ap[job]|0;},
 /* 맨손으로 딸 수 있는 오브젝트 (플레이어 hitObj 규칙: tool=='hand' 또는 hand 플래그, 등급 제한 없음). 다시 자라지 않는 것(빈 덤불 등)은 건드리지 않는다 */
 handOK(d){return!!d&&!d.act&&(d.tool=='hand'||(d.hand&&!((d.tier||0)>0)))&&!!d.resp;},
 near(p){return G.lk=='s'&&Math.hypot(p.x-G.p.x,p.y-G.p.y)<240;},
 key(k){return this.claims[k];},
 claim(p,k){this.claims[k]=p.id;},
 release(p){const c=p.cur;if(c&&c.key&&this.claims[c.key]==p.id)delete this.claims[c.key];},
 free(p,k){const o=this.claims[k];return(o==null||o==p.id)&&!(this.bad[k]>this.clk);},
 rebuildClaims(){const c={};for(const p of G.pets||[])if(p.base&&p.cur&&p.cur.key&&!(p.full!=null&&p.full<=0)&&p.state!='hungry'&&p.cur.ph!='sleep')c[p.cur.key]=p.id;this.claims=c;for(const k in this.bad)if(this.bad[k]<=this.clk)delete this.bad[k];},
 reset(p,keepFull){this.release(p);const o=keepFull&&p.cur;p.cur={ph:'idle',scanT:Math.random()*.3};if(o&&o.full){p.cur.full=true;p.cur.holdT=o.holdT||0;}p.bob=0;},
 gap(px,py,b){const d=BLD[b.t],x0=b.x*TS,y0=b.y*TS,x1=(b.x+d.w)*TS,y1=(b.y+d.h)*TS;const dx=Math.max(x0-px,0,px-x1),dy=Math.max(y0-py,0,py-y1);return Math.hypot(dx,dy);},
 bcenter(b){const d=BLD[b.t];return[(b.x+d.w/2)*TS,(b.y+d.h/2)*TS];},
 face(p,x,y){const dx=x-p.x,dy=y-p.y;p.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?1:3):(dy<0?2:0);},
 /* 걸어가기: 0=이동 중, 1=도착, 2=막힘 */
 walk(p,tx,ty,dt,mul,stop){
  const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy),c=p.cur;if(d<=stop){return 1;}
  const co=COLL_BY_ID[p.speciesId],cre=co&&co.cre;if(!cre)return 2;
  const sp=Math.max(.6,cre.spd||1)*22*Math.max(.15,mul),st=Math.min(sp*dt,d-stop*.5);let ux=dx/d,uy=dy/d;
  /* 우회: 진행이 막히면 잠깐 옆으로 비켜 걷는다 (좌우 번갈아) */
  if(c.det>0){c.det-=dt;const sx=-uy*c.side,sy=ux*c.side;ux=sx*.9+ux*.1;uy=sy*.9+uy*.1;const n=Math.hypot(ux,uy)||1;ux/=n;uy/=n;}
  const vx=ux*st,vy=uy*st;
  let m;if(G.lk=='s')m=moveEnt(p,vx,vy,Math.max(3,cre.W*.18),'cre');else{p.x+=vx;p.y+=vy;m=1;}
  if(Math.abs(vx)>.01||Math.abs(vy)>.01)this.face(p,p.x+vx,p.y+vy);
  p.ft=(p.ft||0)+dt*(3+sp*.12);p.f=Math.floor(p.ft)%2;
  /* 막힘 판정: 미끄러져 조금 움직여도 목적지에 가까워지지 않으면 막힌 것으로 본다 (0.5초마다 진행량 확인) */
  c.pt=(c.pt||0)+dt;if(c.pt>=.5){c.pt=0;const d2=Math.hypot(tx-p.x,ty-p.y);if(c.bd==null||d2<c.bd-Math.max(.2,sp*.125)){c.bd=d2;c.stuck=0;}else{c.stuck=(c.stuck||0)+.5;if(c.kind=='station'&&!(c.det>0)){c.side=c.side?-c.side:(Math.random()<.5?-1:1);c.det=.6+c.stuck*.3;c.bd=null;}}}
  return c.stuck>(c.kind=='station'?4:1.5)?2:0;},
 /* ---------- 상자 보조 ---------- */
 chestInv(){const c=BASE.core();return c&&c.data&&c.data.inv||[];},
 tagCount(tag){let n=0;for(const s of this.chestInv())if(s&&ITEMS[s.id]&&(ITEMS[s.id].tags||[]).includes(tag))n+=s.n;return n;},
 /* 상자에 이 아이템이 들어갈 자리가 있나 (빈 칸 또는 덜 찬 같은 묶음) */
 fits(id){const st=ITEMS[id]&&ITEMS[id].stack||1;for(const s of this.chestInv())if(!s||(s.id==id&&s.n<st))return true;return false;},
 has(ins){for(const k in ins){if(k[0]=='#'){if(this.tagCount(k.slice(1))<ins[k])return false;}else if(BASE.have(k)<ins[k])return false;}return true;},
 takeIns(ins){if(!this.has(ins))return false;
  for(const k in ins){if(k[0]!='#'){BASE.take(k,ins[k]);continue;}
   const tag=k.slice(1);let need=ins[k];const ids=[...new Set(this.chestInv().filter(s=>s&&ITEMS[s.id]&&(ITEMS[s.id].tags||[]).includes(tag)).map(s=>s.id))].sort((a,b)=>(COLL_BY_ID[a]?COLL_BY_ID[a].rar:0)-(COLL_BY_ID[b]?COLL_BY_ID[b].rar:0));
   for(const id of ids){if(need<=0)break;need-=BASE.take(id,need)||0;}}
  return true;},
 /* 상자에 넣기, 못 넣은 것은 땅에 떨어뜨리고 가득 참 표시 */
 deposit(p,id,n,x,y,f){if(n<=0)return;let left=n;try{left=BASE.add(id,n,f)||0;}catch(e){left=n;}
  if(left>0){RT.drops=RT.drops||[];p.cur.full=true;p.cur.holdT=3;
   // 상자가 가득 차면 일을 멈추므로 펫이 만드는 바닥 아이템은 최대 6칸(같은 종류는 합친다). 저장되지 않는 임시 물건이다
   const sp=RT.drops.filter(d=>d.pet),m=sp.find(d=>d.id==id&&d.f==f);
   if(m)m.n+=left;else if(sp.length<6)RT.drops.push({id,n:left,f,x:x==null?p.x:x,y:y==null?p.y:y,lk:'s',t:RT.time+3,pet:1});}
  else if(p.cur.full&&!p.cur.holdT)p.cur.full=false;},
 exp(p,n){try{if(PETS.exp)PETS.exp(p,n||1);}catch(e){}},
 /* ---------- 대상 캐시 (구역 안, 0.5초마다 한 번만 전체 스캔) ---------- */
 scan(){
  if(this._cache&&this.clk-this._cacheT<.5)return this._cache;
  const z=BASE.zoneTiles&&BASE.zoneTiles(),L=G.layers.s,C={wood:[],mine:[],farm:[],gather:[]};this._cache=C;this._cacheT=this.clk;if(!z)return C;
  const x0=Math.max(0,z.x-z.r-1),x1=Math.min(L.w-1,z.x+z.r+1),y0=Math.max(0,z.y-z.r-1),y1=Math.min(L.h-1,z.y+z.r+1),sea=gSeason(),bm=RT.bmap;C.gather=[];
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const o=L.o[ty*L.w+tx];if(!o)continue;const d=OBJ[o];if(!d||d.act)continue;
   const hand=d.tool!='axe'&&d.tool!='pick'&&this.handOK(d);if(d.tool!='axe'&&d.tool!='pick'&&!hand)continue;
   if(d.seasons&&!d.seasons.includes(sea))continue;if(!BASE.inZone(tx*TS+8,ty*TS+8))continue;
   if(hand){if(!(bm&&bm[ty*L.w+tx]))C.gather.push({tx,ty,o,tr:0});continue;}
   (d.tool=='axe'?C.wood:C.mine).push({tx,ty,o,tr:d.tier||0});}
  for(const k in G.farms){const[tx,ty]=k.split(',').map(Number);if(BASE.inZone(tx*TS+8,ty*TS+8))C.farm.push({tx,ty,k});}
  return C;},
 /* ---------- 일 찾기 ---------- */
 jobsFor(p){
  let list;
  if(p.job&&p.job!='auto')list=[p.job];else list=this.JOBS.filter(j=>this.apt(p,j)>0).sort((a,b)=>this.apt(p,b)-this.apt(p,a));
  return list.filter(j=>this.JOBS.includes(j)&&this.apt(p,j)>0&&this.spd(p,j)>0);},
 find(p){
  for(const job of this.jobsFor(p)){
   let t=null;
   const full=!!p.cur.full; // 상자가 가득 찼다: 물건을 만드는 일(채집·채굴·수확)은 멈추고 심기·물주기·옮기기만 한다
   if(full&&(job=='wood'||job=='mine'||job=='gather'))continue;
   if(job=='wood'||job=='mine'||job=='gather')t=this.findObj(p,job);else if(job=='farm')t=this.findFarm(p,full);else if(job=='carry')t=this.findDrop(p);else t=this.findOrder(p,job);
   if(t){t.job=job;t.ph='walk';t.t=0;t.prog=0;t.stuck=0;t.scanT=0;if(p.cur.full){t.full=true;t.holdT=p.cur.holdT||0;}this.release(p);p.cur=t;this.claim(p,t.key);return true;}}
  return false;},
 nearest(p,list,keyf,ok){let best=null,bd=1e9;for(const e of list){const k=keyf(e);if(!this.free(p,k))continue;if(ok&&!ok(e))continue;const d=Math.abs(e.tx*TS+8-p.x)+Math.abs(e.ty*TS+8-p.y);if(d<bd){bd=d;best=e;}}return best;},
 findObj(p,job){
  const C=this.scan(),L=G.layers.s,tier=job=='gather'?9:PETS.tier(p,job)||0,list=job=='wood'?C.wood:job=='mine'?C.mine:C.gather;
  const fit={},room=id=>fit[id]!=null?fit[id]:(fit[id]=this.fits(id));
  // 채집: 상자에 자리가 없는 것은 따지 않는다 (바닥에 쏟지 않게)
  const e=this.nearest(p,list,e=>'o:'+e.tx+','+e.ty,e=>e.tr<=tier&&L.o[L.i(e.tx,e.ty)]==e.o&&(job!='gather'||OBJ[e.o].drops.every(d=>d[3]!=null||room(d[0]))));
  return e?{kind:'obj',key:'o:'+e.tx+','+e.ty,tx:e.tx,ty:e.ty,o:e.o}:null;},
 seedFor(p,f){ // 상자 씨앗 중 심을 수 있는 것
  for(const s of this.chestInv()){if(!s)continue;const it=ITEMS[s.id];if(!it||!it.crop||!CROPS[it.crop])continue;if(!f.prot&&!CROPS[it.crop].seasons.includes(gSeason()))continue;if(BASE.have(s.id)>0)return s.id;}return null;},
 farmAct(p,f){if(f.c&&f.st>=3)return'harvest';if(!f.c)return this.seedFor(p,f)?'plant':null;if(f.st<3&&f.w!==f.st+1)return'water';return null;},
 findFarm(p,noHarvest){
  const C=this.scan();let best=null,bs=1e9,act=null;
  for(const e of C.farm){const k='f:'+e.k;if(!this.free(p,k))continue;const f=G.farms[e.k];if(!f)continue;const a=this.farmAct(p,f);if(!a||(noHarvest&&a=='harvest'))continue;
   const s=Math.abs(e.tx*TS+8-p.x)+Math.abs(e.ty*TS+8-p.y)+(a=='harvest'?0:a=='plant'?40:80);if(s<bs){bs=s;best=e;act=a;}}
  return best?{kind:'farm',key:'f:'+best.k,tx:best.tx,ty:best.ty,act}:null;},
 findDrop(p){
  if(p.cur.holdT>0)return null;
  const D=RT.drops;if(!D||!D.length)return null;let best=null,bd=1e9;
  for(const d of D){if(d.lk!='s'||RT.time-d.t<=1.5||!BASE.inZone(d.x,d.y))continue;d.cid=d.cid||(this._cid=(this._cid||0)+1);const k='d:'+d.cid;if(!this.free(p,k))continue;const q=Math.abs(d.x-p.x)+Math.abs(d.y-p.y);if(q<bd){bd=q;best=d;}}
  return best?{kind:'drop',key:'d:'+best.cid,cid:best.cid,x:best.x,y:best.y,tx:Math.floor(best.x/TS),ty:Math.floor(best.y/TS)}:null;},
 findOrder(p,job){
  const c=BASE.core(),ord=c&&c.data&&c.data.orders;if(!ord||!ord.length)return null;
  for(const o of ord){if(!o||o.done>=o.n)continue;const st=o.st,pj=(st=='campfire'||st=='forge')?'fire':'craft';if(pj!=job)continue;
   const r=RECIPES.find(x=>x.id==o.rec);if(!r||r.st!=st||!recUnlocked(r)||!this.has(r.ins))continue;
   let best=null,bd=1e9;
   for(const b of G.blds){const d=BLD[b.t];if(!d||d.station!=st||(d.power&&!powered(b)))continue;const[cx,cy]=this.bcenter(b);if(!BASE.inZone(cx,cy))continue;const k='s:'+b.id;if(!this.free(p,k))continue;const q=Math.abs(cx-p.x)+Math.abs(cy-p.y);if(q<bd){bd=q;best=b;}}
   if(best){const[cx,cy]=this.bcenter(best);let n=0;for(const k in r.ins)n+=r.ins[k];return{kind:'station',key:'s:'+best.id,bid:best.id,oid:o.id,rec:r.id,tx:Math.floor(cx/TS),ty:Math.floor(cy/TS),dur:Math.max(3,n*2)};}}
  return null;},
 /* ---------- 틱 ---------- */
 inRoom(){return typeof NET!=='undefined'&&!!NET&&!!NET.room&&!NET.leader;},
 /* 프레임당 한 번: 시계를 진행하고 점유를 다시 만든다. pets.js 의 petsTick 이 호출해도 되고(PETWORK.frame(dt)),
    호출하지 않아도 tick 이 새 프레임(RT.time 변화 또는 같은 펫이 두 번 틱)을 감지해 스스로 부른다. 한 프레임 안에서는 멱등. */
 frame(dt){
  if(typeof G==='undefined'||!G||!G.pets||this.inRoom())return;
  const t=typeof RT!=='undefined'&&RT?RT.time:0;
  if(this._fg===G&&this._ft===t)return;
  this._fg=G;this._ft=t;this._seen={};
  this.clk+=Math.min(.25,dt>0?dt:1/30);
  // 배고픈 펫은 일을 놓고 점유를 푼다 (petsTick 이 배고픈 펫의 tick 을 건너뛰어도 점유가 남지 않게)
  for(const p of G.pets){if(p.base&&p.full!=null&&p.full<=0&&p.cur&&(p.cur.key||p.cur.ph=='walk'||p.cur.ph=='work')){try{this.reset(p,true);}catch(e){}p.bob=0;}}
  if(this.clk-this._claimT>.5||this.clk<this._claimT){this._claimT=this.clk;this.rebuildClaims();}},
 tick(p,dt){
  if(this.inRoom())return;
  try{this._tick(p,dt);}catch(e){const m=String(e&&e.message);if(!this._warned[m]){this._warned[m]=1;console.error('PETWORK',e);}try{this.reset(p);}catch(_){}}},
 _tick(p,dt){
  if(!p||!(dt>0)||!this.ok())return;
  const core=BASE.core();if(!core)return;
  if(dt>.25)dt=.25;
  // 새 프레임 감지: RT.time 이 바뀌었거나 이 펫이 이미 이번 프레임에 틱했다면 새 프레임이다
  if(this._seen&&this._seen[p.id]&&this._ft===RT.time)this._ft=null;
  this.frame(dt);this._seen=this._seen||{};this._seen[p.id]=1;
  p.lk='s';
  // 지하·동굴: 플레이어가 지상에 없으면 그 자리에 얼어붙는다 (벽/물 통과·순간이동 없음). 돌아오면 이어서 한다
  if(G.lk!='s'){if(p.state!='hungry')p.state='idle';p.bob=0;return;}
  if(!p.cur||typeof p.cur!='object')p.cur={ph:'idle',scanT:0};
  const c=p.cur;if(c.holdT>0){c.holdT-=dt;if(c.holdT<=0){c.holdT=0;c.full=false;}}
  // 배고픔: 일 못 함
  if(p.full!=null&&p.full<=0){if(c.ph!='idle'||c.job)this.reset(p,true);p.state='hungry';p.bob=0;return;}
  if(p.state=='hungry')p.state='idle';
  // 밤: 거점으로 돌아와 잔다
  if(!BASE.isWorkHour()){
   if(c.ph!='sleep'){this.release(p);p.cur={ph:'sleep',stuck:0};if(c.full)p.cur.full=true;}
   const s=p.cur,[cx,cy]=this.bcenter(core),idx=Math.max(0,(G.pets||[]).indexOf(p)),a=idx*2.4,h=BLD[core.t];
   const tx=cx+Math.cos(a)*(h.w*8+12),ty=cy+Math.sin(a)*(h.h*8+12)*.8;
   p.bob=0;const r=this.walk(p,tx,ty,dt,.5,4);
   if(r==1||r==2){p.state='sleep';if(this.near(p)&&Math.random()<dt*.5)spawnParts(p.x+4,p.y-8,'#fff',1,'z');}else p.state='walk';
   return;}
  if(c.ph=='sleep'){this.reset(p);}
  const cur=p.cur;
  if(cur.ph=='idle'||cur.ph=='wander'){p.bob=0;this.idle(p,dt);return;}
  // 이동·작업 공통: 대상 유효성
  if(!this.valid(p,cur)){this.release(p);this.reset(p,true);return;}
  const mul=this.spd(p,cur.job);if(mul<=0){this.reset(p,true);return;}
  const px=cur.kind=='drop'?cur.x:cur.kind=='station'?null:cur.tx*TS+8,py=cur.kind=='drop'?cur.y:cur.kind=='station'?null:cur.ty*TS+(cur.kind=='obj'?10:8);
  if(cur.ph=='walk'){
   let r;
   if(cur.kind=='station'){const b=G.blds.find(q=>q.id==cur.bid);const[sx,sy]=this.bcenter(b);const g0=this.gap(p.x,p.y,b);r=g0<=12?1:this.walk(p,sx,sy,dt,mul,0);const g1=this.gap(p.x,p.y,b);if(r==0&&g1<=12)r=1;else if(r==2&&g1<=24)r=1;}
   else r=this.walk(p,px,py,dt,mul,cur.kind=='obj'?15:cur.kind=='farm'?4:3);
   p.state='walk';p.bob=0;
   if(r==2){this.bad[cur.key]=this.clk+30;this.release(p);this.reset(p,true);return;}
   if(r==1){cur.ph='work';cur.t=0;cur.prog=0;cur.hit=0;if(cur.kind=='obj'||cur.kind=='farm')this.face(p,px,py);else if(cur.kind=='station'){const b=G.blds.find(q=>q.id==cur.bid),[sx,sy]=this.bcenter(b);this.face(p,sx,sy);}}
   return;}
  if(cur.ph=='work'){p.state='work';p.bob=-Math.abs(Math.sin(this.clk*9))*1.6;this.work(p,cur,dt*mul);}
 },
 valid(p,cur){
  const L=G.layers.s;
  if(cur.kind=='obj'){if(L.o[L.i(cur.tx,cur.ty)]!=cur.o||!BASE.inZone(cur.tx*TS+8,cur.ty*TS+8))return false;return true;}
  if(cur.kind=='farm'){const f=G.farms[cur.tx+','+cur.ty];if(!f)return false;return cur.ph=='work'||!!this.farmAct(p,f);}
  if(cur.kind=='drop'){return RT.drops&&RT.drops.some(d=>d.cid==cur.cid);}
  if(cur.kind=='station'){const b=G.blds.find(q=>q.id==cur.bid);if(!b)return false;const c=BASE.core(),o=c.data.orders&&c.data.orders.find(x=>x.id==cur.oid);return!!(o&&o.done<o.n);}
  return false;},
 idle(p,dt){
  const c=p.cur;
  if(c.ph=='idle'){c.scanT-=dt;
   if(c.scanT<=0){c.scanT=.5+Math.random()*.1;if(this.find(p,dt)){return;}}}
  // 어슬렁
  if(c.ph=='idle'||c.ph=='wander'){
   if(c.ph=='idle'&&!c.wt){c.wt=1.5+Math.random()*4;}
   if(c.ph=='idle'){c.wt-=dt;p.state='idle';if(c.wt<=0){const core=BASE.core(),[cx,cy]=this.bcenter(core),a=Math.random()*6.283,r=26+Math.random()*30;c.ph='wander';c.wx=cx+Math.cos(a)*r;c.wy=cy+Math.sin(a)*r*.8;c.stuck=0;c.bd=null;}return;}
   const r=this.walk(p,c.wx,c.wy,dt,.5,3);p.state='walk';
   if(r){c.ph='idle';c.wt=0;c.scanT=Math.min(c.scanT,.2);}
   c.scanT-=dt;if(c.scanT<=0){c.scanT=.5;if(this.find(p,dt))return;}
  }},
 work(p,cur,dtw){
  cur.t+=dtw;
  if(cur.kind=='obj'){
   const L=G.layers.s,i=L.i(cur.tx,cur.ty),d=OBJ[cur.o];if(!d){this.reset(p,true);return;}
   const hp0=L.hp.has(i)?L.hp.get(i):d.hits;cur.prog=Math.min(1,Math.max(0,1-hp0/d.hits)+Math.min(1,cur.t)/d.hits);
   if(cur.t<1)return;cur.t-=1;
   const hand=cur.job=='gather',pow=hand?1:Math.max(1,PETS.tier(p,cur.job)||1),hp=hp0-pow,x=cur.tx*TS+8,y=cur.ty*TS+6;
   RT.shake.set(G.lk+i,.18);
   if(this.near(p)){spawnParts(x,y,hand?'#5ab84a':d.tool=='axe'?'#a8743c':'#9a9da6',4);if(typeof sfx=='function')sfx(hand?'pick':d.tool=='pick'?'mine':'chop');}
   if(hp>0){L.hp.set(i,hp);return;}
   L.hp.delete(i);
   for(const[id,a,b,ch]of d.drops){if(ch!=null&&Math.random()>ch)continue;const n=rint(Math.random,a,b);if(n>0)this.deposit(p,id,n,x,y,hand?1:undefined);}
   if(d.sp&&Math.random()<d.sp.ch){try{const ctx={reg:L.reg(cur.tx,cur.ty),depth:L.depth};let cl=null;
    if(d.sp.id)cl=COLL_BY_ID[d.sp.id];else if(d.sp.src)cl=rollColl(q=>q.src==d.sp.src,{...ctx,anyReg:d.sp.src!='shell'});else cl=rollColl(q=>q.cat==d.sp.cat&&(q.src=='spawn'||q.src=='mine'||q.src=='dig'||q.src=='ruin'),ctx);
    if(cl)this.deposit(p,cl.id,1,x,y);}catch(e){}}
   if(d.key=='rock'||d.key=='bigrock')G.flags.minedRock=1;
   L.o[i]=d.leave?OID[d.leave]:0;if(d.resp)L.resp.push({i,o:cur.o,t:G.time+d.resp*(0.8+Math.random()*.4)});
   this.exp(p,1);this.reset(p,true);return;}
  if(cur.kind=='farm'){
   const k=cur.tx+','+cur.ty,f=G.farms[k];if(!f){this.reset(p,true);return;}
   const act=cur.act2||(cur.act2=this.farmAct(p,f)||cur.act),need=act=='harvest'?2:act=='plant'?1.5:1.2;
   cur.prog=Math.min(1,cur.t/need);
   if(this.near(p)&&Math.random()<dtw*2)spawnParts(cur.tx*TS+8,cur.ty*TS+6,act=='water'?'#6ab4ff':'#8a6a46',2);
   if(cur.t<need)return;
   if(act=='harvest'&&f.c&&f.st>=3){const cr=CROPS[f.c];
    this.deposit(p,cr.yield[0],rint(Math.random,cr.yield[1],cr.yield[2]),cur.tx*TS+8,cur.ty*TS+8);
    if(cr.seed){const n=rint(Math.random,cr.seed[1],cr.seed[2]);if(n)this.deposit(p,cr.seed[0],n,cur.tx*TS+8,cur.ty*TS+8);}
    f.c=null;f.st=0;f.t=0;f.w=0;this.exp(p,1);}
   else if(act=='plant'&&!f.c){const sid=this.seedFor(p,f);if(sid&&BASE.take(sid,1)>0){const cr=ITEMS[sid].crop;f.c=cr;f.st=0;f.t=0;f.w=0;if(this.near(p)&&typeof sfx=='function')sfx('plant');this.exp(p,1);}}
   // 농장에는 물 개념이 없다: 물주기 = 단계 진행 +30%, 단계당 한 번만 (f.w 가 단계 표시로 중복 적용을 막는다)
   else if(act=='water'&&f.c&&f.st<3&&f.w!==f.st+1){f.w=f.st+1;f.t+=CROPS[f.c].stages[f.st]*.3;if(this.near(p)&&typeof sfx=='function')sfx('water');this.exp(p,1);}
   this.reset(p,true);return;}
  if(cur.kind=='drop'){
   const D=RT.drops,d=D&&D.find(q=>q.cid==cur.cid);if(!d){this.reset(p,true);return;}
   cur.prog=1;if(cur.t<.6)return;
   const left=BASE.add(d.id,d.n,d.f)||0;
   if(left>0){d.n=left;this.release(p);p.cur={ph:'idle',scanT:2,full:true,holdT:3};p.state='idle';return;}
   D.splice(D.indexOf(d),1);this.exp(p,1);this.reset(p,true);return;}
  if(cur.kind=='station'){
   const c=BASE.core(),o=c.data.orders&&c.data.orders.find(x=>x.id==cur.oid),r=RECIPES.find(x=>x.id==cur.rec);
   if(!o||!r||o.done>=o.n){this.reset(p,true);return;}
   cur.prog=Math.min(1,cur.t/cur.dur);
   if(this.near(p)&&Math.random()<dtw*3){const b=G.blds.find(q=>q.id==cur.bid),[bx,by]=this.bcenter(b);spawnParts(bx+(Math.random()-.5)*8,by-6,o.st=='campfire'||o.st=='forge'?'#ffb040':'#d8c8a0',1);}
   if(cur.t<cur.dur)return;
   if(recUnlocked(r)&&this.takeIns(r.ins)){const b=G.blds.find(q=>q.id==cur.bid),[bx,by]=this.bcenter(b);this.deposit(p,r.out,r.n,bx,by+10);o.done++;G.flags['crafted_'+r.id]=1;if(this.near(p)&&typeof sfx=='function')sfx('craft');this.exp(p,2);}
   else this.bad[cur.key]=this.clk+8;
   this.reset(p,true);}
 },
 /* ---------- 주문 (D 화면에서 호출) ---------- */
 orderable(st){return RECIPES.filter(r=>r.st&&(!st||r.st==st)&&recUnlocked(r)&&ITEMS[r.out]);},
 stations(){const c=BASE.core&&BASE.core();if(!c)return[];const s=[];for(const b of G.blds){const d=BLD[b.t];if(!d||!d.station||d.station=='lab'||d.station=='advlab')continue;const[cx,cy]=this.bcenter(b);if(BASE.inZone(cx,cy)&&!s.includes(d.station))s.push(d.station);}return s;},
 addOrder(rec,n){
  const c=BASE.core&&BASE.core();if(!c){UI.toast('거점 핵심이 필요하다.','warn');return false;}
  const r=typeof rec=='object'?rec:RECIPES.find(x=>x.id==rec);if(!r||!r.st){UI.toast('주문할 수 없는 레시피다.','warn');return false;}
  if(!recUnlocked(r)){UI.toast('아직 연구하지 않은 레시피다.','warn');return false;}
  const o=c.data.orders=c.data.orders||[];if(o.length>=12){UI.toast('주문이 너무 많다.','warn');return false;}
  n=Math.max(1,Math.min(99,Math.floor(n)||1));c.data.oseq=(c.data.oseq||0)+1;
  o.push({id:c.data.oseq,st:r.st,rec:r.id,n,done:0});if(UI.dirty)UI.dirty();return true;},
 removeOrder(i){const c=BASE.core&&BASE.core();if(!c||!c.data.orders||!c.data.orders[i])return false;c.data.orders.splice(i,1);if(UI.dirty)UI.dirty();return true;}
};
