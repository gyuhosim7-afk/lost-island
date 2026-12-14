'use strict';
/* ===== 블록 건축 (마인크래프트처럼 재료로 집을 직접 쌓기) — 시연판 =====
   타일마다 세 층: f(바닥) · w(벽·창문·문) · r(지붕). G.blk['x,y']={f,w,r} 로 저장된다.
   벽·창문은 막히고 문은 사람만 지나간다(동물은 못 들어옴). 바닥으로 이어진 공간이 벽/창문/문으로 빙 둘러싸이고,
   문이 하나 이상 있고, 안쪽 바닥 전부에 지붕이 덮이면 '방'이 되어 기존 나무집과 똑같이 실내로 친다
   (inHouse → 따뜻함 22°C, 비·눈·번개 차단, 침대 퀘스트 인정). */
const BLOCKS={
 wall_wood:{n:'판자 벽',L:'w',cost:{plank:2},mat:'wood'},
 wall_log:{n:'통나무 벽',L:'w',cost:{wood:3},mat:'log'},
 wall_stone:{n:'돌벽돌 벽',L:'w',cost:{brick:2},mat:'stone'},
 window:{n:'유리창',L:'w',cost:{glass:1,plank:1},mat:'wood',win:1},
 door:{n:'나무 문',L:'w',cost:{plank:3},mat:'wood',door:1},
 floor_wood:{n:'나무 마루',L:'f',cost:{plank:1}},
 floor_stone:{n:'돌 타일 바닥',L:'f',cost:{brick:1}},
 floor_carpet:{n:'카펫 바닥',L:'f',cost:{fiber:3}},
 roof_thatch:{n:'초가 지붕',L:'r',cost:{fiber:3,wood:1}},
 roof_wood:{n:'너와 지붕',L:'r',cost:{plank:1,wood:1}},
 roof_slate:{n:'돌기와 지붕',L:'r',cost:{brick:1}},
};
const BORDER=Object.keys(BLOCKS);
const LAYN={w:'벽',f:'바닥',r:'지붕'};

/* ===================== 스프라이트 (2배 해상도) ===================== */
const BWP={wood:{cap:['#5a3a20','#7a5232','#946840'],face:['#5a3a20','#7a5030','#9a6a3c','#b8844c','#d0a060']},
 log:{cap:['#4a3020','#6a4428','#7e5430'],face:['#4a3020','#6e4a2a','#8e6236','#a8784a','#c89660']},
 stone:{cap:['#5e5a52','#8b877b','#a8a398'],face:['#4a4744','#6a6660','#8b877b','#a8a398','#c4c0b4']}};
function wallFace(g,mat,y0,y1,m){const P=BWP[mat].face,W=!(m&8),Ea=!(m&2);
 if(mat=='wood'){for(let x=0;x<32;x+=8){R(g,(x/8)%2?P[3]:sh(P[3],.94),x,y0,8,y1-y0);R(g,P[4],x,y0,1,y1-y0);R(g,P[1],x+7,y0,1,y1-y0);for(let y=y0+5;y<y1;y+=11)Pp(g,P[1],x+3,y);R(g,sh(P[3],.85),x+2,y0+9+(x%3)*7,3,1);}
  R(g,P[1],0,y0,32,3);R(g,P[2],0,y0,32,1);R(g,P[1],0,y0+18,32,2);R(g,P[2],0,y0+18,32,1);R(g,P[1],0,y1-4,32,4);R(g,P[0],0,y1-1,32,1);if(W){R(g,P[0],0,y0,3,y1-y0);R(g,P[1],1,y0,1,y1-y0);}if(Ea){R(g,P[0],29,y0,3,y1-y0);R(g,P[1],30,y0,1,y1-y0);}}
 else if(mat=='log'){for(let y=y0;y<y1;y+=7){const h=Math.min(7,y1-y);R(g,P[2],0,y,32,h);R(g,P[4],0,y+1,32,1);R(g,P[3],0,y+2,32,1);R(g,P[1],0,y+h-2,32,1);R(g,P[0],0,y+h-1,32,1);
   if(W){E(g,P[3],2,y+3,2.6,3);E(g,P[4],2,y+3,1.4,1.6);Pp(g,P[1],2,y+3);}if(Ea){E(g,P[3],30,y+3,2.6,3);E(g,P[4],30,y+3,1.4,1.6);Pp(g,P[1],30,y+3);}}}
 else{R(g,P[0],0,y0,32,y1-y0);let k=0;for(let y=y0;y<y1;y+=6){const off=(k++%2)*6;for(let x=-off;x<32;x+=12){const x0=Math.max(0,x),x1=Math.min(32,x+11),c=(x*7+y*3)%5<2?P[2]:(x+y)%3?P[3]:P[2];R(g,c,x0,y,x1-x0,5);R(g,P[4],x0,y,x1-x0,1);R(g,P[1],x0,y+4,x1-x0,1);}}
  R(g,P[1],0,y1-2,32,2);}}
function wallCap(g,mat,h,m){const P=BWP[mat].cap;R(g,P[1],0,0,32,h);
 if(mat=='wood'){for(let y=3;y<h;y+=6)R(g,P[0],0,y,32,1);R(g,P[2],0,0,32,1);}
 else if(mat=='log'){for(let x=3;x<32;x+=7)R(g,P[0],x,0,1,h);for(let y=2;y<h;y+=9)R(g,P[2],2,y,28,1);}
 else{for(let y=0;y<h;y+=8){R(g,P[0],0,y+7,32,1);for(let x=((y/8)%2)*8;x<32;x+=16)R(g,P[0],x,y,1,8);}R(g,P[2],0,0,32,1);}
 if(!(m&1))R(g,sh(P[2],1.25),0,0,32,2);if(!(m&8))R(g,P[0],0,0,2,h);if(!(m&2))R(g,P[0],30,0,2,h);}
/* bw:재질:연결:종류(''|win|winN|door|doorO) — 논리 16x28, 바닥선이 타일 아래쪽 */
SPR.reg('bw',(mat,m,kind)=>{m=+m||0;kind=kind||'';return mkN(16,28,g=>{const S=m&4,vert=(m&1||m&4)&&!(m&2||m&8);
 if(S){wallCap(g,mat,56,m);
  if(kind.startsWith('win')){R(g,'#5a3a20',11,8,10,42);R(g,kind=='winN'?'#ffd890':'#9ad0e8',13,10,6,38);R(g,kind=='winN'?'#fff0c0':'#d8f4ff',14,12,2,10);}
  if(kind.startsWith('door')){R(g,'#7a5a3a',2,16,28,40);for(let y=18;y<56;y+=5)R(g,'#5a3e24',2,y,28,1);if(kind=='door')R(g,'#7a4e2c',13,14,6,42);else{R(g,'#7a4e2c',4,14,24,6);R(g,'#a8743c',4,14,24,1);}R(g,'#4a2e1a',13,14,6,1);}
  return;}
 wallCap(g,mat,16,m);
 if(kind.startsWith('door')&&vert){R(g,'#7a5a3a',2,16,28,40);for(let y=18;y<56;y+=5)R(g,'#5a3e24',2,y,28,1);if(kind=='door')R(g,'#7a4e2c',13,14,6,42);else{R(g,'#7a4e2c',4,14,24,6);R(g,'#a8743c',4,14,24,1);}return;}
 wallFace(g,mat,16,56,m);R(g,'rgba(0,0,0,.35)',0,16,32,2);
 if(kind.startsWith('win')){const N=kind=='winN';R(g,'#4a2e1a',6,22,20,22);R(g,N?'#ffcf70':'#8ac4e0',8,24,16,18);R(g,N?'#ffe8a8':'#b8e4f8',8,24,16,8);
  if(!N){Ln(g,'#e8f8ff',10,38,18,26);Ln(g,'#e8f8ff',13,40,21,28);}R(g,'#4a2e1a',15,24,2,18);R(g,'#4a2e1a',8,32,16,2);R(g,'#c8945a',5,43,22,3);R(g,'#e0b070',5,43,22,1);}
 if(kind.startsWith('door')){R(g,'#3a2414',6,19,20,37);if(kind=='door'){R(g,'#7a4e2c',8,21,16,35);for(let x=8;x<24;x+=4)R(g,'#5a3a20',x+3,21,1,35);R(g,'#5a3a20',8,30,16,2);R(g,'#5a3a20',8,44,16,2);R(g,'#a8743c',8,21,16,1);E(g,'#ffd84a',21,40,1.2,1.2);Pp(g,'#fff4a0',20,39);}
  else{R(g,'#1a120c',8,21,16,35);R(g,'#2e2014',8,48,16,8);R(g,'#7a4e2c',5,21,5,35);R(g,'#a8743c',5,21,1,35);E(g,'#ffd84a',8,40,1,1.2);}}
},{tex:.02});});
/* br:종류:연결 — 논리 16x24 (위 8px는 북쪽이 비었을 때만 쓰는 용마루 연장) */
const BRP={thatch:['#6a5020','#8a6a2a','#b0903a','#d0b050','#e8cc70'],wood:['#4a2a1a','#6a3a24','#8a4e30','#a8663e','#c4804e'],slate:['#2a3038','#3e4652','#566070','#6e7a8c','#8a98aa']};
SPR.reg('br',(t,m)=>{m=+m||0;const P=BRP[t];return mkN(16,24,g=>{const y0=m&1?16:0,y1=48;
 R(g,P[2],0,y0,32,y1-y0);
 for(let y=y0;y<y1;y+=6){const k=(y/6)%2;
  if(t=='thatch'){for(let x=0;x<32;x+=2){const h=4+((x*7+y)%3);R(g,(x+y)%4?P[2]:P[3],x,y,2,h);Pp(g,P[4],x,y);Pp(g,P[1],x,y+h-1);}R(g,P[1],0,y+5,32,1);}
  else if(t=='wood'){for(let x=-k*4;x<32;x+=8){R(g,P[2],x,y,7,6);R(g,P[3],x,y,7,1);R(g,P[1],x+7,y,1,6);R(g,P[0],x,y+5,8,1);if((x*3+y)%5==0)R(g,P[4],x+1,y+1,3,1);}}
  else{for(let x=-k*4;x<32;x+=8){E(g,P[2],x+4,y+3,4,3.4);E(g,P[3],x+3,y+2,2.6,1.6);Pp(g,P[4],x+2,y+1);R(g,P[0],x,y+5,8,1);}}}
 if(!(m&1)){R(g,P[0],0,0,32,3);R(g,P[4],0,0,32,1);R(g,P[1],0,3,32,1);}
 if(!(m&8)){R(g,P[1],0,y0,3,y1-y0);R(g,P[3],0,y0,1,y1-y0);}if(!(m&2)){R(g,P[0],29,y0,3,y1-y0);R(g,P[1],29,y0,1,y1-y0);}
 if(!(m&4)){R(g,P[0],0,y1-5,32,5);R(g,P[1],0,y1-5,32,1);for(let x=1;x<32;x+=4)Pp(g,P[3],x,y1-4);}
},{tex:.02,outline:false});});
SPR.reg('bf',t=>mkN(16,16,g=>{
 if(t=='floor_wood'){for(let y=0;y<32;y+=8){R(g,'#b8844c',0,y,32,8);R(g,'#d0a060',0,y,32,1);R(g,'#7a5030',0,y+7,32,1);const o=(y/8%2)*16;R(g,'#7a5030',(o+11)%32,y,1,7);R(g,'#7a5030',(o+27)%32,y,1,7);for(let i=0;i<3;i++)R(g,'#a87440',(i*11+y*3)%28,y+2+(i%3),4,1);}}
 else if(t=='floor_stone'){for(let y=0;y<2;y++)for(let x=0;x<2;x++){const c=(x+y)%2?'#a8a398':'#b8b3a6';R(g,'#6a6660',x*16,y*16,16,16);R(g,c,x*16+1,y*16+1,14,14);R(g,sh(c,1.15),x*16+1,y*16+1,14,1);R(g,sh(c,.85),x*16+1,y*16+14,14,1);Pp(g,sh(c,.9),x*16+5+y*4,y*16+7);}}
 else{R(g,'#8a2a30',0,0,32,32);R(g,'#a8343a',1,1,30,30);dith(g,'#9a2e34',0,0,32,32);for(let y=0;y<32;y+=8)for(let x=0;x<32;x+=8){const cx=x+4,cy=y+4;Pp(g,'#e8c040',cx,cy-2);Pp(g,'#e8c040',cx-2,cy);Pp(g,'#e8c040',cx+2,cy);Pp(g,'#e8c040',cx,cy+2);Pp(g,'#ffe080',cx,cy);}}
},{tex:.02,outline:false}));
/* 팔레트 아이콘 (정사각형) */
SPR.reg('bi',id=>{const d=BLOCKS[id],c=document.createElement('canvas');c.width=32;c.height=32;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 if(d.L=='w'){const s=SPR.get('bw:'+d.mat+':0:'+(d.win?'win':d.door?'door':''));g.drawImage(s,7,0,18,32);}
 else if(d.L=='f')g.drawImage(SPR.get('bf:'+id),0,0,32,32);else{const s=SPR.get('br:'+id.slice(5)+':0');g.drawImage(s,0,0,32,48);}
 return hdMark(c,16,16,2);});

/* ===================== 시스템 ===================== */
const BLK={on:false,sel:'wall_wood',rm:false,REACH:9,_g:null,dirty:true,rooms:[],roomOf:new Map(),roofComp:new Map(),list:[],fade:new Map(),drag:null,_okRooms:0,
 at(x,y){return G.blk&&G.blk[x+','+y];},
 solid(tx,ty,who){const b=G.blk[tx+','+ty];if(!b||!b.w)return false;return BLOCKS[b.w].door?who=='cre':true;},
 ensure(){if(this._g!==G||this.dirty)this.rebuild();},
 /* 방(실내) 판정 + 지붕 덩어리 계산 */
 rebuild(){this._g=G;this.dirty=false;const B=G.blk||(G.blk={});this.roomOf=new Map();this.rooms=[];this.roofComp=new Map();this.list=[];
  for(const k in B){const[x,y]=k.split(',').map(Number);this.list.push([x,y,B[k]]);}
  const vis=new Set();
  for(const k in B){const b=B[k];if(!b.f||b.w||vis.has(k))continue;const q=[k],reg=[],bd=new Set();vis.add(k);let leak=false,doors=0,roofed=true;
   while(q.length){const c=q.pop();reg.push(c);const[x,y]=c.split(',').map(Number);if(!B[c].r)roofed=false;
    for(const[dx,dy]of DV){const n=(x+dx)+','+(y+dy),nb=B[n];if(nb&&nb.w){if(!bd.has(n)){bd.add(n);if(BLOCKS[nb.w].door)doors++;}continue;}if(!nb||!nb.f){leak=true;continue;}if(!vis.has(n)){vis.add(n);q.push(n);}}}
   if(reg.length>220)leak=true;const room={id:this.rooms.length,ok:!leak&&roofed&&doors>0,tiles:reg,border:[...bd],doors,leak,roofed,size:reg.length};this.rooms.push(room);
   if(room.ok)for(const c of reg)this.roomOf.set(c,room);}
  let cid=0;for(const k in B){if(!B[k].r||this.roofComp.has(k))continue;const q=[k];this.roofComp.set(k,cid);while(q.length){const c=q.pop(),[x,y]=c.split(',').map(Number);for(const[dx,dy]of DV){const n=(x+dx)+','+(y+dy);if(B[n]&&B[n].r&&!this.roofComp.has(n)){this.roofComp.set(n,cid);q.push(n);}}}cid++;}},
 roomAt(tx,ty){this.ensure();return this.roomOf.get(tx+','+ty)||null;},
 okRooms(){return this.rooms.filter(r=>r.ok).length;},
 mask(x,y,l){const B=G.blk,f=(a,b)=>{const o=B[a+','+b];return!!(o&&o[l]);};return(f(x,y-1)?1:0)|(f(x+1,y)?2:0)|(f(x,y+1)?4:0)|(f(x-1,y)?8:0);},
 /* --- 그리기 --- */
 drawFloors(tx0,tx1,ty0,ty1){this.ensure();for(const[x,y,b]of this.list){if(!b.f||x<tx0-1||x>tx1+1||y<ty0-1||y>ty1+1)continue;CX.drawImage(SPR.get('bf:'+b.f),x*TS,y*TS);}},
 drawWalls(ents,lights,tx0,tx1,ty0,ty1){this.ensure();const[px,py]=pTile(),night=dayLight()<.45;
  for(const[x,y,b]of this.list){if(!b.w||x<tx0-1||x>tx1+1||y<ty0-1||y>ty1+3)continue;const d=BLOCKS[b.w],m=this.mask(x,y,'w');
   let kind='';if(d.win)kind=night?'winN':'win';else if(d.door)kind=Math.max(Math.abs(px-x),Math.abs(py-y))<=1?'doorO':'door';
   if(d.win&&night)lights.push([x*TS+8,(y+1)*TS-12,1.7*TS,'#ffcf80']);
   const img=SPR.get('bw:'+d.mat+':'+m+':'+kind),by=(y+1)*TS;ents.push([by-.4,()=>CX.drawImage(img,x*TS,by-28)]);}},
 hiddenComps(){const[px,py]=pTile(),s=new Set(),B=G.blk;const add=k=>{const c=this.roofComp.get(k);if(c!=null)s.add(c);};
  for(const[x,y]of[[px,py],[px,py-1]]){add(x+','+y);const rm=this.roomOf.get(x+','+y);if(rm){for(const k of rm.tiles)add(k);for(const k of rm.border)add(k);}}
  // 문간에 서 있으면 그 문이 붙은 방도 보이게
  const me=B[px+','+py];if(me&&me.w&&BLOCKS[me.w].door)for(const[dx,dy]of DV){const rm=this.roomOf.get((px+dx)+','+(py+dy));if(rm)for(const k of rm.tiles)add(k);}
  return s;},
 drawRoofs(tx0,tx1,ty0,ty1){this.ensure();const hid=this.hiddenComps();
  for(const c of new Set(this.roofComp.values())){const tgt=hid.has(c)?.1:1,cur=this.fade.get(c)??1;this.fade.set(c,cur+(tgt-cur)*.18);}
  for(const[x,y,b]of this.list){if(!b.r||x<tx0-1||x>tx1+1||y<ty0-1||y>ty1+2)continue;const a=this.fade.get(this.roofComp.get(x+','+y))??1;if(a<.02)continue;
   CX.globalAlpha=a;CX.drawImage(SPR.get('br:'+b.r.slice(5)+':'+this.mask(x,y,'r')),x*TS,y*TS-20);}CX.globalAlpha=1;},
 tileUnderMouse(){const m=RT.mouse;return[Math.floor(m.wx/TS),Math.floor(m.wy/TS)];},
 drawGhost(){if(UI.blocking())return;const[x,y]=this.tileUnderMouse(),d=BLOCKS[this.sel],a=.5+Math.sin(RT.time*6)*.15;
  if(this.rm){const b=this.at(x,y);CX.strokeStyle=`rgba(255,90,80,${a+.3})`;CX.lineWidth=1;CX.strokeRect(x*TS+.5,y*TS+.5,TS-1,TS-1);if(b){CX.fillStyle='rgba(255,60,60,.3)';const l=this.rmLayer(b);if(l=='w')CX.fillRect(x*TS,(y+1)*TS-28,TS,28);else if(l=='r')CX.fillRect(x*TS,y*TS-12,TS,16);else CX.fillRect(x*TS,y*TS,TS,TS);}return;}
  const why=this.can(this.sel,x,y),ok=!why;CX.globalAlpha=.6;
  if(d.L=='f')CX.drawImage(SPR.get('bf:'+this.sel),x*TS,y*TS);else if(d.L=='w')CX.drawImage(SPR.get('bw:'+d.mat+':'+this.mask(x,y,'w')+':'+(d.win?'win':d.door?'door':'')),x*TS,(y+1)*TS-28);else CX.drawImage(SPR.get('br:'+this.sel.slice(5)+':'+this.mask(x,y,'r')),x*TS,y*TS-20);
  CX.globalAlpha=1;CX.fillStyle=ok?'rgba(80,255,120,.25)':'rgba(255,60,60,.3)';CX.fillRect(x*TS,y*TS,TS,TS);CX.strokeStyle=ok?`rgba(140,255,160,${a+.3})`:`rgba(255,110,100,${a+.3})`;CX.lineWidth=1;CX.strokeRect(x*TS+.5,y*TS+.5,TS-1,TS-1);},
 /* --- 놓기 / 치우기 --- */
 can(id,x,y){const d=BLOCKS[id];if(!G||G.lk!='s')return'동굴에서는 블록을 놓을 수 없습니다';const L=surf();if(!L.in(x,y))return'범위 밖';
  const[px,py]=pTile();if(Math.max(Math.abs(x-px),Math.abs(y-py))>this.REACH)return'너무 멉니다 (가까이 가세요)';
  const t=L.t[L.i(x,y)];if(WATERY.has(t)||t==T.WALL||t==T.VOID)return'물이나 암벽 위에는 놓을 수 없습니다';
  const b=(G.blk||{})[x+','+y]||{};if(b[d.L])return`이미 ${LAYN[d.L]} 블록이 있습니다`;
  if(d.L!='r'){const o=L.o[L.i(x,y)];if(o&&((!OBJ[o].flat&&OBJ[o].key!='grass')||OBJ[o].act))return'장애물이 있습니다';if(nodeAt(x,y))return'장애물이 있습니다';}
  const bl=bldAt(x,y);
  if(d.L=='w'){if(bl)return'건물이 있습니다';if(!d.door){for(const[ox,oy]of[[-5,-3],[5,-3],[-5,0],[5,0]])if(Math.floor((G.p.x+ox)/TS)==x&&Math.floor((G.p.y+oy-.01)/TS)==y)return'플레이어가 서 있습니다';}}
  if(d.L=='f'&&bl&&(BLD[bl.t].floor||BLD[bl.t].house))return'바닥 건물이 있습니다';
  if(d.L=='r'&&bl&&BLD[bl.t].house)return'나무집 위에는 놓을 수 없습니다';
  if(!INV.has(d.cost))return'재료가 부족합니다';return null;},
 place(x,y,quiet){const id=this.sel,d=BLOCKS[id],why=this.can(id,x,y);if(why){if(!quiet){UI.toast(why,'warn');sfx('no');}return false;}
  INV.take(d.cost);const L=surf(),i=L.i(x,y);if(d.L!='r'){L.o[i]=0;L.resp=L.resp.filter(r=>r.i!=i);}
  const k=x+','+y;G.blk[k]=Object.assign(G.blk[k]||{},{[d.L]:id});this.changed();sfx('build');
  FXR.world('collectBurst',x*TS+8,(y+1)*TS-(d.L=='w'?14:d.L=='r'?16:4),{palette:rarRamp(0)});return true;},
 rmLayer(b){const sl=BLOCKS[this.sel].L;if(b[sl])return sl;return b.r?'r':b.w?'w':'f';},
 remove(x,y,quiet){const k=x+','+y,b=(G.blk||{})[k];if(!b){if(!quiet)sfx('no');return false;}const[px,py]=pTile();if(Math.max(Math.abs(x-px),Math.abs(y-py))>this.REACH){if(!quiet)UI.toast('너무 멉니다 (가까이 가세요)','warn');return false;}
  const l=this.rmLayer(b),id=b[l];delete b[l];if(!b.f&&!b.w&&!b.r)delete G.blk[k];const c=BLOCKS[id].cost;for(const it in c)INV.add(it,c[it],true);
  this.changed();sfx('break');floatText(`${BLOCKS[id].n} 회수`,'#ffe8a0');return true;},
 changed(){const before=this._okRooms;this.dirty=true;this.rebuild();const n=this.okRooms();
  if(n>before){G.flags.house=1;G.flags.blkhouse=1;UI.toast('방 완성! 벽·문·바닥·지붕으로 닫힌 이 공간은 따뜻한 실내가 됩니다.','big');FXR.screen('confetti',{});sfx('level');}
  this._okRooms=n;UI.dirty();this.renderBar();},
 /* --- 모드 / UI --- */
 toggle(v){if(!G||G.p.dead)return;const on=v==null?!this.on:!!v;if(on==this.on)return;if(on){if(G.lk!='s'){UI.toast('동굴에서는 블록 건축을 할 수 없습니다','warn');return;}if(UI.tab)UI.close();if(RT.place||RT.demolish||RT.moveMode)UI.cancelPlace();this.ensure();this._okRooms=this.okRooms();}
  this.on=on;this.drag=null;document.body.classList.toggle('blkmode',on);const mb=$('#mb-blk');if(mb)mb.classList.toggle('on',on);const tb=$('#tb-blk');if(tb)tb.classList.toggle('on',on);
  if(on){this.renderBar();UI.toast(document.body.classList.contains('touch')?'블록 건축: 땅을 탭하면 놓기 · 치우기 버튼을 켜고 탭하면 치우기 · 끌면 여러 칸':'블록 건축: 클릭으로 놓기(끌면 여러 칸) · 우클릭으로 치우기 · 1~0/휠 선택 · X 철거 전환 · G/Esc 끝내기');}else $('#blockbar').classList.remove('show');sfx('pick');},
 renderBar(force){const bar=$('#blockbar');if(!bar||!this.on)return;const sig=this.sel+this.rm+BORDER.map(id=>INV.has(BLOCKS[id].cost)?1:0).join('')+this.okRooms()+(this.rm?'':insHTML(BLOCKS[this.sel].cost));if(!force&&sig==this._sig&&bar.classList.contains('show'))return;this._sig=sig;const d=BLOCKS[this.sel];let h='<div class="bbrow">';let last='';
  BORDER.forEach((id,i)=>{const b=BLOCKS[id];if(last&&b.L!=last)h+='<i class="bsep"></i>';last=b.L;const has=INV.has(b.cost);
   h+=`<button class="bb ${id==this.sel&&!this.rm?'on':''} ${has?'':'poor'}" data-b="${id}" title="${esc(b.n)} (${i<10?(i+1)%10:''})">${img('bi:'+id,32)}<small>${i<10?(i+1)%10:''}</small></button>`;});
  h+=`<i class="bsep"></i><button class="bb rm ${this.rm?'on':''}" data-rm="1" title="철거 전환 (X)">치우기<small>X</small></button><button class="bb" data-close="1" title="끝내기 (G / Esc)">✕</button></div>`;
  const rs=this.rooms.filter(r=>r.ok).length;
  h+=`<div class="bbinfo">${this.rm?'<b class="no">철거 모드</b> — 블록을 누르면 재료가 모두 돌아옵니다':`<b>${esc(d.n)}</b> <span class="dim">${LAYN[d.L]}</span> ${insHTML(d.cost)}`}<span class="dim"> · 완성된 방 ${rs}</span></div>`;
  bar.innerHTML=h;bar.classList.add('show');},
 pick(i){const id=BORDER[(i+BORDER.length)%BORDER.length];if(!id)return;this.sel=id;this.rm=false;sfx('pick');this.renderBar();},
 act(e,first){const m=RT.mouse;m.x=e.clientX;m.y=e.clientY;m.wx=RT.cam.x+e.clientX/SCALE;m.wy=RT.cam.y+e.clientY/SCALE;const[x,y]=this.tileUnderMouse();
  const k=x+','+y;if(!first&&this.drag&&this.drag.last==k)return;if(this.drag)this.drag.last=k;
  if(this.drag&&this.drag.rm)this.remove(x,y,!first);else this.place(x,y,!first);},
 initInput(){
  document.addEventListener('pointerdown',e=>{if(!this.on||!G||e.target.id!='game'||UI.blocking())return;e.stopPropagation();e.preventDefault();initAudio();
   this.drag={rm:this.rm||e.button==2,last:null,id:e.pointerId};this.act(e,true);},true);
  document.addEventListener('pointermove',e=>{if(!this.on||!this.drag||e.pointerId!==this.drag.id||e.target.id!='game')return;this.act(e,false);},true);
  addEventListener('pointerup',()=>{this.drag=null;},true);addEventListener('pointercancel',()=>{this.drag=null;},true);
  document.addEventListener('wheel',e=>{if(!this.on||!G||e.target.id!='game'||UI.blocking())return;e.stopPropagation();this.pick(BORDER.indexOf(this.sel)+(e.deltaY>0?1:-1));},{capture:true,passive:true});
  addEventListener('keydown',e=>{if(!G||e.target.tagName=='INPUT'||UI.storyOn)return;const k=e.code;
   if(k=='KeyG'){if(!e.repeat)this.toggle();e.preventDefault();e.stopPropagation();return;}
   if(!this.on)return;
   if(k=='Escape'){this.toggle(false);e.preventDefault();e.stopPropagation();return;}
   if(UI.tab)return;
   if(/^Digit[0-9]$/.test(k)){const n=+k[5];this.pick(n==0?9:n-1);e.preventDefault();e.stopPropagation();return;}
   if(k=='Minus'){this.pick(10);e.stopPropagation();return;}
   if(k=='KeyX'){this.rm=!this.rm;sfx('pick');this.renderBar();e.stopPropagation();return;}},true);
  const bar=$('#blockbar');bar.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();e.stopPropagation();
   if(b.dataset.b){this.sel=b.dataset.b;this.rm=false;sfx('pick');this.renderBar();}else if(b.dataset.rm){this.rm=!this.rm;sfx('pick');this.renderBar();}else if(b.dataset.close)this.toggle(false);});
  const tb=$('#tb-blk');if(tb)tb.addEventListener('pointerdown',e=>{e.preventDefault();initAudio();this.toggle();});
  setInterval(()=>{if(this.on&&G){if(G.lk!='s'||G.p.dead)this.toggle(false);else this.renderBar();}},700);}
};
if(document.readyState=='loading')addEventListener('DOMContentLoaded',()=>BLK.initInput());else BLK.initInput();
