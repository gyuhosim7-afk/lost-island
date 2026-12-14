'use strict';
/* ===== 픽셀 아트 엔진: 모든 에셋을 코드로 그리고 공통 외곽선/명암 패스로 통일 ===== */
const SPR={cache:new Map(),rawc:new Map(),gens:{},depth:0,reg(n,fn){this.gens[n]=fn;},
 /* raw: 1배 원본(다른 생성기가 조합할 때 사용). get: 화면용(HD 확대본) */
 raw(k){let c=this.rawc.get(k);if(c)return c;const a=k.split(':'),g=this.gens[a[0]];
  if(!g){console.warn('no sprite',k);return this.raw('missing');}this.depth++;try{c=g(...a.slice(1));}finally{this.depth--;}this.rawc.set(k,c);return c;},
 get(k){if(this.depth>0)return this.raw(k);let c=this.cache.get(k);if(c)return c;c=this.raw(k);if(HDK>1&&!c._hd)c=hdUp(c);this.cache.set(k,c);return c;}};
function H(h){if(h[0]=='#')h=h.slice(1);if(h.length==3)h=h.replace(/./g,'$&$&');const n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255];}
function toH(a){return'#'+a.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');}
function sh(h,f){const a=H(h);return toH(f<1?a.map(v=>v*f):a.map(v=>v+(255-v)*(f-1)));}
function mixc(a,b,t){const x=H(a),y=H(b);return toH(x.map((v,i)=>v+(y[i]-v)*t));}
function hsl(h,s,l){h=((h%360)+360)%360;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1));};return toH([f(0)*255,f(8)*255,f(4)*255]);}
function mk(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return[c,g];}
function R(g,col,x,y,w,h){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),w,h);}
function Pp(g,col,x,y){g.fillStyle=col;g.fillRect(Math.floor(x),Math.floor(y),1,1);}
function E(g,col,cx,cy,rx,ry){g.fillStyle=col;for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry;if(dx*dx+dy*dy<=1)g.fillRect(x,y,1,1);}}
function Ln(g,col,x0,y0,x1,y1,t=1){g.fillStyle=col;x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;for(let i=0;i<400;i++){g.fillRect(x0,y0,t,t);if(x0==x1&&y0==y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx;}if(e2<=dx){e+=dx;y0+=sy;}}}
function Tri(g,col,x0,y0,x1,y1,x2,y2){g.fillStyle=col;const mnY=Math.min(y0,y1,y2),mxY=Math.max(y0,y1,y2),mnX=Math.min(x0,x1,x2),mxX=Math.max(x0,x1,x2);
 for(let y=mnY;y<=mxY;y++)for(let x=mnX;x<=mxX;x++){const px=x+.5,py=y+.5,d1=(px-x1)*(y0-y1)-(x0-x1)*(py-y1),d2=(px-x2)*(y1-y2)-(x1-x2)*(py-y2),d3=(px-x0)*(y2-y0)-(x2-x0)*(py-y0);const n=(d1<0||d2<0||d3<0),p=(d1>0||d2>0||d3>0);if(!(n&&p))g.fillRect(x,y,1,1);}}
/* 외곽선 + 림라이트/그림자 통일 패스 */
function fin(cv,o={}){const g=cv.getContext('2d'),w=cv.width,h=cv.height,id=g.getImageData(0,0,w,h),d=id.data,out=new Uint8ClampedArray(d);
 const A=(x,y)=>x<0||y<0||x>=w||y>=h?0:d[(y*w+x)*4+3];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;
  if(d[i+3]>20){if(o.shade!==false){let f=1;const up=A(x,y-1)<20,dn=A(x,y+1)<20,lf=A(x-1,y)<20,rt=A(x+1,y)<20;if(up)f=1.2;else if(lf)f=1.1;if(dn)f=.78;else if(rt)f=.88;
    if(f!=1)for(let c=0;c<3;c++)out[i+c]=f>1?d[i+c]+(255-d[i+c])*(f-1):d[i+c]*f;}}
  else if(o.outline!==false){let nb=-1;if(A(x,y-1)>20)nb=((y-1)*w+x)*4;else if(A(x,y+1)>20)nb=((y+1)*w+x)*4;else if(A(x-1,y)>20)nb=(y*w+x-1)*4;else if(A(x+1,y)>20)nb=(y*w+x+1)*4;
   if(nb>=0){out[i]=d[nb]*.28+6;out[i+1]=d[nb+1]*.26+6;out[i+2]=d[nb+2]*.3+12;out[i+3]=255;}}}
 g.putImageData(new ImageData(out,w,h),0,0);return cv;}
function mkS(w,h,fn,o){const[c,g]=mk(w,h);fn(g,c);if(o!==false)fin(c,o);return c;}
SPR.reg('missing',()=>mkS(16,16,g=>{R(g,'#f0f',1,1,14,14);R(g,'#000',1,1,7,7);R(g,'#000',8,8,7,7);}));
function tint(cv,col,a){const[c,g]=cv._hd?mkHD(cv.width,cv.height,cv._hd):mk(cv.width,cv.height);g.drawImage(cv,0,0);g.globalCompositeOperation='source-atop';g.globalAlpha=a;g.fillStyle=col;g.fillRect(0,0,c.width,c.height);return c;}
function silhouette(cv,col='#0b1118'){return tint(cv,col,1);}
function flipH(cv){const[c,g]=mk(cv.width,cv.height);g.translate(c.width,0);g.scale(-1,1);g.drawImage(cv,0,0);return c;}

/* ===== 플레이어 (24x28 프레임, 4방향 x 8 애니메이션 스프라이트 시트) ===== */
const PW=24,PH=28,DIRS=['down','left','up','right'];
const PANIMS=[['idle',2],['walk',4],['run',4],['gather',4],['attack',4],['hit',2],['tool',4],['sleep',2],['cheer',2]];
const PCOL={SK:'#f4caa0',SKS:'#d69a76',HAIR:'#3e2620',HAIRH:'#6e4232',HAIRD:'#2a1814',BAND:'#de4a3c',BANDH:'#ff7a5a',BANDS:'#9a2832',VEST:'#2e7480',VESTH:'#4a9aa2',VESTS:'#1e4e5a',SHIRT:'#f3e8cc',SHIRTS:'#cfbf98',PANT:'#b48c5a',PANTS:'#8a6a42',BOOT:'#5a3624',BOOTL:'#84563a',PACK:'#9a6434',PACKS:'#6a4222',STRAP:'#5a3420',BELT:'#3a2618',BUCKLE:'#f0c050',EYE:'#1c1422',BLUSH:'#f29a8a',MOUTH:'#a8584a'};
const PTOOL={}; // PTOOL[anim][dir][f]=[x,y,angle,behind]
function drawPlayer(g,dir,an,f,hit){
 const C=PCOL,mir=dir==3,back=dir==2,side=dir&1;
 const rr=(col,x,y,w,h)=>R(g,col,mir?24-x-w:x,y,w,h), pp=(col,x,y)=>Pp(g,col,mir?23-x:x,y);
 const mx=x=>mir?24-x:x; let by=0,cr=0,sa=0,sb=0,A,B,T=[12,18,15];
 const sw=[2,0,-2,0][f&3];
 if(an=='sleep'){const d=f?1:0;
  E(g,C.SK,6,22+d,4.3,4);R(g,C.HAIR,2,17+d,7,3);R(g,C.HAIR,2,19+d,2,4);R(g,C.HAIRH,4,17+d,3,1);R(g,C.BAND,2,20+d,7,1);Pp(g,C.BANDH,4,20+d);
  Pp(g,C.EYE,5,22+d);Pp(g,C.EYE,8,22+d);Pp(g,C.BLUSH,5,24+d);
  R(g,'#6a9a74',9,20+d,13,6-d);R(g,'#8cbc92',9,20+d,13,1);R(g,'#4f7a5a',9,25,13,1);R(g,'#e8d890',12,22+d,1,3-d);R(g,'#e8d890',17,22+d,1,3-d);R(g,C.BOOT,21,22,3,4);
  R(g,'#e8e0cc',1,23,4,2);return;}
 // ---- 포즈 ----
 if(an=='idle')by=f?1:0;
 else if(an=='walk'){by=[0,-1,0,-1][f&3];sa=sw;sb=-sw;}
 else if(an=='run'){by=[0,-2,0,-2][f&3];sa=sw*1.5;sb=-sw*1.5;}
 else if(an=='gather')cr=3;
 else if(an=='hit')by=-1;
 const sy=14+by+cr;
 if(side){ // 왼쪽 기준 좌표(앞=작은 x), 오른쪽은 미러
  A=[12,sy+6];B=[12,sy+6];
  if(an=='walk'){A=[12-sw*1.5,sy+5];B=[12+sw*1.5,sy+5];}
  else if(an=='run'){A=[12-sw*2,sy+3];B=[12+sw*2,sy+3];}
  else if(an=='gather'){A=[7,sy+7-(f&1)];B=[9,sy+8];}
  else if(an=='attack'){A=[[14,10],[12,8],[5,17],[7,19]][f];B=[13,19];}
  else if(an=='tool'){A=[[14,8],[13,6],[6,18],[8,20]][f];B=[[13,9],[12,7],[7,19],[9,21]][f];}
  else if(an=='hit'){A=[15,14];B=[14,13];}
  const ang={attack:[-50,-15,95,60],tool:[-45,-10,100,70]}[an];T=[A[0],A[1],ang?ang[f]:25];
 }else{
  A=[6,sy+6];B=[17,sy+6];
  if(an=='walk'){A=[6,sy+6+sw*.5];B=[17,sy+6-sw*.5];}
  else if(an=='run'){A=[7,sy+4+sw*.7];B=[16,sy+4-sw*.7];}
  else if(an=='gather'){A=[[10,23],[9,24],[10,23],[9,24]][f];B=[[13,24],[14,23],[13,24],[14,23]][f];}
  else if(an=='attack'){B=[[19,12],[20,10],[15,22],[18,20]][f];A=[6,sy+6];}
  else if(an=='tool'){A=[[9,9],[9,7],[10,20],[10,22]][f];B=[[14,9],[14,7],[13,20],[13,22]][f];}
  else if(an=='hit'){A=[4,13];B=[19,13];}
  const ang={attack:[0,-10,170,150],tool:[0,0,175,160]}[an];
  T=an=='tool'?[11.5,(A[1]+B[1])/2,ang[f]]:[B[0],B[1],ang?ang[f]:20];
 }
 const arm=(s,e,far)=>{const[x0,y0]=s,[x1,y1]=e,mx_=x0+(x1-x0)*.42,my=y0+(y1-y0)*.42;
  g.fillStyle=far?C.SHIRTS:C.SHIRT;Ln(g,far?C.SHIRTS:C.SHIRT,x0,y0,mx_,my,2);Ln(g,C.SK,mx_,my,x1,y1,2);};
 const armM=(s,e,far)=>arm([mx(s[0]),s[1]],[mx(e[0]),e[1]],far); // side: mirror
 const behind=(dir==2&&(an=='attack'||an=='tool')&&f>=2);
 // ---- 다리 ----
 const yb=21+cr,lh=27-yb,tl=f&1; // tl: 두건 꼬리 펄럭임
 if(side){
  const leg=(off,col,bc)=>{const hx=12,fx=12+off;Ln(g,col,mx(hx),yb,mx(fx),25,3);R(g,bc,mir?24-(fx+1)-3:fx-2,25,4,3);R(g,C.BOOTL,mir?24-(fx+1)-2:fx-2,25,2,1);};
  leg(sb,C.PANTS,sh(C.BOOT,.8));leg(sa,C.PANT,C.BOOT);
 }else{
  const l1=sa>0.5?1:0,l2=sb>0.5?1:0;
  R(g,C.PANT,8,yb,3,lh-l1-2);R(g,C.PANTS,10,yb,1,lh-l1-2);R(g,C.BOOT,7,25-l1,4,3);R(g,C.BOOTL,8,25-l1,2,1);
  R(g,C.PANT,13,yb,3,lh-l2-2);R(g,C.PANTS,13,yb,1,lh-l2-2);R(g,C.BOOT,13,25-l2,4,3);R(g,C.BOOTL,14,25-l2,2,1);
 }
 // ---- 몸통/가방/머리 ----
 const ty=13+by+cr,y0=3+by+cr;
 if(side){
  armM([12,sy],B,true); // 먼 팔
  rr(C.PACK,14,ty+3,4,5);rr(C.PACKS,14,ty+6,4,2);rr(C.BUCKLE,15,ty+4,1,1); // 허리 가방(뒤)
  rr(C.SHIRT,9,ty,6,8);rr(C.SHIRTS,9,ty+5,2,2);
  rr(C.VEST,11,ty,4,7);rr(C.VESTS,11,ty+5,4,2);rr(C.VESTH,11,ty,1,4);rr(C.VEST,9,ty+1,1,5);
  for(let i=0;i<6;i++)pp(C.STRAP,10+i,ty+i);
  rr(C.BELT,9,ty+7,6,1);pp(C.BUCKLE,9,ty+7);
  armM([12,sy],A,false);
  // 머리(왼쪽 기준: 앞=작은 x)
  rr(C.HAIR,8,y0,9,3);rr(C.HAIR,12,y0+3,5,5);rr(C.HAIRD,15,y0+4,2,4);rr(C.HAIRH,10,y0,4,1);
  pp(C.HAIR,9,y0-1);pp(C.HAIR,11,y0-1);pp(C.HAIR,14,y0-1);pp(C.HAIR,12,y0-2);pp(C.HAIR,17,y0+1);
  rr(C.SK,7,y0+3,6,6);rr(C.SK,8,y0+9,5,1);pp(C.SK,6,y0+6);rr(C.SKS,12,y0+8,2,1);
  rr(C.BAND,7,y0+2,10,1);pp(C.BANDH,9,y0+2);rr(C.BANDS,7,y0+3,5,1);pp(C.SK,7,y0+3);
  pp(C.BAND,17,y0+2);pp(C.BAND,18,y0+3+tl);pp(C.BANDS,19,y0+3+tl);pp(C.BAND,19,y0+4);pp(C.BANDS,20,y0+4+tl);
  pp(C.HAIR,8,y0+3);pp(C.HAIRH,12,y0+4);rr(C.SKS,12,y0+5,1,2); // 귀
  rr(C.EYE,8,y0+5,2,2);pp('#ffffff',8,y0+5);pp(C.BLUSH,8,y0+7);pp(C.MOUTH,7,y0+8);
 }else if(back){
  if(behind)drawTool();
  R(g,C.SHIRT,8,ty,8,8);R(g,C.VEST,8,ty,8,7);R(g,C.VESTS,8,ty+5,8,2);R(g,C.VESTH,8,ty,1,4);R(g,C.VESTS,11,ty+1,2,4);R(g,C.SHIRT,9,ty,6,1);
  for(let i=0;i<7;i++)Pp(g,C.STRAP,15-i,ty+i);
  R(g,C.BELT,8,ty+7,8,1);R(g,C.PACK,5,ty+4,4,4);R(g,C.PACKS,5,ty+7,4,1);Pp(g,C.BUCKLE,6,ty+5);
  arm([7,sy],A);arm([16,sy],B);
  R(g,C.HAIR,7,y0,10,9);R(g,C.HAIR,6,y0+1,12,6);R(g,C.HAIRD,7,y0+6,10,3);R(g,C.HAIRH,9,y0,5,1);R(g,C.HAIRH,8,y0+4,2,1);R(g,C.HAIRH,14,y0+5,2,1);
  R(g,C.SK,9,y0+9,6,1);Pp(g,C.HAIR,9,y0-1);Pp(g,C.HAIR,11,y0-2);R(g,C.HAIR,11,y0-1,3,1);Pp(g,C.HAIR,15,y0-1);
  R(g,C.BAND,6,y0+2,12,1);Pp(g,C.BANDH,8,y0+2);Pp(g,C.BANDH,15,y0+2);R(g,C.BAND,11,y0+2,2,2);Pp(g,C.BANDS,12,y0+3);
  Pp(g,C.BAND,11-tl,y0+4);Pp(g,C.BANDS,11-tl,y0+5);Pp(g,C.BAND,13,y0+4);Pp(g,C.BANDS,13+tl,y0+5);Pp(g,C.BAND,13+tl,y0+6);
 }else{
  R(g,C.PACK,15,ty+4,4,4);R(g,C.PACKS,15,ty+7,4,1);Pp(g,C.BUCKLE,17,ty+5); // 옆구리 가방
  R(g,C.SHIRT,8,ty,8,8);R(g,C.SHIRTS,10,ty+5,4,2);Pp(g,C.SK,11,ty);Pp(g,C.SK,12,ty);Pp(g,C.SHIRTS,11,ty+1);Pp(g,C.SHIRTS,12,ty+1);
  R(g,C.VEST,8,ty,3,7);R(g,C.VEST,13,ty,3,7);R(g,C.VESTS,8,ty+5,3,2);R(g,C.VESTS,13,ty+5,3,2);R(g,C.VESTH,8,ty,1,4);R(g,C.VESTH,13,ty,1,1);Pp(g,C.BUCKLE,9,ty+3);
  for(let i=0;i<7;i++)Pp(g,C.STRAP,9+i,ty+i);
  R(g,C.BELT,8,ty+7,8,1);R(g,C.BUCKLE,11,ty+7,2,1);
  arm([7,sy],A);arm([16,sy],B);
  // 머리
  R(g,C.SK,7,y0+3,10,6);R(g,C.SK,8,y0+9,8,1);Pp(g,C.SK,6,y0+5);Pp(g,C.SK,17,y0+5);Pp(g,C.SKS,6,y0+6);Pp(g,C.SKS,17,y0+6);
  R(g,C.HAIR,7,y0,10,2);R(g,C.HAIR,6,y0+1,1,4);R(g,C.HAIR,17,y0+1,1,4);R(g,C.HAIRH,9,y0,4,1);R(g,C.HAIRH,14,y0+1,2,1);
  Pp(g,C.HAIR,8,y0-1);R(g,C.HAIR,10,y0-1,3,1);Pp(g,C.HAIR,11,y0-2);Pp(g,C.HAIR,14,y0-1);Pp(g,C.HAIR,15,y0-1);
  R(g,C.BAND,6,y0+2,12,1);Pp(g,C.BANDH,8,y0+2);Pp(g,C.BANDH,9,y0+2);R(g,C.BANDS,7,y0+3,10,1);
  Pp(g,C.BAND,18,y0+2);Pp(g,C.BAND,19,y0+3+tl);Pp(g,C.BANDS,20,y0+3+tl);Pp(g,C.BANDS,19,y0+4+tl);
  R(g,C.HAIR,7,y0+3,1,2);R(g,C.HAIR,16,y0+3,1,2);Pp(g,C.HAIR,12,y0+3);Pp(g,C.HAIRH,12,y0+2); // 두건 위로 삐친 앞머리
  R(g,C.EYE,9,y0+5,2,2);R(g,C.EYE,13,y0+5,2,2);Pp(g,'#ffffff',9,y0+5);Pp(g,'#ffffff',13,y0+5);
  Pp(g,C.BLUSH,8,y0+7);Pp(g,C.BLUSH,15,y0+7);R(g,C.MOUTH,11,y0+8,2,1);
 }
 function drawTool(){}
 if(hit&&f==1){/* 피격 점멸은 런타임에서 처리 */}
 PTOOL[an]=PTOOL[an]||[];PTOOL[an][dir]=PTOOL[an][dir]||[];
 let tx=T[0],ty2=T[1],ta=T[2];if(side){tx=mx(tx);ta=mir?ta:-ta;}
 PTOOL[an][dir][f]=[tx,ty2,ta,behind?1:0];
}
SPR.reg('player',()=>{const[c,g]=mk(PW*4,PH*PANIMS.length*4);
 PANIMS.forEach(([an,n],a)=>{for(let d=0;d<4;d++)for(let f=0;f<n;f++){const[fc,fg]=mk(PW,PH);drawPlayer(fg,d,an,f);fin(fc);
  if(an=='hit'&&f==1){const t=tint(fc,'#ff3030',.55);g.drawImage(t,f*PW,(a*4+d)*PH);}else g.drawImage(fc,f*PW,(a*4+d)*PH);}});return c;});
SPR.reg('playertop',()=>mkS(24,24,g=>{const C=PCOL;R(g,C.PACK,16,13,3,4);E(g,C.VEST,12,13,8,4.5);R(g,C.SHIRT,11,10,2,7);E(g,C.SK,4.5,15,2,2.6);E(g,C.SK,19.5,15,2,2.6);
 R(g,C.PANT,8,17,3,3);R(g,C.PANT,13,17,3,3);R(g,C.BOOT,8,19,3,3);R(g,C.BOOT,13,19,3,3);E(g,C.HAIR,12,9.5,5.6,5.6);E(g,C.HAIRH,10.5,7.5,2.5,2);
 R(g,C.BAND,7,10,11,1);Pp(g,C.BAND,12,12);Pp(g,C.BANDS,12,13);Pp(g,C.HAIR,12,3);Pp(g,C.HAIR,10,3);Pp(g,C.HAIR,14,3);}));
const PIDX={};PANIMS.forEach(([a,n],i)=>PIDX[a]={row:i,n});
function playerFrame(an,dir,f){return[(f%PIDX[an].n)*PW,(PIDX[an].row*4+dir)*PH];}

/* ===== 타일 ===== */
const T={DEEP:0,WATER:1,POND:2,SAND:3,GRASS:4,JUNGLE:5,DESERT:6,SNOW:7,SWAMP:8,ROCK:9,RUIN:10,CAVE:11,WALL:12,WOOD:13,PATH:14,DIRT:15,ICE:16,VOID:17};
const TNAME=Object.keys(T).map(s=>s.toLowerCase());
const TPAL={deep:['#1b4c90','#163f7a','#2259a8','#12356a'],water:['#2f88cc','#2779b8','#4ea4e2','#1f6aa6'],pond:['#38a0c4','#2f8fb4','#70c8e2','#2a7ea0'],
 sand:['#e9d79c','#dcc88a','#f5e9ba','#cdb878'],jungle:['#2f8a45','#267a3a','#40a257','#1f6a32'],desert:['#e2bf72','#d3ae62','#efd18c','#c49c52'],
 snow:['#f1f6fc','#dae6f2','#ffffff','#c3d3e6'],swamp:['#5a683b','#4a5730','#6b7b47','#3b4626'],rock:['#8c8f97','#7b7e87','#9fa2ab','#696c75'],
 ruin:['#8b877b','#79756b','#9d988b','#67635b'],cave:['#3c3446','#332c3c','#473f53','#29232f'],wall:['#201b27','#181421','#2b2534','#100d17'],
 wood:['#b98a58','#a87a4a','#caa06a','#8d6338'],path:['#a9a39a','#98928a','#bdb7ad','#847e76'],dirt:['#8e6b46','#7e5c39','#a17b53','#6b4b2d'],ice:['#c0e5f3','#a9d5e9','#e0f5fc','#8dc1d9'],void:['#05060a','#05060a','#05060a','#05060a']};
const GRASSPAL={spring:['#6fd05e','#5cbe4d','#86de70','#4da940'],summer:['#58b948','#4aa73d','#6dc95b','#3e9335'],autumn:['#b3aa49','#9e9641','#c8ba52','#88813b'],winter:['#a8c2b2','#93ada1','#cadfd0','#7f998f']};
const SEASONS=['spring','summer','autumn','winter'];
SPR.reg('tile',(name,v,season)=>{v=+v;const r=mulberry(v*977+name.length*131+TNAME.indexOf(name)*17);let p=TPAL[name];if(name=='grass')p=GRASSPAL[season||'summer'];
 return mkS(16,16,g=>{R(g,p[0],0,0,16,16);const spk=(n,cols)=>{for(let i=0;i<n;i++)Pp(g,cols[Math.floor(r()*cols.length)],r()*16,r()*16);};
  switch(name){
   case'grass':case'jungle':case'swamp':spk(22,[p[1],p[2],p[3]]);for(let i=0;i<3;i++){const x=rint(r,1,14),y=rint(r,3,14);Pp(g,p[2],x,y);Pp(g,p[2],x,y-1);Pp(g,p[3],x+1,y);}
    if(name=='grass'&&v==3&&season!='winter'){const x=rint(r,3,12),y=rint(r,3,12);Pp(g,'#fff6c0',x,y);Pp(g,'#ffd54a',x+1,y);}
    if(name=='swamp'&&v<2){E(g,'#3d6a63',rint(r,4,11),rint(r,4,11),3,2);E(g,'#4e8a80',rint(r,4,11)-1,rint(r,4,11)-1,1.5,1);}
    if(name=='jungle'&&v==1){Pp(g,'#1a5a2a',5,5);Pp(g,'#1a5a2a',6,6);Pp(g,'#1a5a2a',10,11);}break;
   case'sand':case'desert':spk(16,[p[1],p[2],p[3]]);for(let i=0;i<2;i++){const y=rint(r,3,13),x=rint(r,0,7);R(g,p[3],x,y,6,1);R(g,p[2],x+1,y-1,4,1);}break;
   case'snow':spk(14,[p[1],p[2]]);spk(3,['#a8c8f0']);for(let i=0;i<2;i++){const y=rint(r,3,13),x=rint(r,0,8);R(g,p[1],x,y,5,1);}break;
   case'rock':spk(20,[p[1],p[2],p[3]]);if(v&1){Ln(g,p[3],rint(r,1,6),rint(r,1,6),rint(r,8,14),rint(r,8,14));}break;
   case'ruin':R(g,p[3],0,0,16,1);R(g,p[3],0,8,16,1);R(g,p[3],0,0,1,16);R(g,p[3],8,0,1,8);R(g,p[3],4,8,1,8);R(g,p[3],12,8,1,8);R(g,p[2],1,1,7,1);R(g,p[2],1,9,3,1);R(g,p[2],9,9,3,1);spk(10,[p[1],p[2]]);
    if(v&1){Pp(g,'#4a7a3a',2,2);Pp(g,'#4a7a3a',3,2);Pp(g,'#5a9a46',3,3);Pp(g,'#4a7a3a',11,12);Pp(g,'#5a9a46',12,12);}if(v==2)Ln(g,p[3],10,2,13,6);break;
   case'cave':spk(16,[p[1],p[2],p[3]]);if(v&1){E(g,p[3],rint(r,3,12),rint(r,3,12),1.5,1);}break;
   case'wall':R(g,p[2],0,0,16,2);R(g,p[1],0,2,16,14);for(let y=4;y<16;y+=4){R(g,p[3],0,y,16,1);for(let x=(y/4&1)*4;x<16;x+=8)R(g,p[3],x,y-4,1,4);}spk(8,[p[2],p[3]]);break;
   case'wood':for(let y=0;y<16;y+=4){R(g,p[3],0,y+3,16,1);R(g,p[2],0,y,16,1);}for(let x=(v&1)*8;x<16;x+=8)R(g,p[3],x,0,1,16);spk(8,[p[1],p[2]]);break;
   case'path':for(let i=0;i<6;i++){const x=rint(r,0,12),y=rint(r,0,12);E(g,p[2],x+2,y+2,2.5,2);E(g,p[3],x+3,y+3,2,1.5);}spk(8,[p[1]]);break;
   case'dirt':spk(24,[p[1],p[2],p[3]]);break;
   case'ice':spk(10,[p[1],p[2],p[3]]);Ln(g,p[2],rint(r,0,6),rint(r,0,15),rint(r,8,15),rint(r,0,15));break;
   case'deep':case'water':case'pond':{const ph=+v;for(let i=0;i<4;i++){const y=(i*4+ph*2)%16,x=(i*5+ph*3)%12;R(g,p[2],x,y,4,1);R(g,p[3],x+1,y+1,3,1);}
    if(name=='pond'&&v==1){E(g,'#3f9a4a',11,5,2.5,1.6);Pp(g,'#ffb0d0',11,4);}break;}
   default:spk(10,[p[1],p[2]]);
  }},false);});
// 해안 거품(마스크: 1=북 2=동 4=남 8=서)
SPR.reg('foam',(m,fr)=>{m=+m;fr=+fr;return mkS(16,16,g=>{const o=fr?1:0;const c='rgba(255,255,255,.85)',c2='rgba(255,255,255,.45)';
 if(m&1){R(g,c,0,o,16,1);R(g,c2,0,1+o,16,1);}if(m&4){R(g,c,0,15-o,16,1);R(g,c2,0,14-o,16,1);}if(m&8){R(g,c,o,0,1,16);R(g,c2,1+o,0,1,16);}if(m&2){R(g,c,15-o,0,1,16);R(g,c2,14-o,0,1,16);}},false);});
SPR.reg('shadow',()=>{const[c,g]=mk(16,8);g.fillStyle='rgba(0,0,0,.3)';E(g,'rgba(0,0,0,.3)',8,4,7,3);return c;});

/* ===== 환경 오브젝트 ===== */
const LEAF={spring:['#3f9a44','#58b94f','#7ad765','#c8f0a8'],summer:['#2f8a3a','#46a845','#68c557','#a8e088'],autumn:['#a8481f','#d0742a','#e8a23a','#f6d070'],winter:['#5a7a5a','#7a9a7a','#a8c4ae','#ffffff']};
function blob(g,cx,cy,rx,ry,p,r){E(g,p[0],cx,cy+1,rx,ry);E(g,p[1],cx-1,cy,rx-1,ry-1);E(g,p[2],cx-rx*.25,cy-ry*.3,rx*.6,ry*.55);
 for(let i=0;i<rx;i++)Pp(g,p[3],cx-rx*.7+r()*rx*1.2,cy-ry*.8+r()*ry*.9);}
function trunk(g,x,y,w,h,col='#6b4a2c'){R(g,col,x,y,w,h);R(g,sh(col,1.3),x,y,1,h);R(g,sh(col,.7),x+w-1,y,1,h);for(let i=2;i<h;i+=4)Pp(g,sh(col,.7),x+1,y+i);}
SPR.reg('tree',(v,season)=>{v=+v;const r=mulberry(v*31+7),p=LEAF[season];
 return mkS(32,40,g=>{trunk(g,14,22,5,17);R(g,'#5a3c22',12,37,9,2);Pp(g,'#5a3c22',11,38);Pp(g,'#5a3c22',21,38);
  if(season=='winter'){blob(g,16,14,12,10,['#6a8a6a','#8aa88e','#b8d0bc','#fff'],r);E(g,'#fff',14,6,7,3);E(g,'#eaf4ff',20,10,4,2);return;}
  const o=v==1?2:0;blob(g,16,13,12,10,p,r);blob(g,9,17,7,6,p,r);blob(g,23,17,7,6,p,r);blob(g,16,19+o,9,5,p,r);blob(g,14,8,7,5,p,r);
  if(season=='spring')for(let i=0;i<14;i++)Pp(g,i%3?'#ffc0d8':'#fff',6+r()*20,5+r()*16);
  if(season=='autumn')for(let i=0;i<6;i++)Pp(g,'#8a3010',6+r()*20,6+r()*16);});});
SPR.reg('bigtree',(season)=>{const r=mulberry(99),p=LEAF[season=='winter'?'winter':season];
 return mkS(64,80,g=>{trunk(g,24,34,16,44,'#5e4128');R(g,'#4a321c',20,74,24,5);R(g,'#4a321c',16,77,8,2);R(g,'#4a321c',40,77,8,2);E(g,'#2a1a10',32,62,3,5);Ln(g,'#4a8a40',26,40,26,60);Ln(g,'#4a8a40',38,44,38,66);
  for(let i=0;i<6;i++)Pp(g,'#6aaa4a',25+r()*14,36+r()*36);
  blob(g,32,22,28,20,p,r);blob(g,16,30,15,12,p,r);blob(g,48,30,15,12,p,r);blob(g,32,34,20,10,p,r);blob(g,28,12,16,10,p,r);blob(g,44,18,12,9,p,r);
  if(season=='winter'){E(g,'#fff',28,8,14,5);E(g,'#eaf4ff',46,14,8,3);}if(season=='spring')for(let i=0;i<30;i++)Pp(g,i%3?'#ffc0d8':'#fff',6+r()*52,6+r()*36);
  for(let i=0;i<5;i++)Pp(g,'#ffe070',10+r()*44,10+r()*30);});});
SPR.reg('palm',(v)=>{const r=mulberry(+v*13+3);return mkS(32,44,g=>{for(let i=0;i<20;i++){const x=15+Math.sin(i*.15)*3+i*.1,y=42-i*1.55;R(g,i%3?'#9a7448':'#7a5a34',x,y,4,2);}
 const cx=18,cy=14,fr=['#2f9a48','#46b85a','#6ad278'];for(let k=0;k<7;k++){const a=k/7*6.28,len=11+r()*3;let px=cx,py=cy;for(let t=0;t<len;t++){px=cx+Math.cos(a)*t;py=cy+Math.sin(a)*t*.55+t*t*.018;R(g,fr[t%3==0?0:t%3],px,py,2,2);}}
 E(g,'#7a5a30',17,16,2,2);E(g,'#8a6a38',20,17,2,2);});});
SPR.reg('jungletree',(v)=>{const r=mulberry(+v*5+1),p=['#1f6a32','#2a8a40','#3fa856','#8ee08a'];return mkS(40,56,g=>{trunk(g,17,30,7,24,'#5a4630');R(g,'#4a3822',14,51,13,3);
 blob(g,20,18,18,15,p,r);blob(g,10,26,10,8,p,r);blob(g,31,25,10,8,p,r);blob(g,18,10,10,7,p,r);for(let i=0;i<3;i++){Ln(g,'#3f9a4a',6+i*13,28,6+i*13,38+i*2);Pp(g,'#ff6a3a',6+i*13,40+i*2);}
 for(let i=0;i<4;i++)Pp(g,'#ff9a3a',8+r()*24,10+r()*18);});});
SPR.reg('pine',(snow)=>{snow=+snow;const p=snow?['#3a6a58','#5a8a76','#d8ecf4','#fff']:['#1f5a36','#2a7a46','#3f9a5a','#6ac084'];return mkS(24,40,g=>{trunk(g,10,30,4,9,'#5a3c22');
 for(let i=0;i<4;i++){const y=4+i*7,w=4+i*3;Tri(g,p[0],12,y-4,12-w-1,y+8,12+w+1,y+8);Tri(g,p[1],12,y-3,12-w,y+6,12+w-2,y+6);Tri(g,p[2],11,y-3,12-w+1,y+3,12,y+4);if(snow){R(g,p[3],12-w+1,y+4,w,1);Pp(g,p[3],11,y-2);R(g,p[2],12-w,y+7,3,1);}}});});
SPR.reg('deadtree',(v)=>{const r=mulberry(+v+4);return mkS(32,40,g=>{trunk(g,14,18,5,21,'#4a3a2e');Ln(g,'#4a3a2e',16,20,7,9,2);Ln(g,'#4a3a2e',17,17,26,7,2);Ln(g,'#4a3a2e',8,10,4,5);Ln(g,'#4a3a2e',24,9,28,12);Ln(g,'#4a3a2e',16,26,24,20);Ln(g,'#4a3a2e',15,28,9,24);
 for(let i=0;i<8;i++)Pp(g,'#5f7a4a',4+r()*24,8+r()*20);R(g,'#2a2a22',12,37,9,2);});});
SPR.reg('bush',(season)=>{const r=mulberry(5),p=LEAF[season];return mkS(16,16,g=>{blob(g,8,9,7,5,p,r);blob(g,5,10,4,3,p,r);blob(g,11,10,4,3,p,r);if(season=='winter')E(g,'#fff',8,5,5,1.5);});});
SPR.reg('berrybush',(season,full)=>{const r=mulberry(8),p=LEAF[season=='winter'?'winter':'summer'];return mkS(16,16,g=>{blob(g,8,9,7,5,p,r);blob(g,5,10,4,3,p,r);blob(g,11,10,4,3,p,r);if(+full)for(const[x,y]of[[5,7],[9,6],[11,10],[7,10],[4,11]]){Pp(g,'#e03a5a',x,y);Pp(g,'#ff8aa0',x,y-1);}});});
SPR.reg('grass',(season,v)=>{const r=mulberry(+v*3+1),p=GRASSPAL[season];return mkS(16,16,g=>{for(let i=0;i<6;i++){const x=3+i*2+r()*1.5,h=4+r()*4;Ln(g,i%2?p[2]:p[1],x,14,x+(r()-.5)*3,14-h);}if(season=='winter')Pp(g,'#fff',6,9);},false);});
const FLCOL=['#e8486a','#ffd23a','#4a8ae8','#b05ae0','#ffffff','#ff9ac0','#ff8a2a'];
SPR.reg('flower',(v,season)=>{const col=FLCOL[+v%FLCOL.length];return mkS(16,16,g=>{const sp=season=='winter';for(let i=0;i<3;i++){const x=4+i*4,y=9+(i%2)*2;Ln(g,sp?'#8a7a52':'#3f9a4a',x,13,x,y);if(sp){Pp(g,'#a8987a',x,y-1);continue;}Pp(g,sh(col,.8),x-1,y);Pp(g,sh(col,.8),x+1,y);Pp(g,sh(col,.8),x,y-1);Pp(g,col,x,y);Pp(g,'#ffe070',x,y);Pp(g,col,x-1,y-1);Pp(g,col,x+1,y-1);}});});
SPR.reg('rock',(big)=>{big=+big;const r=mulberry(11+big);return mkS(big?32:16,big?28:16,g=>{const w=big?32:16,h=big?28:16;E(g,'#6a6d76',w/2,h*.62,w*.42,h*.36);E(g,'#8a8d96',w/2-1,h*.55,w*.38,h*.3);E(g,'#a8abb4',w/2-2,h*.4,w*.22,h*.16);
 for(let i=0;i<(big?12:4);i++)Pp(g,'#5a5d66',w*.2+r()*w*.6,h*.4+r()*h*.4);Ln(g,'#5a5d66',w*.5,h*.35,w*.58,h*.6);if(big){E(g,'#4a8a40',8,20,3,1.5);}});});
SPR.reg('ore',(kind)=>{const cols={iron:['#d09a70','#a86a48'],coal:['#2a2a32','#14141a'],gold:['#ffd84a','#c89a20'],crystal:['#7ae0ff','#3aa8e8'],void:['#c060ff','#6a20c0'],copper:['#e8905a','#b05a30'],meteor:['#ff8a4a','#8a2a10'],stone:['#a8abb4','#6a6d76']};const c=cols[kind]||cols.stone,r=mulberry(strSeed(kind));
 return mkS(20,20,g=>{E(g,'#5e616a',10,13,9,6.5);E(g,'#7e818a',9,12,8,5.5);E(g,'#9a9da6',8,10,5,3);
  if(kind=='crystal'||kind=='void'){const h=[10,14,9],xs=[6,10,14];xs.forEach((x,i)=>{Tri(g,c[0],x,13-h[i]*.9,x-3,15,x+3,15);Tri(g,c[1],x,13-h[i]*.9,x,15,x+3,15);Pp(g,'#fff',x-1,12-h[i]*.7);});if(kind=='void'){Pp(g,'#fff',10,4);Pp(g,'#e0a0ff',4,8);}}
  else for(let i=0;i<9;i++){const x=4+r()*12,y=7+r()*9;R(g,c[0],x,y,2,2);Pp(g,c[1],x+1,y+1);}});});
SPR.reg('mushroom',(v,glow)=>{const cols=[['#d84a4a','#fff'],['#e8c070','#fff6d0'],['#9a6ac8','#e0c0ff'],['#6ab8d8','#d0f0ff']],c=glow=='1'?['#3ae8d0','#c0fff0']:cols[+v%4];return mkS(16,16,g=>{
 for(const[x,y,s]of[[5,10,1],[10,9,1.2],[8,12,.8]]){R(g,'#efe6d0',x,y,2,4);E(g,c[0],x+1,y,3*s+1,2*s+1);Pp(g,c[1],x,y-1);Pp(g,c[1],x+2,y);}},);});
SPR.reg('herb',(season)=>mkS(16,16,g=>{const w=season=='winter';for(let i=0;i<5;i++){Ln(g,w?'#8a8a62':'#3f9a4a',8,14,3+i*2,5+(i%2)*2);Ln(g,w?'#a8a47a':'#6ac060',8,14,3+i*2,8+(i%2)*2);}if(!w){Pp(g,'#ffe070',5,4);Pp(g,'#ffe070',11,4);}},false));
SPR.reg('cactus',(v)=>mkS(16,24,g=>{R(g,'#3a8a4a',5,4,6,19);R(g,'#4aa85a',6,4,2,19);R(g,'#3a8a4a',1,10,4,3);R(g,'#3a8a4a',1,6,3,6);R(g,'#3a8a4a',11,12,4,3);R(g,'#3a8a4a',12,8,3,7);for(let i=0;i<7;i++)Pp(g,'#e8f0c0',5+(i%2)*5,6+i*2);if(+v)Pp(g,'#ff5a8a',8,3);}));
SPR.reg('reed',()=>mkS(16,24,g=>{for(let i=0;i<5;i++){const x=3+i*2.4;Ln(g,'#6a8a3a',x,22,x+(i-2)*.6,6+i%2*3);R(g,'#7a4a2a',x+(i-2)*.6-.5,4+i%2*3,2,4);}}));
SPR.reg('shell',(v)=>mkS(16,16,g=>{const c=['#ffd0d8','#fff0c8','#d0e8ff'][+v%3];E(g,c,8,10,4,3);E(g,sh(c,.85),8,11,3,2);for(let i=0;i<3;i++)Ln(g,sh(c,.7),8,13,5+i*3,8);}));
SPR.reg('pebble',v=>mkS(16,16,g=>{v=(+v||0)%3;const P=[[[4,9,4,3],[9,11,3,2],[7,6,2,2]],[[5,10,5,3],[10,8,3,3]],[[3,11,3,2],[7,9,4,4],[11,11,2,2]]][v];for(const[x,y,w,h]of P){R(g,'#4a4c54',x,y+h-1,w,1);R(g,'#8a8d96',x,y,w,h-1);R(g,'#b8bbc4',x,y,w-1,1);R(g,'#2a2c30',x,y+h,w,1);}}));
SPR.reg('driftwood',()=>mkS(16,16,g=>{Ln(g,'#8a6a44',2,12,13,9,2);Ln(g,'#a8885a',3,11,12,8);Ln(g,'#6a4a2c',7,10,10,5);R(g,'#c8a878',12,8,2,2);}));
SPR.reg('stump',(season)=>mkS(16,16,g=>{E(g,'#6b4a2c',8,11,6,3.5);E(g,'#c8a070',8,9.5,5,2.6);E(g,'#a8804e',8,9.5,3,1.5);E(g,'#c8a070',8,9.5,1,.6);}));
SPR.reg('pillar',(broken)=>{broken=+broken;return mkS(16,32,g=>{const h=broken?14:26;R(g,'#8b877b',3,31-h,10,h);R(g,'#a8a398',3,31-h,3,h);R(g,'#6a665c',11,31-h,2,h);R(g,'#7a766a',1,28,14,3);R(g,'#a8a398',2,27,12,1);
 if(!broken){R(g,'#a8a398',1,3,14,4);R(g,'#7a766a',1,7,14,1);for(let i=0;i<3;i++)R(g,'#6a665c',5+i*3,11+i*4,2,2);}else{R(g,'#8b877b',3,31-h-2,5,2);for(let i=0;i<4;i++)Pp(g,'#5a8a46',3+i*3,31-h);}
 R(g,'#4a7a3a',3,24,2,3);R(g,'#4a7a3a',4,27,1,3);});});
SPR.reg('statue',()=>mkS(16,32,g=>{R(g,'#7a766a',2,26,12,5);R(g,'#8b877b',3,23,10,4);R(g,'#8b877b',5,10,6,14);E(g,'#9d988b',8,7,3.5,3.5);R(g,'#8b877b',3,12,3,8);R(g,'#8b877b',10,12,3,8);Pp(g,'#3ae8d0',7,7);Pp(g,'#3ae8d0',9,7);R(g,'#4a7a3a',4,24,3,2);R(g,'#4a7a3a',9,6,2,1);R(g,'#a8a398',5,10,2,12);}));
SPR.reg('arch',()=>mkS(48,48,g=>{R(g,'#8b877b',2,14,10,32);R(g,'#8b877b',36,14,10,32);R(g,'#a8a398',2,14,3,32);R(g,'#a8a398',36,14,3,32);E(g,'#8b877b',24,16,22,13);E(g,'#2a2630',24,20,12,12);R(g,'#2a2630',12,20,24,26);R(g,'#8b877b',10,3,28,6);for(let i=0;i<6;i++){R(g,i%2?'#a8a398':'#8b877b',4+i*7,3+(i%3),6,5);}
 R(g,'#6a665c',0,43,14,4);R(g,'#6a665c',34,43,14,4);Pp(g,'#3ae8d0',24,6);R(g,'#4a7a3a',3,20,2,6);R(g,'#4a7a3a',40,16,2,8);for(let i=0;i<5;i++)Pp(g,'#3ae8d0',15+i*4,14);}));
SPR.reg('cave',()=>mkS(32,32,g=>{E(g,'#6a6d76',16,18,15,13);E(g,'#8a8d96',15,15,13,10);E(g,'#a8abb4',12,9,8,4);E(g,'#15101c',16,22,8,8);R(g,'#15101c',8,22,16,8);R(g,'#2a2236',9,20,14,2);R(g,'#8a8d96',6,12,3,6);R(g,'#8a8d96',23,12,3,6);R(g,'#4a8a40',5,22,3,2);R(g,'#4a8a40',24,8,3,2);Pp(g,'#ffd070',16,24);}));
SPR.reg('stairs',(down)=>mkS(24,24,g=>{down=+down;R(g,'#2a2230',1,1,22,22);for(let i=0;i<5;i++){R(g,down?sh('#7a7082',.9-i*.12):sh('#7a7082',.55+i*.14),3,3+i*4,18,3);R(g,'#1a1420',3,6+i*4,18,1);}if(!down){R(g,'#ffe9a0',10,0,4,2);}}));
SPR.reg('crate',()=>mkS(16,16,g=>{R(g,'#a8743c',2,4,12,10);R(g,'#c8945a',2,4,12,2);R(g,'#6a4424',2,13,12,1);R(g,'#6a4424',2,8,12,1);Ln(g,'#6a4424',3,5,13,13);Ln(g,'#6a4424',13,5,3,13);R(g,'#4a8ad8',5,2,6,2);}));
SPR.reg('chestruin',(open)=>mkS(16,16,g=>{open=+open;R(g,'#6a665c',2,7,12,7);R(g,'#8b877b',2,7,12,2);R(g,open?'#2a2630':'#7a766a',3,open?4:5,10,3);if(!open){R(g,'#3ae8d0',7,8,2,2);R(g,'#a8a398',2,5,12,1);}else{R(g,'#3ae8d0',6,3,4,1);Pp(g,'#fff',8,2);}R(g,'#4a7a3a',2,12,2,2);}));
SPR.reg('fossil',()=>mkS(16,16,g=>{E(g,'#b8a478',8,10,7,4.5);E(g,'#d0bc8c',7,9,5,3);R(g,'#7a6a4a',4,9,1,1);for(let i=0;i<4;i++)Ln(g,'#efe6c8',4+i*2,8,4+i*2,12);Ln(g,'#efe6c8',3,10,13,10);Pp(g,'#fff',12,6);Pp(g,'#fff',3,7);}));
SPR.reg('meteor',()=>mkS(24,20,g=>{E(g,'#3a2a22',12,13,11,6);E(g,'#2a1c18',12,13,8,4);E(g,'#ff9a3a',11,11,4,3);E(g,'#ffd070',10,10,2,1.5);Pp(g,'#fff',10,9);for(let i=0;i<5;i++)Pp(g,'#ff6a1a',3+i*4,15+(i%2));}));
SPR.reg('withered',()=>mkS(24,24,g=>{E(g,'#5a4a3a',12,16,10,6);E(g,'#6a5a48',12,15,8,4.5);Ln(g,'#3a2e24',12,16,8,6,2);Ln(g,'#3a2e24',13,15,18,8,2);Ln(g,'#3a2e24',8,6,5,3);Ln(g,'#3a2e24',18,8,20,4);Ln(g,'#7a6a58',5,14,9,12);Pp(g,'#a89878',6,14);Pp(g,'#a89878',17,15);}));
SPR.reg('ancienttree',()=>{const r=mulberry(77);return mkS(64,80,g=>{trunk(g,24,34,16,44,'#6a5a46');R(g,'#4a3a2c',20,74,24,5);const p=['#1a8a8a','#28b4a8','#5ae0c8','#d0fff0'];blob(g,32,22,28,20,p,r);blob(g,16,30,15,12,p,r);blob(g,48,30,15,12,p,r);blob(g,28,12,16,10,p,r);
 for(let i=0;i<40;i++)Pp(g,i%2?'#fff':'#ffe070',4+r()*56,4+r()*50);for(let i=0;i<4;i++){Ln(g,'#3ae8d0',28+i*3,40,28+i*3,66);}});});
SPR.reg('wreck',()=>mkS(48,32,g=>{R(g,'#6a4a2c',2,14,44,12);R(g,'#8a6a44',2,14,44,3);for(let i=0;i<7;i++)R(g,'#4a321c',4+i*6,17,1,9);Ln(g,'#5a3c22',10,14,4,2,2);Ln(g,'#5a3c22',30,14,36,0,2);R(g,'#e8e0d0',34,4,10,8);R(g,'#c8c0b0',34,4,10,2);R(g,'#a8743c',18,10,10,8);R(g,'#c8945a',18,10,10,2);R(g,'#2a1c10',0,26,48,2);}));
SPR.reg('temple',()=>mkS(112,96,g=>{const S='#8b877b',L='#a8a398',D='#6a665c';R(g,D,4,70,104,22);R(g,S,8,66,96,6);R(g,L,8,66,96,2);R(g,S,14,40,84,30);R(g,L,14,40,84,3);for(let i=0;i<6;i++){R(g,D,18+i*14,44,2,26);R(g,L,20+i*14,44,1,26);}
 R(g,S,24,22,64,20);R(g,L,24,22,64,3);Tri(g,S,56,2,18,24,94,24);Tri(g,L,56,4,22,24,56,24);R(g,'#2a2630',46,46,20,24);R(g,'#2a2630',42,52,28,18);E(g,'#2a2630',56,52,10,8);R(g,'#3ae8d0',54,56,4,10);R(g,'#8ff8e8',55,57,2,8);
 for(let i=0;i<5;i++){R(g,'#3ae8d0',28+i*12,28,4,4);}Pp(g,'#fff',56,8);for(let i=0;i<8;i++)R(g,'#4a7a3a',10+i*12,64+(i%3),3,3);R(g,'#3ae8d0',8,66,96,1);R(g,D,0,90,112,4);}));
SPR.reg('icecryst',()=>mkS(16,20,g=>{Tri(g,'#9ad8f0',8,1,3,17,13,17);Tri(g,'#c8f0ff',8,3,4,16,8,16);Tri(g,'#7ac0e0',5,7,1,17,8,17);Pp(g,'#fff',7,6);}));
SPR.reg('missingobj',()=>SPR.get('missing'));
