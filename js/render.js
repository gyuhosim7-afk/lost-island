'use strict';
/* ===== 캔버스 렌더러 ===== */
let CV,CX,SCALE=4,VW=0,VH=0,ZOOM=1;const LCV=document.createElement('canvas'),LCX=LCV.getContext('2d');
function resize(){CV.width=innerWidth;CV.height=innerHeight;SCALE=clamp(Math.round(Math.min(innerWidth/(16*22),innerHeight/(16*12.5))*ZOOM),2,7);VW=CV.width/SCALE;VH=CV.height/SCALE;CX.imageSmoothingEnabled=false;LCV.width=Math.ceil(CV.width/4);LCV.height=Math.ceil(CV.height/4);}
const SEASONN=()=>SEASONS[gSeason()];
function tileSpr(L,tx,ty,t,fr){const v=(hash2(tx,ty,7)*4)|0;const nm=TNAME[t];if(t<=2)return SPR.get('tile:'+nm+':'+((fr+v)%3));if(t==T.GRASS)return SPR.get('tile:grass:'+v+':'+SEASONN());
 if(t==T.JUNGLE&&gSeason()==3)return SPR.get('tile:jungle:'+v);if(t==T.SWAMP||t==T.JUNGLE)return SPR.get('tile:'+nm+':'+v);return SPR.get('tile:'+nm+':'+v);}
function objSprite(d,tx,ty){const v=(hash2(tx,ty,13)*12)|0;return SPR.get(d.spr(v,SEASONN()));}
function drawAt(img,cx,by,alpha){if(alpha!=null)CX.globalAlpha=alpha;CX.drawImage(img,Math.round(cx-img.width/2),Math.round(by-img.height));if(alpha!=null)CX.globalAlpha=1;}
function lightList(){return[];}
function render(){const W=CV.width,H=CV.height;CX.setTransform(1,0,0,1,0,0);CX.fillStyle='#0b0d14';CX.fillRect(0,0,W,H);if(!G)return;
 const L=curL(),p=G.p,season=SEASONN();let cx=p.x-VW/2,cy=p.y-10-VH/2;cx=clamp(cx,-VW*.3,L.w*TS-VW*.7);cy=clamp(cy,-VH*.3,L.h*TS-VH*.7);
 if(RT.shakeScreen>0){cx+=(Math.random()-.5)*3;cy+=(Math.random()-.5)*3;}cx=Math.round(cx*SCALE)/SCALE;cy=Math.round(cy*SCALE)/SCALE;RT.cam={x:cx,y:cy};
 CX.setTransform(SCALE,0,0,SCALE,-cx*SCALE,-cy*SCALE);CX.imageSmoothingEnabled=false;
 const tx0=Math.floor(cx/TS)-1,ty0=Math.floor(cy/TS)-1,tx1=Math.ceil((cx+VW)/TS)+1,ty1=Math.ceil((cy+VH)/TS)+4,fr=Math.floor(RT.time*1.6)%3,ff=Math.floor(RT.time*2)%2;
 const lights=[];const[ptx,pty]=pTile();const insideH=G.lk=='s'?inHouse(ptx,pty):null;
 // 지형
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){const t=L.tile(tx,ty);CX.drawImage(tileSpr(L,tx,ty,t,fr),tx*TS,ty*TS);
  if(t<=2){let m=0;if(!WATERY.has(L.tile(tx,ty-1)))m|=1;if(!WATERY.has(L.tile(tx+1,ty)))m|=2;if(!WATERY.has(L.tile(tx,ty+1)))m|=4;if(!WATERY.has(L.tile(tx-1,ty)))m|=8;if(m)CX.drawImage(SPR.get('foam:'+m+':'+ff),tx*TS,ty*TS);}
  else if(t==T.WALL&&L.tile(tx,ty+1)!=T.WALL){R(CX,'#120e18',tx*TS,ty*TS+14,16,2);}}
 const ents=[];
 // 바닥 건축/농장
 if(G.lk=='s')for(const b of G.blds){const d=BLD[b.t];if(b.x>tx1+6||b.x+d.w<tx0-1||b.y>ty1||b.y+d.h<ty0-2)continue;
  if(d.floor){if(b.t=='farm'){CX.drawImage(SPR.get('bld:farm'),b.x*TS,b.y*TS);}else if(b.t=='rug'){CX.drawImage(SPR.get('bld:rug:'+b.rot),b.x*TS,b.y*TS);}else CX.drawImage(SPR.get('bld:'+b.t),b.x*TS,b.y*TS);}
  if(d.house&&insideH===b)CX.drawImage(SPR.get('bld:houseint:'+b.rot),b.x*TS,(b.y-1)*TS);}
 if(G.lk=='s')for(const k in G.farms){const f=G.farms[k];if(!f.c)continue;const[x,y]=k.split(',').map(Number);if(x<tx0||x>tx1||y<ty0||y>ty1)continue;ents.push([y*TS+15.5,()=>CX.drawImage(SPR.get('crop:'+f.c+':'+f.st),x*TS,y*TS-2)]);}
 // 오브젝트
 for(let ty=ty0;ty<=ty1+3;ty++)for(let tx=tx0-2;tx<=tx1+2;tx++){const o=L.obj(tx,ty);if(!o)continue;const d=OBJ[o];if(d.hidden)continue;const img=objSprite(d,tx,ty);
  const sk=RT.shake.get(G.lk+L.i(tx,ty)),dx=sk?Math.sin(sk*80)*1.2:0;const dorm=d.seasons&&!d.seasons.includes(gSeason());
  if(d.light)lights.push([tx*TS+8,ty*TS+6,d.light*TS,d.key=='meteor'?'#ffa040':d.key=='temple'||d.key=='ancienttree'?'#60ffe0':'#a0d8ff']);
  if(d.flat){CX.globalAlpha=dorm?.5:1;CX.drawImage(img,Math.round(tx*TS+8-img.width/2+dx),ty*TS+16-img.height);CX.globalAlpha=1;continue;}
  const by=ty*TS+16;ents.push([by,()=>{let a=null;if(img.height>28&&p.y<by&&p.y>by-img.height+8&&Math.abs(p.x-(tx*TS+8))<img.width/2)a=.55;if(dorm)a=.6;drawAt(img,tx*TS+8+dx,by,a);}]);}
 // 건물
 if(G.lk=='s')for(const b of G.blds){const d=BLD[b.t];if(d.floor)continue;if(b.x>tx1+6||b.x+d.w<tx0-6||b.y>ty1+2||b.y+d.h<ty0-2)continue;
  if(d.light&&(b.t!='generator'||b.data.fuel>0))lights.push([(b.x+d.w/2)*TS,(b.y+d.h/2)*TS,d.light*TS,b.t=='campfire'||b.t=='torchstand'?'#ffb060':b.t=='advlab'?'#c080ff':'#ffe0a0']);
  const on=d.anim&&(!d.power||powered(b))&&(b.t!='generator'||b.data.fuel>0);const fF=on?Math.floor(RT.time*6)%2:0;
  if(d.house){if(insideH===b){ents.push([(b.y+5)*TS-1,()=>{CX.drawImage(SPR.get('bld:houseint:'+b.rot),0,80,96,16,b.x*TS,(b.y+4)*TS,96,16);}]);continue;}
   ents.push([(b.y+5)*TS,()=>CX.drawImage(SPR.get('bld:house:'+b.rot),b.x*TS,(b.y-1)*TS)]);continue;}
  let key='bld:'+b.t+':'+(b.rot||0)+':'+fF;if(d.auto){let m=0;const f=(x,y)=>{const o=bldAt(x,y);return o&&o.t=='fence';};if(f(b.x,b.y-1))m|=1;if(f(b.x+1,b.y))m|=2;if(f(b.x,b.y+1))m|=4;if(f(b.x-1,b.y))m|=8;key='bld:fence:'+m;}
  if(b.t=='campfire'&&!on)key='bld:campfire:0:0';const img=SPR.get(key);const by=(b.y+d.h)*TS;ents.push([by-.5,()=>drawAt(img,(b.x+d.w/2)*TS,by)]);}
 // 노드
 for(const n of RT.nodes){if(n.lk!=G.lk)continue;const x=n.tx*TS+8,y=n.ty*TS+14;if(n.tx<tx0||n.tx>tx1||n.ty<ty0||n.ty>ty1)continue;if(n.c.rar>=2)lights.push([x,y-6,(1+n.c.rar*.5)*TS,RARC[n.c.rar]]);
  ents.push([y,()=>{const bob=Math.sin(RT.time*3+n.tx)*1.2;if(n.kind=='mineral')drawAt(SPR.get('rock:0'),x,y+2);if(n.kind=='dig')drawAt(SPR.get('fossil'),x,y+2);
   const g=CX.createRadialGradient(x,y-8,1,x,y-8,10);g.addColorStop(0,RARC[n.c.rar]+'aa');g.addColorStop(1,RARC[n.c.rar]+'00');CX.fillStyle=g;CX.fillRect(x-10,y-18,20,20);
   drawAt(SPR.get('coll:'+n.id),x,y-(n.kind=='plant'?0:5)+bob);if(Math.random()<.04+n.c.rar*.02)spawnParts(x+(Math.random()-.5)*10,y-8,RARC[n.c.rar],1,'star');}]);}
 // 생물
 for(const c of RT.cre){if(c.lk!=G.lk||c.x<cx-40||c.x>cx+VW+40||c.y<cy-40||c.y>cy+VH+60)continue;const sp=c.sp;
  if(sp.feat.includes('aura')||c.c.rar>=4)lights.push([c.x,c.y-sp.W/2,2.5*TS,sp.c3]);
  ents.push([c.y,()=>{CX.drawImage(SPR.get('shadow'),Math.round(c.x-8*sp.W/16),Math.round(c.y-4*sp.W/16),16*sp.W/16,8*sp.W/16);
   if(c.c.rar>=3){const g=CX.createRadialGradient(c.x,c.y-sp.W/2,2,c.x,c.y-sp.W/2,sp.W*.8);g.addColorStop(0,RARC[c.c.rar]+'55');g.addColorStop(1,RARC[c.c.rar]+'00');CX.fillStyle=g;CX.fillRect(c.x-sp.W,c.y-sp.W*1.3,sp.W*2,sp.W*1.6);if(Math.random()<.06)spawnParts(c.x+(Math.random()-.5)*sp.W,c.y-sp.W*Math.random(),RARC[c.c.rar],1,'star');}
   const fly=sp.feat.includes('flyer')?Math.sin(RT.time*5+c.x)*2-3:0;let img=SPR.get('cre:'+c.c.id+':'+c.dir+':'+(c.st=='rest'?0:c.f));if(c.flash>0)img=whiteOf(img,'cre:'+c.c.id+':'+c.dir);
   drawAt(img,c.x,c.y+fly+(c.atk>0?-1:0));c.atk=(c.atk||0)-.016;
   if(RT.obs&&RT.obs.c===c){const a=RT.obs.t/1.4;CX.strokeStyle='#fff';CX.lineWidth=1.5;CX.beginPath();CX.arc(c.x,c.y-sp.W-6,4,-Math.PI/2,-Math.PI/2+a*6.28);CX.stroke();}}]);}
 // 플레이어
 ents.push([p.y,()=>drawPlayerEnt(p,lights)]);
 if(RT.drops)for(const d of RT.drops)if(d.lk==G.lk)ents.push([d.y,()=>drawAt(SPR.get(ITEMS[d.id].ic),d.x,d.y+Math.sin(RT.time*4)*1)]);
 ents.sort((a,b)=>a[0]-b[0]);for(const e of ents)e[1]();
 // 곤충(공중)
 for(const b of RT.bugs){if(b.lk!=G.lk)continue;const img=SPR.get('coll:'+b.c.id+':'+(Math.floor(b.fl)%2));CX.save();CX.translate(Math.round(b.x),Math.round(b.y-6));CX.rotate(Math.round(b.ang/(Math.PI/4))*(Math.PI/4));CX.drawImage(img,-8,-8);CX.restore();
  if(b.c.use=='light'||b.c.rar>=3)lights.push([b.x,b.y-6,TS*1.5,b.c.id=='c_firefly'?'#e0ff80':RARC[b.c.rar]]);}
 // 운석
 for(const m of RT.meteors||[]){const x=m.tx*TS+8,y=m.ty*TS+8,sx=x+90*(1-m.t),sy=y-140*(1-m.t);CX.strokeStyle='#ffd070';CX.lineWidth=3;CX.beginPath();CX.moveTo(sx+20,sy-30);CX.lineTo(sx,sy);CX.stroke();R(CX,'#fff',sx-2,sy-2,4,4);lights.push([sx,sy,3*TS,'#ffa040']);}
 // 낚시
 if(RT.fish){const f=RT.fish,bx=f.tx*TS+8,by=f.ty*TS+8+Math.sin(RT.time*4)*1+(f.st=='bite'?2:0),t=PTOOL.tool[p.dir][2],hx=p.x-12+t[0],hy=p.y-28+t[1];
  CX.strokeStyle='rgba(240,240,255,.8)';CX.lineWidth=.6;CX.beginPath();CX.moveTo(hx+(p.dir==1?-8:p.dir==3?8:0),hy-8);CX.quadraticCurveTo((hx+bx)/2,Math.max(hy,by)+6,bx,by);CX.stroke();R(CX,'#e04a4a',bx-1.5,by-2,3,2);R(CX,'#fff',bx-1.5,by,3,1);
  if(f.st=='bite'){CX.font='bold 12px sans-serif';CX.fillStyle='#ffe040';CX.fillText('!',p.x-3,p.y-34);}}
 // 파티클
 for(const q of RT.parts){if(q.lk!=G.lk)continue;const a=1-q.t/q.life;CX.globalAlpha=a;if(q.kind=='z'){CX.fillStyle='#fff';CX.font='6px sans-serif';CX.fillText('z',q.x,q.y);}else if(q.kind=='heart'){R(CX,q.col,q.x-1,q.y,1,1);R(CX,q.col,q.x+1,q.y,1,1);R(CX,q.col,q.x-1,q.y+1,3,1);R(CX,q.col,q.x,q.y+2,1,1);}
  else if(q.kind=='star'){R(CX,q.col,q.x-1,q.y,3,1);R(CX,q.col,q.x,q.y-1,1,3);}else R(CX,q.col,q.x,q.y,1.5,1.5);}CX.globalAlpha=1;
 FXR.drawWorld(CX);
 // 대상 표시 / 건설 미리보기
 if(!RT.place&&!RT.demolish&&!p.sleeping&&!UI.blocking()){const tg=findTarget();let hx=null,hy=null;if(tg.cre){hx=tg.cre.x-8;hy=tg.cre.y-tg.cre.sp.W;}else if(tg.node){hx=tg.node.tx*TS;hy=tg.node.ty*TS;}else if(tg.obj){hx=tg.obj.tx*TS;hy=tg.obj.ty*TS;}else if(tg.bld||G.farms[tg.tx+','+tg.ty]){hx=tg.tx*TS;hy=tg.ty*TS;}
  if(hx!=null){const a=.5+Math.sin(RT.time*6)*.3;CX.strokeStyle=`rgba(255,255,255,${a})`;CX.lineWidth=1;const c=(x,y,dx,dy)=>{CX.beginPath();CX.moveTo(x+dx*4,y);CX.lineTo(x,y);CX.lineTo(x,y+dy*4);CX.stroke();};c(hx,hy,1,1);c(hx+16,hy,-1,1);c(hx,hy+16,1,-1);c(hx+16,hy+16,-1,-1);}}
 if(RT.place||RT.demolish)drawPlacement();
 // 조명/날씨 (화면 좌표)
 CX.setTransform(1,0,0,1,0,0);drawLighting(L,lights,cx,cy,insideH);if(!L.depth&&!insideH)drawWeather(W,H);
 FXR.drawScreen(CX,Math.max(2,SCALE-1),W,H);
 if(RT.fade>0){CX.fillStyle=`rgba(0,0,0,${RT.fade})`;CX.fillRect(0,0,W,H);}
 if(p.sleeping){CX.fillStyle='rgba(5,8,25,.45)';CX.fillRect(0,0,W,H);CX.fillStyle='#fff';CX.font='bold 20px sans-serif';CX.textAlign='center';CX.fillText('Zzz... 잠자는 중 (E: 일어나기)',W/2,H*.3);CX.textAlign='left';}}
const WHITE_C=new Map();function whiteOf(img,k){let c=WHITE_C.get(k+img.width);if(!c){c=tint(img,'#ffffff',.85);WHITE_C.set(k+img.width,c);}return c;}
function drawPlayerEnt(p,lights){const sheet=SPR.get('player');const an=p.anim||'idle',n=PIDX[an].n;let f=Math.floor(p.af)%n;if(p.act)f=Math.min(n-1,Math.floor(p.act.t/p.act.dur*n));if(RT.fish&&an=='tool')f=2;
 const dir=an=='sleep'?1:p.dir,[sx,sy]=playerFrame(an,dir,f),x=Math.round(p.x-12),y=Math.round(p.y-28);
 CX.drawImage(SPR.get('shadow'),x+4,y+23);const s=INV.sel(),it=s&&ITEMS[s.id];const tool=it&&(it.tool||it.type=='weapon')&&an!='sleep'&&an!='hit';
 if(it&&(it.light||(it.tool&&it.tool.kind=='torch')))lights.push([p.x,p.y-12,(it.light||5)*TS,'#ffc070']);if(G.layers[G.lk].depth)lights.push([p.x,p.y-12,3.6*TS,'#8090b0']);
 const pt=tool&&PTOOL[an]&&PTOOL[an][dir]&&PTOOL[an][dir][f];const drawT=()=>{if(!pt)return;CX.save();CX.translate(x+pt[0],y+pt[1]);CX.rotate((pt[2]-45)*Math.PI/180);CX.drawImage(SPR.get(it.ic),-3,-13);CX.restore();};
 if(pt&&(dir==2||pt[3]))drawT();if(p.inv_t>0&&Math.floor(RT.time*20)%2)CX.globalAlpha=.5;CX.drawImage(sheet,sx,sy,PW,PH,x,y,PW,PH);CX.globalAlpha=1;if(pt&&!(dir==2||pt[3]))drawT();
 if(p.sleeping&&Math.random()<.02)spawnParts(p.x+6,p.y-20,'#fff',1,'z');}
function drawPlacement(){const m=RT.mouse,tx=Math.floor(m.wx/TS),ty=Math.floor(m.wy/TS);
 if(RT.demolish||RT.moveMode&&!RT.place){const b=bldAt(tx,ty);if(b){const d=BLD[b.t];CX.fillStyle=RT.demolish?'rgba(255,60,60,.35)':'rgba(80,160,255,.35)';CX.fillRect(b.x*TS,b.y*TS,d.w*TS,d.h*TS);}return;}
 const pl=RT.place,d=BLD[pl.id],x=tx-Math.floor((d.w-1)/2),y=ty-Math.floor((d.h-1)/2);pl.x=x;pl.y=y;const why=canPlace(pl.id,x,y,pl.move);const ok=!why&&(pl.move||INV.has(d.cost));
 CX.fillStyle=ok?'rgba(80,255,120,.28)':'rgba(255,60,60,.3)';CX.fillRect(x*TS,y*TS,d.w*TS,d.h*TS);CX.globalAlpha=.75;
 if(d.house)CX.drawImage(SPR.get('bld:house:'+pl.rot),x*TS,(y-1)*TS);else if(d.floor&&pl.id!='rug')CX.drawImage(SPR.get('bld:'+pl.id),x*TS,y*TS);else{const img=SPR.get(pl.id=='fence'?'bld:fence:10':'bld:'+pl.id+':'+pl.rot+':0');drawAt(img,(x+d.w/2)*TS,(y+d.h)*TS);}CX.globalAlpha=1;}
function drawLighting(L,lights,cx,cy,inside){const W=CV.width,H=CV.height,dl=dayLight();let amb;const w=L.depth?'cave':pWeather();
 if(L.depth)amb=.8;else amb=(1-dl)*.78+({storm:.22,rain:.1,cloudy:.05,thunder:.28,blizzard:.2,fog:.08,snow:.06}[w]||0);if(inside)amb=Math.min(amb,.25);
 const h=gHour();if(!L.depth&&((h>=17.5&&h<20)||(h>=5&&h<7))){CX.fillStyle=h>12?'rgba(255,120,40,.12)':'rgba(255,170,120,.1)';CX.fillRect(0,0,W,H);}
 if(amb<=.02)return;LCX.globalCompositeOperation='source-over';LCX.clearRect(0,0,LCV.width,LCV.height);LCX.fillStyle=L.depth?`rgba(4,3,10,${amb})`:`rgba(8,12,38,${amb})`;LCX.fillRect(0,0,LCV.width,LCV.height);
 LCX.globalCompositeOperation='destination-out';const k=SCALE/4;
 for(const[x,y,r]of lights){const sx=(x-cx)*k,sy=(y-cy)*k,rr=r*k*(1+Math.sin(RT.time*7+x)*.03);if(sx<-rr||sy<-rr||sx>LCV.width+rr||sy>LCV.height+rr)continue;const g=LCX.createRadialGradient(sx,sy,0,sx,sy,rr);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.55,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');LCX.fillStyle=g;LCX.fillRect(sx-rr,sy-rr,rr*2,rr*2);}
 CX.imageSmoothingEnabled=true;CX.drawImage(LCV,0,0,W,H);CX.imageSmoothingEnabled=false;
 CX.globalCompositeOperation='lighter';for(const[x,y,r,col]of lights){const sx=(x-cx)*SCALE,sy=(y-cy)*SCALE,rr=r*SCALE*.45;if(sx<-rr||sy<-rr||sx>W+rr||sy>H+rr)continue;const g=CX.createRadialGradient(sx,sy,0,sx,sy,rr);g.addColorStop(0,col+'40');g.addColorStop(1,col+'00');CX.fillStyle=g;CX.fillRect(sx-rr,sy-rr,rr*2,rr*2);}CX.globalCompositeOperation='source-over';}
const WP=[];for(let i=0;i<220;i++)WP.push({x:Math.random(),y:Math.random(),s:.5+Math.random()*.5});
function drawWeather(W,H){const w=pWeather(),t=RT.time;
 if(evActive('aurora')&&timeTok().n){for(let b=0;b<3;b++){CX.beginPath();for(let x=0;x<=W;x+=20){const y=H*(.08+b*.05)+Math.sin(x*.004+t*.5+b)*30+Math.sin(x*.011-t*.3)*14;x?CX.lineTo(x,y):CX.moveTo(x,y);}CX.lineTo(W,0);CX.lineTo(0,0);CX.closePath();
  const g=CX.createLinearGradient(0,0,0,H*.35);g.addColorStop(0,'rgba(120,255,200,0)');g.addColorStop(.7,b%2?'rgba(160,120,255,.18)':'rgba(120,255,190,.2)');g.addColorStop(1,'rgba(120,255,200,0)');CX.fillStyle=g;CX.fill();}}
 if(w=='rain'||w=='storm'||w=='thunder'){const n=w=='rain'?110:220;CX.strokeStyle=w=='rain'?'rgba(170,200,255,.5)':'rgba(170,200,255,.65)';CX.lineWidth=1.5;CX.beginPath();for(let i=0;i<n;i++){const q=WP[i],x=((q.x*W+t*-180*q.s)%W+W)%W,y=((q.y*H+t*900*q.s)%H+H)%H;CX.moveTo(x,y);CX.lineTo(x-5,y+16);}CX.stroke();
  if(w=='thunder'){RT.thT=(RT.thT||5)-1/60;if(RT.thT<0){RT.thT=4+Math.random()*7;RT.flash=.3;sfx('boom');}if(RT.flash>0){RT.flash-=1/60;CX.fillStyle=`rgba(255,255,255,${RT.flash*2})`;CX.fillRect(0,0,W,H);}}}
 if(w=='snow'||w=='blizzard'){const n=w=='snow'?120:220;CX.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<n;i++){const q=WP[i],sp=w=='blizzard'?3:1,x=((q.x*W+t*(-60*sp)+Math.sin(t+i)*20)%W+W)%W,y=((q.y*H+t*60*q.s*sp)%H+H)%H;CX.fillRect(x,y,2+q.s*2,2+q.s*2);}if(w=='blizzard'){CX.fillStyle='rgba(230,240,255,.25)';CX.fillRect(0,0,W,H);}}
 if(w=='fog'){for(let i=0;i<8;i++){const x=((i*W/5+t*12*(1+i%3))%(W*1.6))-W*.3,y=H*(.1+((i*37)%80)/100);const g=CX.createRadialGradient(x,y,0,x,y,W*.35);g.addColorStop(0,'rgba(220,228,240,.35)');g.addColorStop(1,'rgba(220,228,240,0)');CX.fillStyle=g;CX.fillRect(x-W*.35,y-W*.35,W*.7,W*.7);}CX.fillStyle='rgba(210,220,235,.18)';CX.fillRect(0,0,W,H);}}
