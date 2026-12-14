'use strict';
/* ===== 새 장면 요소 (VFX Vault 유료 세트의 분위기를 참고해 새로 그린 오리지널 아트, 2배 해상도) =====
   휘두르기 궤적 · 위험 원(공격 예고) · 요리 삼각대와 솥 · 연못 연잎/연꽃 · 장미 덤불 · 전설 장신구 궤도 파편 · 고대수 빛잎 */
/* 2배 해상도 캔버스에 그리기: fn(g)는 고해상도 좌표(논리 크기의 2배) */
function mkN(w,h,fn,o){const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const g=c.getContext('2d');g.imageSmoothingEnabled=false;fn(g);if(o)finHD(c,o);return hdMark(c,w,h,2);}
const rgba=(h,a)=>{const[r,g,b]=H(h);return`rgba(${r},${g},${b},${a})`;};
/* --- 휘두르기 궤적 (오른쪽을 보는 기준, 3프레임) --- */
SPR.reg('swing',(col,f)=>{f=+f;col='#'+col;const lt=sh(col,1.5),dk=sh(col,.55),dd=sh(col,.32);return mkN(34,34,g=>{const cx=34,cy=34,D=Math.PI/180;
 const head=[-30,35,85][f]*D,tail=[-95,-80,-10][f]*D,fade=[1,1,.5][f];
 for(let y=0;y<68;y++)for(let x=0;x<68;x++){const dx=x+.5-cx,dy=y+.5-cy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);if(a<tail||a>head)continue;
  const t=(a-tail)/(head-tail),r0=17-t*3,r1=21+t*9;if(d<r0||d>r1)continue;const u=(d-r0)/(r1-r0),al=fade*Math.min(1,.15+t*1.1);
  const c=u>.82?'#ffffff':u>.6?lt:u>.3?col:u>.12?dk:dd;g.fillStyle=rgba(c,Math.min(1,al*(u>.12?1:.8)));g.fillRect(x,y,1,1);}
 // 속도선
 for(let k=0;k<3;k++){const a=head-(.25+k*.22),rr=31+k;for(let j=0;j<5;j++){const aa=a-j*.04;g.fillStyle=rgba('#ffffff',fade*(.7-j*.13));g.fillRect(Math.round(cx+Math.cos(aa)*rr),Math.round(cy+Math.sin(aa)*rr),1,1);}}
 if(f<2){const ex=Math.round(cx+Math.cos(head-.05)*28),ey=Math.round(cy+Math.sin(head-.05)*28);g.fillStyle='#ffffff';g.fillRect(ex-2,ey,5,1);g.fillRect(ex,ey-2,1,5);g.fillStyle=rgba(lt,.8);g.fillRect(ex-1,ey-1,3,3);}});});
/* --- 위험 원 --- */
SPR.reg('tele',(r)=>{r=+r;const W=r*2+4,Hh=Math.ceil(r*1.2)+4;return mkN(W,Hh,g=>{const cx=W,cy=Hh,rx=r*2,ry=r*1.1;
 for(let y=0;y<Hh*2;y++)for(let x=0;x<W*2;x++){const e=Math.hypot((x+.5-cx)/rx,(y+.5-cy)/ry);if(e>1.04)continue;
  if(e>.9){g.fillStyle=e>.97?'#ff5a4a':'#ff2a2a';g.fillRect(x,y,1,1);}
  else if(e>.82&&((x+y)&1)){g.fillStyle='rgba(255,60,50,.55)';g.fillRect(x,y,1,1);}
  else{const a=Math.atan2((y-cy)/ry,(x-cx)/rx);if(Math.abs(Math.sin(a*4))<.06&&e>.3){g.fillStyle='rgba(255,90,70,.45)';g.fillRect(x,y,1,1);}}}});});
SPR.reg('teledisc',r=>{r=+r;const W=r*2+4,Hh=Math.ceil(r*1.2)+4;return mkN(W,Hh,g=>{const cx=W,cy=Hh;for(let y=0;y<Hh*2;y++)for(let x=0;x<W*2;x++){const e=Math.hypot((x+.5-cx)/(r*2),(y+.5-cy)/(r*1.1));if(e<=.9){g.fillStyle=e>.75?'rgba(255,40,30,.5)':'rgba(255,40,30,.28)';g.fillRect(x,y,1,1);}}});});
/* --- 요리 삼각대 + 솥 (4프레임: 김·거품) --- */
SPR.reg('tripod',f=>{f=+f;return mkN(22,30,g=>{
 const wd='#6e4a2c',wdh='#93683f',wds='#4a301c';
 Ln(g,wds,6,58,21,6,2);Ln(g,wd,38,58,23,6,2);Ln(g,wdh,22,4,22,60,1);R(g,wds,19,4,7,3);R(g,wdh,20,4,5,1);
 Ln(g,'#3a2a20',22,7,22,24,1); // 사슬
 for(let y=8;y<24;y+=3)Pp(g,'#8a8a92',22,y);
 // 솥
 E(g,'#2c2c34',22,34,10,8);E(g,'#45454f',22,32,9,6);E(g,'#5c5c68',19,30,4,2.5);R(g,'#2c2c34',12,26,21,3);R(g,'#62626e',13,26,19,1);
 E(g,'#c87a3a',22,27,8,1.6);E(g,'#e8a050',21,27,5,1);for(let i=0;i<3;i++){const bx=16+((i*5+f*3)%12),by=27-((f+i)%2);Pp(g,'#ffd090',bx,by);}
 Ln(g,'#2c2c34',14,26,18,18,1);Ln(g,'#2c2c34',30,26,26,18,1);Ln(g,'#2c2c34',18,18,26,18,1);
 // 김
 for(let i=0;i<3;i++){const t=((f+i*1.3)%4)/4,sx=18+i*4+Math.sin((f+i)*1.7)*2,sy=22-t*18;g.fillStyle=`rgba(240,240,245,${(1-t)*.7})`;E(g,g.fillStyle,sx,sy,2+t*2,1.5+t*1.5);}
},{tex:.015});});
/* --- 연잎/연꽃 --- */
SPR.reg('lily',v=>{v=+v;return mkN(16,12,g=>{const pads=[[10,14,6],[21,9,4.5],[24,18,3.6]].slice(0,v%3==2?2:3);
 for(const[x,y,r]of pads){E(g,'#2f6e3a',x,y,r,r*.62);E(g,'#4e9a48',x-.5,y-.6,r*.88,r*.5);E(g,'#7cc066',x-r*.35,y-r*.3,r*.35,r*.18);Tri(g,'rgba(0,0,0,0)',x,y,x+r,y-2,x+r,y+1);
  g.clearRect(Math.round(x),Math.round(y-1),Math.ceil(r),2);Ln(g,'#2a5a30',x,y,x-r*.6,y+r*.3,1);}
 if(v%3==0){const x=11,y=11;for(const[dx,dy]of[[-3,0],[3,0],[0,-3],[-2,-2],[2,-2]])E(g,'#f2a4c4',x+dx,y+dy,2.2,1.8);E(g,'#ffd2e4',x,y-1,2,1.6);E(g,'#ffe070',x,y,1.2,1);Pp(g,'#ffffff',x-3,y-1);}
},{tex:.02,outline:false});});
/* --- 장미 덤불 (흔들림 4프레임) --- */
SPR.reg('rosebush',(v,f)=>{v=+v;f=+f;const sw=[0,1,0,-1][f];return mkN(22,22,g=>{const rnd=mulberry(31+v);
 Ln(g,'#4a3020',22,43,20,30,2);Ln(g,'#4a3020',22,43,26,32,2);Ln(g,'#4a3020',21,40,14,33,1);
 const cl=[[22,24,11],[13,28,7],[31,28,7],[16,19,6],[28,19,6],[22,15,6]];
 for(const[x,y,r]of cl){const ox=sw*(1-y/44)*2;E(g,'#1e4a2a',x+ox,y+1,r,r*.85);E(g,'#2f6e36',x+ox-.5,y,r*.9,r*.75);}
 for(let i=0;i<40;i++){const a=rnd()*6.28,d=rnd(),c=cl[(rnd()*cl.length)|0],x=c[0]+Math.cos(a)*c[2]*d*.85+sw*(1-c[1]/44)*2,y=c[1]+Math.sin(a)*c[2]*d*.7;Pp(g,rnd()<.5?'#4e9a48':'#3a7e3e',x,y);if(rnd()<.3)Pp(g,'#7cc066',x,y-1);}
 const roses=[[22,18],[15,25],[29,24],[20,29],[27,13],[12,19],[32,31]].slice(0,5+v%3);
 for(const[x0,y0]of roses){const x=x0+sw*(1-y0/44)*2,y=y0;E(g,'#8e1c30',x,y,3.2,2.8);E(g,'#c8304a',x-.4,y-.5,2.6,2.1);Pp(g,'#ff6a80',x-1,y-1);Pp(g,'#ff9aa8',x-1,y-2);Pp(g,'#6e1424',x+1,y);Pp(g,'#e0405a',x,y-1);}
 Pp(g,'#ffb0c0',23,9+(f%2));},{tex:.02});});
/* --- 궤도 파편 (전설 장신구) --- */
SPR.reg('shard',col=>{col='#'+col;return mkN(4,6,g=>{Tri(g,sh(col,.7),4,0,0,6,8,6);Tri(g,col,4,0,1,6,4,11);Tri(g,sh(col,1.35),4,0,4,11,7,6);Tri(g,sh(col,.55),1,6,7,6,4,11);Pp(g,'#ffffff',4,2);});});
/* ===== 실행부 ===== */
const DUSTC={3:['#fff4d8','#c0965c'],4:['#9ac060','#6a8a40'],5:['#7aa050','#4a6a30'],6:['#e0b878','#b88a50'],7:['#ffffff','#c8d8e8'],8:['#7a8a5a','#55603a'],9:['#a8a8a0','#7a7a72'],11:['#8a7a6a','#5a4e44'],14:['#c8b088','#9a8460'],15:['#a8805a','#7a5a3a'],16:['#e0f0ff','#a8c8e0']};
const VLT={arcs:[],teles:[],leaves:[],dust:[],_pf:-1,
 dustTick(dt){const p=G.p;if((p.anim=='walk'||p.anim=='run')&&!p.sleeping){const f=Math.floor(p.af)%4;if(f!=this._pf&&(f==0||f==2)){const L=curL(),[tx,ty]=pTile(),c=DUSTC[L.tile(tx,ty)];
   if(c){const n=p.anim=='run'?4:2,bx=[0,1,0,-1][p.dir],by=[-1,0,1,0][p.dir];for(let k=0;k<n;k++)this.dust.push({x:p.x+(f?3:-3)+(Math.random()-.5)*3,y:p.y-1+Math.random()*1.5,vx:-bx*(6+Math.random()*8)+(Math.random()-.5)*8,vy:-by*4-2-Math.random()*4,t:0,life:.35+Math.random()*.25,s:p.anim=='run'?3:2.5,c});}}
   this._pf=f;}else this._pf=-1;
  if(this.dust.length>40)this.dust.splice(0,this.dust.length-40);this.dust=this.dust.filter(d=>{d.t+=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.vx*=.9;d.vy*=.9;return d.t<d.life;});},
 graveTimers(){if(!G.graves)return;for(const g of G.graves){if(g.lk!=G.lk||g.left==null)continue;const t=Math.max(0,Math.ceil(g.left)),txt=`${(t/60)|0}:${String(t%60).padStart(2,'0')}`;
   CX.save();CX.font='bold 7px Galmuri11, monospace';CX.textAlign='center';const x=Math.round(g.x),y=Math.round(g.y-14),w=CX.measureText(txt).width+6;
   CX.fillStyle='#0e1019';CX.fillRect(x-w/2-1,y-7,w+2,10);CX.fillStyle=t<=60?'#8a2a2a':'#444c68';CX.fillRect(x-w/2,y-6,w,8);CX.fillStyle='#262b3d';CX.fillRect(x-w/2+1,y-5,w-2,6);
   CX.fillStyle=t<=60&&Math.sin(RT.time*8)>0?'#ff8a7a':'#f6f0dc';CX.fillText(txt,x,y+1);CX.restore();}},
 drawDust(){for(const d of this.dust){const k=1-d.t/d.life,s=Math.max(.5,Math.round(d.s*k*2)/2),x=Math.round(d.x*2)/2,y=Math.round(d.y*2)/2;
   CX.fillStyle=d.c[1];CX.fillRect(x,y+.5,s,s*.5);CX.fillStyle=d.c[0];CX.fillRect(x,y,s,s*.5);}},
 toolCol(it){if(!it)return'f4ead8';const id=it.id;return id.includes('crys')?'8ff4ff':id.includes('obsid')||id.includes('fire')?'ff9a40':id.includes('gold')?'ffd860':id.includes('iron')||id.includes('steel')?'e8f0ff':id.includes('bone')?'f0e6c8':'d6cfc2';},
 swing(an){if(an=='gather')return;const p=G.p,s=INV.sel(),it=s&&ITEMS[s.id];this.arcs.push({t:0,dur:an=='attack'?.3:.34,dir:p.dir,col:this.toolCol(it),lk:G.lk});},
 tele(cre,dur){const r=Math.max(7,Math.round(cre.r+8));this.teles.push({cre,x:G.p.x,y:G.p.y,r,t:0,dur,lk:G.lk});},
 update(dt){if(!LOWQ)this.dustTick(dt);this.arcs=this.arcs.filter(a=>(a.t+=dt)<a.dur);this.teles=this.teles.filter(t=>(t.t+=dt)<t.dur+.12&&RT.cre.includes(t.cre)&&!t.cre.dead);
  // 고대수 빛잎
  if(G.lk=='s'&&!LOWQ&&Math.random()<dt*6){const L=curL(),[px,py]=pTile();for(let k=0;k<3;k++){const tx=px+((Math.random()*24)|0)-12,ty=py+((Math.random()*16)|0)-8;if(OBJ[L.obj(tx,ty)]?.key=='ancienttree'){this.leaves.push({x:tx*TS+8+(Math.random()-.5)*60,y:ty*TS-70+Math.random()*30,vx:(Math.random()-.5)*6,vy:6+Math.random()*5,t:0,life:5+Math.random()*3,ph:Math.random()*6});break;}}}
  if(this.leaves.length>36)this.leaves.splice(0,this.leaves.length-36);this.leaves=this.leaves.filter(l=>{l.t+=dt;l.x+=(l.vx+Math.sin(l.t*1.6+l.ph)*7)*dt;l.y+=l.vy*dt;return l.t<l.life;});},
 /* 지면 레이어: 연잎, 위험 원 */
 drawGround(L,tx0,tx1,ty0,ty1){this.drawDust();if(!L.depth&&G.lk=='s')for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){if(L.tile(tx,ty)!=T.POND)continue;const h=hash2(tx,ty,57);if(h>.3)continue;
   const v=(h*100|0)%6,bob=Math.round(Math.sin(RT.time*1.3+h*20)*1)/2;CX.drawImage(SPR.get('lily:'+v),tx*TS+(v&1?0:1),ty*TS+2+bob);}
  for(const t of this.teles){if(t.lk!=G.lk)continue;const k=Math.min(1,t.t/t.dur),ring=SPR.get('tele:'+t.r),disc=SPR.get('teledisc:'+t.r);
   const pulse=.75+.25*Math.sin(t.t*30);CX.globalAlpha=pulse;CX.drawImage(ring,Math.round(t.x-ring.width/2),Math.round(t.y-ring.height/2));
   const w=Math.max(1,Math.round(disc.width*k)),h=Math.max(1,Math.round(disc.height*k));CX.globalAlpha=.9;CX.drawImage(disc,Math.round(t.x-w/2),Math.round(t.y-h/2),w,h);CX.globalAlpha=1;}},
 /* 건물 추가: 요리 중인 모닥불 위 삼각대 */
 bldExtra(ents,tx0,tx1,ty0,ty1){for(const b of G.blds){if(b.t!='campfire'||!(b.cookT>RT.time)||b.x<tx0-1||b.x>tx1+1||b.y<ty0-2||b.y>ty1+2)continue;const fr=Math.floor(RT.time*6)%4,x=b.x*TS+8,by=b.y*TS+16;ents.push([by,()=>drawAt(SPR.get('tripod:'+fr),x,by+3)]);}},
 /* 플레이어 앞/뒤: 휘두르기 궤적, 궤도 파편 */
 drawOrbit(p,x,y,front){const vis=accVis(p.acc);if(!vis||p.sleeping)return;let i=0;const list=[];for(const v of vis.split('|')){if(v&&+v[7]>=5)list.push(v.slice(1,7));}if(!list.length)return;
  const n=Math.max(3,list.length*2);for(let k=0;k<n;k++){const a=RT.time*1.8+k*6.283/n,s=Math.sin(a);if((s>0)!=front)continue;const col=list[k%list.length],img=SPR.get('shard:'+col);
   CX.globalAlpha=front?1:.7;CX.drawImage(img,Math.round(x+12+Math.cos(a)*13-2),Math.round(y+14+s*5-3+Math.sin(RT.time*3+k)*1.5));}CX.globalAlpha=1;},
 drawTop(){const p=G.p;this.graveTimers();for(const a of this.arcs){if(a.lk!=G.lk)continue;const f=Math.min(2,Math.floor(a.t/a.dur*3)),img=SPR.get('swing:'+a.col+':'+f);
   CX.save();CX.translate(Math.round(p.x),Math.round(p.y-12));CX.rotate([Math.PI/2,Math.PI,-Math.PI/2,0][a.dir]);if(a.dir==1)CX.scale(1,-1);CX.drawImage(img,-17,-17);CX.restore();}
  for(const l of this.leaves){const a=Math.min(1,l.t,(l.life-l.t))*.9;CX.globalAlpha=a;CX.fillStyle=Math.sin(l.t*5+l.ph)>0?'#b8fff0':'#5af0d0';CX.fillRect(Math.round(l.x*2)/2,Math.round(l.y*2)/2,1,.5);CX.fillStyle='#ffffff';if(Math.sin(l.t*7+l.ph)>.8)CX.fillRect(Math.round(l.x*2)/2+.5,Math.round(l.y*2)/2-.5,.5,.5);}CX.globalAlpha=1;},
 lights(lights){for(const l of this.leaves)lights.push([l.x,l.y,10,'#60ffe0']);}};
/* 모닥불 요리를 하면 가장 가까운 모닥불에 잠시 삼각대와 솥이 걸린다 */
{const _craft=craft;craft=function(r,times){const m=_craft(r,times);if(m&&r.st=='campfire'){const p=G.p;let best=null,bd=1e9;for(const b of G.blds){if(b.t!='campfire')continue;const dd=Math.hypot(b.x*TS+8-p.x,b.y*TS+8-p.y);if(dd<bd){bd=dd;best=b;}}if(best)best.cookT=RT.time+6;}return m;};}
