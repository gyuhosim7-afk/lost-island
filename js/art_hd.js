'use strict';
/* ===== 고밀도 픽셀 아트 (환경) — art_core의 기본 생성기를 덮어씀 =====
   광원: 왼쪽 위. 그림자는 푸른 기운, 하이라이트는 따뜻한 기운. 잎은 덩어리(클러스터) 단위로 셰이딩. */
const HP={
 summer:['#132c2c','#1a4234','#245a3a','#327641','#4a9447','#74b856','#b4e07a'],
 spring:['#152e2e','#1d4836','#28623c','#3a8044','#58a24c','#86c862','#c8ec8e'],
 autumn:['#2a1626','#4a2026','#7a3424','#a9522a','#cf7a30','#eaa63e','#f8d476'],
 winter:['#24303e','#3a4a5a','#56687a','#7a8e9e','#a6bac6','#d4e2ea','#ffffff'],
 jungle:['#0c2228','#11332f','#174636','#1f5e3c','#2e7a42','#4e9a4c','#86c062'],
 pine:['#0e2224','#143430','#1b4636','#255a3c','#347244','#4e8c4c','#7cae62'],
 snowpine:['#1e2a38','#2a4048','#36584e','#4a6e5a','#a8c0cc','#dce8f0','#ffffff'],
 rock:['#1e1e2a','#33333f','#4a4a56','#63636e','#7e7e88','#9c9ca4','#c4c4c8'],
 moss:['#1a3a2a','#24503a','#3a6e40','#5a8e48']};
const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
const hsh=(x,y,s)=>{let h=x*374761393+y*668265263+s*1442695041;h=(h^(h>>>13))*1274126177;return((h^(h>>>16))>>>0)/4294967296;};
/* 클러스터 캐노피: clumps=[{x,y,r}], pal 7톤 */
function canopy(g,W,H,clumps,pal,seed,o={}){const cl=clumps.slice().sort((a,b)=>a.y-b.y);let top=1e9,bot=-1e9;for(const c of cl){top=Math.min(top,c.y-c.r);bot=Math.max(bot,c.y+c.r);}
 const lobes=o.lobes||7,amp=o.amp==null?.13:o.amp;
 const inC=(c,x,y)=>{const dx=x+.5-c.x,dy=y+.5-c.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);const rr=c.r*(1+amp*Math.sin(a*lobes+c.ph)+amp*.5*Math.sin(a*lobes*2.3+c.ph*1.7));return d<=rr?d/rr:-1;};
 for(const c of cl)c.ph=c.ph==null?hsh(c.x|0,c.y|0,seed)*6.28:c.ph;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let fi=-1,fe=0;for(let i=cl.length-1;i>=0;i--){const e=inC(cl[i],x,y);if(e>=0){fi=i;fe=e;break;}}if(fi<0)continue;const c=cl[fi];
  const nx=(x+.5-c.x)/c.r,ny=(y+.5-c.y)/c.r;let t=3.2+(-nx*.6-ny*.8)*2.7-fe*fe*1.5-((y-top)/(bot-top+1))*1.1+(o.bright||0);
  // 뒤 덩어리와의 경계 = 접힘 그림자
  if(fe>.72){for(let j=fi-1;j>=0;j--)if(inC(cl[j],x,y)>=0){t-=fe>.86?2.4:1.3;break;}}
  // 아래쪽 덩어리에 가려지는 부분
  t+=(BAYER[y&3][x&3]/16-.47)*.8;const k=Math.max(0,Math.min(pal.length-1,Math.round(t)));g.fillStyle=pal[k];g.fillRect(x,y,1,1);
  if(k>=pal.length-2&&hsh(x,y,seed+3)<.07){g.fillStyle=pal[pal.length-1];g.fillRect(x,y,1,1);}}
}
function clumpsIn(r,n,cx,cy,rx,ry,r0,r1){const a=[];for(let i=0;i<n;i++){const t=r()*6.28,d=Math.sqrt(r());a.push({x:cx+Math.cos(t)*rx*d,y:cy+Math.sin(t)*ry*d,r:r0+r()*(r1-r0)});}return a;}
const BARK=['#1c1220','#2e1d22','#4a2e28','#6a4232','#8a5c3e','#a8784e'];
function bark(g,cx,y0,y1,w,r,o={}){const pal=o.pal||BARK;for(let y=y0;y<=y1;y++){const t=(y-y0)/(y1-y0+.01);let ww=w+(t>.8?(t-.8)*5*(o.flare||5):0);const l=Math.round(cx-ww/2),rr=Math.round(cx+ww/2);
  for(let x=l;x<=rr;x++){const u=(x-l)/(rr-l+.01);let k=4-u*3.2+(BAYER[y&3][x&3]/16-.5)*.8;if(hsh(x,(y/3)|0,7)<.18)k-=1;g.fillStyle=pal[Math.max(0,Math.min(5,Math.round(k)))];g.fillRect(x,y,1,1);}}
 if(o.roots)for(let i=0;i<o.roots;i++){const s=i%2?1:-1,len=3+r()*5;for(let k=0;k<len;k++){g.fillStyle=pal[k<2?3:2];g.fillRect(Math.round(cx+s*(w/2+k)),y1-Math.round(k*.4),2,1);}}}
function branch(g,x0,y0,x1,y1,w){for(let i=0;i<=20;i++){const t=i/20,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;g.fillStyle=BARK[3];g.fillRect(Math.round(x),Math.round(y),w,w);g.fillStyle=BARK[2];g.fillRect(Math.round(x),Math.round(y)+w,w,1);}}
const outl={shade:false};
/* --- 나무 --- */
SPR.reg('tree',(v,season)=>{v=+v;const r=mulberry(v*131+17),P=HP[season]||HP.summer,W=48,Hh=62;return mkS(W,Hh,g=>{
 bark(g,24,30,Hh-3,6,r,{roots:4,flare:4});branch(g,24,36,15,26,2);branch(g,25,34,33,24,2);
 const cl=clumpsIn(r,8,24,22,13,11,7,10);cl.push({x:23,y:11,r:9},{x:12,y:25,r:8.5},{x:36,y:25,r:8.5},{x:24,y:31,r:9});canopy(g,W,Hh,cl,P,v*7+1);
 if(season=='spring')for(let i=0;i<28;i++){const x=6+r()*36,y=6+r()*30;if(g.getImageData(x|0,y|0,1,1).data[3]){Pp(g,i%4?'#ffc4dc':'#fff0f6',x,y);if(i%3==0)Pp(g,'#e890b8',x+1,y);}}
 if(season=='autumn')for(let i=0;i<10;i++)Pp(g,'#f8d476',6+r()*36,6+r()*28);
 if(season=='winter')for(const c of cl)if(c.y<26)E(g,'rgba(255,255,255,.85)',c.x-1,c.y-c.r*.55,c.r*.7,1.6);
 if(v==2&&season!='winter')for(let i=0;i<7;i++){const x=10+r()*28,y=12+r()*18;Pp(g,'#e8403a',x,y);Pp(g,'#ff9a7a',x,y-1);}},outl);});
SPR.reg('bigtree',(season)=>{const r=mulberry(991),P=HP[season]||HP.summer,W=96,Hh=112;return mkS(W,Hh,g=>{
 bark(g,48,52,Hh-4,14,r,{roots:8,flare:9});branch(g,46,62,26,44,3);branch(g,50,60,72,42,3);branch(g,48,58,48,40,3);
 for(let i=0;i<14;i++)Pp(g,HP.moss[2+(i&1)],42+r()*12,70+r()*30);
 const cl=clumpsIn(r,18,48,38,32,24,11,16);cl.push({x:48,y:18,r:14},{x:22,y:46,r:12},{x:74,y:46,r:12},{x:48,y:56,r:12});canopy(g,W,Hh,cl,P,77,{bright:-.2});
 if(season=='winter')for(const c of cl)if(c.y<45)E(g,'rgba(255,255,255,.85)',c.x-1,c.y-c.r*.55,c.r*.7,2.2);
 for(let i=0;i<16;i++){const x=12+r()*72,y=56+r()*14;for(let k=0;k<4+r()*10;k++)Pp(g,k%3?P[3]:P[4],x,y+k);}},outl);});
SPR.reg('jungletree',(v)=>{v=+v;const r=mulberry(v*53+5),P=HP.jungle,W=60,Hh=76;return mkS(W,Hh,g=>{
 bark(g,30,30,Hh-3,6,r,{roots:6,flare:7,pal:['#14121a','#22201e','#3a3226','#54482e','#6e5e3a','#8a7648']});
 const cl=clumpsIn(r,10,30,21,23,10,8,11);cl.push({x:8,y:28,r:7},{x:52,y:28,r:7},{x:30,y:12,r:9});canopy(g,W,Hh,cl,P,v*3+11,{lobes:9,amp:.16});
 for(let i=0;i<9;i++){const x=6+r()*48|0;let y=28+r()*6|0;const len=8+r()*20;for(let k=0;k<len;k++){Pp(g,k%4==3?P[5]:P[3],x+Math.round(Math.sin(k*.4)*.6),y+k);}Pp(g,P[5],x-1,y+len);Pp(g,P[5],x+1,y+len);}
 if(v==1)for(let i=0;i<6;i++){const x=8+r()*44,y=14+r()*16;Pp(g,'#ff6a9a',x,y);Pp(g,'#ffd0e0',x,y-1);Pp(g,'#ff6a9a',x+1,y);}},outl);});
SPR.reg('pine',(snow)=>{snow=+snow;const r=mulberry(41+snow),P=snow?HP.snowpine:HP.pine,W=36,Hh=62;return mkS(W,Hh,g=>{
 bark(g,18,42,Hh-3,4,r,{roots:2,flare:3});for(let k=0;k<6;k++){const y=5+k*7.4,hw=4+k*2.4,cl=[];for(let i=-hw;i<=hw+.1;i+=hw/2.2)cl.push({x:18+i+(r()-.5)*1.5,y:y+3+Math.abs(i)*.45+(r()-.5),r:3.6+k*.35});cl.push({x:18,y:y+1,r:3+k*.4});
  canopy(g,W,Hh,cl,P,snow*5+3+k,{lobes:6,amp:.22,bright:snow?.8:.1});}},outl);});
SPR.reg('bush',(season)=>{const r=mulberry(57),P=HP[season]||HP.summer;return mkS(24,20,g=>{canopy(g,24,20,[{x:7,y:12,r:6},{x:16,y:12,r:6.5},{x:12,y:8,r:6},{x:12,y:14,r:6}],P,5,{lobes:8});
 if(season=='winter')E(g,'#fff',12,4,5,1.5);},outl);});
SPR.reg('berrybush',(season,full)=>{full=+full;const r=mulberry(63),P=HP[season=='winter'?'winter':'summer'];return mkS(24,22,g=>{canopy(g,24,22,[{x:7,y:14,r:6},{x:17,y:14,r:6},{x:12,y:9,r:6.5},{x:12,y:15,r:6}],P,9,{lobes:8});
 if(full)for(let i=0;i<11;i++){const x=4+r()*16|0,y=5+r()*13|0;Pp(g,'#3a1a5a',x+1,y+1);R(g,'#7a3ab8',x,y,2,2);Pp(g,'#e8c0ff',x,y);}},outl);});
SPR.reg('rock',(big)=>{big=+big;const r=mulberry(23+big),W=big?36:20,Hh=big?30:16;return mkS(W,Hh,g=>{
 const cl=big?[{x:12,y:18,r:10},{x:24,y:17,r:11},{x:18,y:12,r:10},{x:28,y:22,r:7}]:[{x:8,y:10,r:6},{x:13,y:10,r:5.5},{x:10,y:8,r:5}];canopy(g,W,Hh,cl,HP.rock,big+31,{lobes:3,amp:.08,bright:.4});
 for(let i=0;i<(big?3:1);i++){let x=W*.3+r()*W*.4|0,y=Hh*.35+r()*Hh*.3|0;for(let k=0;k<5;k++){Pp(g,HP.rock[1],x,y);x+=r()<.5?1:0;y+=1;}}
 for(let i=0;i<(big?20:8);i++){const x=W*.2+r()*W*.5,y=Hh*.15+r()*Hh*.2;if(g.getImageData(x|0,y|0,1,1).data[3])Pp(g,HP.moss[1+(i%3)],x,y);}},outl);});
/* --- 지형 타일 --- */
const GP={spring:['#2c6a3a','#367a3e','#428c44','#52a04a','#68b452','#8ccc66'],summer:['#24603a','#2c6e3c','#367e40','#448f44','#58a44a','#7cbc5a'],
 autumn:['#5a5a30','#6a6834','#7c7838','#908a3e','#a89c46','#c4b456'],winter:['#5a7078','#6a8088','#7a9096','#8ea2a6','#a6b8b8','#c6d4d0'],
 jungle:['#14402e','#1a4c32','#205838','#28663c','#337640','#448a48'],swamp:['#2c3a2c','#34442e','#3c4e32','#465a36','#52663c','#647444']};
const SP={sand:['#c8a868','#d6b878','#e2c88a','#ecd69c','#f4e2b0','#fbefc8'],desert:['#b8864e','#c89858','#d6a864','#e2b872','#ecc886','#f6daa0'],
 dirt:['#4a3026','#5a3a2c','#6c4632','#7e543a','#906444','#a67852'],snow:['#a8bccc','#bccee0','#cedcea','#dfe9f2','#eef4f8','#ffffff'],path:['#6a6470','#7c7680','#8e8892','#a29ca4','#b6b0b6','#cac4c8']};
function texture(g,pal,r,o={}){for(let y=0;y<16;y++)for(let x=0;x<16;x++){let t=2.4+(hsh(x>>1,y>>1,o.s||1)-.5)*1.6+(hsh(x,y,(o.s||1)+9)-.5)*.9+(BAYER[y&3][x&3]/16-.5)*.6;g.fillStyle=pal[Math.max(0,Math.min(pal.length-1,Math.round(t)))];g.fillRect(x,y,1,1);}}
function blades(g,pal,r,n){for(let i=0;i<n;i++){const x=rint(r,0,15),y=rint(r,2,15),h=1+(r()*3|0);const c=r()<.5?pal[4]:pal[5];for(let k=0;k<h;k++)Pp(g,k==h-1?c:pal[3],x+(k==h-1&&r()<.4?(r()<.5?-1:1):0),y-k);Pp(g,pal[1],x,y+1);}}
const _tileOld=SPR.gens.tile;
SPR.reg('tile',(name,v,season)=>{const vv=+v||0,r=mulberry(vv*977+TNAME.indexOf(name)*131+(season||'').length*7);
 if(name=='grass'||name=='jungle'||name=='swamp'){const pal=name=='grass'?GP[season||'summer']:GP[name];return mkS(16,16,g=>{texture(g,pal,r,{s:vv+3});blades(g,pal,r,name=='grass'?9:6);
   if(name=='swamp'&&vv<2){E(g,'#1e3a3c',4+r()*8,4+r()*8,3.5,2.2);E(g,'#2e5658',3+r()*8,3+r()*8,1.5,.8);}
   if(name=='jungle'&&vv&1)for(let i=0;i<4;i++){const x=r()*14,y=r()*14;Pp(g,'#5a4a2a',x,y);Pp(g,'#7a6236',x+1,y);}},false);}
 if(SP[name]){const pal=SP[name];return mkS(16,16,g=>{texture(g,pal,r,{s:vv+TNAME.indexOf(name)});
   if(name=='sand'||name=='desert'){for(let i=0;i<2;i++){const y=rint(r,2,13),x=rint(r,0,6);R(g,pal[1],x,y+1,7,1);R(g,pal[4],x+1,y,5,1);}if(r()<.5){const x=rint(r,2,13),y=rint(r,2,13);Pp(g,'#8a7a6a',x,y);Pp(g,'#c8bcac',x,y-1);}}
   if(name=='dirt')for(let i=0;i<3;i++){const x=rint(r,1,13),y=rint(r,1,13);R(g,pal[4],x,y,2,1);Pp(g,pal[0],x,y+1);Pp(g,pal[0],x+1,y+1);}
   if(name=='path')for(let i=0;i<4;i++){const x=rint(r,1,12),y=rint(r,1,12);E(g,pal[4],x+1.5,y+1.5,2.4,1.8);R(g,pal[5],x+1,y,2,1);R(g,pal[1],x,y+3,3,1);}
   if(name=='snow'&&r()<.6){const x=rint(r,2,12),y=rint(r,2,12);R(g,pal[2],x,y,4,1);R(g,'#ffffff',x+1,y-1,3,1);}},false);}
 if(name=='water'||name=='deep'||name=='pond'){const ph=vv,base=name=='deep'?['#123060','#163a70','#1a4680','#20528e']:name=='pond'?['#1a5a6a','#20707a','#28828a','#3a9898']:['#185a8a','#1c6a9a','#227aa8','#2c8ab4'];
  return mkS(16,16,g=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const t=1.5+Math.sin((x+ph*2)*.5+y*.35)*.6+Math.sin((y-ph)*.7-x*.2)*.5+(BAYER[y&3][x&3]/16-.5)*.7;g.fillStyle=base[Math.max(0,Math.min(3,Math.round(t)))];g.fillRect(x,y,1,1);}
   for(let i=0;i<3;i++){const x=(i*6+ph*3)%14,y=(i*5+ph*2+3)%15;R(g,'rgba(200,240,255,.55)',x,y,2+(i&1),1);}
   if(name=='pond'&&vv==1){E(g,'#2e6e3a',11,5,2.5,1.7);E(g,'#4a9a4a',10.5,4.6,1.5,1);Pp(g,'#ffb0d0',11,4);}},false);}
 return _tileOld(name,v,season);});
// 해안 거품: 얕은 물빛 + 물보라
SPR.reg('foam',(m,fr)=>{m=+m;fr=+fr;return mkS(16,16,g=>{const sides=[[1,(x,d)=>[x,d]],[2,(x,d)=>[15-d,x]],[4,(x,d)=>[x,15-d]],[8,(x,d)=>[d,x]]];
 for(const[b,f]of sides){if(!(m&b))continue;for(let x=0;x<16;x++){const wv=2+Math.round(Math.sin(x*.8+fr*1.6)*1.1+hsh(x,b,fr)*.8);for(let d=0;d<wv+3;d++){const[px,py]=f(x,d);g.fillStyle=d<wv-1?'rgba(250,255,255,.85)':d<wv?'rgba(200,245,250,.6)':'rgba(120,220,230,.28)';g.fillRect(px,py,1,1);}}}},false);});
/* 지면 장식(풀꽃/고사리/클로버/조약돌) */
SPR.reg('gdeco',(v,season)=>{v=+v;const r=mulberry(v*71+3),P=season=='jungle'?HP.jungle:HP[season]||HP.summer,fl=['#f4f0ff','#ffd84a','#c890ff','#ff8ab0','#8ac8ff'];return mkS(16,16,g=>{
 const k=v%8;if(season=='winter'&&k<5){R(g,'#ffffff',4+r()*6,9,3,1);return;}
 if(k<=1){for(let i=0;i<5;i++){const a=-2.4+i*.55,len=4+r()*2;for(let s=0;s<len;s++){const x=8+Math.cos(a)*s*1.1,y=12+Math.sin(a)*s*.9;Pp(g,s>len-2?P[5]:P[4],x,y);if(s%2)Pp(g,P[3],x+(a<-1.57?-1:1),y);}}}
 else if(k==2){for(let i=0;i<4;i++){const x=3+r()*9,y=6+r()*6;R(g,P[4],x,y,2,2);Pp(g,P[5],x,y);Pp(g,P[2],x+1,y+2);}}
 else if(k<=4){const c=fl[(v*3+k)%fl.length];for(let i=0;i<3;i++){const x=3+r()*10|0,y=5+r()*7|0;Ln(g,P[3],x,y+1,x,y+3);Pp(g,c,x-1,y);Pp(g,c,x+1,y);Pp(g,c,x,y-1);Pp(g,c,x,y+1);Pp(g,'#ffe680',x,y);}}
 else if(k==5){for(let i=0;i<3;i++){const x=3+r()*10,y=8+r()*5;R(g,'#7a7a86',x,y,2,1);Pp(g,'#b4b4c0',x,y-1);}}
 else{const x=8,y=13;for(let s=0;s<6;s++){Pp(g,P[3],x,y-s);if(s>1){Pp(g,P[4],x-1-(s&1),y-s);Pp(g,P[4],x+1+(s&1),y-s);}}Pp(g,P[5],x,y-6);}
},{shade:false});});
/* 지형 경계 프린지: 우선순위가 높은 지형이 낮은 지형 위로 부드럽게 넘침 */
const TPRI={water:.5,sand:1,desert:1,dirt:2,path:2,snow:3,swamp:3,grass:4,jungle:5};
SPR.reg('fringe',(name,side,season)=>{side=+side;const src=SPR.get('tile:'+name+':0'+(name=='grass'?':'+season:'')),[c,g]=mk(16,16);g.drawImage(src,0,0);const id=g.getImageData(0,0,16,16),d=id.data;
 const pal=name=='grass'?GP[season]:GP[name]||SP[name];
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){const along=side==1||side==4?x:y,dist=side==1?y:side==4?15-y:side==8?x:15-x;const depth=2.2+Math.sin(along*.9+side)*1.2+hsh(along,side,3)*1.6;const i=(y*16+x)*4;
  if(dist>depth)d[i+3]=0;else if(dist>depth-1&&pal){const e=H(pal[1]);d[i]=e[0];d[i+1]=e[1];d[i+2]=e[2];}}
 g.putImageData(id,0,0);return c;});
/* --- 동굴 --- */
const CP=['#16121e','#1e1828','#272033','#312a3e','#3d354b','#4c435a'];
const _tile2=SPR.gens.tile;
SPR.reg('tile',(name,v,season)=>{if(name!='cave'&&name!='wall')return _tile2(name,v,season);const vv=+v||0,r=mulberry(vv*313+(name=='wall'?77:5));
 if(name=='cave')return mkS(16,16,g=>{R(g,CP[1],0,0,16,16);const st=[];for(let i=0;i<6;i++)st.push({x:(i%3)*5.5+2+r()*2,y:Math.floor(i/3)*8+3+r()*3,rx:2.2+r()*1.4,ry:1.8+r()*1.2});
  for(const s of st){E(g,CP[0],s.x+.5,s.y+.8,s.rx+.4,s.ry+.4);E(g,CP[2],s.x,s.y,s.rx,s.ry);E(g,CP[3],s.x-.6,s.y-.5,s.rx*.6,s.ry*.55);Pp(g,CP[4],s.x-1,s.y-1);}
  if(r()<.3)Pp(g,'#5ae0ff',r()*15,r()*15);},false);
 return mkS(16,16,g=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let t=1.2+(hsh(x>>2,y>>1,vv+40)-.5)*1.6+(BAYER[y&3][x&3]/16-.5)*.6-(y/16)*.6;g.fillStyle=['#0c0a12','#14101c','#1c1726','#252032','#2f2a3e'][Math.max(0,Math.min(4,Math.round(t)))];g.fillRect(x,y,1,1);}
  for(let i=0;i<3;i++){const x=r()*14|0,y=r()*14|0;R(g,'#3a3350',x,y,2,1);Pp(g,'#0a0810',x,y+1);}},false);});
const GLOWC=['#5ae8ff','#ffa040','#c070ff','#7aff9a'];
SPR.reg('cdeco',(v)=>{v=+v;const r=mulberry(v*97+11);return mkS(16,16,g=>{const k=v%12;
 if(k<=2){for(let i=0;i<2+k;i++){const x=3+r()*9,y=7+r()*6;E(g,CP[3],x,y,2,1.4);Pp(g,CP[5],x-1,y-1);}}
 else if(k<=6){const c=GLOWC[k-3];for(let i=0;i<3;i++){const x=4+r()*8|0,y=9+r()*5|0,h=2+(r()*3|0);R(g,'#c8c0d0',x,y-h,1,h);E(g,sh(c,.6),x+.5,y-h,2.2,1.3);E(g,c,x+.3,y-h-.3,1.6,.9);Pp(g,'#ffffff',x,y-h-1);}}
 else if(k<=8){const c=k==7?'#b060ff':'#ff6a9a';for(let i=0;i<3;i++){const x=4+r()*8|0,h=3+(r()*5|0),y=13;Tri(g,sh(c,.6),x-1,y,x+2,y,x,y-h);Ln(g,sh(c,1.5),x,y-h+1,x,y-1);}}
 else if(k==9){for(let i=0;i<10;i++)Pp(g,['#24503a','#3a6e40','#5a8e48'][i%3],3+r()*10,8+r()*6);}
 else if(k==10){for(let i=0;i<5;i++){const a=-2.6+i*.5;for(let s=0;s<6;s++)Pp(g,s>4?'#5ab0a0':'#2a6a6a',8+Math.cos(a)*s,13+Math.sin(a)*s*.9);}}
 else{R(g,'#d8d0c0',4,11,7,1);Pp(g,'#d8d0c0',3,10);Pp(g,'#d8d0c0',11,12);E(g,'#d8d0c0',12,9,1.6,1.4);Pp(g,'#1a1420',12,9);}
},{shade:false});});

/* ===== HD 마감 패스: 생물·플레이어·건물 =====
   1) 색 경계 안쪽 윤곽선  2) 가장자리 거리 기반 입체 음영(왼쪽 위 광원, 디더링)  3) 미세 질감  4) 색 윤곽선 */
function finHD(cv,o={}){const g=cv.getContext('2d'),w=cv.width,h=cv.height,id=g.getImageData(0,0,w,h),d=id.data,out=new Uint8ClampedArray(d);
 const A=(x,y)=>x<0||y<0||x>=w||y>=h?0:d[(y*w+x)*4+3],lum=i=>d[i]*.3+d[i+1]*.59+d[i+2]*.11,seed=o.seed||7,tex=o.tex==null?.035:o.tex;
 const run=(x,y,dx,dy)=>{let n=0;while(n<4){x+=dx;y+=dy;if(A(x,y)<=20)break;n++;}return n;};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(d[i+3]<=20)continue;
  let f=1;const L0=lum(i);
  // 안쪽 윤곽: 오른쪽/아래 이웃이 확연히 밝으면 이 픽셀을 어둡게 (어두운 쪽에 선)
  for(const[dx,dy]of[[1,0],[0,1],[-1,0],[0,-1]]){if(A(x+dx,y+dy)>20){const j=((y+dy)*w+x+dx)*4;if(lum(j)-L0>46){f*=.8;break;}}}
  // 입체 음영
  const up=run(x,y,0,-1),lf=run(x,y,-1,0),dn=run(x,y,0,1),rt=run(x,y,1,0),b=BAYER[y&3][x&3]/16;
  const tl=Math.min(up,lf+1),br=Math.min(dn,rt+1);
  if(tl==0)f*=1.22;else if(tl==1)f*=b<.5?1.12:1.04;else if(tl==2&&b<.25)f*=1.05;
  if(br==0)f*=.72;else if(br==1)f*=b<.5?.84:.92;else if(br==2&&b<.3)f*=.94;
  if(tex)f*=1+(hsh(x,y,seed)-.5)*2*tex;
  for(let c=0;c<3;c++){const v=d[i+c];out[i+c]=f>1?v+(255-v)*Math.min(1,(f-1)*1.15):v*f;}
  // 그림자 쪽은 살짝 푸르게, 밝은 쪽은 따뜻하게
  if(f<.9){out[i+2]=Math.min(255,out[i+2]+8);}else if(f>1.1){out[i]=Math.min(255,out[i]+6);}}
 if(o.outline!==false)for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(d[i+3]>20)continue;let nb=-1;
  if(A(x,y-1)>20)nb=((y-1)*w+x)*4;else if(A(x,y+1)>20)nb=((y+1)*w+x)*4;else if(A(x-1,y)>20)nb=(y*w+x-1)*4;else if(A(x+1,y)>20)nb=(y*w+x+1)*4;
  if(nb>=0){out[i]=d[nb]*.25+8;out[i+1]=d[nb+1]*.22+6;out[i+2]=d[nb+2]*.28+14;out[i+3]=255;}}
 g.putImageData(new ImageData(out,w,h),0,0);return cv;}
/* 생물: HD 마감 */
SPR.reg('cre',(id,dir,f)=>{const c=COLL_BY_ID[id],sp=c.cre;return finHD(mkS(sp.W,sp.W,g=>creDraw(g,sp,+dir,+f),false),{seed:c.seed||3,tex:.05});});
/* 플레이어: 프레임마다 HD 마감 */
SPR.reg('player',()=>{const[c,g]=mk(PW*4,PH*PANIMS.length*4);
 PANIMS.forEach(([an,n],a)=>{for(let d=0;d<4;d++)for(let f=0;f<n;f++){const[fc,fg]=mk(PW,PH);drawPlayer(fg,d,an,f);finHD(fc,{tex:.025});
  if(an=='hit'&&f==1)g.drawImage(tint(fc,'#ff3030',.55),f*PW,(a*4+d)*PH);else g.drawImage(fc,f*PW,(a*4+d)*PH);}});return c;});
/* 건물: mkS가 finHD를 쓰도록 잠시 전환 */
let FIN_HD=false;
const _mkS0=mkS;mkS=function(w,h,fn,o){if(!FIN_HD)return _mkS0(w,h,fn,o);const[c,g]=mk(w,h);fn(g,c);if(o!==false)finHD(c,Object.assign({tex:.04},o||{}));return c;};
SPR.reg('bld',(t,rot,f)=>{FIN_HD=true;try{return BGEN[t](rot||0,f==null?0:f);}finally{FIN_HD=false;}});
/* 고대 나무 (신전 숲의 수호목): 클러스터 캐노피 + 빛나는 수액 */
SPR.reg('ancienttree',()=>{const r=mulberry(77),W=88,Hh=104,P=['#0c2430','#103a44','#155a5c','#1d7a72','#2aa08e','#5ad0b4','#b8f8e4'];return mkS(W,Hh,g=>{
 bark(g,44,50,Hh-4,16,r,{roots:10,flare:10,pal:['#141018','#241c22','#3a2e2e','#54443a','#6e5c48','#8a765a']});branch(g,42,60,20,44,3);branch(g,46,58,70,40,3);
 for(let i=0;i<5;i++){const x=36+i*4;for(let y=62;y<Hh-8;y++)if(hsh(x,y,5)<.8)Pp(g,y%6<3?'#5af0d8':'#2ab8a8',x+Math.round(Math.sin(y*.3+i)*.7),y);}
 const cl=clumpsIn(r,20,44,36,34,26,10,15);cl.push({x:44,y:14,r:13},{x:16,y:40,r:12},{x:72,y:40,r:12});canopy(g,W,Hh,cl,P,177,{bright:-.1});
 for(let i=0;i<46;i++){const x=6+r()*76,y=4+r()*60;if(hsh(x|0,y|0,9)<.5){Pp(g,i%3?'#fff8c0':'#ffffff',x,y);if(i%5==0){Pp(g,'#fff0a0',x-1,y);Pp(g,'#fff0a0',x+1,y);Pp(g,'#fff0a0',x,y-1);Pp(g,'#fff0a0',x,y+1);}}}
 for(let i=0;i<10;i++){const x=14+r()*60;let y=54+r()*8;for(let k=0;k<6+r()*12;k++)Pp(g,k%3?P[3]:P[5],x,y+k);}});});
