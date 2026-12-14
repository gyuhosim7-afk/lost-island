'use strict';
/* ===== 주인공 (HD 2배 해상도: 프레임당 48×56 픽셀) =====
   부스스한 흑갈색 머리 + 바보털, 청록 후드 재킷(팔꿈치까지 걷음), 크림 티셔츠, 나침반 펜던트,
   침낭·수통 달린 큰 배낭, 손가락 없는 장갑, 올리브 카고 바지(허벅지 주머니·스트랩), 끈 달린 부츠 */
const HC={SK:'#f3cfae',SKS:'#dca684',SKD:'#b47a60',BL:'#f0aea0',
 HA:'#2c2220',HAM:'#3d2f2a',HAH:'#5c4840',HAD:'#181110',
 EY:'#24242c',EYM:'#5e6070',EYW:'#ffffff',
 JK:'#2f6276',JKH:'#4b879b',JKS:'#204656',JKD:'#15323e',TR:'#8fcfd2',MET:'#b9bec6',
 SH:'#ebdfc6',SHS:'#cbbb9e',PE:'#e2b444',PES:'#9a7020',PEC:'#3e7090',CO:'#3a2a20',
 BE:'#5c3c24',BU:'#c2c6ce',PO:'#6e4e30',POS:'#4c3420',
 PA:'#595c3d',PAH:'#73764f',PAS:'#42442d',PAD:'#2f311f',
 BO:'#6c4529',BOH:'#8e5e3a',BOS:'#4a2e1a',SO:'#2c1c12',LA:'#cdb080',
 GL:'#3c2a20',GLH:'#5c4232',
 PK:'#6a4b2d',PKH:'#88623b',PKS:'#4d3520',PKD:'#36241a',RO:'#aa9c86',ROH:'#cbbfa8',ROS:'#7f7462',CA:'#a9adb5',CAH:'#e2e5ea',CAS:'#6c7078'};
function heroPose(dir,an,f){let by=0,cr=0,sa=0,sb=0,A,B,T;const sw=[2,0,-2,0][f&3],side=dir&1;
 if(an=='idle')by=f?1:0;else if(an=='walk'){by=[0,-1,0,-1][f&3];sa=sw;sb=-sw;}else if(an=='run'){by=[0,-2,0,-2][f&3];sa=sw*1.5;sb=-sw*1.5;}
 else if(an=='gather')cr=3;else if(an=='hit')by=-1;
 const sy=14+by+cr;
 if(side){A=[12,sy+6];B=[12,sy+6];
  if(an=='walk'){A=[12-sw*1.5,sy+5];B=[12+sw*1.5,sy+5];}else if(an=='run'){A=[12-sw*2,sy+3];B=[12+sw*2,sy+3];}
  else if(an=='gather'){A=[7,sy+7-(f&1)];B=[9,sy+8];}else if(an=='attack'){A=[[14,10],[12,8],[5,17],[7,19]][f];B=[13,19];}
  else if(an=='tool'){A=[[14,8],[13,6],[6,18],[8,20]][f];B=[[13,9],[12,7],[7,19],[9,21]][f];}else if(an=='hit'){A=[15,14];B=[14,13];}
  const ang={attack:[-50,-15,95,60],tool:[-45,-10,100,70]}[an];T=[A[0],A[1],ang?ang[f]:25];
 }else{A=[6,sy+6];B=[17,sy+6];
  if(an=='walk'){A=[6,sy+6+sw*.5];B=[17,sy+6-sw*.5];}else if(an=='run'){A=[7,sy+4+sw*.7];B=[16,sy+4-sw*.7];}
  else if(an=='gather'){A=[[10,23],[9,24],[10,23],[9,24]][f];B=[[13,24],[14,23],[13,24],[14,23]][f];}
  else if(an=='attack'){B=[[19,12],[20,10],[15,22],[18,20]][f];A=[6,sy+6];}
  else if(an=='tool'){A=[[9,9],[9,7],[10,20],[10,22]][f];B=[[14,9],[14,7],[13,20],[13,22]][f];}else if(an=='hit'){A=[4,13];B=[19,13];}
  const ang={attack:[0,-10,170,150],tool:[0,0,175,160]}[an];T=an=='tool'?[11.5,(A[1]+B[1])/2,ang[f]]:[B[0],B[1],ang?ang[f]:20];}
 return{by,cr,sa,sb,A,B,T,sy,behind:dir==2&&(an=='attack'||an=='tool')&&f>=2};}
/* 48×56 캔버스에 한 프레임 */
function drawHero(g,dir,an,f){const C=HC,mir=dir==3,back=dir==2,side=dir&1,W=48;
 const r=(c,x,y,w,h)=>R(g,c,mir?W-x-w:x,y,w,h),p=(c,x,y)=>Pp(g,c,mir?W-1-x:x,y),mx=x=>mir?W-x:x;
 const ln=(c,x0,y0,x1,y1,t)=>Ln(g,c,mx(x0)-(mir?t:0),y0,mx(x1)-(mir?t:0),y1,t);
 if(an=='sleep'){const d=f?2:0;
  // 침낭 속에서 잠든 모습
  E(g,C.RO,28,44+d/2,16,6-d/4);R(g,C.ROH,14,39+d,28,2);R(g,C.ROS,14,48,28,2);for(let x=18;x<40;x+=6)R(g,C.ROS,x,40+d,1,8-d);E(g,C.RO,43,44,3,5);E(g,C.ROS,43,44,1.5,3);
  E(g,C.SK,10,45+d/2,7,6);R(g,C.HA,3,35+d,14,7);R(g,C.HA,2,38+d,4,10);R(g,C.HAM,6,36+d,8,2);R(g,C.HAH,8,36+d,4,1);Pp(g,C.HA,10,34+d);Pp(g,C.HA,11,33+d);
  R(g,C.HA,6,42+d,9,2);R(g,C.EY,7,45+d,3,1);R(g,C.EY,12,45+d,3,1);Pp(g,C.BL,8,47+d);Pp(g,C.BL,14,47+d);R(g,C.SKD,10,49+d,2,1);
  R(g,C.SH,0,47,6,4);R(g,C.SHS,0,50,6,1);return;}
 const P=heroPose(dir,an,f),Y=(P.by+P.cr)*2,yb=42+P.cr*2,ty=26+Y,y0=5+Y,sy=P.sy*2;
 // 팔: 어깨 → 손. 위는 재킷 소매(걷어올림), 아래는 맨팔, 끝은 장갑
 const arm=(s,e,far)=>{if(mir){s=[24-s[0],s[1]];e=[24-e[0],e[1]];}const x0=s[0]*2,y0_=s[1]*2+1,x1=e[0]*2,y1=e[1]*2,ex=x0+(x1-x0)*.45,ey=y0_+(y1-y0_)*.45;
  Ln(g,far?C.JKS:C.JK,x0-2,y0_-1,ex-2,ey-1,4);Ln(g,far?C.JKD:C.TR,ex-2,ey+2,ex+1,ey+2,1);Ln(g,far?C.SKS:C.SK,ex-1,ey+2,x1-1,y1-1,3);
  R(g,C.GL,x1-2,y1-1,4,4);R(g,far?C.GL:C.GLH,x1-2,y1-1,4,1);Pp(g,C.SK,x1-2+(e[0]>12?0:4),y1+2);};
 const armF=(sx_,e,far)=>arm([sx_,P.sy],e,far);
 // ---- 다리 ----
 const boot=(x,y,toeL)=>{R(g,C.BO,x,y,9,6);R(g,C.BOH,x+1,y,6,1);R(g,C.BOS,x,y+3,9,1);R(g,C.SO,x,y+5,9,1);if(toeL)R(g,C.BO,x-2,y+2,2,3),R(g,C.SO,x-2,y+5,2,1);Pp(g,C.LA,x+3,y+1);Pp(g,C.LA,x+5,y+1);Pp(g,C.LA,x+4,y+2);};
 if(side){
  const leg=(off,far)=>{const hx=24,fx=24+off*2,pc=far?C.PAS:C.PA;Ln(g,pc,mx(hx)-3,yb,mx(fx)-3,48,7);Ln(g,far?C.PAD:C.PAH,mx(hx)-(mir?-3:3),yb,mx(fx)-(mir?-3:3),47,1);
   R(g,far?C.PAD:C.PAS,(mir?W-fx-5:fx-4),47,9,2);const bx=mir?W-(fx+5):fx-4;R(g,far?C.BOS:C.BO,bx,49,9,6);R(g,far?C.BOS:C.BOH,bx+1,49,6,1);R(g,C.SO,mir?bx+2:bx-2,54,9,1);R(g,far?C.BOS:C.BO,mir?bx+7:bx-2,51,2,3);if(!far){Pp(g,C.LA,bx+3,50);Pp(g,C.LA,bx+5,50);}};
  leg(P.sb,true);leg(P.sa,false);
  // 허벅지 주머니
  r(C.PAS,22,yb+3,6,5);r(C.PA,22,yb+3,6,1);r(C.BE,21,yb+7,8,1);
 }else{
  const l1=P.sa>.5?2:0,l2=P.sb>.5?2:0;
  const legF=(x,lift,pk)=>{R(g,C.PA,x,yb,8,48-lift-yb);R(g,C.PAH,x+1,yb,1,46-lift-yb);R(g,C.PAS,x+6,yb,2,48-lift-yb);R(g,C.PAS,x-1,45-lift,10,3);R(g,C.PAD,x-1,47-lift,10,1);
   if(pk){R(g,C.PAS,x-1,yb+3,6,6);R(g,C.PAH,x-1,yb+3,6,1);Pp(g,C.PAD,x+1,yb+5);}else{R(g,C.BE,x,yb+5,8,2);R(g,C.BU,x+5,yb+5,2,2);}
   boot(x-1,48-lift,false);};
  if(!back){legF(15,l1,true);legF(25,l2,false);}else{legF(15,l1,false);legF(25,l2,true);}
 }
 // ---- 몸통 ----
 if(side){
  armF(12,P.B,true);
  // 배낭(뒤쪽) + 침낭 + 수통
  r(C.PK,28,ty-2,9,17);r(C.PKH,28,ty-2,9,2);r(C.PKS,34,ty,3,15);r(C.PKD,28,ty+13,9,2);r(C.BU,30,ty+3,2,2);
  E(g,C.RO,mx(33)-(mir?1:0),ty-4,5,4);E(g,C.ROH,mx(32)-(mir?1:0),ty-5,2.5,1.6);p(C.ROS,33,ty-4);p(C.ROS,34,ty-3);p(C.ROS,32,ty-3);
  r(C.CA,36,ty+5,3,7);r(C.CAH,36,ty+5,1,6);r(C.CAS,36,ty+11,3,1);r(C.CAS,37,ty+4,1,1);
  // 몸
  r(C.SH,18,ty,5,15);r(C.SHS,18,ty+10,5,4);
  r(C.JK,21,ty-1,9,15);r(C.JKH,21,ty-1,2,9);r(C.JKS,26,ty+8,4,6);r(C.TR,21,ty,1,14);r(C.JKD,28,ty-1,2,14);
  r(C.JK,24,ty-3,8,4);r(C.JKS,25,ty-2,6,2); // 후드
  r(C.PK,26,ty+1,2,10); // 어깨끈
  p(C.CO,19,ty+1);p(C.CO,18,ty+3);p(C.CO,18,ty+5);r(C.PE,17,ty+7,3,3);p(C.PEC,18,ty+8);p(C.PES,19,ty+9);
  r(C.BE,18,ty+14,12,2);r(C.BU,19,ty+14,2,2);r(C.PO,27,ty+13,4,5);r(C.POS,27,ty+17,4,1);
  armF(12,P.A,false);
 }else if(back){
  armF(8,P.A,true);armF(15.5,P.B,true);
  // 재킷 뒤판 (배낭이 거의 가림)
  R(g,C.JK,15,ty-1,18,15);R(g,C.JKS,15,ty+10,18,4);R(g,C.BE,15,ty+14,18,2);R(g,C.PO,12,ty+12,4,5);R(g,C.PO,32,ty+12,4,5);
 }else{
  // 배낭 가장자리(뒤) + 침낭 윗부분
  R(g,C.PK,13,ty+1,3,12);R(g,C.PKS,13,ty+9,3,4);R(g,C.PK,32,ty+1,3,12);R(g,C.PKS,32,ty+9,3,4);R(g,C.CA,34,ty+4,3,6);R(g,C.CAH,34,ty+4,1,5);
    // 셔츠 + 열린 재킷
  R(g,C.SH,19,ty,10,15);R(g,C.SHS,19,ty+11,10,3);R(g,C.SHS,22,ty,4,1);R(g,C.SK,22,ty,4,2);R(g,C.SKS,22,ty+1,4,1);
  R(g,C.JK,15,ty-1,6,15);R(g,C.JK,27,ty-1,6,15);R(g,C.JKH,15,ty-1,2,10);R(g,C.JKS,15,ty+10,6,4);R(g,C.JKS,27,ty+8,6,6);R(g,C.JKD,31,ty,2,14);
  R(g,C.TR,20,ty,1,14);R(g,C.TR,27,ty,1,14);
  R(g,C.JK,15,ty-3,18,3);R(g,C.JKS,17,ty-2,14,1);R(g,C.JKH,16,ty-3,4,1); // 후드 깃
  R(g,C.MET,17,ty+2,2,2);R(g,C.MET,29,ty+2,2,2); // 버클
  R(g,C.PK,17,ty+1,2,8);R(g,C.PK,29,ty+1,2,8); // 어깨끈
  // 나침반 펜던트
  Ln(g,C.CO,21,ty+1,23,ty+6,1);Ln(g,C.CO,26,ty+1,24,ty+6,1);R(g,C.PE,22,ty+7,4,4);R(g,C.PES,22,ty+10,4,1);R(g,C.PEC,23,ty+8,2,2);Pp(g,'#ffffff',23,ty+8);
  R(g,C.BE,15,ty+14,18,2);R(g,C.BU,22,ty+14,4,2);Pp(g,C.BE,23,ty+15);
  R(g,C.PO,12,ty+12,5,6);R(g,C.POS,12,ty+17,5,1);R(g,C.PO,31,ty+12,5,6);R(g,C.POS,31,ty+17,5,1);
  armF(8,P.A,false);armF(15.5,P.B,false);
 }
 // ---- 머리 ----
 const tri=(c,x0,y0_,x1,y1,x2,y2)=>Tri(g,c,mir?47-x0:x0,y0_,mir?47-x1:x1,y1,mir?47-x2:x2,y2),el=(c,x,y,rx,ry)=>E(g,c,mir?48-x:x,y,rx,ry);
 const ahoge=()=>{p(C.HA,24,y0-1);p(C.HA,24,y0-2);p(C.HA,25,y0-3);p(C.HA,26,y0-4);p(C.HA,27,y0-4);p(C.HA,28,y0-3);p(C.HAH,25,y0-2);};
 if(side){ // 왼쪽 보기 기준 (앞 = 작은 x)
  el(C.HA,27,y0+8,10,8.5);tri(C.HA,34,y0+6,39,y0+9,34,y0+12);tri(C.HA,33,y0+11,37,y0+17,30,y0+15);tri(C.HA,28,y0+13,31,y0+19,25,y0+16);tri(C.HA,19,y0,16,y0-2,23,y0+1);tri(C.HA,30,y0,34,y0-1,32,y0+3);
  el(C.HAM,27,y0+5,7,4);el(C.HAH,25,y0+3,4,1.3);p(C.HAH,32,y0+5);p(C.HAH,33,y0+6);
  el(C.SK,19,y0+13,6.5,6.5);r(C.SK,14,y0+10,8,6);p(C.SK,12,y0+13);p(C.SK,12,y0+14);p(C.SKS,13,y0+15);r(C.SKS,22,y0+15,3,4);
  // 앞머리: 이마로 흘러내리는 가닥
  tri(C.HA,13,y0+6,22,y0+5,14,y0+11);tri(C.HA,17,y0+6,22,y0+6,19,y0+12);tri(C.HA,21,y0+6,26,y0+6,24,y0+14);tri(C.HA,24,y0+8,28,y0+8,26,y0+18);
  p(C.HAH,16,y0+7);p(C.HAH,20,y0+8);p(C.HAD,24,y0+13);
  r(C.EY,15,y0+11,4,1);r(C.EYM,15,y0+12,3,3);r(C.EY,16,y0+12,2,2);p(C.EYW,15,y0+12);r(C.SKD,14,y0+17,2,1);p(C.BL,18,y0+15);
  ahoge();
 }else if(back){
  E(g,C.HA,24,y0+9,10.5,9);for(const[x0,x1,tip,tx]of[[14,19,y0+19,15],[18,23,y0+20,20],[22,27,y0+19,25],[26,31,y0+20,29],[30,34,y0+18,33]])Tri(g,C.HA,x0,y0+13,x1,y0+13,tx,tip);
  Tri(g,C.HA,14,y0+5,10,y0+9,15,y0+11);Tri(g,C.HA,34,y0+5,38,y0+9,33,y0+11);Tri(g,C.HA,18,y0+1,15,y0-2,22,y0);Tri(g,C.HA,29,y0,33,y0-2,31,y0+3);
  E(g,C.HAM,24,y0+6,7.5,4.5);E(g,C.HAH,21,y0+3,4,1.3);Pp(g,C.HAH,29,y0+5);Pp(g,C.HAH,30,y0+6);R(g,C.HAD,17,y0+15,14,2);
  R(g,C.SK,21,y0+18,6,2);R(g,C.SKS,21,y0+18,6,1);ahoge();
  // 배낭은 머리 위로 겹쳐 보인다 (침낭이 목덜미를 가림)
  R(g,C.PK,13,ty-1,22,16);R(g,C.PKH,13,ty-1,22,2);R(g,C.PKS,13,ty+11,22,3);R(g,C.PKD,13,ty+14,22,1);
  R(g,C.PKS,17,ty+5,14,7);R(g,C.PK,18,ty+5,12,6);R(g,C.PKH,18,ty+5,12,1);R(g,C.BU,23,ty+7,2,2);R(g,C.BE,19,ty-1,2,8);R(g,C.BE,27,ty-1,2,8);
  R(g,C.RO,11,ty-5,26,5);R(g,C.ROH,12,ty-5,24,1);R(g,C.ROS,11,ty-1,26,1);R(g,C.BE,16,ty-5,2,5);R(g,C.BE,30,ty-5,2,5);E(g,C.ROH,11,ty-3,2,2.5);E(g,C.ROH,36,ty-3,2,2.5);
  R(g,C.CA,34,ty+4,4,8);R(g,C.CAH,35,ty+4,1,7);R(g,C.CAS,34,ty+11,4,1);R(g,C.CAS,35,ty+3,2,1);
 }else{
  E(g,C.HA,24,y0+8,10.5,8.5);
  Tri(g,C.HA,15,y0+4,10,y0+8,15,y0+10);Tri(g,C.HA,33,y0+4,38,y0+8,33,y0+10);Tri(g,C.HA,18,y0+1,15,y0-2,22,y0);Tri(g,C.HA,29,y0,33,y0-2,31,y0+3);
  E(g,C.SK,24,y0+13,8,7);R(g,C.SK,16,y0+9,16,6);R(g,C.SKS,16,y0+16,2,2);R(g,C.SKS,30,y0+16,2,2);
  // 옆머리(귀 덮음)
  Tri(g,C.HA,13,y0+6,18,y0+6,14,y0+18);Tri(g,C.HA,35,y0+6,30,y0+6,34,y0+18);Tri(g,C.HA,15,y0+10,17,y0+10,16,y0+16);
  // 앞머리 가닥 (눈 위로 흘러내림)
  for(const[x0,x1,tx,tip]of[[15,20,16,y0+11],[18,23,20,y0+10],[21,26,23,y0+13],[24,29,27,y0+10],[28,33,31,y0+11]])Tri(g,C.HA,x0,y0+5,x1,y0+5,tx,tip);
  E(g,C.HAM,24,y0+4,7,3);E(g,C.HAH,21,y0+2,4,1.2);Pp(g,C.HAH,28,y0+4);Pp(g,C.HAH,29,y0+5);Pp(g,C.HAH,18,y0+7);Pp(g,C.HAH,26,y0+7);Pp(g,C.HAD,23,y0+11);
  // 눈
  for(const ex of[18,27]){R(g,C.EY,ex-1,y0+11,5,1);R(g,C.EYM,ex,y0+12,3,3);R(g,C.EY,ex+1,y0+12,2,2);Pp(g,C.EYW,ex,y0+12);Pp(g,C.SKS,ex,y0+15);}
  Pp(g,C.SKS,24,y0+15);R(g,C.SKD,23,y0+17,3,1);Pp(g,C.BL,17,y0+15);Pp(g,C.BL,31,y0+15);
  ahoge();
 }
 if(P.behind){}}
/* 주인공 스프라이트 시트: 사용자가 준 캐릭터 시트를 잘라 게임 격자(48×56)에 맞춘 이미지. 로드 전에는 코드로 그린 대체 그림 */
const HERO_IMG=new Image();HERO_IMG.onload=()=>{SPR.cache.delete('player');SPR.rawc.delete('player');};
HERO_IMG.src='assets/hero_sheet.png?v='+((document.querySelector('meta[name=build]')||{}).content||'');
/* 새 시트: 손이 거의 안 흔들리므로 방향별 고정 손 위치 + 프레임 윗선(bob)만 따라감 */
const HAND={0:[17,20],1:[9,-25],2:[17,20],3:[15,25]};
function heroAnchor(fg,an,d,f){if(!/^(idle|walk|run|hit)$/.test(an))return;
 const im=fg.getImageData(0,0,PW*2,PH*2).data;let top=0;
 for(let y=0;y<PH*2;y++){let hit=0;for(let x=0;x<PW*2;x++)if(im[(y*PW*2+x)*4+3]>0){hit=1;break;}if(hit){top=y;break;}}
 const[hx,ha]=HAND[d];PTOOL[an][d][f]=[hx,18+top/2,ha,0];}
SPR.reg('player',()=>{const K=2,c=document.createElement('canvas');c.width=PW*4*K;c.height=PH*PANIMS.length*4*K;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const ready=HERO_IMG.complete&&HERO_IMG.naturalWidth>0;
 PANIMS.forEach(([an,n],a)=>{for(let d=0;d<4;d++)for(let f=0;f<n;f++){
  const P=heroPose(d,an,f);PTOOL[an]=PTOOL[an]||[];PTOOL[an][d]=PTOOL[an][d]||[];let[tx,ty,ta]=P.T;if(d==1)ta=-ta;else if(d==3)tx=24-tx;PTOOL[an][d][f]=[tx,ty,ta,P.behind?1:0];
  const fc=document.createElement('canvas');fc.width=PW*K;fc.height=PH*K;const fg=fc.getContext('2d');fg.imageSmoothingEnabled=false;
  if(ready){fg.drawImage(HERO_IMG,f*PW*K,(a*4+d)*PH*K,PW*K,PH*K,0,0,PW*K,PH*K);heroAnchor(fg,an,d,f);}else{drawHero(fg,d,an,f);finHD(fc,{tex:.012});}
  const img=an=='hit'&&f==1?tint(fc,'#ff3030',.55):fc;g.drawImage(img,f*PW*K,(a*4+d)*PH*K);}});
 return HDK>1?hdMark(c,PW*4,PH*PANIMS.length*4,K):(()=>{const[c1,g1]=mk(PW*4,PH*PANIMS.length*4);g1.imageSmoothingEnabled=true;g1.drawImage(c,0,0,c1.width,c1.height);return c1;})();});
