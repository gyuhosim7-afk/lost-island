'use strict';
/* ===== 주변 생물·하늘 분위기 (pixelfx 무료 MIT 요소, 장식용 · 채집 불가) =====
   새(낮 하늘), 물고기 떼(얕은 물), 해파리(밤 깊은 바다), 개구리(늪), 도깨비불(밤 늪), 박쥐(동굴·밤)
   하늘: 봄 벚꽃잎, 가을 낙엽, 오로라·유성우 이벤트 */
const AMB={crit:[],t:0,sky:null,
 kinds:{
  bird:{max:2,every:14,ok:()=>G.lk=='s'&&timeTok().d&&!['rain','storm','thunder','blizzard'].includes(pWeather())},
  fishSchool:{max:3,every:4,ok:()=>G.lk=='s'},
  jellyfish:{max:3,every:5,ok:()=>G.lk=='s'&&!timeTok().d},
  frog:{max:2,every:6,ok:()=>G.lk=='s'&&gSeason()!=3&&(timeTok().d||['rain','storm'].includes(pWeather()))},
  wisp:{max:2,every:8,ok:()=>G.lk=='s'&&timeTok().n},
  bat:{max:3,every:5,ok:()=>G.lk!='s'||(timeTok().n&&Math.random()<.3)}},
 count(k){return this.crit.filter(c=>c.k==k).length;},
 /* 보이는 화면 근처에서 조건에 맞는 타일 찾기 */
 spot(test,tries=30){const L=curL(),c=RT.cam;for(let i=0;i<tries;i++){const tx=Math.floor((c.x+Math.random()*VW)/TS),ty=Math.floor((c.y+Math.random()*VH)/TS);if(tx<1||ty<1||tx>=L.w-1||ty>=L.h-1)continue;if(test(L,tx,ty))return[tx,ty];}return null;},
 spawn(k){const c=RT.cam;let x,y,vx=0,vy=0,ex={};
  if(k=='bird'){const dir=Math.random()<.5?1:-1;x=dir>0?c.x-30:c.x+VW+30;y=c.y+20+Math.random()*(VH-60);vx=dir*(34+Math.random()*16);vy=(Math.random()-.5)*6;ex={flip:dir<0,shadow:1};}
  else{const near=(L,tx,ty,t)=>{for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(t.includes(L.tile(tx+dx,ty+dy)))return true;return false;};
   const wide=(L,tx,ty,ok)=>{for(let dy=-2;dy<=2;dy++)for(let dx=-3;dx<=3;dx++)if(!ok(L.tile(tx+dx,ty+dy)))return false;return true;},
    tests={fishSchool:(L,tx,ty)=>wide(L,tx,ty,t=>[T.WATER,T.POND,T.DEEP].includes(t))&&L.tile(tx,ty)!=T.DEEP,
    jellyfish:(L,tx,ty)=>L.tile(tx,ty)==T.DEEP,
    frog:(L,tx,ty)=>[T.SWAMP,T.GRASS].includes(L.tile(tx,ty))&&!L.o[L.i(tx,ty)]&&(L.tile(tx,ty)==T.SWAMP||near(L,tx,ty,[T.POND])),
    wisp:(L,tx,ty)=>[T.SWAMP,T.RUIN].includes(L.tile(tx,ty)),
    bat:(L,tx,ty)=>G.lk=='s'?[T.GRASS,T.SWAMP,T.RUIN,T.JUNGLE].includes(L.tile(tx,ty)):L.tile(tx,ty)==T.CAVE};
   const p=this.spot(tests[k]);if(!p)return;x=p[0]*TS+8;y=p[1]*TS+(k=='frog'?14:8);
   if(k=='fishSchool')ex={under:1,a:.7,wander:10,stay:t=>[T.WATER,T.POND,T.DEEP].includes(t)};
   if(k=='jellyfish')ex={under:1,a:.85,wander:6,light:'#c080ff',stay:t=>t==T.DEEP||t==T.WATER};
   if(k=='frog')ex={life:30+Math.random()*30};
   if(k=='wisp')ex={wander:14,light:'#60f0d0',life:60};
   if(k=='bat')ex={wander:30,light:null,life:40};}
  const e=FXR.world(k,x,y,{seed:1+Math.floor(Math.random()*999),flip:ex.flip},Object.assign({amb:1},ex));if(!e)return;
  this.crit.push(Object.assign(e,{k,vx,vy,hx:x,hy:y,ph:Math.random()*9}));},
 update(dt){if(!G||G.p.dead)return;this.t+=dt;
  // 이동
  const L=curL(),c=RT.cam;for(const e of this.crit){e.ph+=dt;
   if(e.k=='bird'){e.wx+=e.vx*dt;e.wy+=e.vy*dt+Math.sin(e.ph*2)*dt*4;if(e.wx<c.x-60||e.wx>c.x+VW+60)e.dead=1;continue;}
   if(e.wander){const nx=e.hx+Math.sin(e.ph*.37)*e.wander*1.6+Math.sin(e.ph*.9)*e.wander*.4,ny=e.hy+Math.cos(e.ph*.29)*e.wander+Math.sin(e.ph*1.3)*e.wander*.3;
    if(!e.stay||[[0,0],[-20,0],[20,0],[0,-10],[0,10]].every(([dx,dy])=>e.stay(L.tile(Math.floor((nx+dx)/TS),Math.floor((ny+dy)/TS))))){if(e.k=='fishSchool'&&Math.abs(nx-e.wx)>.05){const f=nx<e.wx;if(f!=e.fl){e.fl=f;e.fx=PFX.createFx(PFX.FX.fishSchool,{x:e.ox,y:e.oy,flip:f,seed:3});}}e.wx=nx;e.wy=ny;}else{e.hx=e.wx;e.hy=e.wy;e.ph+=Math.PI;}}
   if(e.lk!=G.lk||Math.hypot(e.wx-G.p.x,e.wy-G.p.y)>34*TS)e.dead=1;}
  this.crit=this.crit.filter(e=>!e.dead&&FXR.list.includes(e));
  // 생성 (저사양이면 절반)
  if(Math.floor(this.t)!=Math.floor(this.t-dt)){for(const e of this.crit)if(e.k!='bird'&&!this.kinds[e.k].ok()&&!(e.life&&e.life-e.age<1.5))e.life=e.age+1.5;const lim=LOWQ?.5:1;for(const k in this.kinds){const d=this.kinds[k];if(this.count(k)<Math.ceil(d.max*lim)&&Math.random()<1/d.every&&d.ok())this.spawn(k);}}
  this.skyTick(dt);},
 /* 그리기: 그림자·빛 */
 drawShadows(ctx){for(const e of this.crit)if(e.shadow&&e.on){ctx.globalAlpha=.18;ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(Math.round(e.wx+18),Math.round(e.wy+46),5,2,0,0,6.283);ctx.fill();}ctx.globalAlpha=1;},
 lights(lights){for(const e of this.crit)if(e.light&&e.on&&e.lk==G.lk)lights.push([e.wx,e.wy-(e.k=='wisp'?12:0),TS*2.2,e.light]);},
 /* ===== 하늘 분위기 오버레이 ===== */
 skyWant(){if(LOWQ||!G||G.lk!='s'||G.p.sleeping)return null;const[tx,ty]=pTile();if(inHouse(tx,ty))return null;
  const ev=id=>G.ev.active.some(e=>e.id==id);if(ev('aurora'))return'aurora';if(ev('meteor'))return'shootingStars';
  const w=pWeather(),dry=!['rain','storm','thunder','snow','blizzard','fog'].includes(w),tt=timeTok(),reg=playerReg();
  if(!tt.d||!dry)return null;const s=gSeason();if(s==0&&[0,1,7].includes(reg))return'cherryBlossoms';if(s==2&&[0,1,4,7].includes(reg))return'fallingLeaves';return null;},
 skyTick(dt){const want=this.skyWant(),S=this.sky;
  if(S&&S.name!=want){S.a-=dt*.6;if(S.a<=0){S.dead=1;this.sky=null;}}
  else if(!S&&want){const e=FXR._mk(want,{seed:1+Math.floor(Math.random()*99)});if(e){e.a=0;this.sky=e;}}
  else if(S){S.a=Math.min(1,S.a+dt*.4);}
  const s=this.sky;if(s){s.fx.update(dt);PFX.clearFrame(s.frame);s.fx.draw(s.frame);PFX.composite(s.frame,s.img.data,null);s.g.putImageData(s.img,0,0);}},
 drawSky(ctx,W,H){const s=this.sky;if(!s||s.a<=0)return;
  // 게임 픽셀과 같은 크기(SCALE배)로 바둑판처럼 이어 붙임. 벚꽃·낙엽은 바닥에 쌓이는 아래 30줄을 잘라냄
  const top=['aurora','shootingStars'].includes(s.name),sh=top?180:150,k=SCALE,tw=320*k,th=sh*k,ox=Math.round(-((RT.cam.x*k*.3)%tw)),oy=Math.round(-((RT.cam.y*k*.3)%th));
  ctx.imageSmoothingEnabled=false;ctx.globalAlpha=s.a*(s.name=='aurora'?.8:.75);
  for(let x=ox-tw;x<W;x+=tw){if(x+tw<0)continue;if(top)ctx.drawImage(s.c,0,0,320,sh,x,0,tw,th);else for(let y=oy-th;y<H;y+=th){if(y+th<0)continue;ctx.drawImage(s.c,0,0,320,sh,x,y,tw,th);}}
  ctx.globalAlpha=1;},
 reset(){for(const e of this.crit)e.dead=1;this.crit=[];}};
/* 잃어버린 가방 위 빛기둥 */
function graveBeams(){if(!G.graves)return;for(const g of G.graves){if(g.lk!=G.lk)continue;if(!FXR.list.some(e=>e.grave===g))FXR.world('lootBeam',g.x,g.y+2,{palette:['#1a1205','#4a2c0b','#8c5a14','#d4902e','#ffc24a','#ffe08a','#fff4cc','#ffffff']},{grave:g,follow:()=>G.graves.includes(g)&&g.lk==G.lk?{x:g.x,y:g.y+2}:null});}}
