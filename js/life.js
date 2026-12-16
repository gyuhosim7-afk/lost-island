'use strict';
/* ===== 생물 AI ===== */
const TOOLN={axe:'도끼',pick:'곡괭이',sickle:'낫',shovel:'삽',rod:'낚싯대',net:'곤충채집망'};
class Cre{constructor(c,x,y){const s=c.cre;Object.assign(this,{c,sp:s,x,y,hx:x,hy:y,hp:s.hp,st:'idle',t:Math.random()*2,dir:0,f:0,ft:0,tx:x,ty:y,cd:0,aggro:0,flash:0,lk:G.lk,r:s.W*.3});}
 get active(){const tt=timeTok();if(this.c.cond.includes('n'))return tt.n||tt.dusk||tt.dawn;if(this.c.cond.includes('d'))return!tt.n;return true;}
 hostileNow(d){const b=this.sp.beh;if(this.aggro>0)return true;if(b=='hostile')return d<5*TS;if(b=='guard')return d<4*TS;if(b=='predator')return!timeTok().d&&d<4*TS;if(b=='territorial')return d<1.6*TS;return false;}
 goTo(x,y,mul,dt){const dx=x-this.x,dy=y-this.y,d=Math.hypot(dx,dy);if(d<2)return true;const sp=this.sp.spd*30*mul*dt,vx=dx/d*sp,vy=dy/d*sp;
  const moved=moveEnt(this,vx,vy,this.r,'cre');if(!moved){this.tx=this.x+(Math.random()-.5)*80;this.ty=this.y+(Math.random()-.5)*80;}
  this.dir=Math.abs(vx)>Math.abs(vy)?(vx<0?1:3):(vy<0?2:0);this.ft+=dt*(mul>1.2?10:6);this.f=Math.floor(this.ft)%2;return false;}
 update(dt){const p=G.p,d=Math.hypot(p.x-this.x,p.y-this.y);this.cd-=dt;this.aggro-=dt;this.flash-=dt;this.t-=dt;
  if(this.stun>0){this.stun-=dt;this.wu=0;return;}
  if(this.wu>0){this.wu-=dt;if(this.wu<=0){this.wu=0;this.cd=1.3;this.atk=.25;const tl=this.tl;if(!p.dead&&tl&&Math.hypot(p.x-tl.x,(p.y-tl.y)/.55)<tl.r&&d<this.r+22)hurt(this.sp.dmg,this);else floatText('회피!','#bfe8ff');}return;}
  if(!p.dead&&!p.sleeping&&this.hostileNow(d)){if(this.st!='chase'&&RT.time-(this.exT||-9)>8){this.exT=RT.time;const me=this;FXR.world('exclamation',this.x,this.y-this.sp.W,{},{follow:()=>RT.cre.includes(me)?{x:me.x,y:me.y-me.sp.W+2}:null});}this.st='chase';if(d>this.r+10)this.goTo(p.x,p.y,1.25,dt);else if(this.cd<=0){this.wu=this.sp.W>=32?.6:.42;this.tl={x:p.x,y:p.y,r:Math.max(7,Math.round(this.r+8))};VLT.tele(this,this.wu);}if(this.sp.beh=='guard'&&Math.hypot(this.x-this.hx,this.y-this.hy)>10*TS){this.aggro=0;this.st='home';}return;}
  if(this.sp.beh=='shy'||this.sp.beh=='calm'&&this.hurtT>0){const fr=(p.anim=='run'?7:4.5)*TS;const pred=RT.cre.find(o=>o!==this&&o.sp.beh=='predator'&&o.lk==this.lk&&Math.hypot(o.x-this.x,o.y-this.y)<5*TS);
   const src=d<fr&&!p.sleeping?p:pred;if(src){this.st='flee';const a=Math.atan2(this.y-src.y,this.x-src.x);this.goTo(this.x+Math.cos(a)*40,this.y+Math.sin(a)*40,1.7,dt);return;}}
  if(this.sp.beh=='predator'){const prey=RT.cre.find(o=>o!==this&&o.lk==this.lk&&o.sp.beh=='shy'&&o.sp.W<=this.sp.W&&Math.hypot(o.x-this.x,o.y-this.y)<7*TS);
   if(prey&&this.active){this.st='hunt';if(this.goTo(prey.x,prey.y,1.4,dt)||Math.hypot(prey.x-this.x,prey.y-this.y)<10){RT.cre.splice(RT.cre.indexOf(prey),1);this.st='eat';this.t=3;spawnParts(prey.x,prey.y-4,'#c83a3a',6);}return;}}
  if(this.sp.beh=='curious'&&d<8*TS&&!p.sleeping){const it=ITEMS[(INV.sel()||{}).id];const lure=it&&((this.sp.diet=='fruit'&&['berry','tomato','coconut','cactus_fruit'].includes(it.id))||(this.sp.diet=='meat'&&['meat','cooked_meat'].includes(it.id)));
   if(d>(lure?1.4:2.6)*TS){this.st='curious';this.goTo(p.x,p.y,lure?1:.6,dt);}else{this.st='look';this.dir=Math.abs(p.x-this.x)>Math.abs(p.y-this.y)?(p.x<this.x?1:3):(p.y<this.y?2:0);if(Math.random()<dt*.5)spawnParts(this.x,this.y-this.sp.W,'#ff8ab0',1,'heart');}return;}
  if(!this.active){this.st='rest';if(Math.random()<dt*.4)spawnParts(this.x+4,this.y-this.sp.W*.8,'#fff',1,'z');return;}
  if(this.st=='eat'){if(this.t<=0)this.st='idle';return;}
  if(this.st=='walk'){if(this.goTo(this.tx,this.ty,1,dt)||this.t<=0){this.st='idle';this.t=1+Math.random()*3;}return;}
  if(this.t<=0){const L=curL();if(this.sp.diet=='plant'&&Math.random()<.35){for(let k=0;k<8;k++){const tx=Math.floor(this.x/TS)+rint(Math.random,-4,4),ty=Math.floor(this.y/TS)+rint(Math.random,-4,4),o=L.obj(tx,ty);
     if(o&&['grass','bush','flower','berrybush','herb'].includes(OBJ[o].key)){this.tx=tx*TS+8;this.ty=ty*TS+16;this.st='walk';this.t=4;this.next='eat';return;}}}
   if(this.next=='eat'){this.next=null;this.st='eat';this.t=2.5;return;}
   const r=5*TS;this.tx=this.hx+(Math.random()-.5)*r*2;this.ty=this.hy+(Math.random()-.5)*r*2;this.st='walk';this.t=5;}}
 damage(n){this.hp-=n;this.flash=.15;this.stun=.15;this.hurtT=4;const b=this.sp.beh;if(b!='shy'&&b!='calm'&&b!='curious')this.aggro=12;else{this.sp_=1;}
  const a=Math.atan2(this.y-G.p.y,this.x-G.p.x);moveEnt(this,Math.cos(a)*8,Math.sin(a)*8,this.r,'cre');spawnParts(this.x,this.y-this.sp.W/2,'#ff5a5a',3);FXR.world('hitSpark',this.x,this.y-this.sp.W/2,{flip:G.p.x>this.x});if(!FXR.world('damageNumber',this.x+3,this.y-this.sp.W*.7,{text:'-'+Math.round(n),palette:['#1a1205','#4a2c0b','#8c5a14','#d4902e','#ffc24a','#ffe08a','#fff4cc','#ffffff']}))floatAt('-'+n,this.x,this.y-this.sp.W,'#ffd0a0');
  if(this.hp<=0)this.die();else if(b=='shy'||b=='calm')this.st='flee';}
 die(){RT.cre.splice(RT.cre.indexOf(this),1);const a=this.sp.arch,k=this.sp.W/16;FXR.world('poof',this.x,this.y-2);
  const dr=[];if(['quad','bird','turtle','snake'].includes(a))dr.push(['meat',1,Math.ceil(k*1.5)]);if(a=='quad')dr.push(['hide',1,Math.ceil(k)]);if(a=='bird')dr.push(['feather',1,3],['egg',0,1]);
  if(a=='quad'||a=='turtle')dr.push(['bone',0,Math.ceil(k)]);if(a=='crawl')dr.push(['meat',0,1]);if(a=='golem')dr.push(['stone',3,6],['brick',1,3],['crystal',0,2]);
  for(const[id,a1,b1]of dr){const n=rint(Math.random,a1,b1);if(n)INV.add(id,n);}
  if(this.sp.drop&&Math.random()<.45)INV.add(this.sp.drop,1);if(!G.dex[this.c.id])discover(this.c.id);sfx('break');}}
/* 플레이어가 지은 블록(바닥·벽·지붕) 위에는 생물이 생기지 않는다 */
function blkTile(x,y){return G.lk=='s'&&typeof BLK!='undefined'&&!!BLK.at(x,y);}
function spawnCre(c,x,y){const e=new Cre(c,x,y);RT.cre.push(e);return e;}
/* ===== 곤충 ===== */
function spawnBug(c,x,y){RT.bugs.push({c,x,y,ax:x,ay:y,ph:Math.random()*9,ang:0,lk:G.lk,until:RT.time+150,fl:0});}
function updBugs(dt){const p=G.p;for(let i=RT.bugs.length-1;i>=0;i--){const b=RT.bugs[i];if(b.lk!=G.lk||RT.time>b.until||Math.hypot(b.x-p.x,b.y-p.y)>30*TS){RT.bugs.splice(i,1);continue;}
 b.ph+=dt;const d=Math.hypot(b.x-p.x,b.y-p.y),net=(ITEMS[(INV.sel()||{}).id]||{}).tool;const hasNet=net&&net.kind=='net';
 if(d<(p.anim=='run'?60:30)&&!hasNet){const a=Math.atan2(b.y-p.y,b.x-p.x);b.ax+=Math.cos(a)*dt*80;b.ay+=Math.sin(a)*dt*80;}
 const nx=b.ax+Math.sin(b.ph*1.3)*18+Math.sin(b.ph*3.1)*5,ny=b.ay+Math.cos(b.ph*.9)*12+Math.sin(b.ph*4)*4;b.ang=Math.atan2(ny-b.y,nx-b.x)+Math.PI/2;b.x=nx;b.y=ny;b.fl+=dt*14;}}
/* ===== 채집 노드(희귀 식물/광물/유물) ===== */
function spawnNode(c,tx,ty,life){const kind=c.cat=='mineral'?'mineral':c.cat=='artifact'||c.cat=='fossil'?'dig':'plant';RT.nodes.push({id:c.id,c,tx,ty,lk:G.lk,until:RT.time+(life||Math.max(120,260-c.rar*20)),kind});}
function nodeAt(tx,ty){return RT.nodes.find(n=>n.lk==G.lk&&n.tx==tx&&n.ty==ty);}
function freeTile(L,tx,ty,land=true){if(!L.in(tx,ty))return false;const t=L.t[L.i(tx,ty)];if(land&&(WATERY.has(t)||t==T.WALL))return false;if(L.o[L.i(tx,ty)])return false;if(bldAt(tx,ty))return false;if(nodeAt(tx,ty))return false;return true;}
function ringTile(L,r0,r1,pred){const[px,py]=pTile();for(let k=0;k<30;k++){const a=Math.random()*6.28,r=r0+Math.random()*(r1-r0),tx=Math.round(px+Math.cos(a)*r),ty=Math.round(py+Math.sin(a)*r);if(freeTile(L,tx,ty)&&(!pred||pred(tx,ty)))return[tx,ty];}return null;}
/* ===== 스폰 관리 ===== */
let spT={cre:0,bug:0,node:0};
function spawnTick(dt){const L=curL(),p=G.p;spT.cre-=dt;spT.bug-=dt;spT.node-=dt;
 for(let i=RT.cre.length-1;i>=0;i--){const c=RT.cre[i];if(c.lk!=G.lk||Math.hypot(c.x-p.x,c.y-p.y)>40*TS)RT.cre.splice(i,1);}
 for(let i=RT.nodes.length-1;i>=0;i--){const n=RT.nodes[i];if(RT.time>n.until&&(n.lk!=G.lk||Math.hypot(n.tx*TS-p.x,n.ty*TS-p.y)>12*TS))RT.nodes.splice(i,1);}
 if(spT.cre<=0){spT.cre=2;const near=RT.cre.filter(c=>c.lk==G.lk).length;if(near<(L.depth?7:11)){const pos=ringTile(L,13,24,(x,y)=>!WATERY.has(L.tile(x,y))&&L.tile(x,y)!=T.RUIN||Math.random()<.5);
  if(pos&&!blkTile(pos[0],pos[1])){const reg=L.reg(pos[0],pos[1]);const c=rollColl(c=>c.cre&&(c.rar<4||!RT.cre.some(e=>e.c===c)),{reg,depth:L.depth});if(c){spawnCre(c,pos[0]*TS+8,pos[1]*TS+14);if(c.rar>=3&&!G.dex[c.id])UI.toast(`어딘가에서 ${RARN[c.rar]} 생물의 기척이 느껴진다...`,'rare');}}}}
 if(spT.bug<=0&&!L.depth){spT.bug=3;if(RT.bugs.filter(b=>b.lk==G.lk).length<6){const pos=ringTile(L,5,14);if(pos){const reg=L.reg(pos[0],pos[1]);const c=rollColl(c=>c.cat=='insect',{reg});if(c)spawnBug(c,pos[0]*TS+8,pos[1]*TS);}}}
 if(spT.node<=0){spT.node=3.5;if(RT.nodes.filter(n=>n.lk==G.lk&&Math.hypot(n.tx*TS-p.x,n.ty*TS-p.y)<20*TS).length<7){const pos=ringTile(L,6,18);if(pos){const reg=L.reg(pos[0],pos[1]),ctx={reg,depth:L.depth};let c;
   if(reg==7&&Math.random()<.4)c=rollColl(c=>c.cat=='artifact'&&c.src=='ruin'&&!c.id.startsWith('c_tablet'),ctx);
   else if(evActive('aurora')&&reg==3&&Math.random()<.5)c=rollColl(c=>c.src=='aurora',ctx);
   else if(L.depth&&Math.random()<.25)c=rollColl(c=>c.cat=='fossil',ctx);
   else c=rollColl(c=>(c.cat=='plant'||c.cat=='mineral')&&c.src=='spawn',ctx);if(c)spawnNode(c,pos[0],pos[1]);}}}}
/* ===== 상호작용 ===== */
function facingPt(d=12){const[dx,dy]=DV[G.p.dir];return[G.p.x+dx*d,G.p.y-5+dy*d];}
function frontTile(){const[x,y]=facingPt(12);return[Math.floor(x/TS),Math.floor(y/TS)];}
function findTarget(){const[fx,fy]=facingPt(12),[tx,ty]=frontTile(),L=curL(),[px,py]=pTile();
 const rch=(ITEMS[(INV.sel()||{}).id]||{}).reach||1,[cx,cy]=rch==1?[fx,fy]:facingPt(12*rch);
 const cre=RT.cre.filter(c=>c.lk==G.lk).map(c=>[c,Math.hypot(c.x-cx,c.y-c.sp.W*.3-cy)]).filter(a=>a[1]<14*rch+a[0].r).sort((a,b)=>a[1]-b[1])[0];
 const node=nodeAt(tx,ty)||nodeAt(px,py);
 let ot=null;for(const[x,y]of[[tx,ty],[px,py]]){const o=L.obj(x,y);if(o&&!OBJ[o].hidden){ot={tx:x,ty:y,o};break;}if(o&&OBJ[o].hidden){ot=findAnchor(x,y);if(ot)break;}}
 return{cre:cre&&cre[0],node,obj:ot,bld:bldAt(tx,ty)||bldAt(px,py),tx,ty,tile:L.tile(tx,ty)};}
function findAnchor(x,y){const L=curL();for(let j=0;j<=3;j++)for(let i=-3;i<=3;i++){const o=L.obj(x+i,y+j);if(o&&['temple','wreck','arch'].includes(OBJ[o].key))return{tx:x+i,ty:y+j,o};}return null;}
function swing(kind){const p=G.p;if(p.act||p.sleeping||p.dead)return;const an=kind=='attack'?'attack':kind=='gather'?'gather':'tool';p.act={an,t:0,dur:an=='gather'?.4:.44,hit:.24,done:false,kind};p.anim=an;p.af=0;
 p.fat=clamp(p.fat+.3,0,100);RT.fish=null;VLT.swing(an);}
function useSel(){const p=G.p;if(p.act||p.sleeping||p.dead)return;const s=INV.sel(),it=s&&ITEMS[s.id];
 if(RT.fish){if(RT.fish.st=='bite')catchFish();else{RT.fish=null;UI.toast('낚싯줄을 거뒀다.');}return;}
 if(!it){swing('gather');return;}
 if(it.acc){equipAcc(s.id);return;}
 if(it.tool){if(it.tool.kind=='rod'){castRod(it);return;}if(it.tool.kind=='torch'){interact();return;}swing(it.tool.kind=='sickle'||it.tool.kind=='net'?'gather':'tool');return;}
 if(it.type=='weapon'){swing('attack');return;}
 if(it.id=='bottle'){const tg=findTarget();if(WATERY.has(tg.tile)){if(tg.tile==T.POND){INV.remove('bottle',1);INV.add('water_raw',1);sfx('water');}else UI.toast('바닷물은 마실 수 없다. 연못이나 호수를 찾자.','warn');}else UI.toast('물가를 바라보고 사용하세요.');return;}
 if(it.use=='bag'){if(p.bag){UI.toast('이미 가방을 사용했습니다.');return;}p.bag=true;p.cap=36;INV.remove('backpack',1);UI.toast('인벤토리가 36칸으로 늘었다!','ok');return;}
 if(it.id=='rot'){const tg=findTarget(),f=G.farms[tg.tx+','+tg.ty];if(f&&f.c&&f.st<3){f.st++;f.t=0;INV.remove('rot',1);floatText('거름!','#a8e060');FXR.world('healingBloom',tg.tx*TS+8,tg.ty*TS+15);sfx('pick');UI.dirty();return;}if(f){UI.toast('작물이 자라는 중인 밭에 뿌려야 합니다.');return;}eat('rot');return;}
 if(it.crop){const tg=findTarget();const f=G.farms[tg.tx+','+tg.ty];if(f){plantFarm(tg.tx,tg.ty,it.id);return;}if(it.food){eat(it.id);return;}UI.toast('농장 칸을 바라보고 사용하세요.');return;}
 if(it.food){eat(it.id);return;}
 swing('gather');}
function applyHit(kind){const p=G.p,s=INV.sel(),it=s&&ITEMS[s.id],tg=findTarget();
 const tk=it&&it.tool?it.tool.kind:'hand',tier=it&&it.tool?it.tool.tier:0;
 if(tg.cre){if(it&&it.petNet){tryCapture(tg.cre,it);return;}const dmg=it&&it.dmg?it.dmg:tk=='axe'?3:tk=='pick'?2:1;tg.cre.damage(dmg+accStats().dmg+(p.hun<15?-1:0));sfx('hit');return;}
 if(tk=='net'){const b=RT.bugs.filter(b=>b.lk==G.lk).map(b=>[b,Math.hypot(b.x-facingPt(14)[0],b.y-facingPt(14)[1])]).sort((a,c)=>a[1]-c[1])[0];
  if(b&&b[1]<22+(tier-1)*8){RT.bugs.splice(RT.bugs.indexOf(b[0]),1);INV.add(b[0].id||b[0].c.id,1);sfx('pick');rareGem('net',b[0].x,b[0].y);}else sfx('swish');return;}
 if(tg.node){collectNode(tg.node,tk,tier);return;}
 if(tg.obj){hitObj(tg.obj.tx,tg.obj.ty,tk,tier);return;}
 if(tg.bld&&tg.bld.t=='farm'||G.farms[tg.tx+','+tg.ty]){const f=G.farms[tg.tx+','+tg.ty];if(f&&f.c&&f.st>=3){harvestFarm(tg.tx,tg.ty);return;}}
 if(tk=='shovel'){const t=tg.tile;const xb=Math.max(0,tier-1);if(t==T.SAND||t==T.DESERT){INV.add('sand',rint(Math.random,1,2+xb));sfx('dig');spawnParts(tg.tx*TS+8,tg.ty*TS+8,'#e8d498',6);rareGem('dig',tg.tx*TS+8,tg.ty*TS+8);}
  else if([T.GRASS,T.JUNGLE,T.SWAMP,T.DIRT].includes(t)){INV.add('dirt',rint(Math.random,1,2+xb));sfx('dig');spawnParts(tg.tx*TS+8,tg.ty*TS+8,'#8a6a46',6);rareGem('dig',tg.tx*TS+8,tg.ty*TS+8);}
  else if(t==T.SNOW){INV.add('water_raw',0,true);UI.toast('눈을 파냈다.');}return;}
 sfx('swish');}
function collectNode(n,tk,tier){const need=n.kind=='mineral'?'pick':n.kind=='dig'?'shovel':null;
 if(need&&tk!=need&&!(n.kind=='dig'&&tk=='pick')){UI.toast(`${TOOLN[need]}이(가) 필요합니다`,'warn');sfx('no');return;}
 if(n.kind=='mineral'&&n.c.rar>=4&&tier<2){UI.toast('더 단단한 곡괭이가 필요합니다','warn');return;}
 RT.nodes.splice(RT.nodes.indexOf(n),1);spawnParts(n.tx*TS+8,n.ty*TS+8,RARC[n.c.rar],10,'star');INV.add(n.id,1);sfx('pick');}
function hitObj(tx,ty,tk,tier){const L=curL(),i=L.i(tx,ty),o=L.o[i],d=OBJ[o];if(!d)return;
 if(d.act){doAct(tx,ty,d);return;}
 if(!d.tool){sfx('no');return;}
 if(d.seasons&&!d.seasons.includes(gSeason())){UI.toast(`겨울이라 ${d.n}에서 얻을 것이 없다.`);return;}
 const ok=d.tool==tk||d.tool=='hand'||(d.hand&&tk=='hand')||d.alt==tk;
 if(!ok){UI.toast(`${TOOLN[d.tool]}이(가) 필요합니다`,'warn');sfx('no');return;}
 if((d.tier||0)>Math.max(tier,d.tool=='hand'?9:0)&&d.tool!='hand'){UI.toast(`더 좋은 ${TOOLN[d.tool]}이(가) 필요합니다 (등급 ${d.tier})`,'warn');sfx('no');return;}
 const pow=tk=='hand'?1:Math.max(1,tier);let hp=(L.hp.has(i)?L.hp.get(i):d.hits)-pow;RT.shake.set(G.lk+i,.18);
 const col=d.tool=='axe'?'#a8743c':d.tool=='pick'?'#9a9da6':d.tool=='shovel'?'#b8a478':'#5ab84a';spawnParts(tx*TS+8,ty*TS+6,col,4);sfx(d.tool=='pick'?'mine':d.tool=='axe'?'chop':'pick');
 if(hp>0){L.hp.set(i,hp);return;}L.hp.delete(i);
 for(const[id,a,b,ch]of d.drops){if(ch!=null&&Math.random()>ch)continue;const n=rint(Math.random,a,b);if(n>0)INV.add(id,n);}
 mineRough(L,tx,ty,d);if(d.key=='rock'||d.key=='bigrock')G.flags.minedRock=1;
 if(d.key=='digspot'){L.o[i]=0;digSpot(L,tx,ty);return;}if(d.key=='bigtree')rareGem('bigtree',tx*TS+8,ty*TS);
 if(d.key=='crackwall'){RT.shakeScreen=.3;sfx('boom');spawnParts(tx*TS+8,ty*TS+8,'#5a5068',16);UI.toast('벽이 무너지며 숨겨진 틈이 드러났다! 안쪽에 무언가가 있다...','big');}
 if(d.sp&&Math.random()<d.sp.ch){const ctx={reg:L.reg(tx,ty),depth:L.depth};let c=null;if(d.sp.id){c=COLL_BY_ID[d.sp.id];}else if(d.sp.src)c=rollColl(c=>c.src==d.sp.src,{...ctx,anyReg:d.sp.src!='shell'});else c=rollColl(c=>c.cat==d.sp.cat&&(c.src=='spawn'||c.src=='mine'||c.src=='dig'||c.src=='ruin'),ctx);if(c)INV.add(c.id,1);}
 L.o[i]=d.leave?OID[d.leave]:0;if(d.resp)L.resp.push({i,o,t:G.time+d.resp*(0.8+Math.random()*.4)});}
function doAct(tx,ty,d){const L=curL(),i=L.i(tx,ty);
 switch(d.act){
  case'cave':{const idx=surf().meta.caves.findIndex(c=>c.x==tx&&c.y==ty);enterLayer('c'+idx+'_1',null,{from:{x:tx,y:ty+1}});break;}
  case'up':{if(L.depth==1){const idx=+L.key.slice(1).split('_')[0],c=surf().meta.caves[idx];enterLayer('s',{x:c.x,y:c.y+1});}else{const[a]=L.key.slice(1).split('_');const up=G.layers['c'+a+'_'+(L.depth-1)];enterLayer(up.key,{x:up.meta.down.x,y:up.meta.down.y+1});}break;}
  case'down':{const[a]=L.key.slice(1).split('_');enterLayer('c'+a+'_'+(L.depth+1));break;}
  case'chest':{const ri=surf().meta.ruins.findIndex(r=>r.x==tx&&r.y==ty);L.o[i]=OID.chest_open;sfx('chest');FXR.world('chestOpen',tx*TS+8,ty*TS+15,{coins:8});
   if(ri>=0&&G.lk=='s'){const tab=['c_tablet_1','c_tablet_2','c_tablet_3','c_guardian_eye'][ri];if(tab)INV.add(tab,1);const A=ALTARS[ri%ALTARS.length];UI.toast(`상자 바닥에 ${A.n}의 문양이 새겨져 있다: "${A.hint}을(를) 바치는 자에게 열쇠를 내어주리라." (상자에 다시 E)`,'big');}
   const c=rollColl(c=>c.cat=='artifact'&&c.src=='ruin'&&!c.id.startsWith('c_tablet'),{reg:7},false)||rollColl(c=>c.cat=='artifact'&&c.rar<=2,{reg:7},true);if(c)INV.add(c.id,1);if(Math.random()<.5)INV.add('c_ancient_seed',1);INV.add('gold',rint(Math.random,1,3));break;}
  case'crate':{L.o[i]=0;sfx('chest');const pool=[['rope',2,4],['bandage',1,2],['water_clean',1,2],['iron',1,3],['glass',1,2],['seed_corn',1,3],['seed_tomato',1,3],['cooked_meat',1,2],['coal',2,5],['plank',3,6]];
   for(let k=0;k<3;k++){const[id,a,b]=rpick(Math.random,pool);INV.add(id,rint(Math.random,a,b));}if(Math.random()<.35){const c=rollColl(c=>c.src=='crate',{anyReg:true},true);if(c)INV.add(c.id,1);}G.markers=G.markers.filter(m=>!(m.x==tx&&m.y==ty));break;}
  case'wreck':{if(G.flags.wreck){UI.toast('이미 쓸만한 건 다 챙겼다.');break;}G.flags.wreck=1;sfx('chest');INV.add('plank',4);INV.add('rope',2);INV.add('bottle',1);INV.add('torch',1);INV.add('stone',2);INV.add('wood',2);UI.toast('난파선 잔해에서 쓸만한 물건을 챙겼다. (배 바닥의 돌·나무 포함)','ok');break;}
  case'altar':altarAct(tx,ty);break;
  case'cavechest':caveChest(tx,ty);break;
  case'withered':{if(INV.count('c_ancient_seed')<1){UI.toast('죽은 땅이다. 고대의 씨앗이 있다면 되살릴 수 있을 것 같다...');break;}INV.remove('c_ancient_seed',1);L.o[i]=OID.ancienttree;G.flags.restored=(G.flags.restored||0)+1;
   for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const j=L.i(tx+x,ty+y);if(!L.in(tx+x,ty+y))continue;if(L.t[j]==T.DIRT)L.t[j]=L.b[j]==1?T.JUNGLE:T.GRASS;if(OBJ[L.o[j]]&&OBJ[L.o[j]].key=='deadtree')L.o[j]=OID.tree;else if(!L.o[j]&&Math.random()<.3&&!(x==0&&y==0))L.o[j]=OID.flower;}
   UI.toast('고대의 씨앗이 싹을 틔워 숲이 되살아났다!','big');FXR.world('manaBurst',tx*TS+8,ty*TS+8,{palette:rarRamp(6)});for(let k=0;k<3;k++){const c=rollColl(c=>c.cat=='plant',{reg:L.reg(tx,ty)},true);if(c)spawnNode(c,tx+rint(Math.random,-3,3),ty+rint(Math.random,-3,3),600);}break;}
  case'ancienttree':{const k='atree'+i;if((G.flags[k]||-1)>=gDay()){UI.toast('고대수가 고요히 빛나고 있다. (하루에 한 번 선물을 준다)');break;}G.flags[k]=gDay();INV.add('herb',3);if(Math.random()<.35)INV.add('c_ancient_seed',1);else{const c=rollColl(c=>c.cat=='plant'&&c.rar>=2,{reg:L.reg(tx,ty)},true);if(c)INV.add(c.id,1);}break;}
  case'statue':{const lore=['석상의 받침에 새겨진 글: "별이 떨어진 자리에 섬이 솟았다."','"세 개의 열쇠가 모이면 심장이 깨어나리라. 열쇠는 결코 드러나 있지 않다."','석상의 받침: "달이 뜬 밤, 깊고 검은 바다는 가라앉은 것을 돌려준다."','석상의 받침: "흙이 꿈틀대는 자리를 파라. 땅은 오래된 것을 품고 있다."','석상의 받침: "두 번째 어둠 아래, 금 간 벽 너머에 잊힌 것이 잠들어 있다. 쇠로 두드려라."','석상의 받침: "유적의 상자는 제물을 원한다. 바다·들판·바람·심연의 결실을."','이끼 낀 석상. 바다 쪽을 바라보고 있다.'];UI.toast(lore[(tx*7+ty)%lore.length]);break;}
  case'temple':templeAct();break;
 }}
function interact(){const p=G.p;if(p.sleeping){wake();return;}if(p.act||p.dead)return;const tg=findTarget(),s=INV.sel(),it=s&&ITEMS[s.id];
 if(RT.fish){useSel();return;}
 {const gv=graveNear();if(gv){pickGrave(gv);return;}}
 if(tg.obj&&OBJ[tg.obj.o].act){doAct(tg.obj.tx,tg.obj.ty,OBJ[tg.obj.o]);return;}
 const fk=tg.tx+','+tg.ty,f=G.farms[fk];
 if(f){if(f.c&&f.st>=3){harvestFarm(tg.tx,tg.ty);swing('gather');return;}if(!f.c){if(it&&it.crop){plantFarm(tg.tx,tg.ty,it.id);return;}const seed=G.p.inv.find(x=>x&&ITEMS[x.id].crop);if(seed){plantFarm(tg.tx,tg.ty,seed.id);return;}UI.toast('심을 씨앗이 없습니다.');return;}
  UI.toast(`${CROPS[f.c].n}: ${['씨앗','새싹','성장 중'][f.st]} (${f.prot?'온실':CROPS[f.c].seasons.includes(gSeason())?'성장 중':'계절이 맞지 않아 멈춤'})`);return;}
 if(tg.bld){bldAct(tg.bld);return;}
 if(tg.node&&tg.node.kind=='plant'){collectNode(tg.node,'hand',0);swing('gather');return;}
 if(tg.cre){observe(tg.cre);return;}
 if(tg.obj&&OBJ[tg.obj.o].tool=='hand'){swing('gather');return;}
 if(tg.tile==T.POND){p.thi=clamp(p.thi+18,0,100);sfx('water');if(Math.random()<.25){p.sick=10;UI.toast('물을 마셨다... 배가 살살 아프다. (끓인 물이 안전하다)','warn');}else UI.toast('연못물을 마셨다. (+18)');return;}
 if(tg.tile==T.WATER||tg.tile==T.DEEP){p.thi=clamp(p.thi-4,0,100);UI.toast('짜다! 바닷물은 갈증을 더한다.','warn');return;}
 if(tg.obj){swing('gather');return;}
}
function bldAct(b){const d=BLD[b.t];
 if(b.t=='jewel'){UI.open('jewel');return;}
 if(d.bed){sleep(b);return;}
 if(b.t=='generator'){const fu=INV.count('coal')?'coal':INV.count('wood')?'wood':null;if(!fu){UI.toast(`연료 ${Math.ceil(b.data.fuel)}초 남음. 석탄이나 나무를 넣으세요.`);return;}INV.remove(fu,1);b.data.fuel+=fu=='coal'?120:40;sfx('craft');UI.toast(`연료 투입 (남은 시간 ${Math.ceil(b.data.fuel)}초)`,'ok');return;}
 if(b.t=='basecore'){if(!BASE.mine(b)){UI.toast((b.owner||'다른 사람')+' 님의 거점 핵심이다. 내 거점 핵심을 따로 지을 수 있다.');return;}UI.open('base');return;}
 if(d.store){if(d.power&&!powered(b))UI.toast('전력이 공급되지 않아 작동 중지 상태입니다.','warn');UI.openStore(b);return;}
 if(d.station){if(d.power&&!powered(b)){UI.toast('전력이 필요합니다. 근처(10칸)에 연료가 든 발전기를 두세요.','warn');return;}UI.open(d.station=='lab'||d.station=='advlab'?'research':'craft',d.station);return;}
 if(d.house){UI.toast('나무집: 안에서는 비바람이 들지 않고 따뜻하다.');return;}
 UI.toast(d.n);}
function observe(c){if(G.dex[c.c.id]&&G.dex[c.c.id].cnt>0&&RT.obs==null){UI.toast(`${c.c.n} — ${c.c.desc}`);}RT.obs={c,t:0};}
function updObserve(dt){const o=RT.obs;if(!o)return;const c=o.c;if(!RT.cre.includes(c)||Math.hypot(c.x-G.p.x,c.y-G.p.y)>3.2*TS){RT.obs=null;UI.toast('관찰 대상이 멀어졌다.');return;}o.t+=dt;if(o.t>=1.4){RT.obs=null;const first=!G.dex[c.c.id];discover(c.c.id);if(!first)UI.toast(`${c.c.n}을(를) 다시 관찰했다.`);}}
/* ===== 낚시 ===== */
function castRod(it){const[dx,dy]=DV[G.p.dir],L=curL(),[px,py]=pTile();let found=null;const range=4+it.tool.tier*2;
 for(let k=1;k<=range;k++){const tx=px+dx*k,ty=py+dy*k,t=L.tile(tx,ty);if(WATERY.has(t))found=[tx,ty,t];else if(found)break;}
 if(!found){UI.toast('물을 바라보고 낚싯대를 던지세요.');return;}const w=pWeather();
 RT.fish={st:'wait',t:(2+Math.random()*4*(['rain','storm'].includes(w)?.6:1))*(1-.2*(it.tool.tier-1)),tx:found[0],ty:found[1],deep:found[2]==T.DEEP,water:found[2]==T.POND?'pond':'sea'};{const f=RT.fish;FXR.world('ripples',f.tx*TS+8,f.ty*TS+10,{},{under:1,a:.8,follow:()=>RT.fish===f?{x:f.tx*TS+8,y:f.ty*TS+10}:null});}G.p.anim='tool';G.p.af=2;sfx('cast');}
function updFish(dt){const f=RT.fish;if(!f)return;f.t-=dt;if(f.st=='wait'&&f.t<=0){f.st='bite';f.t=1.1;sfx('bite');}else if(f.st=='bite'&&f.t<=0){RT.fish=null;UI.toast('놓쳤다! 느낌표가 뜨면 바로 당기세요.');}}
function catchFish(){const f=RT.fish;RT.fish=null;const ctx={reg:f.water=='sea'?5:playerReg(),deep:f.deep,water:f.water,depth:curL().depth};
 let c=rollColl(c=>(c.cat=='fish'||c.src=='fish'),ctx);if(f.water=='pond'&&!c)c=rollColl(c=>c.cat=='fish'&&c.cond.includes('pond')&&c.rar==0,{...ctx,anyReg:true},true);
 G.p.anim='tool';G.p.af=0;
 if(f.deep&&f.water=='sea'&&G.lk=='s'&&timeTok().n&&!G.flags.k_sea&&Math.random()<KEYCH.sea){FXR.world('splash',f.tx*TS+8,f.ty*TS+10);INV.add('gold',2);giveKey('sea','깊은 밤바다에서 따개비로 뒤덮인 고대 상자를 낚아 올렸다! 안에서');return;}
 if(!c||Math.random()<.08){INV.add('wood',1);UI.toast('나뭇가지가 걸렸다...');return;}INV.add(c.id,1);FXR.world('splash',f.tx*TS+8,f.ty*TS+10);sfx('pick');rareGem('fish',f.tx*TS+8,f.ty*TS+8);}
/* ===== 층 이동 ===== */
function repairCaveLandings(L){if(!L||!L.depth||!L.meta)return;const carve=(x,y)=>{if(!L.in(x,y))return;const i=L.i(x,y);L.t[i]=T.CAVE;L.o[i]=0;L.b[i]=6;};const room=(cx,cy)=>{for(let y=cy-3;y<=cy+3;y++)for(let x=cx-3;x<=cx+3;x++)carve(x,y);};
 const up=L.meta.start||{x:36,y:65},down=L.meta.down;if(up){room(up.x,up.y-1);room(up.x,up.y);L.setObj(up.x,up.y-1,'stairs_up');}
 if(down){room(down.x,down.y);room(down.x,down.y+1);L.setObj(down.x,down.y,'stairs_down');}}
function enterLayer(key,pos,o={}){if(!G.layers[key]){const[a,b]=key.slice(1).split('_').map(Number);G.layers[key]=genCave(G.seed,a,b);}
 const L=G.layers[key];if(L.depth==2&&!L.meta.crack)addCrack(L);repairCaveLandings(L);G.lk=key;const preferred=pos||L.meta.start,candidates=[preferred,...[[0,1],[0,-1],[1,0],[-1,0],[0,2],[1,1],[-1,1],[0,-2],[2,0],[-2,0],[0,3],[1,2],[-1,2],[2,1],[-2,1]].map(([dx,dy])=>({x:preferred.x+dx,y:preferred.y+dy}))];let landing=null;
 for(const s of candidates){const x=s.x*TS+8,y=s.y*TS+15;if(boxFree(x,y,4,'p')){landing=s;break;}}
 if(!landing){const s=preferred;for(let y=s.y-3;y<=s.y+3;y++)for(let x=s.x-3;x<=s.x+3;x++){if(!L.in(x,y))continue;const i=L.i(x,y);L.t[i]=T.CAVE;L.o[i]=0;}landing=s;}
 G.p.x=landing.x*TS+8;G.p.y=landing.y*TS+15;RT.cre=[];RT.bugs=[];RT.fish=null;RT.obs=null;AMB.reset();FXR.full('diamondWipe',{palette:['#0e0c10','#1e1a22','#2e2834','#463e4c','#625868','#8a8090','#b8aec0','#ffffff']},.95);sfx('door');
 UI.toast(L.depth?'지하 동굴 '+L.depth+'층':'지상으로 나왔다');saveGame(false);}
/* ===== 신전 / 엔딩 ===== */
function templeAct(){if(G.flags.ending){UI.story(ENDING_STORY,'다시 읽기');return;}
 const keys=INV.count('key_ruin'),tabs=['c_tablet_1','c_tablet_2','c_tablet_3'].filter(t=>G.dex[t]).length;
 if(!G.flags.templeSeen){G.flags.templeSeen=1;UI.story(['섬 한가운데 거대한 신전이 서 있다.','문에는 세 개의 열쇠 구멍과 알 수 없는 문자가 새겨져 있다.','문자를 읽으려면 석판 조각을 모두 모으고 "기원 해독" 연구를 해야 할 것 같다.'],'계속');return;}
 if(keys<3||tabs<3||!G.techs.origin){UI.toast(`봉인이 풀리지 않는다. (열쇠 ${keys}/3 · 석판 ${tabs}/3 · 기원 해독 ${G.techs.origin?'완료':'미완'})`,'warn');return;}
 INV.remove('key_ruin',3);G.flags.ending=G.time;FXR.screen('questComplete',{text:'THE ORIGIN'});UI.story(ENDING_STORY,'섬으로 돌아가기');
 const c=COLL_BY_ID[COLLS.find(c=>c.n=='태초의 새').id];spawnCre(c,G.p.x+40,G.p.y+30);}
const ENDING_STORY=['세 개의 열쇠가 빛을 내며 문이 열린다.','신전 깊은 곳, 거대한 별의 심장이 천천히 고동치고 있다.','석판의 문자가 머릿속에서 풀려나간다—',
 '"아득한 옛날, 하늘에서 별이 바다로 떨어졌다. 별의 심장은 식어 땅이 되었고, 그 위에서 생명이 깨어났다."','"수호자들은 심장의 힘이 흩어지지 않도록 이곳에 봉인했다. 섬의 모든 생명은 이 심장의 고동에서 태어났다."',
 '네가 모은 수많은 발견들은 모두 이 별의 기억이었다.','심장의 빛이 섬 전체로 퍼져나간다. 하늘에서 태초의 새가 내려와 너를 바라본다.','— 섬의 기원을 밝혀냈다. 이제 이 섬은 너의 집이다. (게임은 계속됩니다)'];
/* ===== 랜덤 이벤트 (데이터 기반: 항목을 추가하면 자동 편입) ===== */
function beachTile(r0,r1){const L=surf();return ringTile(L,r0,r1,(x,y)=>L.tile(x,y)==T.SAND&&WATERY.has(L.tile(x,y+1))||L.tile(x,y)==T.SAND&&WATERY.has(L.tile(x+1,y)));}
function addMarker(x,y,label,ttl=DAY){G.markers.push({x,y,lk:'s',label,until:G.time+ttl});}
const EVENTS=[
 {id:'supply',n:'보급품 표류',w:3,ok:()=>G.lk=='s',run(){const p=beachTile(10,45);if(!p)return false;surf().setObj(p[0],p[1],'crate');addMarker(p[0],p[1],'보급품');UI.toast('해안에 보급품이 떠밀려 왔다! (지도에 표시)','event');}},
 {id:'ruin',n:'새로운 유적 발견',w:1.4,ok:()=>G.lk=='s',run(){const L=surf(),r=L.meta.ruins.find(r=>!L.ex[L.i(r.x,r.y)]);if(r){revealArea(L,r.x,r.y,10);addMarker(r.x,r.y,'고대 유적',DAY*3);UI.toast('오래된 지도 조각에서 유적의 위치를 알아냈다! (지도에 표시)','event');return;}
   const p=ringTile(L,25,50,(x,y)=>!WATERY.has(L.tile(x,y))&&L.reg(x,y)!=5);if(!p)return false;for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)if(L.in(p[0]+x,p[1]+y)&&!WATERY.has(L.tile(p[0]+x,p[1]+y))){const j=L.i(p[0]+x,p[1]+y);L.t[j]=T.RUIN;L.o[j]=0;}
   L.setObj(p[0],p[1],'chest_ruin');L.setObj(p[0]-2,p[1]-2,'pillar_b');L.setObj(p[0]+2,p[1]-2,'pillar');addMarker(p[0],p[1],'작은 유적',DAY*3);UI.toast('지진과 함께 땅속에서 작은 유적이 드러났다!','event');}},
 {id:'rarecre',n:'희귀 생물 출현',w:2,ok:()=>true,run(){const L=curL(),pos=ringTile(L,10,18,(x,y)=>!WATERY.has(L.tile(x,y)));if(!pos)return false;const reg=L.reg(pos[0],pos[1]);
   const c=rollColl(c=>c.cat=='rare'&&c.rar<=4&&!c.cond.some(k=>k.startsWith('research')||k=='meteor'||k=='aurora'||k=='origin'),{reg,depth:L.depth},true);if(!c)return false;spawnCre(c,pos[0]*TS+8,pos[1]*TS+14);UI.toast(`희귀 생물 "${c.n}"이(가) 근처에 나타났다!`,'event');}},
 {id:'meteor',n:'유성우',w:1.8,dur:100,ok:()=>timeTok().n&&G.lk=='s',run(){UI.toast('하늘에서 유성우가 쏟아진다! 떨어진 자리를 찾아보자.','event');FXR.screen('starFall',{});}},
 {id:'vein',n:'특수 광맥 발견',w:1.4,ok:()=>G.lk=='s',run(){const L=surf(),p=ringTile(L,15,40,(x,y)=>L.tile(x,y)==T.ROCK||L.reg(x,y)==3||L.reg(x,y)==2);if(!p)return false;
   for(let k=0;k<5;k++){const x=p[0]+rint(Math.random,-2,2),y=p[1]+rint(Math.random,-2,2);if(freeTile(L,x,y))L.setObj(x,y,k%2?'ore_crystal':'ore_gold');}addMarker(p[0],p[1],'특수 광맥');UI.toast('땅이 갈라지며 반짝이는 광맥이 드러났다! (지도에 표시)','event');}},
 {id:'climate',n:'갑작스러운 기후 변화',w:2,ok:()=>true,run(){const s=gSeason(),k=rpick(Math.random,s==3?['blizzard','fog','snow']:['storm','fog','thunder','clear']);G.weather.k=k;G.weather.until=G.time+120;UI.toast(`갑자기 날씨가 변했다: ${WEATHERS[k]}`,'event');}},
 {id:'cave',n:'새로운 동굴 발견',w:1,ok:()=>G.lk=='s',run(){const L=surf(),cv=L.meta.caves.find(c=>!L.ex[L.i(c.x,c.y)]);if(cv){revealArea(L,cv.x,cv.y,5);addMarker(cv.x,cv.y,'동굴',DAY*3);UI.toast('땅울림 소리를 따라가니 동굴 입구가 있었다! (지도에 표시)','event');return;}
   const p=ringTile(L,15,45,(x,y)=>L.tile(x,y)==T.ROCK&&!WATERY.has(L.tile(x,y+1))&&!L.obj(x,y+1));if(!p||L.meta.caves.length>=9)return false;L.meta.caves.push({x:p[0],y:p[1]});L.setObj(p[0],p[1],'cave');addMarker(p[0],p[1],'새 동굴',DAY*3);UI.toast('산사태로 새로운 동굴 입구가 드러났다!','event');}},
 {id:'bloom',n:'희귀 식물 개화',w:1.8,dur:220,ok:()=>G.lk=='s'&&gSeason()!=3,run(){const L=surf(),p=ringTile(L,8,25,(x,y)=>[T.GRASS,T.JUNGLE,T.SWAMP].includes(L.tile(x,y)));if(!p)return false;const reg=L.reg(p[0],p[1]);let n=0;
   for(let k=0;k<12&&n<6;k++){const x=p[0]+rint(Math.random,-3,3),y=p[1]+rint(Math.random,-3,3);if(!freeTile(L,x,y))continue;const c=rollColl(c=>c.cat=='plant'&&c.src=='spawn'&&c.rar>=1&&c.rar<=4&&!c.cond.some(t=>t.startsWith('research')),{reg},true);if(c){spawnNode(c,x,y,400);n++;}}
   addMarker(p[0],p[1],'개화',300);UI.toast('어딘가에서 희귀한 꽃들이 일제히 피어났다! (지도에 표시)','event');}},
 {id:'aurora',n:'오로라',w:2,dur:160,ok:()=>timeTok().n&&G.lk=='s'&&(gSeason()==3||playerReg()==3||G.variant=='crystal'),run(){UI.toast('밤하늘에 오로라가 피어올랐다. 설산에 특별한 것이 나타날지도...','event');}},
 {id:'tide',n:'썰물',w:1.4,ok:()=>G.lk=='s',run(){const L=surf();let n=0;for(let k=0;k<40&&n<10;k++){const p=beachTile(4,30);if(p){L.setObj(p[0],p[1],'shell');n++;}}UI.toast('물이 빠지며 해변에 조개껍데기가 가득 드러났다.','event');}},
 {id:'herd',n:'동물 무리의 이동',w:1.4,ok:()=>G.lk=='s'&&playerReg()!=5,run(){const L=surf(),p=ringTile(L,12,18,(x,y)=>!WATERY.has(L.tile(x,y)));if(!p)return false;const reg=L.reg(p[0],p[1]);
   const c=rollColl(c=>c.cat=='animal'&&(c.cre.beh=='shy'||c.cre.beh=='calm')&&c.rar<=2,{reg},true);if(!c)return false;for(let k=0;k<5;k++)spawnCre(c,p[0]*TS+rint(Math.random,-30,30),p[1]*TS+rint(Math.random,-30,30));UI.toast(`${c.n} 무리가 이동하고 있다.`,'event');}},
 {id:'fireflies',n:'반딧불 군무',w:1.2,ok:()=>timeTok().n&&G.lk=='s'&&gSeason()<2,run(){const c=COLL_BY_ID.c_firefly;for(let k=0;k<8;k++){const p=ringTile(surf(),3,9);if(p)spawnBug(c,p[0]*TS+8,p[1]*TS);}UI.toast('반딧불이들이 춤을 추기 시작했다.','event');}},
];
function revealArea(L,cx,cy,r){for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r&&L.in(cx+x,cy+y))L.ex[L.i(cx+x,cy+y)]=1;}
function eventTick(){if(G.time<G.ev.next)return;G.ev.next=G.time+rint(Math.random,75,160);
 const cand=EVENTS.filter(e=>e.ok()&&!G.ev.last.includes(e.id)&&!evActive(e.id));const e=wpick(Math.random,cand,e=>e.w);if(!e)return;
 if(e.run()===false)return;G.events++;G.ev.last=[e.id,...G.ev.last].slice(0,3);if(e.dur)G.ev.active.push({id:e.id,until:G.time+e.dur});}
function startEvent(id){const e=EVENTS.find(e=>e.id==id);if(e&&e.run()!==false&&e.dur)G.ev.active.push({id,until:G.time+e.dur});}
function meteorTick(dt){if(!evActive('meteor')||G.lk!='s')return;RT.metT=(RT.metT||0)-dt;if(RT.metT>0)return;RT.metT=4+Math.random()*4;const L=surf(),p=ringTile(L,4,16,(x,y)=>!WATERY.has(L.tile(x,y)));if(!p)return;RT.meteors=RT.meteors||[];RT.meteors.push({tx:p[0],ty:p[1],t:0});}
function updMeteors(dt){const M=RT.meteors||[];for(let i=M.length-1;i>=0;i--){const m=M[i];m.t+=dt;if(m.t>=1){M.splice(i,1);const L=surf();if(freeTile(L,m.tx,m.ty)){L.setObj(m.tx,m.ty,'meteor');}RT.shakeScreen=.4;spawnParts(m.tx*TS+8,m.ty*TS+8,'#ffb040',16);sfx('boom');}}}
/* ===== 숨겨진 유적 열쇠: 출처마다 한 번씩 (G.flags.k_*) — 7곳 중 3개를 모으면 된다 =====
   유적 제단 4곳(제물) · 밤 깊은 바다 낚시 · 꿈틀대는 흔적 발굴 · 동굴 2층 금 간 벽 너머 상자 */
const KEYCH={sea:.06,dig0:.04,digStep:.012};
const collCat=id=>{const c=COLL_BY_ID[id];return c&&c.cat;};
const distinctInv=pred=>[...new Set(G.p.inv.filter(s=>s&&pred(s.id)).map(s=>s.id))];
const ALTAR_CROPS=['wheat','corn','tomato','potato','ancient_grain','moonlily_bloom'];
const distinctAltar=(pred,need)=>({pick:()=>distinctInv(pred).slice(0,3).map(id=>[id,1]),prog(){const l=distinctInv(pred);return`${need} (${Math.min(3,l.length)}/3${l.length?': '+l.slice(0,3).map(id=>ITEMS[id].name).join(', '):''})`;},ok(){return distinctInv(pred).length>=3;}});
const fixedAltar=(req)=>({pick:()=>Object.entries(req),prog(){return Object.entries(req).map(([id,n])=>`${ITEMS[id].name} ${Math.min(INV.count(id),n)}/${n}`).join(' · ');},ok(){return INV.has(req);}});
const ALTARS=[
 {n:'파도의 제단',hint:'바다에서 건진 서로 다른 세 생명',...distinctAltar(id=>collCat(id)=='fish','서로 다른 물고기 3종')},
 {n:'들판의 제단',hint:'땅이 길러낸 세 가지 결실',...distinctAltar(id=>ALTAR_CROPS.includes(id),'서로 다른 농작물 3종')},
 {n:'바람의 제단',hint:'바람을 타는 서로 다른 세 날개',...distinctAltar(id=>collCat(id)=='insect','서로 다른 곤충 3종')},
 {n:'심연의 제단',hint:'불로 단련한 땅의 뼈와 빛',...fixedAltar({iron:3,gold:1,crystal:2})}];
function giveKey(src,msg){if(G.flags['k_'+src])return false;G.flags['k_'+src]=1;G.flags.keys=(G.flags.keys||0)+1;INV.add('key_ruin',1,true);
 FXR.world('keyGlint',G.p.x,G.p.y-24,{},{life:2.6,follow:()=>({x:G.p.x,y:G.p.y-26})});FXR.screen('levelUp',{text:'ANCIENT KEY!'});sfx('rare');G.p.cheerT=1.6;
 UI.toast(`${msg} 유적 열쇠를 얻었다! (찾은 열쇠 ${G.flags.keys}개)`,'big');UI.dirty();return true;}
function altarAct(tx,ty){const L=curL(),ri=G.lk=='s'?surf().meta.ruins.findIndex(r=>r.x==tx&&r.y==ty):-1;
 if(ri<0){UI.toast('텅 빈 상자다.');return;}const A=ALTARS[ri%ALTARS.length],k='altar'+ri;
 if(G.flags['k_'+k]){UI.toast(`${A.n}: 제물을 받은 문양이 고요히 빛나고 있다.`);return;}
 if(!A.ok()){UI.toast(`${A.n} — "${A.hint}을(를) 바쳐라." 필요: ${A.prog()}`,'warn');sfx('no');return;}
 for(const[id,n]of A.pick())INV.remove(id,n);FXR.world('manaBurst',tx*TS+8,ty*TS+8,{palette:rarRamp(6)});giveKey(k,`${A.n}이(가) 제물을 받아들였다. 문양이 빛나며`);}
function caveChest(tx,ty){const L=curL();L.o[L.i(tx,ty)]=OID.chest_open;sfx('chest');FXR.world('chestOpen',tx*TS+8,ty*TS+15,{coins:8});INV.add('gold',rint(Math.random,2,4));
 if(!G.flags.k_cave){giveKey('cave','벽 너머 잊힌 상자 속, 먼지 쌓인 천에 싸인');return;}
 INV.add('rough_'+rint(Math.random,1,3),1);if(!rareGem('crack',G.p.x,G.p.y-10))UI.toast('잊힌 상자 속에서 금괴와 원석을 찾았다.','ok');}
/* 동굴 2층: 지나가다 놓치기 쉬운 금 간 벽 하나 + 그 너머 한 칸짜리 비밀 공간 (시드 고정이라 멀티에서도 같은 자리) */
function addCrack(L){const W=L.w,H=L.h,R=mulberry((G.seed|0)^(L.key.charCodeAt(1)*7919+L.depth*131)),cands=[],isW=(x,y)=>L.in(x,y)&&L.t[L.i(x,y)]==T.WALL;L.meta.crack=1;
 for(let y=4;y<H-4;y++)for(let x=4;x<W-4;x++){const i=L.i(x,y);if(L.t[i]!=T.CAVE||L.o[i])continue;
  for(const[dx,dy]of[[0,-1],[1,0],[-1,0]]){const ax=x+dx,ay=y+dy,bx=x+2*dx,by=y+2*dy;if(!isW(ax,ay)||!isW(bx,by))continue;let ok=true;
   for(const[ex,ey]of[[1,0],[-1,0],[0,1],[0,-1]]){const qx=bx+ex,qy=by+ey;if(qx==ax&&qy==ay)continue;if(!isW(qx,qy)){ok=false;break;}}
   if(ok&&(dx==0?!isW(ax-1,ay)||!isW(ax+1,ay):!isW(ax,ay-1)||!isW(ax,ay+1)))ok=false;
   if(ok&&Math.hypot(x-L.meta.start.x,y-L.meta.start.y)>12)cands.push([x,y,dx,dy]);}}
 if(!cands.length)return;const[x,y,dx,dy]=cands[Math.floor(R()*cands.length)],a=L.i(x+dx,y+dy),b=L.i(x+2*dx,y+2*dy);
 L.t[a]=T.CAVE;L.o[a]=OID.crackwall;L.t[b]=T.CAVE;L.o[b]=OID.chest_cave;L.meta.crack={x:x+dx,y:y+dy};}
/* 꿈틀대는 흔적: 매일 아침 섬 곳곳(근처 2 + 섬 전체 4)에 새로 생긴다. 삽으로 파면 유물·씨앗·보석, 아주 가끔 열쇠 */
function digSpotTick(){if(G.lk!='s'||G.flags.dsDay===gDay())return;G.flags.dsDay=gDay();const L=surf();for(let i=0;i<L.o.length;i++)if(L.o[i]==OID.digspot)L.o[i]=0;
 const ok=(x,y)=>[T.GRASS,T.SAND,T.DESERT,T.JUNGLE,T.DIRT,T.SNOW,T.SWAMP,T.RUIN].includes(L.tile(x,y))&&freeTile(L,x,y)&&!G.farms[x+','+y];let n=0;
 for(let k=0;k<2;k++){const p=ringTile(L,8,24,ok);if(p){L.setObj(p[0],p[1],'digspot');n++;}}
 for(let t=0;t<600&&n<6;t++){const x=rint(Math.random,5,L.w-6),y=rint(Math.random,5,L.h-6);if(ok(x,y)){L.setObj(x,y,'digspot');n++;}}}
function digSpot(L,tx,ty){const x=tx*TS+8,y=ty*TS+8;G.flags.dsDug=(G.flags.dsDug||0)+1;spawnParts(x,y,'#8a6a46',12);sfx('dig');FXR.world('collectBurst',x,y,{palette:['#10101a','#3a2a1a','#5a4228','#7a5a36','#9a7448','#b8946a','#d8b890','#ffffff']});
 if(!G.flags.k_dig&&G.lk=='s'&&Math.random()<KEYCH.dig0+KEYCH.digStep*(G.flags.dsDug-1)){giveKey('dig','흙 속 깊이 묻힌 작은 석함을 열자');return;}
 if(rareGem('spot',x,y))return;const r=Math.random();
 if(r<.4){const f=c=>(c.cat=='artifact'||c.cat=='fossil')&&!c.id.startsWith('c_tablet')&&c.rar<=4;const c=rollColl(f,{reg:L.reg(tx,ty),anyReg:true})||rollColl(c=>f(c)&&c.rar<=2,{anyReg:true},true);if(c){INV.add(c.id,1);UI.toast(`흙 속에서 ${c.n}을(를) 파냈다!`,'ok');return;}}
 if(r<.48){INV.add('c_ancient_seed',1);UI.toast('흙 속에서 고대의 씨앗이 나왔다!','ok');return;}
 const[id,a,b]=rpick(Math.random,[['bone',1,2],['stone',2,4],['coal',1,3],['iron_ore',1,2],['gold',1,1],['seed_corn',1,2],['seed_wheat',1,3]]);INV.add(id,rint(Math.random,a,b));}
/* 예전 저장: 상자에서 이미 열쇠를 얻은 유적은 제단도 끝난 것으로 본다 */
function keyMigrate(){if(G.flags.kv>=2)return;G.flags.kv=2;if(!G.flags.keys)return;const L=surf();(L.meta.ruins||[]).forEach((r,ri)=>{if(L.o[L.i(r.x,r.y)]==OID.chest_open)G.flags['k_altar'+ri]=1;});}
/* 그림: 꿈틀대는 흔적 / 금 간 암벽 */
SPR.reg('digspot',f=>mkS(16,16,g=>{f=+f||0;E(g,'#6a4e30',8,12,4.5,1.8);E(g,'#86643e',8,11.5,3,1.1);const w=[[0,-1],[1,0],[0,1],[-1,0]][f%4];
 for(const[x,y,k]of[[5,8,0],[8,7,1],[11,8,2]]){const o=k==1?w[0]:k==2?-w[0]:w[1];Pp(g,'#3a2a1a',x+o,y);Pp(g,'#3a2a1a',x,y+1);Pp(g,'#4a3624',x-o,y+2);}Pp(g,'#c8a878',6+(f&1),10);}));
SPR.reg('crackwall',()=>mkS(16,20,g=>{R(g,'#2b2534',0,0,16,6);R(g,'#201b27',0,6,16,10);for(let y=8;y<16;y+=4){R(g,'#100d17',0,y,16,1);for(let x=(y/4&1)*4;x<16;x+=8)R(g,'#100d17',x,y-4,1,4);}R(g,'#0a0810',0,16,16,4);
 Ln(g,'#3e3550',7,2,6,6);Ln(g,'#3e3550',6,6,9,10);Ln(g,'#3e3550',9,10,8,15);Ln(g,'#3e3550',6,6,3,8);Pp(g,'#4c4262',7,3);Pp(g,'#3ae8d0',9,11);}));
/* ===== 퀘스트 ===== */
const QAPI={dexCount:()=>DEX.count(),inHouse:(x,y)=>!!inHouse(x,y),rlvl:()=>rlvl()};
function questTick(){const q=QUESTS.find(q=>!G.qdone[q.id]);if(!q)return;const g=Object.assign({},G,QAPI);if(q.chk(g)){G.qdone[q.id]=G.time;for(const k in q.rw)if(q.rw[k])INV.add(k,q.rw[k]);UI.toast(`퀘스트 완료: ${q.n}`,'big');G.p.cheerT=1.6;FXR.screen('questComplete',{});sfx('level');}}
function curQuest(){return QUESTS.find(q=>!G.qdone[q.id]);}
/* ===== 파티클 ===== */
function spawnParts(x,y,col,n,kind){for(let i=0;i<n;i++)RT.parts.push({x,y,vx:(Math.random()-.5)*60,vy:-Math.random()*60-(kind=='z'||kind=='heart'?10:20),t:0,life:kind=='z'||kind=='heart'?1.6:.5+Math.random()*.4,col,kind,lk:G.lk});}
function floatAt(s,x,y,col){RT.floats.push({s,col,x,y,t:0});}
/* ===== 메인 업데이트 ===== */
let acc1=0,acc2=0,acc4=0;
function update(dt){if(!G)return;const p=G.p;RT.time+=dt;
 let gdt=dt;if(p.sleeping){const sc=p.sleeping=='bed'?32:22;gdt=NET.room?dt:dt*sc;if(NET.room)p.fat=clamp(p.fat-dt*sc*(p.sleeping=='bed'?.5:.3),0,100);p.fat=clamp(p.fat-gdt*(p.sleeping=='bed'?.5:.3),0,100);const h=gHour();
  if(p.fat<=0&&h>=6&&h<19||p.fat<=0&&RT.sleepCnt>40||(h>=6.2&&h<6.6&&p.fat<45)){wake('상쾌하게 일어났다.');}if(p.sleeping=='ground'&&p.hp<20)wake('추위에 몸이 떨려 깨어났다!');RT.sleepCnt=(RT.sleepCnt||0)+dt;}else RT.sleepCnt=0;
 const dayBefore=Math.floor(G.time/DAY);G.time+=gdt;if(Math.floor(G.time/DAY)>dayBefore)saveGame(false);if(G.time>=G.weather.until)rollWeather();G.ev.active=G.ev.active.filter(e=>e.until>G.time);
 if(!p.dead){survival(gdt,!!p.sleeping);if(p.fat>=100&&!p.sleeping){UI.toast('너무 피곤해서 그 자리에 쓰러져 잠들었다...','warn');sleep(null);}}
 tickFarms(gdt);tickMachines(gdt);tickSpoil(gdt);
 // 플레이어
 p.hurtT=Math.max(0,(p.hurtT||0)-dt);p.inv_t=Math.max(0,(p.inv_t||0)-dt);
 if(p.act){p.act.t+=dt;if(!p.act.done&&p.act.t>=p.act.hit){p.act.done=true;applyHit(p.act.kind);}if(p.act.t>=p.act.dur){p.act=null;p.anim='idle';}}
 else if(!p.sleeping&&!p.dead&&!UI.blocking()){let mx=0,my=0;const K=RT.keys;if(K.ArrowLeft||K.KeyA)mx-=1;if(K.ArrowRight||K.KeyD)mx+=1;if(K.ArrowUp||K.KeyW)my-=1;if(K.ArrowDown||K.KeyS)my+=1;
  if(RT.joy&&(RT.joy.x||RT.joy.y)){mx=RT.joy.x;my=RT.joy.y;}const m=Math.hypot(mx,my);
  if(m>.15){mx/=Math.max(1,m);my/=Math.max(1,m);const run=(K.ShiftLeft||K.ShiftRight||RT.runToggle)&&p.fat<95;const sp=(run?86:54)*speedMul()*dt;moveEnt(p,mx*sp,my*sp,4,'p');
   p.dir=Math.abs(mx)>Math.abs(my)?(mx<0?1:3):(my<0?2:0);p.anim=run?'run':'walk';if(RT.fish)RT.fish=null;RT.obs=null;}else if(!RT.fish)p.anim='idle';}
 if(p.cheerT>0){p.cheerT-=dt;if(p.anim=='idle'&&!p.act&&!p.sleeping)p.anim='cheer';}else if(p.anim=='cheer')p.anim='idle';
 if(p.hurtT>0&&!p.act&&!p.sleeping)p.anim='hit';
 const fps={idle:2,walk:8,run:12,gather:10,attack:9,tool:9,hit:6,sleep:1.2,cheer:5}[p.anim]||6;if(!(RT.fish&&p.anim=='tool'))p.af+=dt*fps;
 updObserve(dt);updFish(dt);
 for(const c of RT.cre)if(c.lk==G.lk&&Math.hypot(c.x-p.x,c.y-p.y)<34*TS)c.update(Math.min(dt,.05));
 petsTick(dt);
 updBugs(dt);spawnTick(dt);meteorTick(dt);updMeteors(dt);
 for(const[k,v]of RT.shake){if(v-dt<=0)RT.shake.delete(k);else RT.shake.set(k,v-dt);}
 RT.parts=RT.parts.filter(q=>{q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.kind!='z'&&q.kind!='heart')q.vy+=160*dt;else q.vx*=.95;return q.t<q.life;});
 RT.floats=RT.floats.filter(f=>{f.t+=dt;f.y-=14*dt;return f.t<1.3;});
 if(RT.drops)RT.drops=RT.drops.filter(d=>{if(d.lk!=G.lk)return true;if(Math.hypot(d.x-p.x,d.y-p.y)<14&&RT.time-d.t>1.5){const left=INV.add(d.id,d.n,true,d.f);if(left<d.n){d.n=left;}return d.n>0&&left>0;}return true;});
 RT.fade=Math.max(0,RT.fade-dt*1.5);RT.shakeScreen=Math.max(0,(RT.shakeScreen||0)-dt);
 acc1+=dt;acc2+=dt;acc4+=dt;
 if(acc1>=.25){acc1=0;tutTick();const L=curL(),[tx,ty]=pTile();revealArea(L,tx,ty,L.depth?6:9);G.visited[playerReg()]=1;}
 if(acc2>=1){acc2=0;for(const k in G.layers){const L=G.layers[k];L.resp=L.resp.filter(r=>{if(G.time<r.t)return true;const cur=L.o[r.i];if(cur&&cur!=OID.stump&&cur!=OID.berrybush_e)return false;if(k=='s'&&RT.bmap&&RT.bmap[r.i])return false;L.o[r.i]=r.o;return false;});}eventTick();keyMigrate();digSpotTick();}
 boltTick(dt);
 if(acc4>=2){acc4=0;raidTick();raidCheck();questTick();G.markers=G.markers.filter(m=>m.until>G.time);}
 AMB.update(dt);VLT.update(dt);graveTick(dt);graveBeams();}

/* ===== 생존 압박: 유품 가방 · 밤 습격 · 낙뢰 · 하드코어 ===== */
/* 습격대: 기지 단계가 오를수록 강한 무리 (진척도 기반 확장) */
const RAIDERS=[['늑대','거미','늪 슬라임'],['늑대','거미','늑대'],['재규어','늑대','거대 사마귀'],['재규어','거대 사마귀','늑대'],['그림자 표범','재규어','늑대'],['그림자 표범','재규어','거대 사마귀']];
const creByName=n=>COLLS.find(c=>c.n==n&&c.cre);
function baseCenter(){const sp=G.p.spawn;if(sp&&sp.lk=='s')return{x:sp.x,y:sp.y};const bs=G.blds.filter(b=>!BLD[b.t].tile);if(!bs.length)return null;let x=0,y=0;for(const b of bs){x+=b.x;y+=b.y;}return{x:Math.round(x/bs.length),y:Math.round(y/bs.length)};}
function raidTick(){const bs=baseStage();if(bs<1||!G.blds.length)return;const day=gDay(),h=gHour();const R=G.raid=G.raid||{next:0,warned:-1,done:-1,n:0};
 if(!R.next)R.next=day+3;if(R.next<day)R.next=day+1;
 if(day==R.next-1&&R.warned!=R.next&&h>=6){R.warned=R.next;UI.toast('멀리서 짐승 무리의 울음소리가 들린다... 내일 밤(21시) 거점이 습격당할 것 같다! 무기와 회복약을 준비하자.','big');sfx('no');}
 if(day==R.next&&h>=21&&R.done!=day){R.done=day;R.n++;startRaid(bs);R.next=day+Math.max(3,6-bs)+(Math.random()*2|0);}}
function startRaid(bs){const c=baseCenter();if(!c)return;const near=G.lk=='s'&&Math.hypot(G.p.x/TS-c.x,G.p.y/TS-c.y)<26&&!G.p.dead;
 if(!near){let lost=0;for(const b of G.blds){const inv=b.data&&b.data.inv;if(!inv)continue;for(let i=0;i<inv.length;i++){const s=inv[i];if(!s)continue;const it=ITEMS[s.id];if(!it||it.coll||it.type=='tool'||it.type=='weapon')continue;
   const k=Math.ceil(s.n*.3);s.n-=k;lost+=k;if(s.n<=0)inv[i]=null;}}
  G.markers=G.markers||[];UI.toast(lost?`거점을 비운 사이 짐승들이 창고를 헤집어 놓았다! (물건 ${lost}개를 잃었다)`:'거점을 비운 사이 짐승들이 다녀갔다.','big');return;}
 const L=surf(),roster=RAIDERS[Math.min(RAIDERS.length-1,bs-1+Math.floor((G.raid.n-1)/3))],n=1+bs*2;RT.raid={ids:[],bs};
 for(let k=0;k<n;k++){for(let t=0;t<20;t++){const a=Math.random()*6.28,r=10+Math.random()*5,tx=Math.round(c.x+Math.cos(a)*r),ty=Math.round(c.y+Math.sin(a)*r);
   if(freeTile(L,tx,ty)&&!WATERY.has(L.tile(tx,ty))&&!blkTile(tx,ty)){const cc=creByName(roster[k%roster.length]);if(!cc)break;const e=spawnCre(cc,tx*TS+8,ty*TS+14);e.aggro=600;e.raid=1;RT.raid.ids.push(e);break;}}}
 UI.toast(`짐승 ${RT.raid.ids.length}마리가 거점으로 몰려온다! 모두 물리치자!`,'big');RT.shakeScreen=.4;sfx('hurt');}
function raidCheck(){const R=RT.raid;if(!R)return;const alive=R.ids.filter(e=>e.hp>0&&RT.cre.includes(e));if(alive.length)return;RT.raid=null;
 if(G.p.dead){UI.toast('습격이 지나갔다...');return;}const rp=15*R.bs;gainRP(rp);INV.add('hide',R.bs+1);INV.add('bone',R.bs+1);UI.toast(`습격을 막아냈다! 연구 점수 +${rp}`,'big');FXR.screen('levelUp',{text:'DEFENDED!'});sfx('level');}
/* 낙뢰: 1.3초 전에 바닥에 경고 원이 뜨고, 그 안에 있으면 큰 피해 */
let boltT=12;
function boltTick(dt){if(G.lk!='s'||G.p.dead||G.p.sleeping)return;const w=pWeather();if(w!='thunder'&&w!='storm'){boltT=Math.max(boltT,8);return;}if(inHouse(...pTile()))return;
 if(RT.strike){RT.strike.t-=dt;if(RT.strike.t<=0){const s=RT.strike;RT.strike=null;RT.flash=.35;sfx('boom');RT.shakeScreen=.35;spawnParts(s.x,s.y,'#fff6a0',18);
   if(Math.hypot(G.p.x-s.x,G.p.y-s.y-4)<20){hurt(w=='thunder'?22:15);UI.toast('번개에 맞았다! 폭풍 속에서는 집이나 동굴로 피하자.','warn');}}return;}
 boltT-=dt*(w=='thunder'?1:.5);if(boltT<=0){boltT=10+Math.random()*16;const a=Math.random()*6.28,r=Math.random()<.5?Math.random()*10:12+Math.random()*30;RT.strike={x:G.p.x+Math.cos(a)*r,y:G.p.y+Math.sin(a)*r,t:1.3,T:1.3};sfx('cast');}}
/* 유품 가방: 죽으면 핫바 포함 전부 그 자리에 남는다. 플레이 시간 5분 안에 못 찾으면 사라진다 */
const GRAVE_T=300;
function dropGrave(){const p=G.p,items=[];for(let i=0;i<p.inv.length;i++){if(p.inv[i]){items.push(p.inv[i]);p.inv[i]=null;}}if(!items.length)return 0;
 G.graves=G.graves||[];G.graves.push({lk:G.lk,x:p.x,y:p.y,items,day:gDay(),left:GRAVE_T});while(G.graves.length>3)G.graves.shift();UI.dirty();return items.reduce((a,s)=>a+s.n,0);}
function graveTick(dt){if(!G.graves||!G.graves.length||G.p.dead)return;for(const g of G.graves.slice()){if(g.left==null)g.left=GRAVE_T;const b=g.left;g.left-=dt;
  if(b>60&&g.left<=60)UI.toast('유품 가방이 1분 뒤 사라집니다! (지도의 ✚)','warn');
  if(g.left<=0){G.graves.splice(G.graves.indexOf(g),1);UI.toast('유품 가방이 사라졌다... 안의 물건을 모두 잃었다.','warn');UI.dirty();}}}
function graveNear(){if(!G.graves)return null;return G.graves.find(g=>g.lk==G.lk&&Math.hypot(g.x-G.p.x,g.y-G.p.y)<20)||null;}
function pickGrave(g){let left=0;const keep=[];for(const s of g.items){const l=INV.add(s.id,s.n,true,s.f);if(l){keep.push({...s,n:l});left+=l;}}
 if(keep.length){g.items=keep;UI.toast('가방이 가득 차서 일부만 챙겼다.','warn');}else{G.graves.splice(G.graves.indexOf(g),1);UI.toast('잃어버렸던 가방을 되찾았다!','ok');}sfx('chest');UI.dirty();}
