'use strict';
/* ===== 생물: 원형(archetype) 기반, 정면/좌/후면/우/위 5시점 × 2프레임 ===== */
const DK='#1a1420';
function creDraw(g,sp,dir,f){
 const W=sp.W,k=W/16,mir=dir==3,c1=sp.c1,c2=sp.c2,c3=sp.c3,F=sp.feat||'';
 const mx=x=>mir?W-x*k:x*k;
 const e=(col,cx,cy,rx,ry)=>E(g,col,mx(cx),cy*k,Math.max(rx*k,.7),Math.max(ry*k,.7));
 const r=(col,x,y,w,h)=>{const ww=Math.max(1,Math.round(w*k)),hh=Math.max(1,Math.round(h*k));R(g,col,mir?W-x*k-ww:x*k,y*k,ww,hh);};
 const p=(col,x,y)=>{const s=Math.max(1,Math.round(k*.75));R(g,col,mir?Math.floor(W-x*k-s):Math.floor(x*k),Math.floor(y*k),s,s);};
 const l=(col,x0,y0,x1,y1,t=1)=>Ln(g,col,mx(x0),y0*k,mx(x1),y1*k,Math.max(1,Math.round(t*k)));
 const has=s=>F.includes(s), side=dir==1||dir==3, d1=sh(c1,.75), lf=f?1:0;
 const A=sp.arch;
 if(A=='quad'){
  if(side){
   const lg=[[5,lf],[7,1-lf],[11,1-lf],[13,lf]];for(const[x,u]of lg)r(x==7||x==13?d1:c1,x,11-u*.6,1.5,3.6);
   if(has('longtail'))l(c1,13,9,15.5,6-lf,1.3);else if(has('bushy'))e(c2,14.6,7.5,2.6,2);else e(c1,14,8,1.5,1.5);
   e(c1,9,9,5.3,3.4);e(c2,9,10.8,4,1.4);
   if(has('wool')){for(let i=0;i<6;i++)e(c2,5.5+i*1.4,6.8+(i%2),1.6,1.6);}
   if(has('stripes'))for(let i=0;i<4;i++)r(c3,7+i*1.8,6.5,.8,3);
   if(has('spots'))for(const[x,y]of[[7,8],[10,7.5],[12,9.5]])e(c3,x,y,.9,.8);
   if(has('spikes'))for(let i=0;i<5;i++)Tri(g,c3,mx(6+i*1.6),4.6*k,mx(5.3+i*1.6),6.3*k,mx(6.8+i*1.6),6.3*k);
   if(has('wings'))e(c3,10,5.5-lf,3.4,2.2),l(sh(c3,.7),8,6-lf,12.5,4.5-lf);
   if(has('mane'))e(c3,5.5,6,2.2,3);
   e(c1,4,6.6,2.9,2.6);e(c2,2,7.7,1.7,1.3);p(DK,.9,7.1);p(DK,3.2,6);
   if(has('longears')){r(c1,4.6,.6,1.3,4);r('#f0a0b0',4.9,1.2,.6,2.5);}else r(c1,4.3,3,1.3,2);
   if(has('antlers')){l(c3,4.8,3.5,6.2,.3);l(c3,5.6,1.8,7.6,1.2);l(c3,4.8,3.5,3.2,.6);}
   if(has('horns')){l(c3,4.2,4,6.2,2.2,1.2);l(c3,6.2,2.2,6.8,3.4);}
   if(has('tusks'))p('#fff8e0',1.8,8.6);
   if(has('glowmark'))p(c3,6,8);
  }else if(dir==0){
   r(c1,5.3,11.2-lf*.4,1.7,3.8);r(c1,9,11.2-(1-lf)*.4,1.7,3.8);
   if(has('wings')){e(c3,2.5,6-lf,2.6,2.2);e(c3,13.5,6-lf,2.6,2.2);}
   e(c1,8,10,4.2,3.3);e(c2,8,11,2.5,2);if(has('wool'))for(let i=0;i<5;i++)e(c2,4.8+i*1.6,8.2+(i%2),1.5,1.5);
   if(has('mane'))e(c3,8,6.2,4,3.4);
   e(c1,8,6,3.4,3);e(c2,8,7.9,1.9,1.4);p(DK,7.6,7.3);p(DK,6.3,5.4);p(DK,9.4,5.4);
   if(has('longears')){r(c1,5.6,0,1.3,4);r(c1,9.2,0,1.3,4);r('#f0a0b0',5.9,.7,.6,2.5);r('#f0a0b0',9.5,.7,.6,2.5);}else{r(c1,4.8,2.8,1.3,2);r(c1,10,2.8,1.3,2);}
   if(has('antlers')){l(c3,6.4,3,4.6,.2);l(c3,9.6,3,11.4,.2);l(c3,5.4,1.6,3.4,1.6);l(c3,10.6,1.6,12.6,1.6);}
   if(has('horns')){l(c3,6,3.6,4,1.6,1.2);l(c3,10,3.6,12,1.6,1.2);}
   if(has('tusks')){p('#fff8e0',6.5,9);p('#fff8e0',9.3,9);}
   if(has('stripes'))for(let i=0;i<3;i++)r(c3,6+i*1.6,3.4,.7,1.5);
  }else if(dir==2){
   r(c1,5.3,11.2-lf*.4,1.7,3.8);r(c1,9,11.2-(1-lf)*.4,1.7,3.8);
   e(c1,8,5,2.6,2);if(has('longears')){r(c1,5.8,.6,1.3,4);r(c1,9,.6,1.3,4);}else{r(c1,5.6,2.6,1.3,2);r(c1,9.2,2.6,1.3,2);}
   if(has('antlers')){l(c3,6.4,3,4.6,.2);l(c3,9.6,3,11.4,.2);}if(has('horns')){l(c3,6,3.6,4,1.6,1.2);l(c3,10,3.6,12,1.6,1.2);}
   if(has('wings')){e(c3,3,6.5-lf,2.8,2.4);e(c3,13,6.5-lf,2.8,2.4);}
   e(c1,8,9.4,4.4,3.7);if(has('wool'))for(let i=0;i<5;i++)e(c2,4.6+i*1.7,8+(i%2),1.6,1.6);
   if(has('stripes'))for(let i=0;i<3;i++)r(c3,5+i*2.6,7,.9,3);if(has('spikes'))for(let i=0;i<3;i++)p(c3,8,6.5+i*1.5);
   if(has('longtail'))l(c1,8,11,8.5,15,1.3);else if(has('bushy'))e(c2,8,8,2.2,2.2);else e(c2,8,7.6,1.4,1.4);
  }else{ // top
   for(const[x,y,u]of[[4.6,5.5,lf],[10.6,5.5,1-lf],[4.6,11,1-lf],[10.6,11,lf]])r(d1,x,y-u*.5,1.2,1.8);
   if(has('wings')){e(c3,3,8,3,2.4);e(c3,13,8,3,2.4);}
   if(has('longtail'))l(c1,8,13,8+(lf?1:-1),15.6,1.2);else e(has('bushy')?c2:c1,8,14.5,1.6,1.5);
   e(c1,8,9,3.1,5.3);if(has('stripes'))for(let i=0;i<3;i++)r(c3,5.6,7+i*2,4.8,.6);if(has('spots'))for(const[x,y]of[[7,8],[9,10.5]])e(c3,x,y,.8,.8);
   if(has('wool'))for(let i=0;i<4;i++)e(c2,6.8+(i%2)*2.4,6+i*2,1.5,1.5);if(has('spikes'))for(let i=0;i<4;i++)p(c3,8,6+i*1.8);
   e(c1,8,3.6,2.4,2.3);p(DK,6.8,2.7);p(DK,8.6,2.7);if(has('longears')){r(c1,6,0,1,2.5);r(c1,9,0,1,2.5);}
   if(has('antlers')){l(c3,7,2,4.5,.2);l(c3,9,2,11.5,.2);}if(has('horns')){l(c3,7,2.2,5.5,.6);l(c3,9,2.2,10.5,.6);}
  }
 }else if(A=='bird'){
  const fl=has('flyer')&&f;
  if(side){l('#e8a040',7,12,7,14.6);l('#e8a040',9,12,9.4,14.6);e(c1,8,9.3,4.6,3.4);r(c2,11.4,7.2,3.4,1.8);
   if(fl)e(c2,9,5.6,3.2,2.4);else e(c2,9.2,8.8,3.1,2);e(c1,4.6,5.6,2.5,2.4);r('#f0a030',1.4,5.6,1.7,1.1);p(DK,4,4.9);
   if(has('crest'))r(c3,4.4,1.8,1.4,2);if(has('wattle'))r('#e03a3a',3.4,7,1,1.4);if(has('longneck'))r(c1,4.5,7.5,1.5,2);}
  else if(dir==0){l('#e8a040',7,12.5,6.6,14.6);l('#e8a040',9,12.5,9.4,14.6);e(c2,3.6,9-(fl?2:0),1.5,3);e(c2,12.4,9-(fl?2:0),1.5,3);
   e(c1,8,9,4,4);e(c2,8,10.2,2.4,2.6);e(c1,8,5,2.7,2.5);r('#f0a030',7.4,5.8,1.3,1.2);p(DK,6.6,4.4);p(DK,9.2,4.4);
   if(has('crest'))r(c3,7.4,1.4,1.3,2);if(has('wattle'))r('#e03a3a',7.5,7,1,1.2);}
  else if(dir==2){l('#e8a040',7,12.5,6.6,14.6);l('#e8a040',9,12.5,9.4,14.6);r(c2,6.8,11,2.4,3.4);e(c1,8,9,4,4);e(c2,6,8.8,2,3.2);e(c2,10,8.8,2,3.2);e(c1,8,5,2.7,2.5);if(has('crest'))r(c3,7.4,1.4,1.3,2);}
  else{const s=fl?1.25:.85;e(c2,3.4,9,3*s,2);e(c2,12.6,9,3*s,2);r(c2,7,12.5,2,3);e(c1,8,9,3,4.2);e(c1,8,4,2.1,2.1);r('#f0a030',7.5,1.6,1,1);p(DK,7,3.6);p(DK,8.6,3.6);}
 }else if(A=='blob'){
  const sx=f?1.1:1,sy=f?.86:1;
  if(dir==4){e(c1,8,8,5.7,5.7);e(c2,6,6,1.8,1.4);if(has('crown'))r('#ffd84a',6.5,6.8,3,2);}
  else{e(c1,8,10.5+(f?.6:0),5.9*sx,4.7*sy);e(sh(c1,.82),8,13.2,5.4*sx,1.3);e(c2,5.8,8.6+(f?.6:0),1.7,1.1);
   if(has('drip'))r(c1,11.5,13,1,2);
   if(dir==0){r(DK,5.8,9.4,1,2);r(DK,9.4,9.4,1,2);r('#f8a0b0',4.8,11.6,1,.7);r('#f8a0b0',10.6,11.6,1,.7);}
   else if(side){r(DK,4.4,9.4,1,2);}
   if(has('crown')){r('#ffd84a',6.2,4.4+(f?.8:0),3.6,1.6);p('#ffd84a',6.2,3.6+(f?.8:0));p('#ffd84a',8,3.4+(f?.8:0));p('#ffd84a',9.4,3.6+(f?.8:0));p('#ff3a6a',8,4.6+(f?.8:0));}
   if(has('horns')){l(c3,5,7,4,4.4);l(c3,11,7,12,4.4);}}
 }else if(A=='crawl'){
  const lc=c3;
  if(dir==4){for(let i=0;i<4;i++){l(lc,5,7+i*1.6,1.6,6+i*2.4+(i%2==lf?.6:0));l(lc,11,7+i*1.6,14.4,6+i*2.4+(i%2!=lf?.6:0));}
   if(has('claws')){l(lc,6,6,3.5,3.6);l(lc,10,6,12.5,3.6);e(c2,3,3,1.8,1.5);e(c2,13,3,1.8,1.5);}
   if(has('stinger')){for(let i=0;i<4;i++)e(c1,8,12.5+i*1.1,1.4-i*.1,1);p('#e8e070',8,15.4);}
   e(c1,8,9,4,3.6);if(has('shell'))l(c2,8,6,8,12);if(has('mark'))e(c2,8,9.4,1.6,1.4);p(DK,7,6.4);p(DK,8.8,6.4);if(has('fangs')){p('#fff',7.2,5.4);p('#fff',8.6,5.4);}}
  else if(dir==0){for(let i=0;i<3;i++){l(lc,5,10,1.4-i*.3,12.4+i*1.1-(i%2==lf?.6:0));l(lc,11,10,14.6+i*.3,12.4+i*1.1-(i%2!=lf?.6:0));}
   if(has('claws')){l(lc,5,9,3,6.4);l(lc,11,9,13,6.4);e(c2,3,5.4-lf*.5,2,1.7);e(c2,13,5.4-(1-lf)*.5,2,1.7);}
   if(has('stinger')){l(c1,8,8,8,3.6,1.3);e('#e8e070',8,3.2,1,1);}
   e(c1,8,10,4.6,3);if(has('mark'))e(c2,8,9.4,1.4,1);p(DK,6.4,8.4);p(DK,9.2,8.4);if(has('fangs')){p('#fff',7,11.4);p('#fff',8.8,11.4);}if(has('manyeyes')){p('#e83a3a',7.2,7.8);p('#e83a3a',8.4,7.8);}}
  else if(dir==2){for(let i=0;i<3;i++){l(lc,5,10,1.4-i*.3,12.4+i*1.1);l(lc,11,10,14.6+i*.3,12.4+i*1.1);}
   if(has('claws')){e(c2,3,5.4,2,1.7);e(c2,13,5.4,2,1.7);}e(c1,8,9.6,4.6,3.4);if(has('shell'))l(c2,8,7,8,12.6);if(has('mark'))e(c2,8,9.4,1.6,1.4);
   if(has('stinger')){l(c1,8,8,8,3,1.3);e('#e8e070',8,2.6,1,1);}}
  else{for(let i=0;i<4;i++)l(lc,6+i*1.6,11,4.4+i*2.2,14.4-(i%2==lf?.7:0));
   if(has('claws')){l(lc,4,9,2.4,7);e(c2,1.8,6.6,1.6,1.4);}if(has('stinger')){l(c1,12.4,9,14.4,6,1.2);l(c1,14.4,6,12.6,3.6,1.2);e('#e8e070',12.4,3.4,1,1);}
   e(c1,8,9.6,4.6,2.6);if(has('mark'))e(c2,8.4,9,1.6,1);p(DK,4.2,8.6);if(has('fangs'))p('#fff',3.4,10.4);}
 }else if(A=='snake'){
  if(side){for(let i=0;i<11;i++)e(i%2&&has('bands')?c2:c1,3+i*1.15,10.2+Math.sin(i*.9+lf*1.6)*1.5,1.6,1.6);e(c1,2.4,8.8,2.1,1.7);p(DK,1.8,8.2);r('#e04a4a',-.4,9.4,1,.5);if(has('hood'))e(c3,3.6,7.8,1.6,2.6);}
  else if(dir==4){for(let i=0;i<10;i++)e(i%2&&has('bands')?c2:c1,8+Math.sin(i*.8+lf)*3,3.4+i*1.2,1.5,1.5);e(c1,8+Math.sin(lf)*3,2.4,2,2);p(DK,7+Math.sin(lf)*3,1.8);p(DK,8.6+Math.sin(lf)*3,1.8);}
  else{e(c1,8,12.4,4.8,2.4);e(c2,8,11.8,3,1.3);r(c1,7,6,2.2,6.4);if(has('hood'))e(c3,8,6,3,2.6);e(c1,8,5,2.3,1.8);
   if(dir==0){p(DK,6.9,4.5);p(DK,9,4.5);r('#e04a4a',7.7,6.6,.6,1.2+lf);}else e(c2,12.6,12.6,1,1);}
 }else if(A=='turtle'){
  if(side){r(c3,4,11-lf*.5,1.7,3);r(c3,11,11-(1-lf)*.5,1.7,3);e(c3,2.4,9.4,2,1.6);p(DK,1.6,8.8);e(c1,8,8.6,5.2,3.8);r(c2,2.8,10.4,10.4,1.1);for(let i=0;i<3;i++)e(c2,5.5+i*2.6,7.4,.9,.9);if(has('spikes'))for(let i=0;i<3;i++)p(c3,5.6+i*2.6,4.6);}
  else if(dir==4){e(c3,3.4,4.6,1.6,1.1);e(c3,12.6,4.6,1.6,1.1);e(c3,3.4,12,1.6,1.1);e(c3,12.6,12,1.6,1.1);e(c3,8,2,1.7,1.7);e(c1,8,8.4,4.6,5.2);e(c2,8,8.4,1.9,2.2);for(let i=0;i<6;i++){const t=i/6*6.28;l(c2,8+Math.cos(t)*2,8.4+Math.sin(t)*2.2,8+Math.cos(t)*4.2,8.4+Math.sin(t)*4.8);}}
  else{r(c3,4,11.6,1.8,2.6);r(c3,10.2,11.6,1.8,2.6);e(c1,8,8,5.3,3.9);r(c2,2.8,9.8,10.4,1.2);if(dir==0){e(c3,8,9.8,2,1.8);p(DK,7,9.4);p(DK,8.8,9.4);}else{e(c2,8,7,2,1.4);p(c3,8,12.6);}}
 }else if(A=='golem'){
  const gl=c3;
  if(side){r(d1,7,11,2,4);r(c1,6.5,11-lf*.3,2,4);r(c1,5.4,5.4,5.2,6);r(c1,6,1.8,4.2,3.8);p(gl,6.4,3.4);r(c2,6.8+(lf?-1:1),6,2,6);if(has('moss'))r('#4a8a40',8,5.2,2.4,1);if(has('crystal'))r(gl,9.4,4,1.4,2.4);}
  else if(dir==4){r(c1,3,5.6,10,4.4);r(c2,1.8,6.4,2,3.4);r(c2,12.2,6.4,2,3.4);r(c1,6,4.6,4,4.2);if(has('crystal'))r(gl,7.4,9.6,1.4,2);if(has('moss'))r('#4a8a40',4,6,2,1);}
  else{r(c1,5,11-lf*.4,2.2,4);r(c1,8.8,11-(1-lf)*.4,2.2,4);r(c1,4.2,5.4,7.6,6);r(c2,2.2,5.8+lf*.4,2.2,6.4);r(c2,11.6,5.8+(1-lf)*.4,2.2,6.4);r(c1,5.8,1.6,4.4,4);
   if(dir==0){p(gl,6.8,3.2);p(gl,8.8,3.2);r(gl,7.5,7.4,1,2.4);}else if(has('crystal')){r(gl,7,6,2,3);}if(has('moss')){r('#4a8a40',4.2,5.4,3,1);r('#4a8a40',10,9,1.8,1);}}
 }
 if(has('aura')&&f)for(let i=0;i<4;i++)Pp(g,c3,(i*5+3)%W,(i*7+2)%W);
}
SPR.reg('cre',(id,dir,f)=>{const c=COLL_BY_ID[id],sp=c.cre;return mkS(sp.W,sp.W,g=>creDraw(g,sp,+dir,+f));});
/* 곤충 생물(월드) — 탑다운 + 진행방향 회전 */
SPR.reg('bug',(id,flap)=>SPR.get('coll:'+id+':'+flap));
