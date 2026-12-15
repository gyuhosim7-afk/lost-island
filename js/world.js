'use strict';
/* ===== 시드 기반 절차적 월드 생성 ===== */
class Layer{constructor(key,w,h){Object.assign(this,{key,w,h,t:new Uint8Array(w*h),o:new Uint8Array(w*h),b:new Uint8Array(w*h),ex:new Uint8Array(w*h),hp:new Map(),resp:[],depth:0,dark:false,meta:{}});}
 i(x,y){return y*this.w+x;} in(x,y){return x>=0&&y>=0&&x<this.w&&y<this.h;}
 tile(x,y){return this.in(x,y)?this.t[y*this.w+x]:(this.depth?T.WALL:T.DEEP);} obj(x,y){return this.in(x,y)?this.o[y*this.w+x]:0;} reg(x,y){return this.in(x,y)?this.b[y*this.w+x]:5;}
 setObj(x,y,id){if(this.in(x,y))this.o[y*this.w+x]=typeof id=='string'?OID[id]:id;}
 ser(){return{key:this.key,w:this.w,h:this.h,t:this.t,o:this.o,b:this.b,ex:this.ex,hp:[...this.hp],resp:this.resp,depth:this.depth,dark:this.dark,meta:this.meta};}
 static de(d){const L=new Layer(d.key,d.w,d.h);Object.assign(L,d);L.hp=new Map(d.hp);return L;}}
const WATERY=new Set([T.DEEP,T.WATER,T.POND]);
const VARIANTS={crystal:{n:'수정의 섬',d:'섬 전체에 수정 광맥이 드러나 있고 오로라가 자주 뜬다.'},mist:{n:'영원한 안개의 섬',d:'짙은 안개가 걷히지 않아 안개 속 희귀 생물이 많다.'},ancient:{n:'태고의 섬',d:'고대의 생명이 살아 숨쉰다. 높은 희귀도의 발견 확률 2배.'}};
function pickVariant(seed){const q=new URLSearchParams(location.search).get('variant');if(q&&VARIANTS[q])return q;const r=mulberry(seed^0x5bd1e995)();return r<.01?'crystal':r<.02?'mist':r<.03?'ancient':null;}
function genIsland(seed,variant){
 const W=480,H=480,S=W/240,L=new Layer('s',W,H),R=mulberry(seed),n1=new Noise(seed),n2=new Noise(seed+11),n3=new Noise(seed+23),n4=new Noise(seed+37),n5=new Noise(seed+51);
 const cx=W/2,cy=H/2,base=R()*6.28,anchors=[{r:0,x:cx,y:cy},{r:0,x:cx+(R()-.5)*40*S,y:cy+(R()-.5)*40*S}];
 [1,2,3,4].forEach((rg,k)=>{const a=base+k*1.5708+(R()-.5)*.6,d=W*(.27+R()*.08);anchors.push({r:rg,x:cx+Math.cos(a)*d,y:cy+Math.sin(a)*d});});
 const elev=new Float32Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,wx=x+(n2.f(x*.02/S,y*.02/S,3)-.5)*50*S,wy=y+(n3.f(x*.02/S,y*.02/S,3)-.5)*50*S;
  const dx=(wx-cx)/(W*.46),dy=(wy-cy)/(H*.46),d=Math.sqrt(dx*dx+dy*dy);const e=n1.f(x*.025/S,y*.025/S,5)*.55+(1-d*d)*.78;elev[i]=e;
  let best=1e9,rg=0;const qx=x+(n2.f(x*.05/S+9,y*.05/S,3)-.5)*46*S,qy=y+(n3.f(x*.05/S,y*.05/S+9,3)-.5)*46*S;for(const a of anchors){const dd=(qx-a.x)**2+(qy-a.y)**2;if(dd<best){best=dd;rg=a.r;}}
  let t;if(e<.3){t=T.DEEP;rg=5;}else if(e<.42){t=T.WATER;rg=5;}else if(e<.465&&rg!=2&&rg!=3){t=T.SAND;rg=5;}
  else{t=[T.GRASS,T.JUNGLE,T.DESERT,T.SNOW,T.SWAMP][rg];
   if(e>.62&&n4.f(x*.07,y*.07,3)>.6)t=T.ROCK;if(rg==3&&e>.7&&n5.f(x*.06,y*.06)>.55)t=T.ROCK;
   const pth=rg==4?.6:.72;if(rg!=2&&e>.5&&n5.f(x*.09+40,y*.09,3)>pth)t=T.POND;}
  L.t[i]=t;L.b[i]=rg;}
 const free=(x,y,rad=0)=>{for(let j=-rad;j<=rad;j++)for(let k=-rad;k<=rad;k++){const tt=L.tile(x+k,y+j);if(WATERY.has(tt)||L.obj(x+k,y+j))return false;}return true;};
 const landAt=(x,y)=>!WATERY.has(L.tile(x,y));
 // ---- 고대 유적 4곳 + 중앙 신전 ----
 const ruins=[];const markRuin=(rx,ry,rad)=>{for(let y=-rad-2;y<=rad+2;y++)for(let x=-rad-2;x<=rad+2;x++){const d=Math.hypot(x,y)+(n4.v((rx+x)*.4,(ry+y)*.4)-.5)*3;if(d<=rad&&L.in(rx+x,ry+y)&&landAt(rx+x,ry+y)){const i=L.i(rx+x,ry+y);L.t[i]=T.RUIN;L.b[i]=7;L.o[i]=0;}}};
 markRuin(cx|0,cy|0,11);for(let y=cy-3;y<=cy+4;y++)for(let x=cx-5;x<=cx+5;x++){const i=L.i(x|0,y|0);L.t[i]=T.RUIN;L.b[i]=7;}
 for(let tries=0;tries<4000&&ruins.length<4;tries++){const x=rint(R,25,W-26),y=rint(R,25,H-26);if(elev[L.i(x,y)]<.55||Math.hypot(x-cx,y-cy)<45*S)continue;if(ruins.some(r=>Math.hypot(r.x-x,r.y-y)<50*S))continue;ruins.push({x,y});}
 ruins.forEach((r,k)=>{const rad=7+k%3;markRuin(r.x,r.y,rad);L.setObj(r.x,r.y,'chest_ruin');
  for(let a=0;a<10;a++){const an=a/10*6.28+k,px=Math.round(r.x+Math.cos(an)*(rad-1.5)),py=Math.round(r.y+Math.sin(an)*(rad-1.5));if(L.tile(px,py)==T.RUIN&&!L.obj(px,py))L.setObj(px,py,a%3==0?'pillar_b':'pillar');}
  L.setObj(r.x-2,r.y-1,'statue');L.setObj(r.x+2,r.y-1,'statue');if(L.tile(r.x,r.y+rad-1)==T.RUIN){L.setObj(r.x,r.y+rad-2,'arch');L.setObj(r.x-1,r.y+rad-2,'part');L.setObj(r.x+1,r.y+rad-2,'part');}});
 const tx=cx|0,ty=(cy|0)+1;L.setObj(tx,ty,'temple');for(let y=ty-2;y<=ty;y++)for(let x=tx-3;x<=tx+3;x++)if(x!=tx||y!=ty)L.setObj(x,y,'part');
 for(const[dx,dy]of[[-6,-4],[6,-4],[-6,3],[6,3]])L.setObj(tx+dx,ty+dy,'pillar');L.setObj(tx-2,ty+2,'statue');L.setObj(tx+2,ty+2,'statue');
 // ---- 동굴 입구 ----
 const caves=[];for(let tries=0;tries<20000&&caves.length<8;tries++){const x=rint(R,10,W-11),y=rint(R,10,H-11);if(L.tile(x,y)!=T.ROCK&&!(caves.length<2&&L.tile(x,y)==T.SNOW&&tries>12000))continue;
  if(!landAt(x,y+1)||L.obj(x,y)||caves.some(c=>Math.hypot(c.x-x,c.y-y)<30*S)||L.b[L.i(x,y)]==7)continue;caves.push({x,y});L.setObj(x,y,'cave');L.o[L.i(x,y+1)]=0;}
 // ---- 시든 숲 ----
 const groves=[];for(let tries=0;tries<8000&&groves.length<4;tries++){const x=rint(R,20,W-21),y=rint(R,20,H-21),rg=L.reg(x,y);if((rg!=0&&rg!=1)||!free(x,y,1)||groves.some(g=>Math.hypot(g.x-x,g.y-y)<40*S))continue;
  groves.push({x,y});L.setObj(x,y,'withered');for(let k=0;k<7;k++){const px=x+rint(R,-4,4),py=y+rint(R,-4,4);if(free(px,py))L.setObj(px,py,'deadtree');}for(let yy=-3;yy<=3;yy++)for(let xx=-3;xx<=3;xx++)if(L.tile(x+xx,y+yy)==T.GRASS||L.tile(x+xx,y+yy)==T.JUNGLE)L.t[L.i(x+xx,y+yy)]=T.DIRT;}
 // ---- 시작 지점(남쪽 해변) ----
 let start=null,bd=1e9;for(let y=cy|0;y<H-5;y++)for(let x=20;x<W-20;x++){if(L.t[L.i(x,y)]!=T.SAND)continue;if(!landAt(x,y-3)||!landAt(x+3,y)||!landAt(x-3,y))continue;const d=Math.abs(x-cx)+(H-y)*.5;if(d<bd&&landAt(x,y-1)){bd=d;start={x,y};}}
 if(!start)start={x:cx|0,y:(cy|0)+16};
 // ---- 오브젝트 흩뿌리기 ----
 const ex=variant=='ancient'?2:1;
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=L.i(x,y);if(L.o[i])continue;const t=L.t[i],rg=L.b[i],fd=n4.f(x*.11+3,y*.11+7,3),r=R();
  if(Math.abs(x-start.x)<4&&Math.abs(y-start.y)<4)continue;if(WATERY.has(t)||t==T.RUIN)continue;let k=null;
  if(t==T.ROCK){k=r<.09?'rock':r<.12?'bigrock':r<.15?'ore_iron':r<.18?'ore_coal':r<.19&&(rg==2||rg==3)?'ore_gold':r<.2&&rg==2?'fossil':r<.205&&rg==3?'ore_crystal':null;if(variant=='crystal'&&r>.9)k='ore_crystal';}
  else if(rg==0){const tp=fd>.6?.22:.02;k=r<tp?'tree':r<tp+.02?'bush':r<tp+.032?'berrybush':r<tp+.09?'grass':r<tp+.14?'flower':r<tp+.152?'rock':r<tp+.158?'pebble':r<tp+.162?'herb':r<tp+.166?'mushroom':r<tp+.169?'rosebush':r<tp+.1675*ex-.0005?'bigtree':null;}
  else if(rg==1){const tp=fd>.45?.2:.07;k=r<tp?'jungletree':r<tp+.006*ex?'bigtree':r<tp+.05?'bush':r<tp+.08?'herb':r<tp+.1?'flower':r<tp+.15?'grass':r<tp+.16?'mushroom':r<tp+.17?'berrybush':r<tp+.178?'rock':r<tp+.181?'rosebush':null;}
  else if(rg==2){k=r<.03?'cactus':r<.045?'rock':r<.049?'bigrock':r<.055+.004*ex?'fossil':r<.057?'ore_gold':r<.061?'deadtree':r<.066?'grass':null;}
  else if(rg==3){const tp=fd>.5?.1:.02;k=r<tp?'snowpine':r<tp+.02?'rock':r<tp+.03?'icecryst':r<tp+.034?'ore_iron':r<tp+.036?'ore_crystal':r<tp+.041?'bush':null;}
  else if(rg==4){k=r<.05?'deadtree':r<.13?'reed':r<.15?'mushroom':r<.17?'herb':r<.21?'grass':null;}
  else if(rg==5){k=r<.025?'palm':r<.045?'shell':r<.053?'driftwood':r<.058?'rock':r<.074?'pebble':null;}
  if(k&&(OBJ[OID[k]].solid?free(x,y):true))L.o[i]=OID[k];}
 // 시작 지점 정리 + 난파선
 L.setObj(start.x+2,start.y,'wreck');L.setObj(start.x+1,start.y,'part');L.setObj(start.x+3,start.y,'part');
 {const put=(k,n,r0,r1)=>{let c=0;for(let t=0;t<400&&c<n;t++){const a=R()*6.283,d=r0+R()*(r1-r0),x=Math.round(start.x+Math.cos(a)*d),y=Math.round(start.y+Math.sin(a)*d);if(x<2||y<2||x>=W-2||y>=H-2)continue;const tt=L.tile(x,y);if(L.o[L.i(x,y)]||[T.DEEP,T.WATER,T.POND].includes(tt))continue;L.setObj(x,y,k);c++;}};put('pebble',10,2,8);put('driftwood',5,2,9);put('bush',3,3,9);put('grass',5,2,8);put('rock',3,5,11);}
 L.meta={start,ruins,caves,groves,temple:{x:tx,y:ty},variant,seed};return L;}
function genCave(seed,idx,depth){
 const W=72,H=72,L=new Layer('c'+idx+'_'+depth,W,H),R=mulberry(seed+idx*1013+depth*77);L.depth=depth;L.dark=true;
 let m=new Uint8Array(W*H);for(let i=0;i<W*H;i++){const x=i%W,y=i/W|0;m[i]=(x<2||y<2||x>W-3||y>H-3)?1:R()<.44?1:0;}
 for(let it=0;it<5;it++){const n=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c=0;for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const xx=x+k,yy=y+j;c+=(xx<0||yy<0||xx>=W||yy>=H)?1:m[yy*W+xx];}n[y*W+x]=(x<2||y<2||x>W-3||y>H-3)?1:c>=5?1:0;}m=n;}
 const sx=W>>1,sy=H-8;for(let y=sy-3;y<=sy+2;y++)for(let x=sx-3;x<=sx+3;x++)m[y*W+x]=0;
 // 연결 영역만 남기기
 const seen=new Int32Array(W*H).fill(-1),q=[sy*W+sx];seen[q[0]]=0;let far=q[0];
 while(q.length){const c=q.shift();far=seen[c]>seen[far]?c:far;const x=c%W,y=c/W|0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=(y+dy)*W+x+dx;if(!m[n]&&seen[n]<0){seen[n]=seen[c]+1;q.push(n);}}}
 for(let i=0;i<W*H;i++){L.t[i]=(m[i]||seen[i]<0)?T.WALL:T.CAVE;L.b[i]=6;}
 const fx=far%W,fy=far/W|0;
 // 계단 방을 넓게 확보하고 시작 방과 출구 방을 반드시 연결한다.
 const carve=(x,y)=>{if(!L.in(x,y))return;const i=L.i(x,y);L.t[i]=T.CAVE;L.o[i]=0;L.b[i]=6;};
 const room=(cx,cy)=>{for(let y=cy-3;y<=cy+3;y++)for(let x=cx-3;x<=cx+3;x++)carve(x,y);};
 room(sx,sy);room(fx,fy);
 // BFS 최장점에서 계단 방까지 직선 통로를 파서 막힌 섬처럼 분리되지 않게 한다.
 let px=fx,py=fy;while(px!=sx||py!=sy){carve(px,py);if(px!=sx)px+=px<sx?1:-1;else if(py!=sy)py+=py<sy?1:-1;}
 room(sx,sy);room(fx,fy);
 L.setObj(sx,sy,'stairs_up');if(depth<3)L.setObj(fx,fy,'stairs_down');
 for(let i=0;i<W*H;i++){if(L.t[i]!=T.CAVE||L.o[i])continue;const x=i%W,y=i/W|0;if(Math.abs(x-sx)<3&&Math.abs(y-sy)<3)continue;if(x==fx&&Math.abs(y-fy)<2)continue;const r=R();let k=null;
  if(depth==1)k=r<.03?'rock':r<.05?'ore_iron':r<.07?'ore_coal':r<.08?'glowshroom':r<.085?'fossil':r<.088?'ore_gold':null;
  else if(depth==2)k=r<.025?'rock':r<.045?'ore_iron':r<.055?'ore_gold':r<.07?'ore_crystal':r<.085?'glowshroom':r<.092?'fossil':null;
  else k=r<.02?'rock':r<.04?'ore_crystal':r<.05?'ore_gold':r<.058?'ore_void':r<.075?'glowshroom':r<.082?'fossil':null;
  if(k){if(OBJ[OID[k]].solid){let ok=true;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(L.o[(y+dy)*W+x+dx]&&OBJ[L.o[(y+dy)*W+x+dx]].solid)ok=false;if(!ok)continue;}L.o[i]=OID[k];}}
 L.meta={start:{x:sx,y:sy+1},down:{x:fx,y:fy}};return L;}
