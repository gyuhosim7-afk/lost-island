'use strict';
/* ===== 캔버스 렌더러 ===== */
let CV,CX,SCALE=4,VW=0,VH=0,ZOOM=1;let QUAL=localStorage.getItem('li_q')||'auto',LOWQ=QUAL=='low';const LCV=document.createElement('canvas'),LCX=LCV.getContext('2d');
function resize(){CV.width=innerWidth;CV.height=innerHeight;{const s0=Math.min(innerWidth/(16*36),innerHeight/(16*21))*ZOOM;SCALE=HDK>1?2*clamp(Math.round(s0/2),1,3):clamp(Math.round(s0),2,6);}VW=CV.width/SCALE;VH=CV.height/SCALE;CX.imageSmoothingEnabled=false;LCV.width=Math.ceil(CV.width/LDIV());LCV.height=Math.ceil(CV.height/LDIV());VIG=null;}
/* 캔버스 UI 팔레트 (DESIGN.md 토큰) */
/* 생물 체력 바: 다쳤거나 가까이 있으면 머리 위에 표시 */
function creHpBar(c,fly){const sp=c.sp;c.mhp=Math.max(c.mhp||0,sp.hp||1,c.hp);const r=Math.max(0,Math.min(1,c.hp/c.mhp));
 const near=Math.hypot(c.x-G.p.x,c.y-G.p.y)<6*TS;if(!(r<1||c.aggro>0||near))return;
 const w=Math.max(12,Math.min(26,Math.round(sp.W*.8))),x=Math.round(c.x-w/2),y=Math.round(c.y+(fly||0)-sp.W-3);
 CX.fillStyle=UIP.ink;CX.fillRect(x-1,y-1,w+2,4);CX.fillStyle='#3a2a2e';CX.fillRect(x,y,w,2);
 CX.fillStyle=r>.6?'#6fd06a':r>.3?UIP.accent:UIP.no;CX.fillRect(x,y,Math.max(r>0?1:0,Math.round(w*r)),2);
 if(c.hurtT>0||c.flash>0||r<1&&near){CX.font='5px "Galmuri11",monospace';CX.textAlign='center';const t=Math.ceil(c.hp)+'/'+Math.ceil(c.mhp);
  CX.lineWidth=2;CX.strokeStyle=UIP.ink;CX.strokeText(t,c.x,y-2);CX.fillStyle=UIP.textHi;CX.fillText(t,c.x,y-2);CX.textAlign='left';}}
const UIP={ink:'#0e1019',text:'#cdd2e0',textHi:'#f6f0dc',accent:'#f0c048',no:'#e8706a',info:'#8cc8f0'};
const UIFONT='"Galmuri11","DungGeunMo",monospace';
/* 글자: 잉크 외곽선(격자 단위 o) + 본문, 좌표는 정수로 맞춤 */
function uiText(s,x,y,col,o){x=Math.round(x);y=Math.round(y);CX.fillStyle=UIP.ink;for(const[dx,dy]of[[-o,0],[o,0],[0,-o],[0,o]])CX.fillText(s,x+dx,y+dy);CX.fillStyle=col;CX.fillText(s,x,y);}
const LDIV=()=>LOWQ?6:4;let VIG=null;
function vigSpr(a){const w=LCV.width,h=LCV.height,k=a.toFixed(2);if(VIG&&VIG.k==k&&VIG.c.width==w&&VIG.c.height==h)return VIG.c;const[c,g]=mk(w,h);const gr=g.createRadialGradient(w/2,h/2,Math.min(w,h)*.35,w/2,h/2,Math.max(w,h)*.72);gr.addColorStop(0,'rgba(10,8,30,0)');gr.addColorStop(1,`rgba(10,8,30,${a})`);g.fillStyle=gr;g.fillRect(0,0,w,h);VIG={k,c};return c;}
const SEASONN=()=>SEASONS[gSeason()];
function tileSpr(L,tx,ty,t,fr){const v=(hash2(tx,ty,7)*4)|0;const nm=TNAME[t];if(t<=2)return SPR.get('tile:'+nm+':'+((fr+v)%3));if(t==T.GRASS)return SPR.get('tile:grass:'+v+':'+SEASONN());
 if(t==T.JUNGLE&&gSeason()==3)return SPR.get('tile:jungle:'+v);if(t==T.SWAMP||t==T.JUNGLE)return SPR.get('tile:'+nm+':'+v);return SPR.get('tile:'+nm+':'+v);}
function objSprite(d,tx,ty){const v=(hash2(tx,ty,13)*12)|0;return SPR.get(d.spr(v,SEASONN()));}
function drawAt(img,cx,by,alpha){if(alpha!=null)CX.globalAlpha=alpha;CX.drawImage(img,Math.round(cx-img.width/2),Math.round(by-img.height));if(alpha!=null)CX.globalAlpha=1;}
function lightList(){return[];}
const FRS=[[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]];
/* 자동 연결(울타리·생울타리·다리): 같은 종류가 상하좌우에 있으면 비트 1/2/4/8 */
function autoMask(b){let m=0;const f=(x,y)=>{const o=bldAt(x,y);return o&&o.t==b.t;};if(f(b.x,b.y-1))m|=1;if(f(b.x+1,b.y))m|=2;if(f(b.x,b.y+1))m|=4;if(f(b.x-1,b.y))m|=8;return m;}
function render(){tchBudget=2;const W=CV.width,H=CV.height;CX.setTransform(1,0,0,1,0,0);CX.fillStyle='#0b0d14';CX.fillRect(0,0,W,H);if(!G)return;
 const L=curL(),p=G.p,season=SEASONN();let cx=p.x-VW/2,cy=p.y-10-VH/2;cx=clamp(cx,-VW*.3,L.w*TS-VW*.7);cy=clamp(cy,-VH*.3,L.h*TS-VH*.7);
 if(RT.shakeScreen>0){cx+=(Math.random()-.5)*3;cy+=(Math.random()-.5)*3;}cx=Math.round(cx*SCALE)/SCALE;cy=Math.round(cy*SCALE)/SCALE;RT.cam={x:cx,y:cy};
 CX.setTransform(SCALE,0,0,SCALE,-cx*SCALE,-cy*SCALE);CX.imageSmoothingEnabled=false;
 const tx0=Math.floor(cx/TS)-1,ty0=Math.floor(cy/TS)-1,tx1=Math.ceil((cx+VW)/TS)+1,ty1=Math.ceil((cy+VH)/TS)+4,fr=Math.floor(RT.time*1.6)%3,ff=Math.floor(RT.time*2)%2;
 const lights=[];const[ptx,pty]=pTile();const insideH=G.lk=='s'?inHouse(ptx,pty):null;
 // 지형 (청크 캐시)
 const af=Math.floor(RT.time*1.6)%3,C=16,CP=C*TS;
 for(let cy2=Math.floor(ty0/C);cy2<=Math.floor(ty1/C);cy2++)for(let cx2=Math.floor(tx0/C);cx2<=Math.floor(tx1/C);cx2++)CX.drawImage(terrChunk(L,cx2,cy2,af,season),cx2*CP,cy2*CP);
 if(L.depth)for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){if(L.tile(tx,ty)!=T.CAVE||L.obj(tx,ty))continue;const h=hash2(tx,ty,31);if(h<.38){const v=(h*1000|0)%12;if(v>=3&&v<=8)lights.push([tx*TS+8,ty*TS+8,(v<=6?1.6:1.2)*TS,v<=6?GLOWC[v-3]:v==7?'#b060ff':'#ff6a9a']);}}
 const ents=[];
 // 바닥 건축/농장
 if(G.lk=='s'&&G.blk)BLK.drawFloors(tx0,tx1,ty0,ty1);
 if(G.lk=='s')for(const b of G.blds){const d=BLD[b.t];if(b.x>tx1+6||b.x+d.w<tx0-1||b.y>ty1||b.y+d.h<ty0-2)continue;
  if(d.floor){if(d.light)lights.push([(b.x+d.w/2)*TS,(b.y+d.h/2)*TS,d.light*TS,d.lightc||'#ffe0a0']);if(b.t=='farm'){CX.drawImage(SPR.get('bld:farm'),b.x*TS,b.y*TS);}else if(b.t=='rug'){CX.drawImage(SPR.get('bld:rug:'+b.rot),b.x*TS,b.y*TS);}else if(d.auto){CX.drawImage(SPR.get('bld:'+b.t+':'+autoMask(b)),b.x*TS,b.y*TS);}else CX.drawImage(SPR.get(d.frames?'bld:'+b.t+':0:'+(Math.floor(RT.time*(d.fps||4))%d.frames):'bld:'+b.t),b.x*TS,b.y*TS);}
  if(d.house&&insideH===b)CX.drawImage(SPR.get('bld:houseint:'+b.rot),b.x*TS,(b.y-1)*TS);}
 if(G.lk=='s')for(const k in G.farms){const f=G.farms[k];if(!f.c)continue;const[x,y]=k.split(',').map(Number);if(x<tx0||x>tx1||y<ty0||y>ty1)continue;ents.push([y*TS+15.5,()=>CX.drawImage(SPR.get('crop:'+f.c+':'+f.st),x*TS,y*TS-2)]);}
 VLT.drawGround(L,tx0,tx1,ty0,ty1);
 // 오브젝트
 for(let ty=ty0;ty<=ty1+3;ty++)for(let tx=tx0-2;tx<=tx1+2;tx++){const o=L.obj(tx,ty);if(!o)continue;const d=OBJ[o];if(d.hidden)continue;const img=objSprite(d,tx,ty);
  const sk=RT.shake.get(G.lk+L.i(tx,ty)),dx=sk?Math.sin(sk*80)*1.2:0;const dorm=d.seasons&&!d.seasons.includes(gSeason());
  if(d.light)lights.push([tx*TS+8,ty*TS+6,d.light*TS,d.key=='meteor'?'#ffa040':d.key=='temple'||d.key=='ancienttree'?'#60ffe0':'#a0d8ff']);
  if(d.flat){CX.globalAlpha=dorm?.5:1;CX.drawImage(img,Math.round(tx*TS+8-img.width/2+dx),ty*TS+16-img.height);CX.globalAlpha=1;continue;}
  const by=ty*TS+16;if(img.width>=20&&!d.light){const sw=Math.min(img.width*.8,64);CX.drawImage(SHD(),tx*TS+11-sw/2,by-2-sw/6,sw,sw/3);}ents.push([by,()=>{let a=null;if(img.height>28&&p.y<by&&p.y>by-img.height+8&&Math.abs(p.x-(tx*TS+8))<img.width/2)a=.55;if(dorm)a=.6;drawAt(img,tx*TS+8+dx,by,a);}]);}
 // 건물
 if(G.lk=='s')for(const b of G.blds){const d=BLD[b.t];if(d.floor)continue;if(b.x>tx1+6||b.x+d.w<tx0-6||b.y>ty1+2||b.y+d.h<ty0-2)continue;
  if(d.light&&(b.t!='generator'||b.data.fuel>0))lights.push([(b.x+d.w/2)*TS,d.ly!=null?(b.y+d.h)*TS-d.ly:(b.y+d.h/2)*TS,d.light*TS,d.lightc||(b.t=='campfire'||b.t=='torchstand'?'#ffb060':b.t=='advlab'?'#c080ff':'#ffe0a0')]);
  const on=d.anim&&(!d.power||powered(b))&&(b.t!='generator'||b.data.fuel>0);const fF=on?Math.floor(RT.time*(d.fps||6)+(d.frames?(b.x*7+b.y*3)%d.frames:0))%(d.frames||2):0;
  if(d.house){if(insideH===b){ents.push([(b.y+5)*TS-1,()=>{CX.drawImage(SPR.get('bld:houseint:'+b.rot),0,80,96,16,b.x*TS,(b.y+4)*TS,96,16);}]);continue;}
   ents.push([(b.y+5)*TS,()=>CX.drawImage(SPR.get('bld:house:'+b.rot),b.x*TS,(b.y-1)*TS)]);continue;}
  let key='bld:'+b.t+':'+(b.rot||0)+':'+fF;if(d.auto)key='bld:'+b.t+':'+autoMask(b);
  if(b.t=='campfire'&&!on)key='bld:campfire:0:0';const img=SPR.get(key);const by=(b.y+d.h)*TS;if(d.shd){const sw=d.shd;CX.drawImage(SHD(),(b.x+d.w/2)*TS-sw/2,by-2-sw/6,sw,sw/3);}ents.push([by-.5,()=>drawAt(img,(b.x+d.w/2)*TS,by)]);}
 if(G.lk=='s'&&G.blk)BLK.drawWalls(ents,lights,tx0,tx1,ty0,ty1);
 // 노드
 for(const n of RT.nodes){if(n.lk!=G.lk)continue;const x=n.tx*TS+8,y=n.ty*TS+14;if(n.tx<tx0||n.tx>tx1||n.ty<ty0||n.ty>ty1)continue;if(n.c.rar>=2)lights.push([x,y-6,(1+n.c.rar*.5)*TS,RARC[n.c.rar]]);
  ents.push([y,()=>{const bob=Math.sin(RT.time*3+n.tx)*1.2;if(n.kind=='mineral')drawAt(SPR.get('rock:0'),x,y+2);if(n.kind=='dig')drawAt(SPR.get('fossil'),x,y+2);
   CX.drawImage(glowSpr(RARC[n.c.rar],.65,.3),x-10,y-18,20,20);
   drawAt(SPR.get('coll:'+n.id),x,y-(n.kind=='plant'?0:5)+bob);if(Math.random()<.04+n.c.rar*.02)spawnParts(x+(Math.random()-.5)*10,y-8,RARC[n.c.rar],1,'star');}]);}
 // 생물
 for(const c of RT.cre){if(c.lk!=G.lk||c.x<cx-40||c.x>cx+VW+40||c.y<cy-40||c.y>cy+VH+60)continue;const sp=c.sp;
  if(sp.feat.includes('aura')||c.c.rar>=4)lights.push([c.x,c.y-sp.W/2,2.5*TS,sp.c3]);
  ents.push([c.y,()=>{CX.drawImage(SPR.get('shadow'),Math.round(c.x-8*sp.W/16),Math.round(c.y-4*sp.W/16),16*sp.W/16,8*sp.W/16);
   if(c.c.rar>=3){CX.drawImage(glowSpr(RARC[c.c.rar],.33,.15),c.x-sp.W*.8,c.y-sp.W*1.3,sp.W*1.6,sp.W*1.6);if(Math.random()<.06)spawnParts(c.x+(Math.random()-.5)*sp.W,c.y-sp.W*Math.random(),RARC[c.c.rar],1,'star');}
   const fly=sp.feat.includes('flyer')?Math.sin(RT.time*5+c.x)*2-3:0;let img=SPR.get('cre:'+c.c.id+':'+c.dir+':'+(c.st=='rest'?0:c.f));if(c.flash>0)img=whiteOf(img,'cre:'+c.c.id+':'+c.dir);
   drawAt(img,c.x,c.y+fly+(c.atk>0?-1:0));c.atk=(c.atk||0)-.016;
   if(RT.obs&&RT.obs.c===c){const a=RT.obs.t/1.4;CX.strokeStyle='#fff';CX.lineWidth=1.5;CX.beginPath();CX.arc(c.x,c.y-sp.W-6,4,-Math.PI/2,-Math.PI/2+a*6.28);CX.stroke();}
   creHpBar(c,fly);}]);}
 // 동행 펫: 기존 야생 생물 스프라이트·애니메이션을 그대로 재사용
 for(const pet of (G.pets||[])){if(G.p.mount==pet.id||pet.lk!=G.lk||pet.x<cx-40||pet.x>cx+VW+40||pet.y<cy-40||pet.y>cy+VH+60)continue;const pc=COLL_BY_ID[pet.speciesId];if(!pc||!pc.cre)continue;const sp=pc.cre;
  ents.push([pet.y,()=>{CX.drawImage(SPR.get('shadow'),Math.round(pet.x-8*sp.W/16),Math.round(pet.y-4*sp.W/16),16*sp.W/16,8*sp.W/16);drawAt(SPR.get('cre:'+pet.speciesId+':'+(pet.dir||0)+':'+(pet.f||0)),pet.x,pet.y);if(typeof PETUI!='undefined')PETUI.bubble(pet,pet.x,pet.y-sp.W-3);}]);}
 // 플레이어
 ents.push([p.y,()=>{if(typeof MOUNT!='undefined'&&MOUNT.on)MOUNT.draw(p,lights,drawPlayerEnt);else drawPlayerEnt(p,lights);}]);
 if(RT.drops)for(const d of RT.drops)if(d.lk==G.lk)ents.push([d.y,()=>drawAt(SPR.get(ITEMS[d.id].ic),d.x,d.y+Math.sin(RT.time*4)*1)]);
 if(G.graves)for(const gv of G.graves)if(gv.lk==G.lk)ents.push([gv.y,()=>{drawAt(SPR.get(ITEMS.backpack?ITEMS.backpack.ic:'missing'),gv.x,gv.y+1);if(Math.sin(RT.time*4)>0){CX.fillStyle='#ffd86a';CX.fillRect(Math.round(gv.x)-1,Math.round(gv.y)-22,2,4);CX.fillRect(Math.round(gv.x)-1,Math.round(gv.y)-16,2,2);}}]);
 if(RT.strike&&G.lk=='s'){const s=RT.strike,k=1-s.t/s.T,r=20;CX.globalAlpha=.25+.45*k*(Math.sin(RT.time*30)*.5+.5);CX.fillStyle='#ffe060';CX.beginPath();CX.ellipse(s.x,s.y,r,r*.55,0,0,6.283);CX.fill();CX.globalAlpha=.9;CX.strokeStyle='#fff6c0';CX.lineWidth=1;CX.beginPath();CX.ellipse(s.x,s.y,r*k,r*.55*k,0,0,6.283);CX.stroke();CX.globalAlpha=1;}
 FXR.drawWorld(CX,true);AMB.drawShadows(CX);AMB.lights(lights);VLT.lights(lights);if(G.lk=='s')VLT.bldExtra(ents,tx0,tx1,ty0,ty1);drawPeers(ents);ents.sort((a,b)=>a[0]-b[0]);for(const e of ents)e[1]();if(G.lk=='s'&&G.blk)BLK.drawRoofs(tx0,tx1,ty0,ty1);
 // 곤충(공중)
 for(const b of RT.bugs){if(b.lk!=G.lk)continue;const img=SPR.get('coll:'+b.c.id+':'+(Math.floor(b.fl)%2));CX.save();CX.translate(Math.round(b.x),Math.round(b.y-6));CX.rotate(Math.round(b.ang/(Math.PI/4))*(Math.PI/4));CX.drawImage(img,-8,-8);CX.restore();
  if(b.c.use=='light'||b.c.rar>=3)lights.push([b.x,b.y-6,TS*1.5,b.c.id=='c_firefly'?'#e0ff80':RARC[b.c.rar]]);}
 // 운석
 for(const m of RT.meteors||[]){const x=m.tx*TS+8,y=m.ty*TS+8,sx=x+90*(1-m.t),sy=y-140*(1-m.t);CX.strokeStyle='#ffd070';CX.lineWidth=3;CX.beginPath();CX.moveTo(sx+20,sy-30);CX.lineTo(sx,sy);CX.stroke();R(CX,'#fff',sx-2,sy-2,4,4);lights.push([sx,sy,3*TS,'#ffa040']);}
 // 낚시
 if(RT.fish){const f=RT.fish,bx=f.tx*TS+8,by=f.ty*TS+8+Math.sin(RT.time*4)*1+(f.st=='bite'?2:0),t=PTOOL.tool[p.dir][2],hx=p.x-12+t[0],hy=p.y-28+t[1];
  CX.strokeStyle='rgba(240,240,255,.8)';CX.lineWidth=.6;CX.beginPath();CX.moveTo(hx+(p.dir==1?-8:p.dir==3?8:0),hy-8);CX.quadraticCurveTo((hx+bx)/2,Math.max(hy,by)+6,bx,by);CX.stroke();R(CX,'#e04a4a',bx-1.5,by-2,3,2);R(CX,'#fff',bx-1.5,by,3,1);
  if(f.st=='bite'){CX.font='bold 8px '+UIFONT;CX.textAlign='center';CX.textBaseline='alphabetic';uiText('!',p.x,p.y-34,UIP.textHi,1);CX.textAlign='left';}}
 // 파티클
 for(const q of RT.parts){if(q.lk!=G.lk)continue;const a=1-q.t/q.life;CX.globalAlpha=a;if(q.kind=='z'){CX.font='bold 6px '+UIFONT;CX.textAlign='center';uiText('z',q.x,q.y,UIP.textHi,1);CX.textAlign='left';}else if(q.kind=='heart'){R(CX,q.col,q.x-1,q.y,1,1);R(CX,q.col,q.x+1,q.y,1,1);R(CX,q.col,q.x-1,q.y+1,3,1);R(CX,q.col,q.x,q.y+2,1,1);}
  else if(q.kind=='star'){R(CX,q.col,q.x-1,q.y,3,1);R(CX,q.col,q.x,q.y-1,1,3);}else R(CX,q.col,q.x,q.y,1.5,1.5);}CX.globalAlpha=1;
 FXR.drawWorld(CX);VLT.drawTop();if(typeof PETUI!='undefined')PETUI.drawWorld();drawTutArrow(CX);
 // 대상 표시 / 건설 미리보기
 if(!RT.place&&!RT.demolish&&!BLK.on&&!p.sleeping&&!UI.blocking()){const tg=findTarget();let hx=null,hy=null;if(tg.cre){hx=tg.cre.x-8;hy=tg.cre.y-tg.cre.sp.W;}else if(tg.node){hx=tg.node.tx*TS;hy=tg.node.ty*TS;}else if(tg.obj){hx=tg.obj.tx*TS;hy=tg.obj.ty*TS;}else if(tg.bld||G.farms[tg.tx+','+tg.ty]){hx=tg.tx*TS;hy=tg.ty*TS;}
  if(hx!=null){const a=.5+Math.sin(RT.time*6)*.3;CX.globalAlpha=Math.round(a*4)/4;CX.strokeStyle=UIP.textHi;CX.lineWidth=1;const c=(x,y,dx,dy)=>{CX.beginPath();CX.moveTo(x+dx*4,y);CX.lineTo(x,y);CX.lineTo(x,y+dy*4);CX.stroke();};c(hx,hy,1,1);c(hx+16,hy,-1,1);c(hx,hy+16,1,-1);c(hx+16,hy+16,-1,-1);CX.globalAlpha=1;}}
 if(RT.place||RT.demolish)drawPlacement();else if(BLK.on)BLK.drawGhost();
 // 조명/날씨 (화면 좌표)
 if(!LOWQ)drawMotes(L,cx,cy);
 CX.setTransform(1,0,0,1,0,0);drawLighting(L,lights,cx,cy,insideH);if(!L.depth&&!insideH)drawWeather(W,H);AMB.drawSky(CX,W,H);
 drawGrade(W,H,L,insideH);if(RT.flash>0&&pWeather()!='thunder'){RT.flash-=1/60;CX.fillStyle=`rgba(255,255,255,${RT.flash*2})`;CX.fillRect(0,0,W,H);}FXR.drawScreen(CX,Math.max(2,SCALE-1),W,H);
 if(RT.fade>0){CX.fillStyle=`rgba(0,0,0,${RT.fade})`;CX.fillRect(0,0,W,H);}
 if(p.sleeping){CX.fillStyle='rgba(5,8,25,.45)';CX.fillRect(0,0,W,H);CX.font='bold 24px '+UIFONT;CX.textAlign='center';CX.textBaseline='alphabetic';uiText('Zzz 잠자는 중',W/2,Math.round(H*.3),UIP.textHi,2);CX.textAlign='left';}}
const WHITE_C=new Map();function whiteOf(img,k){let c=WHITE_C.get(k+img.width);if(!c){c=tint(img,'#ffffff',.85);WHITE_C.set(k+img.width,c);}return c;}
function drawPlayerEnt(p,lights,ridden){const sheet=SPR.get('player');const an=p.anim||'idle',n=PIDX[an].n;let f=Math.floor(p.af)%n;if(p.act)f=Math.min(n-1,Math.floor(p.act.t/p.act.dur*n));if(RT.fish&&an=='tool')f=2;
 const dir=an=='sleep'?1:p.dir,[sx,sy]=playerFrame(an,dir,f),x=Math.round(p.x-12),y=Math.round(p.y-28);
 if(!ridden)CX.drawImage(SPR.get('shadow'),x+4,y+23);const s=INV.sel(),it=s&&ITEMS[s.id];const tool=it&&(it.tool||it.type=='weapon')&&an!='sleep'&&an!='hit'&&an!='cheer';
 if(it&&(it.light||(it.tool&&it.tool.kind=='torch')))lights.push([p.x,p.y-12,(it.light||5)*TS,'#ffc070']);if(G.layers[G.lk].depth)lights.push([p.x,p.y-12,3.6*TS,'#8090b0']);
 const pt=tool&&PTOOL[an]&&PTOOL[an][dir]&&PTOOL[an][dir][f];const drawT=()=>{if(!pt)return;CX.save();CX.translate(x+pt[0],y+pt[1]);CX.rotate((pt[2]-45)*Math.PI/180);CX.drawImage(SPR.get(it.ic),-3,-13);CX.restore();};
 if(pt&&(dir==2||pt[3]))drawT();if(p.inv_t>0&&Math.floor(RT.time*20)%2)CX.globalAlpha=.5;VLT.drawOrbit(p,x,y,false);CX.drawImage(sheet,sx,sy,PW,PH,x,y,PW,PH);drawAccOn(x,y,dir,an,accVis(p.acc));VLT.drawOrbit(p,x,y,true);CX.globalAlpha=1;if(pt&&!(dir==2||pt[3]))drawT();{const A=accStats();if(A.light)lights.push([p.x,p.y-12,A.light*TS,'#fff2a0']);}
 }
function drawPlacement(){const m=RT.mouse,tx=Math.floor(m.wx/TS),ty=Math.floor(m.wy/TS);
 if(RT.demolish||RT.moveMode&&!RT.place){const b=bldAt(tx,ty);if(b){const d=BLD[b.t];CX.fillStyle=RT.demolish?'rgba(255,60,60,.35)':'rgba(80,160,255,.35)';CX.fillRect(b.x*TS,b.y*TS,d.w*TS,d.h*TS);}return;}
 const pl=RT.place,d=BLD[pl.id],x=tx-Math.floor((d.w-1)/2),y=ty-Math.floor((d.h-1)/2);pl.x=x;pl.y=y;const why=canPlace(pl.id,x,y,pl.move);const ok=!why&&(pl.move||INV.has(d.cost));
 CX.fillStyle=ok?'rgba(80,255,120,.28)':'rgba(255,60,60,.3)';CX.fillRect(x*TS,y*TS,d.w*TS,d.h*TS);CX.globalAlpha=.75;
 if(d.house)CX.drawImage(SPR.get('bld:house:'+pl.rot),x*TS,(y-1)*TS);else if(d.floor&&pl.id!='rug')CX.drawImage(SPR.get(d.auto?'bld:'+pl.id+':10':'bld:'+pl.id),x*TS,y*TS);else{const img=SPR.get(d.auto?'bld:'+pl.id+':10':'bld:'+pl.id+':'+pl.rot+':0');drawAt(img,(x+d.w/2)*TS,(y+d.h)*TS);}CX.globalAlpha=1;}
function drawLighting(L,lights,cx,cy,inside){const W=CV.width,H=CV.height,dl=dayLight();let amb;const w=L.depth?'cave':pWeather();
 if(L.depth)amb=.72;else amb=(1-dl)*.78+({storm:.22,rain:.1,cloudy:.05,thunder:.28,blizzard:.2,fog:.08,snow:.06}[w]||0);if(inside)amb=Math.min(amb,.25);
 const h=gHour();if(!L.depth&&((h>=17.5&&h<20)||(h>=5&&h<7))){CX.fillStyle=h>12?'rgba(255,120,40,.12)':'rgba(255,170,120,.1)';CX.fillRect(0,0,W,H);}
 LCX.globalCompositeOperation='source-over';LCX.clearRect(0,0,LCV.width,LCV.height);const vig=vigSpr(L.depth?.55:.38);
 if(amb<=.02){LCX.drawImage(vig,0,0);CX.imageSmoothingEnabled=true;CX.drawImage(LCV,0,0,W,H);CX.imageSmoothingEnabled=false;return;}
 LCX.fillStyle=L.depth?`rgba(4,3,10,${amb})`:`rgba(8,12,38,${amb})`;LCX.fillRect(0,0,LCV.width,LCV.height);
 LCX.globalCompositeOperation='destination-out';const k=SCALE/LDIV();
 const cut=glowSpr('#000000',1,.75);for(const[x,y,r]of lights){const sx=(x-cx)*k,sy=(y-cy)*k,rr=r*k*(1+Math.sin(RT.time*7+x)*.03);if(sx<-rr||sy<-rr||sx>LCV.width+rr||sy>LCV.height+rr)continue;LCX.drawImage(cut,sx-rr,sy-rr,rr*2,rr*2);}
 LCX.globalCompositeOperation='source-over';LCX.drawImage(vig,0,0);CX.imageSmoothingEnabled=true;CX.drawImage(LCV,0,0,W,H);CX.imageSmoothingEnabled=false;
 CX.globalCompositeOperation='lighter';for(const[x,y,r,col]of lights){const sx=(x-cx)*SCALE,sy=(y-cy)*SCALE,rr=r*SCALE*.45;if(sx<-rr||sy<-rr||sx>W+rr||sy>H+rr)continue;CX.drawImage(glowSpr(col,.25,.12),sx-rr,sy-rr,rr*2,rr*2);}CX.globalCompositeOperation='source-over';}
const WP=[];for(let i=0;i<220;i++)WP.push({x:Math.random(),y:Math.random(),s:.5+Math.random()*.5});
function drawWeather(W,H){const w=pWeather(),t=RT.time;
 if(evActive('aurora')&&timeTok().n){for(let b=0;b<3;b++){CX.beginPath();for(let x=0;x<=W;x+=20){const y=H*(.08+b*.05)+Math.sin(x*.004+t*.5+b)*30+Math.sin(x*.011-t*.3)*14;x?CX.lineTo(x,y):CX.moveTo(x,y);}CX.lineTo(W,0);CX.lineTo(0,0);CX.closePath();
  const g=CX.createLinearGradient(0,0,0,H*.35);g.addColorStop(0,'rgba(120,255,200,0)');g.addColorStop(.7,b%2?'rgba(160,120,255,.18)':'rgba(120,255,190,.2)');g.addColorStop(1,'rgba(120,255,200,0)');CX.fillStyle=g;CX.fill();}}
 if(w=='rain'||w=='storm'||w=='thunder'){const n=w=='rain'?110:220;CX.strokeStyle=w=='rain'?'rgba(170,200,255,.5)':'rgba(170,200,255,.65)';CX.lineWidth=1.5;CX.beginPath();for(let i=0;i<n;i++){const q=WP[i],x=((q.x*W+t*-180*q.s)%W+W)%W,y=((q.y*H+t*900*q.s)%H+H)%H;CX.moveTo(x,y);CX.lineTo(x-5,y+16);}CX.stroke();
  if(w=='thunder'){RT.thT=(RT.thT||5)-1/60;if(RT.thT<0){RT.thT=4+Math.random()*7;RT.flash=.3;sfx('boom');}if(RT.flash>0){RT.flash-=1/60;CX.fillStyle=`rgba(255,255,255,${RT.flash*2})`;CX.fillRect(0,0,W,H);}}}
 if(w=='snow'||w=='blizzard'){const n=w=='snow'?120:220;CX.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<n;i++){const q=WP[i],sp=w=='blizzard'?3:1,x=((q.x*W+t*(-60*sp)+Math.sin(t+i)*20)%W+W)%W,y=((q.y*H+t*60*q.s*sp)%H+H)%H;CX.fillRect(x,y,2+q.s*2,2+q.s*2);}if(w=='blizzard'){CX.fillStyle='rgba(230,240,255,.25)';CX.fillRect(0,0,W,H);}}
 if(w=='fog'){const dl=dayLight(),fc=[Math.round(40+180*dl),Math.round(46+182*dl),Math.round(70+170*dl)].join(','),fa=.35*(.45+.55*dl);for(let i=0;i<8;i++){const x=((i*W/5+t*12*(1+i%3))%(W*1.6))-W*.3,y=H*(.1+((i*37)%80)/100);const g=CX.createRadialGradient(x,y,0,x,y,W*.35);g.addColorStop(0,`rgba(${fc},${fa})`);g.addColorStop(1,`rgba(${fc},0)`);CX.fillStyle=g;CX.fillRect(x-W*.35,y-W*.35,W*.7,W*.7);}CX.fillStyle=`rgba(${fc},${fa*.5})`;CX.fillRect(0,0,W,H);}}

/* 부유 입자 (낮: 꽃가루, 밤: 반딧불, 동굴: 포자) */
const MOTES=[];for(let i=0;i<46;i++)MOTES.push({x:Math.random(),y:Math.random(),p:Math.random()*9,s:.4+Math.random()*.6});
function drawMotes(L,cx,cy){const n=timeTok().n||L.depth,t=RT.time;for(const m of MOTES){const x=cx+((m.x*VW+Math.sin(t*.3*m.s+m.p)*14+t*4*m.s)%VW+VW)%VW,y=cy+((m.y*VH+Math.cos(t*.25+m.p)*10-t*2*m.s)%VH+VH)%VH;
 const a=n?(.5+.5*Math.sin(t*2.2+m.p*3))*.9:.35;CX.globalAlpha=a;if(n){CX.fillStyle=L.depth?'#8af0ff':'#e8ff9a';CX.fillRect(x,y,1,1);CX.globalAlpha=a*.25;CX.fillRect(x-1,y,3,1);CX.fillRect(x,y-1,1,3);}else{CX.fillStyle='#fff8d8';CX.fillRect(x,y,1,1);}}CX.globalAlpha=1;}
function drawGrade(W,H,L,inside){if(LOWQ)return;const dl=L.depth?0:dayLight();
 // 그림자 쪽 푸른 기운 + 하이라이트 쪽 따뜻한 기운 (soft-light). 비네트는 조명 레이어에서 함께 그림
 CX.globalCompositeOperation='soft-light';CX.fillStyle=L.depth?'rgba(60,40,120,.35)':`rgba(${Math.round(255-80*(1-dl))},${Math.round(200-60*(1-dl))},${Math.round(150+80*(1-dl))},.32)`;CX.fillRect(0,0,W,H);CX.globalCompositeOperation='source-over';}
/* 자동 품질: 프레임이 계속 느리면 저사양 모드로 */
const PERF={a:0,n:0,slow:0};
function perfTick(dt){if(QUAL!='auto'||LOWQ||!G||document.hidden||RT.time<8)return;PERF.a+=dt;PERF.n++;if(PERF.a>=2){const fps=PERF.n/PERF.a;PERF.a=0;PERF.n=0;PERF.slow=fps<42?PERF.slow+1:0;if(PERF.slow>=2){setLowQ(true);UI.toast('화면이 느려서 저사양 모드로 바꿨어요 (설정에서 변경 가능)');}}}
function setLowQ(v){LOWQ=v;resize();}

/* 지형 청크: 타일+경계+장식+물보라를 한 번에 그려 캐시 (3초마다 갱신, 프레임당 최대 2개) */
const TCH=new Map();let tchBudget=0;
function terrChunk(L,cx,cy,af,season){const k=L.key+':'+cx+':'+cy+':'+af+':'+season;let e=TCH.get(k);const now=RT.time;
 if(e&&(now-e.t<3||tchBudget<=0))return e.c;if(e)tchBudget--;
 if(!e){if(TCH.size>(HDK>1?48:160)){const old=[...TCH.keys()].slice(0,HDK>1?12:40);for(const o of old)TCH.delete(o);}const[c,g]=mkHD(16*TS,16*TS);e={c,g,t:0};TCH.set(k,e);}
 e.t=now;const g=e.g,x0=cx*16,y0=cy*16,ff=af&1;g.clearRect(0,0,256,256);
 for(let ty=y0;ty<y0+16;ty++)for(let tx=x0;tx<x0+16;tx++){const t=L.tile(tx,ty),px=(tx-x0)*TS,py=(ty-y0)*TS;g.drawImage(tileSpr(L,tx,ty,t,af),px,py);
  if(t<=2){let m=0;if(!WATERY.has(L.tile(tx,ty-1)))m|=1;if(!WATERY.has(L.tile(tx+1,ty)))m|=2;if(!WATERY.has(L.tile(tx,ty+1)))m|=4;if(!WATERY.has(L.tile(tx-1,ty)))m|=8;
   if(t==T.DEEP)for(const[sd,dx,dy]of FRS)if(L.tile(tx+dx,ty+dy)==T.WATER)g.drawImage(SPR.get('fringe:water:'+sd+':'+season),px,py);if(m)g.drawImage(SPR.get('foam:'+m+':'+ff),px,py);}
  else if(t==T.WALL){if(L.tile(tx,ty+1)!=T.WALL)R(g,'#0a0810',px,py+13,16,3);if(L.tile(tx,ty-1)!=T.WALL)R(g,'#3a3350',px,py,16,1);}
  else{const pr=TPRI[TNAME[t]]||0;for(const[sd,dx,dy]of FRS){const n=L.tile(tx+dx,ty+dy),pn=TPRI[TNAME[n]];if(pn&&pn>pr&&pn>=1)g.drawImage(SPR.get('fringe:'+TNAME[n]+':'+sd+':'+season),px,py);}
   if(t==T.CAVE&&!L.obj(tx,ty)){const h=hash2(tx,ty,31);if(h<.38)g.drawImage(SPR.get('cdeco:'+((h*1000|0)%12)),px,py);}
   if((t==T.GRASS||t==T.JUNGLE)&&!L.obj(tx,ty)){const h=hash2(tx,ty,29);if(h<.42)g.drawImage(SPR.get('gdeco:'+((h*100|0)%16)+':'+(t==T.JUNGLE?'jungle':season)),px,py);}}}
 return e.c;}

const GLOWS=new Map();
function glowSpr(col,a0,a1){const k=col+a0+a1;let c=GLOWS.get(k);if(c)return c;const[cv,g]=mk(64,64);const[r,gg,b]=H(col);const gr=g.createRadialGradient(32,32,0,32,32,32);
 gr.addColorStop(0,`rgba(${r},${gg},${b},${a0})`);gr.addColorStop(.55,`rgba(${r},${gg},${b},${a1})`);gr.addColorStop(1,`rgba(${r},${gg},${b},0)`);g.fillStyle=gr;g.fillRect(0,0,64,64);GLOWS.set(k,cv);return cv;}
let _shd=null;function SHD(){if(!_shd){const[c,g]=mk(64,22);const gr=g.createRadialGradient(32,11,0,32,11,32);gr.addColorStop(0,'rgba(8,16,30,.34)');gr.addColorStop(.7,'rgba(8,16,30,.22)');gr.addColorStop(1,'rgba(8,16,30,0)');g.setTransform(1,0,0,.34,0,7.3);g.fillStyle=gr;g.fillRect(0,0,64,64);_shd=c;}return _shd;}
