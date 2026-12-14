'use strict';
/* ===== 꾸미기 건축물: 섬을 꾸미는 장식 · 조명 · 길/바닥 =====
   모든 스프라이트는 mkN으로 2배 해상도에서 직접 그린 오리지널 픽셀 아트 (좌표는 논리 크기의 2배).
   auto: 같은 종류끼리 상하좌우로 이어짐(rot 자리에 연결 비트가 들어온다) · frames: 애니메이션 프레임 수
   light/lightc/ly: 밤에 빛나는 반경·색·높이(바닥에서 위로 논리 px) · water: 물 위에 놓을 수 있음 · outdoor: 집 안에는 못 둠 */
(()=>{
const D=(id,n,cat,w,h,cost,o)=>BD(id,n,cat,w,h,cost,o);
/* --- 꾸미기 --- */
D('fence_white','흰 울타리','꾸미기',1,1,{plank:2},{auto:1,d:'하얀 말뚝 울타리. 이웃한 울타리와 자동으로 이어진다.'});
D('fence_stone','돌담','꾸미기',1,1,{stone:4},{auto:1,d:'돌을 쌓아 올린 낮은 담. 자동으로 이어진다.'});
D('hedge','생울타리','꾸미기',1,1,{fiber:3,herb:1,dirt:1},{auto:1,d:'잘 다듬은 초록 생울타리. 자동으로 이어진다.'});
D('lamppost','가로등','꾸미기',1,1,{iron:2,glass:1,coal:1},{req:{tech:'glass'},light:8,lightc:'#ffe6a8',ly:30,shd:12,d:'밤이 되면 길을 환하게 밝힌다.'});
D('stonelantern','석등','꾸미기',1,1,{stone:8,coal:1},{light:5,lightc:'#ffc070',ly:14,anim:1,frames:2,fps:3,d:'돌을 깎아 만든 등. 은은한 불빛이 흔들린다.'});
D('tiki','티키 횃불','꾸미기',1,1,{wood:3,fiber:2,coal:1},{light:6,lightc:'#ffa040',ly:26,anim:1,frames:4,fps:8,d:'대나무 기둥 위에서 타오르는 남국의 횃불.'});
D('firebowl','화로','꾸미기',1,1,{iron:2,stone:4,coal:2},{req:{tech:'iron'},light:6,lightc:'#ff9a40',ly:12,warm:12,anim:1,frames:4,fps:8,shd:16,d:'쇠 화로. 곁에 있으면 몸이 따뜻해진다.'});
D('bench','나무 벤치','꾸미기',2,1,{plank:6,iron:1},{shd:30,d:'앉아서 노을을 보기 좋은 벤치.'});
D('picnic','피크닉 테이블','꾸미기',2,1,{plank:10},{shd:32,d:'체크무늬 식탁보가 깔린 야외 식탁.'});
D('stumpseat','그루터기 의자','꾸미기',1,1,{wood:3},{solid:0,d:'통나무를 잘라 만든 소박한 의자.'});
D('sign','이정표','꾸미기',1,1,{plank:3},{d:'갈림길을 알려주는 나무 표지판.'});
D('mailbox','우편함','꾸미기',1,1,{plank:3,iron:1},{d:'빨간 깃발이 달린 우편함. 누가 편지를 보내줄까?'});
D('flowerbed','꽃밭','꾸미기',2,1,{plank:4,dirt:4,herb:2},{d:'알록달록한 꽃이 가득한 화단.'});
D('planter','화초 상자','꾸미기',1,1,{plank:3,dirt:2,herb:1},{d:'허브와 꽃을 심은 나무 상자.'});
D('urn','꽃 항아리','꾸미기',1,1,{brick:3,dirt:1,herb:1},{d:'덩굴이 늘어진 돌 항아리.'});
D('topiary','토피어리','꾸미기',1,1,{dirt:2,fiber:4,brick:1},{d:'동글동글하게 다듬은 정원수.'});
D('statue','탐험가 석상','꾸미기',1,1,{stone:20,brick:4},{req:{tech:'iron'},outdoor:1,shd:14,d:'수정을 높이 든 탐험가의 석상.'});
D('fountain','분수','꾸미기',2,2,{stone:20,brick:10,iron:2},{req:{tech:'iron'},outdoor:1,anim:1,frames:4,fps:6,d:'물줄기가 반짝이는 돌 분수.'});
D('well','우물','꾸미기',1,1,{stone:12,plank:4,rope:2},{outdoor:1,shd:22,d:'두레박이 달린 옛 우물.'});
D('birdbath','새 물받이','꾸미기',1,1,{stone:6},{anim:1,frames:4,fps:3,outdoor:1,d:'작은 새가 목을 축이러 찾아온다.'});
D('windmill','풍차','꾸미기',2,2,{plank:20,wood:12,fiber:12,rope:4},{req:{tech:'farm'},outdoor:1,anim:1,frames:4,fps:5,d:'바람을 받아 천천히 도는 풍차. 농장 풍경의 완성.'});
D('flagpole','깃대','꾸미기',1,1,{iron:2,fiber:6,special_dye:1},{req:{tech:'dye'},outdoor:1,anim:1,frames:4,fps:6,d:'섬의 깃발이 바람에 펄럭인다.'});
D('sundial','해시계','꾸미기',1,1,{stone:8,gold:1},{outdoor:1,shd:16,d:'그림자로 시간을 읽는 돌 해시계.'});
D('beehive','벌통','꾸미기',1,1,{plank:6,fiber:2},{req:{tech:'bio'},anim:1,frames:4,fps:6,outdoor:1,d:'꿀벌들이 부지런히 드나든다.'});
D('mushlamp','버섯 등','꾸미기',1,1,{mushroom:3,glass:1},{req:{tech:'bio'},light:3.5,lightc:'#70ffe0',ly:8,anim:1,frames:2,fps:2,d:'푸르게 빛나는 버섯 무더기.'});
D('haybale','건초 더미','꾸미기',1,1,{wheat:6},{d:'둥글게 말아 둔 건초.'});
D('barrel','나무통','꾸미기',1,1,{plank:4,iron:1},{d:'쇠테를 두른 튼튼한 나무통.'});
D('crate','나무 상자','꾸미기',1,1,{plank:3},{d:'짐을 담아 두는 나무 상자.'});
D('woodpile','장작더미','꾸미기',1,1,{wood:8},{d:'겨울을 대비해 쌓아 둔 장작.'});
D('rockgarden','돌 정원','꾸미기',2,2,{sand:6,stone:6},{solid:0,floor:1,d:'모래 물결 무늬와 돌로 꾸민 고요한 정원.'});
/* --- 길/바닥 (밟고 지나갈 수 있음, 걷는 속도 +15%) --- */
const F={solid:0,floor:1,tile:1};
D('path_step','징검돌','길/바닥',1,1,{stone:1},Object.assign({},F,{d:'풀밭 사이로 놓은 납작한 디딤돌.'}));
D('path_cobble','자갈 포장길','길/바닥',1,1,{stone:2},Object.assign({},F,{d:'둥근 돌을 촘촘히 박은 길.'}));
D('path_brick','벽돌 길','길/바닥',1,1,{brick:1},Object.assign({},F,{d:'청어뼈 무늬로 깐 벽돌 길.'}));
D('path_gravel','모래 자갈길','길/바닥',1,1,{sand:2,stone:1},Object.assign({},F,{d:'잘게 부순 자갈을 깐 길.'}));
D('floor_checker','체크 타일','길/바닥',1,1,{brick:1,sand:1},Object.assign({},F,{d:'흰색과 검은색 돌을 번갈아 깐 바닥.'}));
D('deck','나무 데크','길/바닥',1,1,{plank:2},Object.assign({},F,{water:1,d:'판자 바닥. 얕은 물 위에 놓으면 선착장이 된다.'}));
D('bridge','밧줄 다리','길/바닥',1,1,{plank:2,rope:1},Object.assign({},F,{water:1,auto:1,d:'물 위에 놓는 다리. 깊은 바다도 건널 수 있다. 이어서 놓으면 난간이 자동으로 이어진다.'}));
D('path_crystal','수정 길','길/바닥',1,1,{stone:2,crystal:1},Object.assign({},F,{req:{tech:'crystal'},light:2,lightc:'#80e8ff',d:'푸른 수정이 박혀 밤에 은은히 빛나는 길.'}));
})();

/* ===================== 스프라이트 (2배 해상도) ===================== */
const DC={wood:['#5a3a20','#7a5030','#9a6a3c','#b8844c','#d8a868'],stone:['#4a4744','#6a6660','#8b877b','#aaa598','#cbc6b8'],iron:['#2a2e38','#3e4450','#5a6270','#8a929e','#c8d0dc'],
 leaf:['#1c3e24','#2a5a30','#3a7a3c','#56a04a','#86c860'],white:['#9a9488','#c8c2b4','#e4dfd2','#f4f1ea','#ffffff'],gold:['#8a6a2a','#c09a3a','#f0c048','#ffe080']};
const Rq=(g,c,x,y,w,h)=>R(g,c,x,y,Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
const dN=(w,h,fn,o)=>mkN(w,h,fn,o===false?undefined:Object.assign({tex:.025},o||{}));
function dith(g,c,x,y,w,h,ph=0){g.fillStyle=c;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(((i+j+ph)&1)==0)g.fillRect(x+i,y+j,1,1);}
function flame(g,cx,by,h,w,f){const lay=[['#d0401a',1],['#ff8a2a',.8],['#ffd050',.56],['#fff6c8',.3]];
 for(const[c,k]of lay){const hh=Math.round(h*(.5+.5*k)),ww=w*k;for(let j=0;j<hh;j++){const t=j/hh,half=ww*Math.sqrt(1-t)*(t<.22?.55+t*2:1),xo=Math.sin(t*5.5+f*1.7)*t*w*.38;if(half<.4)continue;R(g,c,cx-half+xo,by-j,Math.max(1,Math.round(half*2)),1);}}
 for(let i=0;i<2;i++){const t=((f+i*2)%4)/4;Pp(g,i?'#ffe070':'#ffb040',cx+Math.sin(f*2.1+i*3)*w*.6,by-h-2-t*6);}}
/* 판자 면: 세로 판자 */
function boards(g,x,y,w,h,P,bw=6){for(let i=0;i<w;i+=bw){const ww=Math.min(bw,w-i);R(g,P[2],x+i,y,ww,h);R(g,P[3],x+i,y,1,h);R(g,P[1],x+i+ww-1,y,1,h);}R(g,P[3],x,y,w,1);}
/* 돌 쌓기 무늬 */
function stones(g,x,y,w,h,P,seed,rowh=6){const r=mulberry(seed);R(g,P[0],x,y,w,h);for(let yy=0;yy<h;yy+=rowh){let xx=-(r()*6|0);while(xx<w){const sw=6+(r()*7|0),c=r()<.3?P[1]:r()<.6?P[2]:P[3];const x0=Math.max(0,xx),x1=Math.min(w,xx+sw-1),hh=Math.min(rowh-1,h-yy);if(x1>x0){R(g,c,x+x0,y+yy,x1-x0,hh);R(g,sh(c,1.18),x+x0,y+yy,x1-x0,1);R(g,sh(c,.8),x+x0,y+yy+hh-1,x1-x0,1);}xx+=sw;}}}
function leafy(g,x,y,w,h,seed,P=DC.leaf){const r=mulberry(seed);R(g,P[1],x,y,w,h);for(let i=0;i<w*h/7;i++){const px=x+r()*w,py=y+r()*h,c=py<y+h*.35?(r()<.6?P[3]:P[4]):py>y+h*.75?(r()<.6?P[0]:P[1]):(r()<.5?P[2]:P[3]);E(g,c,px,py,1.6,1.2);}
 for(let i=0;i<w/3;i++)Pp(g,P[4],x+r()*w,y+r()*3);}
const AUTO=(m,b)=>!!(+m&b);

Object.assign(BGEN,{
/* ---------- 울타리류 (16x24, 연결 비트 m) ---------- */
fence_white:(m)=>{m=+m;const P=DC.white;return dN(16,24,g=>{
 const picket=(x,y,h)=>{R(g,P[3],x,y+2,4,h-2);R(g,P[4],x,y+2,1,h-2);R(g,P[1],x+3,y+2,1,h-2);Tri(g,P[3],x,y+2,x+3,y+2,x+1.5,y-.5);Pp(g,P[4],x+1,y);R(g,P[0],x,y+h-1,4,1);};
 const rail=(x,w,y)=>{R(g,P[2],x,y,w,3);R(g,P[4],x,y,w,1);R(g,P[0],x,y+2,w,1);};
 if(AUTO(m,1)){for(let y=0;y<22;y+=3){R(g,P[2],13,y,6,3);R(g,P[4],13,y,6,1);R(g,P[1],18,y,1,3);}}
 if(AUTO(m,8)){rail(0,16,24);rail(0,16,34);picket(2,20,22);picket(8,19,23);}
 if(AUTO(m,2)){rail(16,16,24);rail(16,16,34);picket(20,19,23);picket(26,20,22);}
 // 중앙 기둥
 R(g,P[2],13,14,6,30);R(g,P[4],13,14,2,30);R(g,P[1],18,14,1,30);R(g,P[3],12,12,8,3);R(g,P[4],12,12,8,1);E(g,P[4],16,10,2.6,2.2);Pp(g,'#ffffff',15,9);R(g,'#6a6252',13,43,6,1);
 if(AUTO(m,4)){for(let y=44;y<48;y+=3){R(g,P[2],13,y,6,3);R(g,P[4],13,y,6,1);}}});},
fence_stone:(m)=>{m=+m;const P=DC.stone;return dN(16,24,g=>{
 if(AUTO(m,1)){stones(g,8,0,16,24,P,11,5);R(g,P[3],8,0,16,1);}
 if(AUTO(m,8)){stones(g,0,26,17,18,P,21);R(g,P[4],0,24,17,3);R(g,P[3],0,26,17,1);}
 if(AUTO(m,2)){stones(g,15,26,17,18,P,31);R(g,P[4],15,24,17,3);R(g,P[3],15,26,17,1);}
 stones(g,8,22,16,24,P,41,5);R(g,P[4],7,18,18,5);R(g,'#ffffff',8,18,16,1);R(g,P[2],7,22,18,1);
 // 이끼
 for(const[x,y]of[[9,24],[20,30],[12,40],[22,44]])if((x+m)%3){Pp(g,'#5a8a3a',x,y);Pp(g,'#78a84a',x+1,y);}
 if(AUTO(m,4)){stones(g,8,46,16,2,P,51);}});},
hedge:(m)=>{m=+m;return dN(16,24,g=>{
 if(AUTO(m,1))leafy(g,6,0,20,26,7+m);
 if(AUTO(m,8))leafy(g,0,18,18,28,17+m);
 if(AUTO(m,2))leafy(g,14,18,18,28,27+m);
 leafy(g,4,14,24,32,37+m);E(g,DC.leaf[1],16,14,10,3);leafy(g,7,11,18,6,47);
 if(AUTO(m,4))leafy(g,6,40,20,8,57+m);
 const r=mulberry(m*13+5);for(let i=0;i<3;i++)if(r()<.5)Pp(g,'#fff4f8',6+r()*20,18+r()*20);});},
/* ---------- 조명 ---------- */
lamppost:()=>dN(16,36,g=>{const P=DC.iron;
 R(g,P[0],9,64,14,7);R(g,P[1],10,63,12,2);R(g,P[3],10,63,12,1);R(g,P[1],12,58,8,6);R(g,P[3],12,58,1,6);
 R(g,P[1],14,22,4,38);R(g,P[3],14,22,1,38);R(g,P[0],17,22,1,38);R(g,P[2],13,40,6,3);R(g,P[3],13,40,6,1);
 // 장식 팔
 Ln(g,P[1],18,28,22,24);Pp(g,P[3],22,23);
 // 등 머리
 R(g,P[1],11,20,10,3);Tri(g,P[1],8,10,24,10,16,2);Tri(g,P[2],10,9,16,9,16,3);R(g,P[0],8,10,16,2);E(g,P[3],16,2,1.6,1.6);
 R(g,'#ffe8a0',10,12,12,8);R(g,'#fff8d8',13,13,6,5);R(g,'#ffffff',15,14,2,3);R(g,P[0],10,12,1,8);R(g,P[0],21,12,1,8);R(g,P[0],15.5,12,1,8);R(g,P[0],10,19,12,1);}),
stonelantern:(r,f)=>{f=+f;const P=DC.stone;return dN(16,24,g=>{
 R(g,P[1],7,42,18,5);R(g,P[3],7,42,18,1);R(g,P[2],11,32,10,10);R(g,P[3],11,32,2,10);R(g,P[1],19,32,2,10);R(g,P[2],8,29,16,4);R(g,P[4],8,29,16,1);
 R(g,P[2],9,17,14,12);R(g,P[3],9,17,2,12);R(g,P[1],21,17,2,12);
 R(g,'#2a1a10',12,19,8,7);R(g,f?'#ffb050':'#ffd070',13,20,6,5);R(g,'#fff0b0',14+f,21,3,3);R(g,P[1],16,19,1,7);
 Tri(g,P[2],2,16,30,16,16,8);R(g,P[1],2,15,28,2);Tri(g,P[3],6,14,16,14,16,9);Pp(g,P[4],2,13);Pp(g,P[4],29,13);E(g,P[3],16,7,2.4,2.4);Pp(g,P[4],15,6);
 Pp(g,'#5a8a3a',10,44);Pp(g,'#78a84a',11,44);Pp(g,'#5a8a3a',22,30);});},
tiki:(r,f)=>{f=+f;return dN(16,30,g=>{const B=['#6a5a28','#8a7a38','#b0a050','#d0c070'];
 R(g,B[1],14,24,5,36);R(g,B[3],14,24,1,36);R(g,B[0],18,24,1,36);for(let y=30;y<60;y+=8){R(g,B[0],14,y,5,1);R(g,B[3],14,y+1,5,1);}
 R(g,'#a8743c',13,34,7,4);for(let x=13;x<20;x+=2)Pp(g,'#6a4424',x,35);
 R(g,'#4a3020',10,19,13,5);R(g,'#6a4a2c',9,18,15,2);R(g,'#2a1a10',11,22,11,2);
 flame(g,16.5,19,17,5.5,f);});},
firebowl:(r,f)=>{f=+f;const P=DC.iron;return dN(16,20,g=>{
 Ln(g,P[1],8,38,12,28,2);Ln(g,P[1],24,38,20,28,2);R(g,P[1],15,30,3,9);
 E(g,P[0],16,26,13,5);E(g,P[1],16,24,13,4);R(g,P[3],4,22,24,1);E(g,'#3a1a10',16,23,11,2.6);
 for(let i=0;i<7;i++)E(g,(i+f)%3?'#ff6a20':'#ffb040',7+i*3,23+(i%2),1.6,1);
 flame(g,16,22,16,7,f);});},
/* ---------- 가구·소품 ---------- */
bench:()=>dN(32,20,g=>{const P=DC.wood,I=DC.iron;
 // 등받이
 for(let i=0;i<2;i++){R(g,P[2],4,6+i*6,56,4);R(g,P[4],4,6+i*6,56,1);R(g,P[0],4,9+i*6,56,1);}
 R(g,I[1],6,4,3,30);R(g,I[1],55,4,3,30);R(g,I[3],6,4,1,30);R(g,I[3],55,4,1,30);
 // 좌석
 for(let i=0;i<3;i++){R(g,P[3],4,19+i*4,56,3);R(g,P[4],4,19+i*4,56,1);R(g,P[1],4,21+i*4,56,1);}R(g,P[0],4,31,56,2);
 // 다리·팔걸이
 for(const x of[5,54]){R(g,I[1],x,31,4,8);R(g,I[3],x,31,1,8);Ln(g,I[2],x,18,x+(x<20?-2:2),16);R(g,I[2],x-1,16,6,2);}
 for(let i=0;i<5;i++){Pp(g,I[2],8+i*12,20);Pp(g,I[2],8+i*12,24);}}),
picnic:()=>dN(32,24,g=>{const P=DC.wood;
 R(g,P[2],6,4,52,5);R(g,P[4],6,4,52,1);R(g,P[1],6,8,52,1);
 for(const x of[10,50]){R(g,P[1],x,26,4,14);Ln(g,P[0],x+1,26,x-4,40,2);}
 // 식탁보 체크무늬
 R(g,'#f4ece0',3,11,58,17);for(let y=0;y<17;y+=4)for(let x=0;x<58;x+=4)if(((x+y)/4)%2<1)R(g,'#d84a4a',3+x,11+y,4,4);
 for(let x=3;x<61;x+=4){R(g,'#b83838',x,28,2,3);R(g,'#f4ece0',x+2,28,2,3);}R(g,'#ffffff',3,11,58,1);
 // 바구니와 접시
 E(g,'#a8743c',22,16,5,3);R(g,'#6a4424',18,15,9,1);Ln(g,'#6a4424',18,15,22,10);Ln(g,'#6a4424',26,15,22,10);E(g,'#e03a2a',21,14,1.6,1.4);
 E(g,'#ffffff',42,18,4,2);E(g,'#e8e0d0',42,18,2.6,1.2);E(g,'#c8803a',42,17.5,1.6,.8);
 R(g,P[2],4,34,56,4);R(g,P[4],4,34,56,1);R(g,P[0],4,38,56,1);}),
stumpseat:()=>dN(16,16,g=>{const P=DC.wood;
 R(g,'#4a3020',6,14,20,14);for(let x=7;x<26;x+=3)R(g,'#6a4428',x,15,1,13);E(g,'#4a3020',16,28,10,2.6);
 E(g,'#c8945a',16,14,10,4.6);E(g,'#e0b070',16,13.6,8.5,3.6);E(g,'#b07a44',16,14,6,2.6);E(g,'#e0b070',16,14,4.4,1.8);E(g,'#b07a44',16,14,2.4,1);Pp(g,'#8a5a30',16,14);
 E(g,'#e8d8b8',24,25,1.5,1);R(g,'#f4ece0',23.5,25,1,3);E(g,'#d84a3a',8,26,2,1.4);R(g,'#f4ece0',7.5,26,1,2);}),
sign:()=>dN(16,24,g=>{const P=DC.wood;
 R(g,P[1],14,10,5,37);R(g,P[3],14,10,1,37);R(g,P[0],18,10,1,37);
 const board=(y,dir)=>{const x0=dir>0?5:3,x1=dir>0?25:27;R(g,P[3],x0,y,x1-x0,8);R(g,P[4],x0,y,x1-x0,1);R(g,P[1],x0,y+7,x1-x0,1);
  if(dir>0)Tri(g,P[3],25,y,25,y+7,30,y+3.5);else Tri(g,P[3],3,y,3,y+7,-1,y+3.5);for(let i=0;i<3;i++)R(g,P[0],x0+4+i*5,y+3,3,1);Pp(g,DC.iron[2],16,y+1);};
 board(8,1);board(19,-1);E(g,'#4a8a40',10,46,3,1.6);E(g,'#5aa850',22,46,2.6,1.4);}),
mailbox:()=>dN(16,24,g=>{const P=DC.wood;
 R(g,P[1],14,24,5,23);R(g,P[3],14,24,1,23);R(g,P[0],18,24,1,23);
 R(g,'#2f5a8a',6,12,20,14);E(g,'#2f5a8a',16,12,10,5);E(g,'#4a7ab0',15,11,8,3.6);R(g,'#4a7ab0',6,12,2,13);R(g,'#1e3a60',6,25,20,2);
 R(g,'#1e3a60',8,14,1,11);E(g,'#e8c040',9,19,1,1);
 // 깃발
 R(g,DC.iron[2],25,6,2,14);R(g,'#e03a2a',26,5,6,5);R(g,'#ff6a50',26,5,6,1);}),
flowerbed:()=>dN(32,20,g=>{const P=DC.wood;
 R(g,P[2],2,14,60,24);R(g,P[4],2,14,60,2);R(g,'#4a2e1c',5,17,54,14);dith(g,'#5e3c24',5,17,54,14);R(g,P[1],2,31,60,7);R(g,P[3],2,31,60,1);for(let x=2;x<62;x+=10)R(g,P[0],x,31,1,7);
 const r=mulberry(9),cols=[['#ff6a8a','#ffb0c0'],['#ffd84a','#fff0a0'],['#ffffff','#e8e8ff'],['#b070f0','#d8a8ff'],['#ff5a3a','#ffa080']];
 for(let i=0;i<14;i++){const x=7+(i%7)*7.6+(r()*2|0),y=17+((i/7)|0)*8+(r()*2|0),c=cols[(i*3+((i/7)|0))%5];Ln(g,'#3a7a3c',x,y+6,x,y+2);E(g,'#56a04a',x-2,y+5,1.6,.9);E(g,'#56a04a',x+2,y+4,1.6,.9);
  for(const[dx,dy]of[[-1.6,0],[1.6,0],[0,-1.6],[0,1.4]])E(g,c[0],x+dx,y+dy,1.4,1.2);Pp(g,c[1],x-1,y-1);Pp(g,'#ffd84a',x,y);}}),
planter:()=>dN(16,20,g=>{const P=DC.wood;
 R(g,P[2],4,20,24,18);R(g,P[4],4,20,24,1);for(let y=24;y<38;y+=5)R(g,P[1],4,y,24,1);R(g,P[0],4,37,24,1);R(g,P[3],4,20,1,18);R(g,'#4a2e1c',6,20,20,3);
 for(let i=0;i<5;i++){const x=8+i*4;Ln(g,'#3a7a3c',x,21,x+(i-2),10+(i%2)*4);E(g,i%2?'#56a04a':'#86c860',x+(i-2)*.8,13+(i%2)*4,2,1.4);}
 for(const[x,y,c]of[[9,8,'#ff6a8a'],[17,5,'#ffd84a'],[23,9,'#b070f0']]){E(g,c,x,y,2.2,2);Pp(g,'#ffffff',x-1,y-1);Pp(g,'#ffd84a',x,y);}}),
urn:()=>dN(16,22,g=>{const P=DC.stone;
 R(g,P[1],9,38,14,6);R(g,P[3],9,38,14,1);R(g,P[2],12,34,8,5);
 E(g,P[2],16,27,10,8);E(g,P[3],13,24,5,4);E(g,P[4],12,23,2,1.6);R(g,P[1],6,30,20,1);R(g,P[3],5,16,22,4);R(g,P[4],5,16,22,1);R(g,P[1],6,19,20,1);
 leafy(g,7,8,18,9,5);for(const[x,y,c]of[[10,9,'#ff6a8a'],[16,6,'#ffffff'],[22,10,'#ffd84a'],[13,12,'#b070f0']]){E(g,c,x,y,1.8,1.6);Pp(g,'#fff6c0',x,y);}
 for(let i=0;i<9;i++){Pp(g,i%2?'#56a04a':'#3a7a3c',6-(i>5?1:0),18+i*2);Pp(g,i%2?'#3a7a3c':'#56a04a',26+(i>4?1:0),18+i*2.2);}}),
topiary:()=>dN(16,28,g=>{
 R(g,'#a8582a',9,44,14,11);R(g,'#c8703a',8,43,16,3);R(g,'#e0904a',8,43,16,1);R(g,'#7a3e1c',9,54,14,1);R(g,'#7a3e1c',10,49,12,1);
 R(g,'#5a3a20',15,24,3,20);
 const ball=(cx,cy,r,s)=>{E(g,DC.leaf[0],cx,cy+1,r,r);E(g,DC.leaf[1],cx,cy,r,r);E(g,DC.leaf[2],cx-1,cy-1,r*.8,r*.8);const q=mulberry(s);for(let i=0;i<r*5;i++){const a=q()*6.28,d=q()*r*.9;Pp(g,q()<.5?DC.leaf[3]:DC.leaf[2],cx+Math.cos(a)*d-1,cy+Math.sin(a)*d-1);}E(g,DC.leaf[3],cx-r*.35,cy-r*.4,r*.35,r*.28);Pp(g,DC.leaf[4],cx-r*.4,cy-r*.5);};
 ball(16,33,9,3);ball(16,16,7,5);E(g,DC.leaf[2],16,5,2.6,2.6);Pp(g,DC.leaf[4],15,4);}),
statue:()=>dN(16,36,g=>{const P=DC.stone,S=['#6e6a62','#8e8a80','#b0aca0','#d0ccc0','#ecead8'];
 R(g,P[1],3,62,26,9);R(g,P[3],3,62,26,1);R(g,P[2],5,56,22,7);R(g,P[4],5,56,22,1);R(g,P[1],5,62,22,1);
 R(g,P[0],10,58,12,3);R(g,'#c09a3a',11,59,10,1);
 // 로브
 Tri(g,S[2],16,24,7,56,25,56);Tri(g,S[3],16,24,9,56,16,56);R(g,S[1],8,54,17,2);Ln(g,S[1],16,30,14,54);
 // 몸·머리
 E(g,S[2],16,24,5,4);E(g,S[3],15,23,3,2.6);E(g,S[2],16,15,4,4.4);E(g,S[3],15,14,2.6,3);R(g,S[1],12,11,8,2);Pp(g,S[0],15,16);Pp(g,S[0],18,16);
 // 든 팔 + 수정
 Ln(g,S[2],20,22,24,10,2);Ln(g,S[3],20,22,23,11,1);Tri(g,'#9ae8ff',24,1,21,8,27,8);Tri(g,'#5ac0e8',24,1,24,8,27,8);Tri(g,'#3a90c0',21,8,27,8,24,12);Pp(g,'#ffffff',23,4);
 Ln(g,S[2],12,22,10,32,2);
 for(const[x,y]of[[6,60],[24,64],[10,50],[20,40]]){Pp(g,'#5a8a3a',x,y);Pp(g,'#78a84a',x+1,y);}}),
fountain:(r,f)=>{f=+f;const P=DC.stone;return dN(32,32,g=>{
 // 바깥 수반
 E(g,P[1],32,46,30,15);R(g,P[1],2,46,60,12);E(g,P[1],32,58,30,5);for(let x=4;x<60;x+=8)R(g,P[0],x,47,1,14);R(g,P[0],2,52,60,1);
 E(g,P[3],32,45,30,13);E(g,P[4],32,44,29,12);
 E(g,'#1e5a8a',32,45,25,9.5);E(g,'#2f7ab8',32,45.6,24,8.6);E(g,'#4a9ad8',30,44,17,5);
 for(let i=0;i<3;i++){const k=((f+i*1.33)%4)/4,rx=5+k*17,ry=2+k*6.5;g.fillStyle=`rgba(200,240,255,${.75*(1-k)})`;for(let a=0;a<6.28;a+=.13){g.fillRect(Math.round(32+Math.cos(a)*rx),Math.round(45+Math.sin(a)*ry),1,1);}}
 // 기둥과 윗그릇
 R(g,P[2],28,22,8,24);R(g,P[4],28,22,2,24);R(g,P[1],34,22,2,24);R(g,P[3],26,40,12,4);
 E(g,P[2],32,22,12,4.4);E(g,P[4],32,21,11.5,3.4);E(g,'#4a9ad8',32,21,9,2.4);E(g,P[3],32,26,8,2);
 R(g,P[3],30,10,4,11);E(g,P[4],32,10,3,2.4);
 // 물줄기
 g.fillStyle='rgba(210,245,255,.95)';for(let s=-1;s<=1;s+=2)for(let t=0;t<1;t+=.04){const x=32+s*t*11,y=6+(t*t*2-t*1.6)*10+t*14;g.fillRect(Math.round(x),Math.round(y),1,2);}
 for(let i=0;i<5;i++){const t=((f*.25+i*.2)%1),x=32+(i%2?1:-1)*(3+t*9),y=4+t*16;Pp(g,'#ffffff',x,y);}
 for(let s=-1;s<=1;s+=2)for(let t=0;t<1;t+=.06){const x=32+s*(10+t*5),y=22+t*t*20;g.fillStyle=`rgba(200,240,255,${.8-t*.4})`;g.fillRect(Math.round(x),Math.round(y),1,1);}
 R(g,'#e8fbff',31,1+(f%2),2,4);Pp(g,'#ffffff',[22,40,28,36][f],[42,46,48,43][f]);Pp(g,'#ffffff',[44,20,38,26][f],[47,44,42,48][f]);});},
well:()=>dN(16,28,g=>{const P=DC.stone,W=DC.wood;
 R(g,W[1],4,10,4,30);R(g,W[3],4,10,1,30);R(g,W[1],24,10,4,30);R(g,W[3],24,10,1,30);
 Tri(g,'#7a3a2a',0,13,32,13,16,1);Tri(g,'#9a4a30',4,12,16,12,16,3);for(let y=5;y<13;y+=3)R(g,'#5a2a1c',16-(y-1)*1.3,y,(y-1)*2.6,1);R(g,'#5a2a1c',0,13,32,2);
 R(g,W[2],6,16,20,2);R(g,W[4],6,16,20,1);Ln(g,'#c8b080',16,18,16,26);R(g,W[1],13,26,7,6);R(g,W[3],13,26,7,1);R(g,DC.iron[2],13,28,7,1);
 stones(g,3,34,26,20,P,13,5);E(g,P[3],16,34,13,5);E(g,P[4],16,33.4,12.6,4.4);E(g,'#0e1a26',16,34,10,3.4);E(g,'#1e3a50',16,34.6,8,2.4);Pp(g,'#6ab0d8',13,35);}),
birdbath:(r,f)=>{f=+f;const P=DC.stone;return dN(16,20,g=>{
 R(g,P[1],8,35,16,5);R(g,P[3],8,35,16,1);R(g,P[2],13,18,6,17);R(g,P[4],13,18,2,17);R(g,P[1],17,18,2,17);E(g,P[2],16,22,5,2);
 E(g,P[2],16,15,14,5.4);E(g,P[4],16,13.6,13.4,4.2);E(g,'#2f7ab8',16,14,11,3.2);E(g,'#5aaae0',14,13.4,7,1.8);
 const k=f/4;g.fillStyle='rgba(220,250,255,.8)';for(let a=0;a<6.28;a+=.2)g.fillRect(Math.round(18+Math.cos(a)*(2+k*7)),Math.round(14+Math.sin(a)*(1+k*2)),1,1);
 // 작은 새
 const bob=f==1?2:0,bx=25,by=8;E(g,'#6a4a2c',bx,by+1,3.6,2.6);E(g,'#c86a3a',bx-1,by+2,2,1.6);E(g,'#6a4a2c',bx-2,by-1+bob,2.4,2.2);Pp(g,'#ffffff',bx-3,by-2+bob);Pp(g,'#1a1010',bx-3,by-2+bob+0);Pp(g,'#e8a040',bx-5,by-1+bob);R(g,'#4a3020',bx+3,by,3,1);R(g,'#e8a040',bx-1,by+4,1,2);R(g,'#e8a040',bx+1,by+4,1,2);});},
windmill:(r,f)=>{f=+f;return dN(32,56,g=>{const W=DC.wood;
 // 탑
 for(let y=40;y<110;y++){const t=(y-40)/70,hw=Math.round(12+t*8);R(g,'#e8e0cc',32-hw,y,hw*2,1);R(g,'#f8f2e4',32-hw,y,3,1);R(g,'#c8bca4',32+hw-3,y,3,1);}
 for(const y of[60,84]){const hw=Math.round(12+(y-40)/70*8);R(g,W[1],32-hw,y,hw*2,2);R(g,W[3],32-hw,y,hw*2,1);}
 Ln(g,W[1],20,42,13,108,2);Ln(g,W[1],44,42,51,108,2);
 R(g,W[0],27,94,10,16);R(g,W[2],28,95,8,15);R(g,W[1],28,102,8,1);Pp(g,'#ffd84a',34,103);E(g,W[1],32,94,5,2);
 R(g,'#3a2a1c',28,66,8,8);R(g,'#ffe8a0',29,67,6,6);R(g,'#3a2a1c',31.5,67,1,6);R(g,'#3a2a1c',29,69.5,6,1);
 // 지붕
 Tri(g,'#7a3a2a',14,44,50,44,32,22);Tri(g,'#9a4a30',18,43,32,43,32,25);for(let y=28;y<44;y+=4)R(g,'#5a2a1c',32-(y-22)*.8,y,(y-22)*1.6,1);R(g,'#5a2a1c',12,43,40,3);
 // 날개 (4장, 프레임마다 22.5도씩 회전)
 const cx=32,cy=36,a0=f*Math.PI/8;
 for(let k=0;k<4;k++){const a=a0+k*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a),px=-sa,py=ca;const P=(r,o)=>[cx+ca*r+px*o,cy+sa*r+py*o];
  const q=[P(6,0),P(31,0),P(31,7),P(7,7)];Tri(g,'#f0e6d0',...q[0],...q[1],...q[2]);Tri(g,'#f0e6d0',...q[0],...q[2],...q[3]);
  for(let rr=10;rr<31;rr+=5){const[a1,b1]=P(rr,0),[a2,b2]=P(rr,7);Ln(g,W[1],a1,b1,a2,b2);}Ln(g,W[1],...P(7,7),...P(31,7));Ln(g,W[0],...P(0,0),...P(32,0),2);}
 E(g,W[0],cx,cy,3,3);E(g,W[2],cx-.5,cy-.5,1.6,1.6);});},
flagpole:(r,f)=>{f=+f;return dN(16,40,g=>{const I=DC.iron;
 R(g,I[1],5,4,3,72);R(g,I[3],5,4,1,72);R(g,DC.stone[1],2,74,9,5);R(g,DC.stone[3],2,74,9,1);E(g,DC.gold[2],6.5,3,2.4,2.4);Pp(g,DC.gold[3],6,2);
 for(let x=0;x<23;x++){const dy=Math.round(Math.sin(x*.32-f*1.57)*(x/23)*2.6),sl=Math.cos(x*.32-f*1.57);const y0=7+dy;
  const top=sl>.3?'#3ab0c8':sl<-.3?'#1e7890':'#2a98b0',bot=sl>.3?'#f8e8b0':sl<-.3?'#c8b070':'#e8d498';R(g,top,8+x,y0,1,8);R(g,bot,8+x,y0+8,1,6);
  if(x>=6&&x<=12){const cy=y0+7,d=Math.abs(x-9);R(g,'#ffffff',8+x,cy-(3-d),1,(3-d)*2);}}
 R(g,I[0],8,7,1,14);});},
sundial:()=>dN(16,18,g=>{const P=DC.stone;
 R(g,P[1],7,31,18,5);R(g,P[3],7,31,18,1);R(g,P[2],11,16,10,15);R(g,P[4],11,16,2,15);R(g,P[1],19,16,2,15);R(g,P[3],10,22,12,2);
 E(g,P[2],16,13,14,5.4);E(g,P[4],16,12,13.4,4.4);E(g,'#ece4c8',16,12,11,3.4);
 for(let i=0;i<12;i++){const a=Math.PI+i*Math.PI/11;Pp(g,'#6a6050',16+Math.cos(a)*9.5,12+Math.sin(a)*3);}
 Tri(g,DC.gold[2],16,12,16,4,23,12);Tri(g,DC.gold[1],16,12,23,12,16,10);Pp(g,DC.gold[3],16,5);
 R(g,'rgba(60,50,40,.35)',8,12,8,1);}),
beehive:(r,f)=>{f=+f;return dN(16,24,g=>{const W=DC.wood;
 R(g,W[1],7,40,3,8);R(g,W[1],22,40,3,8);R(g,W[2],5,38,22,3);R(g,W[4],5,38,22,1);
 for(let i=0;i<2;i++){const y=26-i*12;R(g,'#f2ecd8',6,y,20,12);R(g,'#ffffff',6,y,20,1);R(g,'#c8c0a8',6,y+11,20,1);R(g,'#c8c0a8',25,y,1,12);}
 R(g,'#4a3a2a',10,35,12,2);R(g,W[2],4,11,24,4);R(g,W[4],4,11,24,1);R(g,W[0],4,14,24,1);
 R(g,DC.gold[2],8,20,5,3);R(g,DC.gold[3],8,20,5,1);
 for(let i=0;i<3;i++){const a=f*1.57+i*2.1,x=16+Math.cos(a)*(10+i*2),y=24+Math.sin(a*1.3)*8-i*4;E(g,'#ffd040',x,y,1.6,1.2);Pp(g,'#2a1a10',x,y);Pp(g,'rgba(255,255,255,.9)',x,y-2);}});},
mushlamp:(r,f)=>{f=+f;return dN(16,20,g=>{
 const mush=(x,y,s,h)=>{Rq(g,'#d8e8e0',x-s*.3,y,s*.6+1,h);R(g,'#ffffff',x-s*.3,y,1,h);E(g,f?'#3ae0c8':'#2ac0b0',x,y,s,s*.6);E(g,f?'#9af8e8':'#6ae8d8',x-s*.25,y-s*.2,s*.5,s*.3);R(g,'#1a8a80',x-s,y,s*2,1);Pp(g,'#ffffff',x-s*.5,y-s*.3);Pp(g,'#e8fff8',x+s*.4,y-s*.1);};
 E(g,'#3a5a3a',16,36,12,3);mush(10,24,5,12);mush(22,22,6,14);mush(16,14,8,22);E(g,'#56a04a',6,36,3,1.4);E(g,'#56a04a',26,36,3,1.4);});},
haybale:()=>dN(16,16,g=>{
 E(g,'#a88a3a',16,18,13,12);E(g,'#d8b860',16,17,12.4,11.4);const q=mulberry(4);for(let i=0;i<90;i++){const a=q()*6.28,d=q()*11;Pp(g,q()<.5?'#f0d880':'#b89848',16+Math.cos(a)*d,17+Math.sin(a)*d);}
 for(let t=0;t<14;t+=.15){const rr=t*.8;Pp(g,'#9a7a30',16+Math.cos(t)*rr,17+Math.sin(t)*rr);}R(g,'#8a6a2a',2,14,28,1);R(g,'#8a6a2a',2,22,28,1);}),
barrel:()=>dN(16,20,g=>{const W=DC.wood;
 for(let y=8;y<38;y++){const t=(y-8)/30,hw=Math.round(9+Math.sin(t*Math.PI)*2.2);R(g,W[2],16-hw,y,hw*2,1);R(g,W[4],16-hw+2,y,2,1);R(g,W[1],16+hw-3,y,3,1);for(let x=-6;x<=6;x+=4)Pp(g,W[1],16+x*hw/9,y);}
 for(const y of[11,22,33]){const t=(y-8)/30,hw=Math.round(9+Math.sin(t*Math.PI)*2.2);R(g,DC.iron[1],16-hw,y,hw*2,2);R(g,DC.iron[3],16-hw,y,hw*2,1);}
 E(g,W[1],16,8,9,3);E(g,W[3],16,7.6,8,2.4);R(g,W[1],9,7,14,1);}),
crate:()=>dN(16,18,g=>{const W=DC.wood;
 R(g,W[3],4,4,24,8);R(g,W[4],4,4,24,1);for(let x=4;x<28;x+=6)R(g,W[2],x+5,4,1,8);
 R(g,W[2],4,12,24,22);R(g,W[1],4,33,24,1);R(g,W[1],4,12,24,2);R(g,W[1],4,12,3,22);R(g,W[1],25,12,3,22);R(g,W[3],4,12,1,22);
 Ln(g,W[1],7,14,25,32,2);Ln(g,W[1],25,14,7,32,2);Ln(g,W[4],7,14,24,31,1);for(const[x,y]of[[5,13],[26,13],[5,32],[26,32]])Pp(g,DC.iron[2],x,y);}),
woodpile:()=>dN(16,16,g=>{const W=DC.wood;
 const log=(x,y)=>{E(g,'#4a3020',x,y,4.2,4.2);E(g,W[3],x,y,3.4,3.4);E(g,W[4],x-.5,y-.5,2.2,2.2);E(g,W[2],x,y,1.2,1.2);};
 R(g,'#4a3020',3,10,26,20);for(let y=12;y<30;y+=4)R(g,'#5a3a24',3,y,26,1);
 for(let i=0;i<4;i++)log(7+i*6,26);for(let i=0;i<3;i++)log(10+i*6,19);for(let i=0;i<2;i++)log(13+i*6,12);}),
rockgarden:()=>dN(32,32,g=>{
 R(g,'#7a7468',0,0,64,64);R(g,'#e8dcc0',2,2,60,60);
 for(let y=4;y<62;y+=3)for(let x=3;x<61;x++){const d1=Math.hypot(x-20,(y-22)*1.2),d2=Math.hypot(x-44,(y-42)*1.2),d=Math.min(d1,d2+2);if(Math.floor(d)%3==0)Pp(g,'#cdbf9e',x,y);}
 for(let x=0;x<64;x+=4){E(g,'#9a948a',x+2,1,2,1.4);E(g,'#9a948a',x+2,62.5,2,1.4);}for(let y=0;y<64;y+=4){E(g,'#9a948a',1,y+2,1.4,2);E(g,'#9a948a',62.5,y+2,1.4,2);}
 const rock=(x,y,rx,ry)=>{E(g,'#4a4744',x,y+1,rx,ry);E(g,'#7a766c',x,y,rx,ry);E(g,'#a8a398',x-rx*.3,y-ry*.35,rx*.55,ry*.45);Pp(g,'#d8d4c8',x-rx*.45,y-ry*.55);};
 rock(20,22,7,5);rock(44,42,5,4);rock(48,16,3.4,2.6);E(g,'#3a7a3c',24,26,3,1.4);E(g,'#56a04a',23,25.5,2,1);E(g,'#3a7a3c',40,46,2.4,1.2);},{outline:false}),
/* ---------- 길/바닥 (16x16) ---------- */
path_step:()=>dN(16,16,g=>{const s=(x,y,rx,ry)=>{E(g,'#5e5a52',x,y+1,rx,ry);E(g,'#a8a398',x,y,rx,ry);E(g,'#c4bfb2',x-1,y-1,rx*.7,ry*.6);Pp(g,'#e0dccf',x-rx*.5,y-ry*.4);Pp(g,'#8b877b',x+rx*.3,y+ry*.2);};
 s(10,9,7,5);s(23,20,6.4,4.6);s(9,25,4.4,3.4);}),
path_cobble:()=>dN(16,16,g=>{R(g,'#4a4640',0,0,32,32);const q=mulberry(19);
 for(let y=0;y<32;y+=7)for(let x=-(y/7%2)*4;x<32;x+=8){const cx=x+4+q()*1.4,cy=y+3.5,c=['#8b877b','#9a958a','#7e7a70','#a8a398'][q()*4|0];E(g,sh(c,.75),cx,cy+.6,3.8,3);E(g,c,cx,cy,3.6,2.8);Pp(g,sh(c,1.3),cx-2,cy-2);Pp(g,sh(c,1.15),cx-1,cy-2);}},{outline:false}),
path_brick:()=>dN(16,16,g=>{R(g,'#6a4a3a',0,0,32,32);const cols=['#c8784a','#b86a40','#d8885a','#a8603a'];let k=0;
 for(let y=0;y<32;y+=4)for(let x=-((y/4)%4)*2;x<32;x+=8){const c=cols[(k++)%4];if((y/4)%2==0){R(g,c,x,y,7,3);R(g,sh(c,1.2),x,y,7,1);}else{R(g,c,x+1,y,7,3);R(g,sh(c,1.2),x+1,y,7,1);}}},{outline:false}),
path_gravel:()=>dN(16,16,g=>{R(g,'#b8a888',0,0,32,32);const q=mulberry(23);for(let i=0;i<160;i++)Pp(g,['#d0c4a4','#9a8c70','#e0d6bc','#8a8070','#a89a7c'][q()*5|0],q()*32,q()*32);
 for(let i=0;i<7;i++){const x=q()*30+1,y=q()*30+1;E(g,'#7a7468',x,y+.5,1.6,1.2);E(g,'#b0aa9c',x,y,1.4,1);}},{outline:false}),
floor_checker:()=>dN(16,16,g=>{for(let y=0;y<2;y++)for(let x=0;x<2;x++){const w=(x+y)%2==0,c=w?'#ece6d8':'#3a3a44';R(g,c,x*16,y*16,16,16);R(g,w?'#ffffff':'#4e4e5a',x*16,y*16,16,1);R(g,w?'#ffffff':'#4e4e5a',x*16,y*16,1,16);R(g,w?'#c8c0b0':'#24242c',x*16,y*16+15,16,1);R(g,w?'#c8c0b0':'#24242c',x*16+15,y*16,1,16);
 Ln(g,w?'#d8d0c0':'#50505c',x*16+3,y*16+4+x*3,x*16+12,y*16+10-y*2);}},{outline:false}),
deck:()=>dN(16,16,g=>{const W=DC.wood;for(let y=0;y<32;y+=8){R(g,W[2],0,y,32,7);R(g,W[3],0,y,32,1);R(g,W[0],0,y+7,32,1);const o=(y/8%2)*12;R(g,W[1],o+10,y,1,7);for(const x of[2,o+13,28])if(x<32){Pp(g,'#3a2a1c',x,y+2);Pp(g,'#3a2a1c',x,y+5);}
 const q=mulberry(y+3);for(let i=0;i<4;i++)R(g,W[1],q()*28,y+2+q()*4|0,3,1);}},{outline:false}),
bridge:(m)=>{m=+m;const W=DC.wood;return dN(16,16,g=>{const vert=(AUTO(m,1)||AUTO(m,4))&&!(AUTO(m,2)||AUTO(m,8));
 if(vert){for(let y=0;y<32;y+=4){R(g,W[2],3,y,26,3);R(g,W[3],3,y,26,1);R(g,W[0],3,y+3,26,1);}}else{for(let x=0;x<32;x+=4){R(g,W[2],x,3,3,26);R(g,W[3],x,3,1,26);R(g,W[0],x+3,3,1,26);}R(g,'#3a2a1c',0,3,32,1);R(g,'#3a2a1c',0,28,32,1);}
 const rope='#d8c088',post=(x,y)=>{R(g,W[0],x,y,4,5);R(g,W[3],x,y,1,5);R(g,W[4],x,y,4,1);};
 if(!vert){if(!AUTO(m,1)){R(g,rope,0,2,32,1);post(1,0);post(25,0);}if(!AUTO(m,4)){R(g,rope,0,29,32,1);post(1,27);post(25,27);}}
 else{if(!AUTO(m,8)){R(g,rope,2,0,1,32);post(0,2);post(0,24);}if(!AUTO(m,2)){R(g,rope,29,0,1,32);post(27,2);post(27,24);}}},{outline:false});},
path_crystal:()=>dN(16,16,g=>{R(g,'#2a2a3a',0,0,32,32);for(let y=0;y<2;y++)for(let x=0;x<2;x++){R(g,'#4a4a5e',x*16+1,y*16+1,14,14);R(g,'#5e5e74',x*16+1,y*16+1,14,1);}
 const gem=(x,y)=>{Tri(g,'#3ab8e8',x,y-4,x-3,y,x+3,y);Tri(g,'#9af0ff',x,y-4,x-3,y,x,y);Tri(g,'#2a80c0',x-3,y,x+3,y,x,y+4);Pp(g,'#ffffff',x-1,y-2);};
 gem(16,16);gem(8,8);gem(24,24);gem(24,8);gem(8,24);R(g,'#7ae0ff',0,15,32,1);R(g,'#7ae0ff',15,0,1,32);},{outline:false}),
});
