'use strict';
/* ===== 아이템 아이콘 (16x16) — 도구는 손잡이(좌하)→머리(우상) 축으로 통일 ===== */
const TIERC={stone:['#9a9da6','#6a6d76'],iron:['#d8dce4','#8a929e'],crystal:['#7ae0ff','#2a88c8'],bone:['#efe6d0','#b0a486'],gold:['#ffd84a','#c8901a'],void:['#c890ff','#5a2a9a']};
const ICONS={
 log:g=>{R(g,'#8a6038',2,6,12,6);R(g,'#a87a48',2,6,12,2);E(g,'#d8b078',13,9,2.5,3);E(g,'#a87a48',13,9,1,1.4);R(g,'#6a4424',2,11,12,1);},
 stone:g=>{E(g,'#7e818a',8,10,6,4.5);E(g,'#9a9da6',7,9,4.5,3);Pp(g,'#c0c4cc',5,7);},
 dirt:g=>{E(g,'#7e5c39',8,11,6.5,3.5);E(g,'#a17b53',7,10,4.5,2.5);Pp(g,'#5a3c22',10,11);Pp(g,'#5a3c22',5,11);},
 sand:g=>{E(g,'#d8c080',8,11,6.5,3.5);E(g,'#f0dca0',7,10,4.5,2.4);Pp(g,'#fff4c8',6,9);},
 fiber:g=>{for(let i=0;i<5;i++)Ln(g,i%2?'#6ac060':'#3f9a4a',4+i*2,14,6+i,2);R(g,'#c8a050',4,8,9,2);},
 berry:g=>{for(const[x,y]of[[6,9],[10,9],[8,6],[8,11]]){E(g,'#d83a5a',x,y,2.4,2.4);Pp(g,'#ff9ab0',x-1,y-1);}Ln(g,'#3f9a4a',8,4,10,2);},
 herb:g=>{for(let i=0;i<4;i++)E(g,i%2?'#4aa850':'#6ac862',5+i*2,6+i*2,2.5,1.5);Ln(g,'#3a7a3a',4,14,11,4);},
 coal:g=>{E(g,'#22222a',6,10,4,3);E(g,'#2e2e38',10,9,3.5,3);Pp(g,'#5a5a6a',5,8);Pp(g,'#5a5a6a',10,7);},
 ore:(g,k)=>{const c={iron:'#d09a70',gold:'#ffd84a',copper:'#e8905a',meteor:'#ff8a4a'}[k]||'#ccc';E(g,'#6a6d76',8,10,6,4.5);E(g,'#8a8d96',7,9,4.5,3);for(const[x,y]of[[5,9],[9,8],[8,11],[11,10]]){R(g,c,x,y,2,1);}},
 ingot:(g,c)=>{c='#'+c;Tri(g,sh(c,.75),2,12,14,12,8,9);R(g,c,3,8,10,4);R(g,sh(c,1.35),4,8,8,1);R(g,sh(c,.7),3,11,10,1);},
 crystal:(g,c)=>{c='#'+c;Tri(g,c,8,1,4,13,12,13);Tri(g,sh(c,.75),8,1,8,13,12,13);Tri(g,sh(c,1.3),5,6,2,14,6,14);Pp(g,'#fff',7,4);},
 plank:g=>{for(let i=0;i<2;i++){R(g,'#c8945a',2,5+i*4,12,3);R(g,'#e0b07a',2,5+i*4,12,1);R(g,'#8a5a34',2,7+i*4,12,1);}},
 rope:g=>{E(g,'#c8a868',8,9,5.5,5);E(g,'#8a6a3a',8,9,3,2.5);E(g,'#c8a868',8,9,1.5,1);Ln(g,'#e0c890',4,6,10,4);},
 brick:g=>{R(g,'#9a9488',2,5,12,8);for(const y of[5,9])R(g,'#6a665c',2,y+3,12,1);R(g,'#6a665c',8,5,1,4);R(g,'#6a665c',5,9,1,4);R(g,'#b8b2a6',2,5,12,1);},
 glass:g=>{R(g,'#a8e0f0',3,3,10,10);R(g,'#d8f6ff',4,4,3,1);R(g,'#d8f6ff',4,4,1,3);R(g,'#6aaac8',3,12,10,1);Ln(g,'#fff',9,6,11,4);},
 gear:g=>{for(let i=0;i<8;i++){const a=i/8*6.28;R(g,'#8a929e',8+Math.cos(a)*5.5-1,8+Math.sin(a)*5.5-1,3,3);}E(g,'#b0b8c4',8,8,5,5);E(g,'#6a727e',8,8,2,2);},
 meat:(g,cooked)=>{const c=+cooked?'#a8582a':'#e05a6a';E(g,c,7,8,5,4);E(g,sh(c,1.25),6,7,3,2);R(g,'#efe6d0',11,10,3,2);E(g,'#efe6d0',14,11,1.5,1.5);},
 hide:g=>{E(g,'#a87a4a',8,8,6,5);E(g,'#c8945a',7,7,4,3);Pp(g,'#8a5a34',4,4);Pp(g,'#8a5a34',12,4);Pp(g,'#8a5a34',4,12);Pp(g,'#8a5a34',12,12);},
 bone:g=>{Ln(g,'#efe6d0',4,12,12,4,2);E(g,'#efe6d0',4,12,1.8,1.8);E(g,'#efe6d0',3,11,1.5,1.5);E(g,'#efe6d0',12,4,1.8,1.8);E(g,'#efe6d0',13,5,1.5,1.5);},
 feather:g=>{Ln(g,'#e8e0d0',3,13,12,3);for(let i=0;i<6;i++){Ln(g,'#fff',4+i*1.4,11-i*1.4,7+i*1.4,12-i*1.6);}},
 egg:g=>{E(g,'#f4ecd8',8,9,4,5);E(g,'#fff',7,7,1.5,2);Pp(g,'#d8c8a0',10,11);},
 fishc:g=>{E(g,'#c8803a',7,9,5,3);Tri(g,'#a8602a',11,9,15,5,15,13);Pp(g,'#2a1a10',4,8);R(g,'#e8a860',5,8,5,1);},
 bottle:(g,k)=>{R(g,'#b8e0e8',5,6,6,8);R(g,'#b8e0e8',6,3,4,3);R(g,'#8a6a44',6,2,4,2);if(k!='empty'){R(g,k=='clean'?'#4ab0ff':'#7a9a6a',5,9,6,5);}R(g,'#fff',6,7,1,4);},
 seed:(g,c)=>{c='#'+c;for(const[x,y]of[[5,7],[9,6],[7,10],[11,10]]){E(g,c,x,y,1.6,2.2);Pp(g,sh(c,1.4),x-1,y-1);}},
 crop:(g,k)=>{({potato:()=>{E(g,'#b8905a',7,9,4.5,3.5);E(g,'#c8a06a',9,8,3,2.5);Pp(g,'#6a4a2a',6,9);Pp(g,'#6a4a2a',9,10);},
  wheat:()=>{for(let i=0;i<3;i++){Ln(g,'#c8a040',5+i*3,14,6+i*3,4);for(let j=0;j<3;j++)E(g,'#e8c860',6+i*3,4+j*2,1,1.2);}},
  tomato:()=>{E(g,'#e03a2a',8,9,5,4.5);E(g,'#ff7a6a',6,7,2,1.5);R(g,'#3f9a4a',7,4,3,2);},
  corn:()=>{E(g,'#ffd84a',8,8,3,5.5);for(let i=0;i<4;i++)R(g,'#e8b830',7,5+i*2,3,1);Tri(g,'#4aa850',3,14,8,3,8,14);Tri(g,'#3f9a4a',13,14,8,3,8,14);},
  ancient:()=>{E(g,'#3ae8d0',8,9,4,5);E(g,'#c0fff0',7,7,1.5,2);Ln(g,'#ffe070',8,3,8,14);}})[k]();},
 bread:(g,c)=>{E(g,'#c8883a',8,9,6,4);E(g,'#e8b060',8,8,5,3);if(c){E(g,'#'+c,8,8,2,1);Pp(g,'#fff',7,7);}for(let i=0;i<3;i++)Ln(g,'#a8682a',5+i*3,7,6+i*3,9);},
 bowl:(g,c)=>{c='#'+c;E(g,'#6a4424',8,10,6,4);E(g,'#a8743c',8,10,5.5,3.5);R(g,'#c8945a',4,11,8,1);R(g,'#8a5a34',5,13,6,1);
  E(g,'#5a3a20',8,8,5.5,2);E(g,sh(c,.75),8,8,5,1.6);E(g,c,8,7.6,4,1.1);Pp(g,sh(c,1.3),6,7);Pp(g,'#fff',5,7);Pp(g,sh(c,.6),10,8);
  Pp(g,'#e8f0ff',6,3);Pp(g,'#e8f0ff',7,2);Pp(g,'#c8d8f0',10,4);Pp(g,'#c8d8f0',9,3);},
 cup:(g,c)=>{c='#'+c;R(g,'#e8e0d0',4,6,8,8);R(g,c,5,6,6,2);R(g,'#e8e0d0',12,8,2,4);R(g,'#c8c0b0',4,13,8,1);for(let i=0;i<2;i++)Ln(g,'rgba(255,255,255,.7)',6+i*3,4,7+i*3,1);},
 potatob:g=>{E(g,'#a8682a',8,9,5,4);E(g,'#e8c070',8,7,3,1.5);Pp(g,'#fff',7,6);},
 mush:(g,c)=>{c='#'+c;R(g,'#efe6d0',7,8,3,6);E(g,c,8,7,5,3);Pp(g,'#fff',6,6);Pp(g,'#fff',10,5);},
 cfruit:g=>{E(g,'#e8487a',8,9,4,4.5);E(g,'#ff8ab0',7,7,1.5,2);for(const[x,y]of[[6,10],[10,9],[8,12]])Pp(g,'#ffe070',x,y);R(g,'#3a8a4a',7,3,3,2);},
 shell:g=>{E(g,'#ffd0d8',8,9,5,4);for(let i=0;i<4;i++)Ln(g,'#d89aa8',8,13,4+i*2.6,6);},
 dye:(g,c)=>{c='#'+c;R(g,'#e8e0d0',5,4,6,10);R(g,c,5,8,6,6);R(g,sh(c,1.4),6,9,1,3);R(g,'#8a6a44',6,2,4,2);},
 key:(g,c)=>{c='#'+c;E(g,c,5,6,3.5,3.5);E(g,'#2a2630',5,6,1.2,1.2);Ln(g,c,7,8,13,14,2);R(g,c,10,12,2,1);R(g,c,12,10,1,2);},
 tablet:(g)=>{R(g,'#8b877b',3,2,10,12);R(g,'#a8a398',3,2,10,1);for(let i=0;i<4;i++){R(g,'#3ae8d0',5,4+i*2.5,2,1);R(g,'#4a4640',8,4+i*2.5,3,1);}},
 bandage:g=>{R(g,'#f0ece4',3,5,10,6);R(g,'#e04a4a',7,6,2,4);R(g,'#e04a4a',6,7,4,2);R(g,'#c8c0b0',3,10,10,1);},
 axe:(g,t)=>{const c=TIERC[t];Ln(g,'#8a5a34',3,13,11,5,2);Tri(g,c[0],9,2,15,6,10,9);Tri(g,c[1],12,5,15,6,10,9);R(g,'#5a3a20',9,6,2,2);},
 pick:(g,t)=>{const c=TIERC[t];Ln(g,'#8a5a34',3,13,10,6,2);Ln(g,c[0],5,3,14,10,2);Ln(g,c[1],6,3,7,4);Ln(g,c[1],14,9,14,11);R(g,'#5a3a20',9,5,2,2);},
 sickle:(g,t)=>{const c=TIERC[t];Ln(g,'#8a5a34',3,13,7,9,2);for(let a=0;a<14;a++){const r=5,x=10+Math.cos(-2.4+a*.28)*r,y=6+Math.sin(-2.4+a*.28)*r;R(g,a<7?c[0]:c[1],x,y,2,1);}},
 shovel:(g,t)=>{const c=TIERC[t];Ln(g,'#8a5a34',3,13,9,7,2);Tri(g,c[0],9,4,14,2,13,8);Tri(g,c[1],13,8,14,2,11,8);R(g,c[0],9,5,4,3);},
 rod:(g,t)=>{const c=TIERC[t];Ln(g,c?c[1]:'#8a5a34',2,14,13,2,1);Ln(g,'#a8743c',3,13,9,7,2);if(c){R(g,c[0],5,10,2,2);Pp(g,c[0],12,3);}Ln(g,'rgba(240,240,255,.8)',13,2,14,10);E(g,'#e04a4a',14,11,1,1);Pp(g,'#fff',14,10);},
 lasso:g=>{E(g,'#c8a868',9,7,5,4.5);E(g,'#ffe890',9,7,3.6,3.2);E(g,'#c8a868',9,7,2.6,2.2);g.clearRect(7,5,5,5);Ln(g,'#c8a868',4,14,6,10,2);Ln(g,'#ffd84a',5,13,6,11);Pp(g,'#7affd0',13,3);Pp(g,'#fff',14,2);Pp(g,'#7affd0',4,4);Pp(g,'#c890ff',12,12);},
 net:(g,t)=>{const c=TIERC[t],f=c?c[0]:'#d8e0e8';Ln(g,'#8a5a34',2,14,9,7,2);E(g,f,11,5,4,4);E(g,'rgba(0,0,0,0)',11,5,3,3);g.clearRect(9,3,5,5);for(let i=0;i<3;i++){Pp(g,'#d8e0e8',9+i*2,4);Pp(g,'#d8e0e8',10+i,6);}if(c){Pp(g,c[1],13,8);Pp(g,c[1],14,6);R(g,c[1],8,7,2,2);}},
 torch:g=>{Ln(g,'#8a5a34',4,14,9,7,2);E(g,'#ff9a2a',11,5,2.8,3.2);E(g,'#ffe070',11,5.5,1.5,2);Pp(g,'#fff',11,5);},
 club:g=>{Ln(g,'#8a5a34',3,13,8,8,2);E(g,'#7a4a2a',11,5,3.5,3.5);Pp(g,'#9a6a3a',10,4);Pp(g,'#5a3a1a',12,7);},
 spear:(g,t)=>{const c=TIERC[t];Ln(g,'#8a5a34',2,14,11,5,1);Ln(g,'#a8743c',3,14,11,6,1);Tri(g,c[0],11,5,15,1,13,6);Tri(g,c[1],11,5,15,1,10,3);R(g,'#c8a868',10,5,2,2);},
 sword:(g,t)=>{const c=TIERC[t];Ln(g,c[0],6,10,14,2,2);Ln(g,'#fff',7,9,13,3);Ln(g,'#5a3a20',3,13,6,10,2);Ln(g,'#c8a040',4,8,8,12,1);},
 dagger:(g,t)=>{const c=TIERC[t];Tri(g,c[0],7,9,13,2,9,10);Tri(g,c[1],9,10,13,2,10,10);Pp(g,'#fff',10,6);R(g,'#5a3a20',5,9,4,2);Ln(g,'#6a4424',3,13,6,10,2);Pp(g,'#3a2414',3,13);},
 machete:g=>{const c=TIERC.iron;Tri(g,c[0],6,10,14,1,10,10);Tri(g,c[1],10,10,14,1,15,4);Tri(g,c[1],10,10,15,4,12,8);Ln(g,'#fff',8,8,13,2);R(g,'#4a4a52',5,9,4,2);Ln(g,'#3a2414',2,14,6,10,2);Pp(g,'#8a5a34',3,12);},
 hammer:(g,t)=>{const c=TIERC[t];Ln(g,'#3a2414',2,15,10,7,3);Ln(g,'#8a5a34',2,14,10,6,2);Ln(g,'#b07a48',3,13,6,10,1);
  Ln(g,sh(c[1],.6),8,2,15,9,5);Ln(g,c[1],8,2,14,8,4);Ln(g,c[0],8,2,13,7,3);Ln(g,sh(c[0],1.35),7,3,12,8,1);
  R(g,'#5a3a20',10,4,2,2);Pp(g,'#fff',9,3);Pp(g,sh(c[1],.5),14,9);Pp(g,sh(c[1],.5),7,2);},
 flint:g=>{Tri(g,'#5a5d66',3,13,8,3,13,12);Tri(g,'#8a8d96',8,3,13,12,9,12);Tri(g,'#b0b4bc',8,3,6,9,9,8);Ln(g,'#e0e4ea',8,3,12,11);Pp(g,'#3a3d46',4,13);},
 leather:g=>{R(g,'#7a4a2a',3,4,10,9);R(g,'#9a6238',3,4,10,2);R(g,'#5a341c',3,12,10,1);for(let i=0;i<5;i++){Pp(g,'#d8b078',4+i*2,7);Pp(g,'#d8b078',4+i*2,10);}Pp(g,'#c8945a',4,4);},
 glue:g=>{R(g,'#c8b890',5,5,6,9);R(g,'#e8dcb8',5,5,6,2);R(g,'#8a7a5a',5,13,6,1);R(g,'#8a6a44',6,3,4,2);E(g,'#f0e0a0',8,10,2,2);Pp(g,'#fff',6,7);},
 skewer:g=>{Ln(g,'#a8743c',2,14,14,2);for(const[x,y,c]of[[5,11,'#a8582a'],[8,8,'#c8803a'],[11,5,'#a8582a']]){E(g,c,x,y,2.2,2.2);Pp(g,sh(c,1.4),x-1,y-1);}Pp(g,'#3f9a4a',7,10);Pp(g,'#3f9a4a',10,7);},
 cornr:g=>{Tri(g,'#6a7a2a',2,15,9,9,5,8);Tri(g,'#8a9a3a',2,15,8,10,4,9);Tri(g,'#5a6a22',3,15,9,11,7,13);
  Ln(g,'#7a4a10',5,11,12,4,5);Ln(g,'#d8a032',5,11,12,4,4);Ln(g,'#f0c860',6,10,11,5,2);
  for(let i=0;i<5;i++){const x=6+i*1.4,y=10-i*1.4;Pp(g,'#9a5a12',x,y+1);Pp(g,'#9a5a12',x+1,y+2);Pp(g,'#fff0a0',x,y-1);}
  Pp(g,'#4a2a08',8,9);Pp(g,'#4a2a08',10,6);Pp(g,'#4a2a08',11,7);Pp(g,'#fff6c0',12,3);},
 omelet:g=>{E(g,'#e8e0d0',8,10,6.5,3.5);E(g,'#ffd84a',8,9,5,2.6);E(g,'#ffe890',7,8,3,1.2);Pp(g,'#3f9a4a',9,9);Pp(g,'#c8803a',6,10);Pp(g,'#fff',6,8);},
 jar:(g,c)=>{c='#'+c;R(g,'#d8ecf0',4,5,8,9);R(g,c,5,7,6,6);R(g,sh(c,1.35),5,7,1,4);R(g,sh(c,.7),5,12,6,1);R(g,'#c8a868',4,3,8,2);R(g,'#8a6a3a',4,4,8,1);Pp(g,'#fff',10,6);},
 grainbar:g=>{R(g,'#a8743c',2,6,12,5);R(g,'#c8945a',2,6,12,2);R(g,'#6a4424',2,10,12,1);for(const[x,y,c]of[[4,8,'#d83a5a'],[8,7,'#e8c860'],[11,9,'#d83a5a'],[6,9,'#e8c860']])Pp(g,c,x,y);},
 bag:g=>{R(g,'#8c5c34',3,5,10,9);R(g,'#a8743c',3,5,10,3);R(g,'#5a3a20',7,7,2,2);E(g,'#6a4424',8,4,3,2);E(g,'#8c5c34',8,4,1.5,1);R(g,'#c8a040',7,9,2,1);},
 lantern:(g,t)=>{const cr=t=='crystal';R(g,'#5a5a62',5,3,6,2);R(g,cr?'#c8f4ff':'#ffe8a0',5,5,6,7);R(g,cr?'#5ac8f0':'#ffc860',6,7,4,4);if(cr){Pp(g,'#fff',7,8);Pp(g,'#ffd84a',5,3);Pp(g,'#ffd84a',10,3);}R(g,'#5a5a62',5,12,6,2);R(g,'#5a5a62',7,1,2,2);},
};
SPR.reg('ic',(name,...a)=>mkS(16,16,g=>(ICONS[name]||ICONS.stone)(g,...a)));

/* ===== 수집품 절차적 디자인 생성기 (16x16) ===== */
function sparkles(g,r,n,col){for(let i=0;i<n;i++){const x=1+r()*14,y=1+r()*14;Pp(g,col,x,y);}}
const CGEN={
 plant(g,r,c){const h=c.hue,a=hsl(h,.72,.62),b=hsl(h+18,.75,.44),hi=hsl(h,.9,.85),ctr=hsl(h+160,.7,.6),st=c.rar>=4?'#2a9a8a':'#3f9a4a';
  switch(c.form%8){
   case 0:{const n=4+c.form%4;Ln(g,st,8,15,8,8);E(g,'#4aa850',6,12,2,1);for(let i=0;i<n;i++){const t=i/n*6.28;E(g,i%2?a:b,8+Math.cos(t)*3,6+Math.sin(t)*3,1.8,1.8);}E(g,ctr,8,6,1.3,1.3);break;}
   case 1:Ln(g,st,4,15,6,4);Ln(g,st,6,4,11,4);for(const x of[7,11]){E(g,a,x,8,2,2.5);R(g,b,x-2,9,4,1);Pp(g,hi,x-1,7);}E(g,'#4aa850',6,12,2,1);break;
   case 2:Ln(g,st,8,15,8,8);Tri(g,a,4,3,12,3,8,10);Tri(g,b,8,3,12,3,8,10);Pp(g,hi,6,4);E(g,'#4aa850',10,12,2.5,1);E(g,'#4aa850',6,11,2,1);break;
   case 3:R(g,'#efe6d0',6,9,4,6);E(g,a,8,8,6-c.form%2,4);E(g,hi,6,6,1.5,1);if(c.form%3)for(const[x,y]of[[5,8],[9,6],[11,9]])Pp(g,'#fff',x,y);if(c.rar>=3)E(g,ctr,8,12,1,1);break;
   case 4:for(let i=0;i<5;i++){Ln(g,i%2?a:b,8,15,2+i*3,3+(i%2)*3);}E(g,hi,8,14,2,1);break;
   case 5:Ln(g,st,3,15,13,1);for(let i=0;i<5;i++){E(g,i%2?a:b,4+i*2,13-i*2.6,1.6,1.6);Pp(g,'#4aa850',5+i*2,14-i*2.6);}break;
   case 6:for(let i=0;i<6;i++){const t=i/6*6.28;E(g,i%2?a:b,8+Math.cos(t)*3.5,10+Math.sin(t)*2.2,2.2,1.6);}E(g,hi,8,9,2,1.4);E(g,ctr,8,9,.8,.8);break;
   case 7:E(g,'#3f8ab0',8,13,6,2);for(let i=0;i<5;i++)Tri(g,i%2?a:b,8,4,4+i*2,12,6+i*2,12);Pp(g,hi,8,5);break;}
  if(c.rar>=3)sparkles(g,r,c.rar,hi);},
 mineral(g,r,c){const h=c.hue,a=hsl(h,.75,.6),b=hsl(h,.7,.38),hi=hsl(h,1,.88);
  switch(c.form%7){
   case 0:{const n=3+c.form%3;for(let i=0;i<n;i++){const x=3+i*(10/n)+1,ht=6+r()*6;Tri(g,a,x,14-ht,x-2,14,x+2,14);Tri(g,b,x,14-ht,x,14,x+2,14);Pp(g,hi,x-1,15-ht);}E(g,'#6a6d76',8,14,6,1.5);break;}
   case 1:E(g,'#7e818a',8,9,6,5.5);E(g,b,8,9,4,3.5);E(g,a,8,9,2.5,2);Pp(g,hi,7,8);break;
   case 2:E(g,'#6a6d76',8,10,6,4.5);E(g,'#8a8d96',7,9,4.5,3);for(let i=0;i<6;i++)R(g,i%2?a:hi,4+r()*8,7+r()*5,1+(i%2),1);break;
   case 3:Tri(g,a,8,2,2,7,14,7);Tri(g,b,2,7,14,7,8,14);Tri(g,hi,8,2,5,7,8,7);Ln(g,sh(a,.8),5,7,8,14);break;
   case 4:E(g,a,8,8,5,5);E(g,hi,6,6,1.8,1.5);E(g,b,9,10,2.5,2);break;
   case 5:R(g,a,5,3,6,10);R(g,b,9,3,2,10);Tri(g,hi,5,3,11,3,8,1);R(g,hi,6,4,1,8);Tri(g,b,5,13,11,13,8,15);break;
   case 6:for(const[x,y,s]of[[6,9,3],[10,10,2.5],[8,6,2]]){E(g,a,x,y,s,s*.8);Pp(g,hi,x-1,y-1);}break;}
  if(c.rar>=2)sparkles(g,r,c.rar,hi);},
 insect(g,r,c,flap){const h=c.hue,a=hsl(h,.75,.58),b=hsl(h+30,.7,.4),hi=hsl(h,.9,.85),bd='#2a2230',f=flap?.55:1;
  switch(c.form%7){
   case 0:E(g,a,5,5,3.6*f,3.2);E(g,a,11,5,3.6*f,3.2);E(g,b,5,11,2.6*f,2.4);E(g,b,11,11,2.6*f,2.4);Pp(g,hi,4,4);Pp(g,hi,12,4);if(c.form%3)E(g,hi,5,6,1,1);R(g,bd,7,3,2,10);Pp(g,bd,6,2);Pp(g,bd,9,2);break;
   case 1:E(g,a,8,9,4,5);Ln(g,b,8,4,8,14);E(g,bd,8,4,2,1.6);Ln(g,bd,7,3,6,1);Pp(g,hi,6,7);for(let i=0;i<3;i++){Ln(g,bd,4,7+i*3,2,6+i*3);Ln(g,bd,12,7+i*3,14,6+i*3);}break;
   case 2:R(g,b,7,3,2,12);E(g,a,8,3,1.6,1.6);E(g,'rgba(200,240,255,.8)',4,6,4*f,1.2);E(g,'rgba(200,240,255,.8)',12,6,4*f,1.2);E(g,'rgba(200,240,255,.7)',4,8,3.5*f,1);E(g,'rgba(200,240,255,.7)',12,8,3.5*f,1);break;
   case 3:E(g,'#ffd84a',8,10,3,4);for(let i=0;i<3;i++)R(g,bd,5,8+i*2,6,1);E(g,bd,8,5,2,1.8);E(g,'rgba(230,240,255,.9)',5,6,2.5*f,2);E(g,'rgba(230,240,255,.9)',11,6,2.5*f,2);Pp(g,a,8,14);break;
   case 4:E(g,a,4,7,4*f,4);E(g,a,12,7,4*f,4);E(g,b,4,7,2*f,2);E(g,b,12,7,2*f,2);R(g,'#6a5a48',7,4,2,9);Ln(g,'#6a5a48',7,4,5,1);Ln(g,'#6a5a48',8,4,10,1);break;
   case 5:E(g,a,8,9,4.5,4.5);R(g,bd,8,5,1,9);for(const[x,y]of[[6,8],[10,8],[6,11],[10,11]])Pp(g,bd,x,y);E(g,bd,8,4,2.2,1.5);Pp(g,hi,6,6);break;
   case 6:R(g,bd,7,3,2,8);E(g,hsl(h,1,.7),8,12,2.5,3);E(g,'#fff',8,12,1,1.4);E(g,'rgba(220,230,255,.7)',5,6,2.5*f,2);E(g,'rgba(220,230,255,.7)',11,6,2.5*f,2);break;}
  },
 fish(g,r,c){const h=c.hue,a=hsl(h,.65,.55),b=hsl(h+20,.6,.38),hi=hsl(h,.8,.82);
  switch(c.form%6){
   case 0:E(g,a,7,8,5.5,3.4);E(g,hi,7,10,4,1.2);Tri(g,b,11,8,15,4,15,12);Tri(g,b,6,5,9,3,10,6);Pp(g,'#14101a',4,7);if(c.form%2)for(let i=0;i<3;i++)R(g,b,6+i*2,6,1,4);break;
   case 1:for(let i=0;i<12;i++)E(g,i%3?a:b,2+i,8+Math.sin(i*.7)*2,1.6,1.6);Pp(g,'#14101a',2,7);break;
   case 2:E(g,a,8,8,6,4.5);E(g,hi,8,8,3,2);Tri(g,b,13,8,15,6,15,10);Pp(g,'#14101a',4,6);Pp(g,'#14101a',5,6);for(let i=0;i<4;i++)Pp(g,b,6+i*2,9+(i%2));break;
   case 3:E(g,a,8,8,5,5);for(let i=0;i<8;i++){const t=i/8*6.28;Pp(g,b,8+Math.cos(t)*5.8,8+Math.sin(t)*5.8);}Pp(g,'#14101a',5,7);E(g,hi,8,10,2,1);break;
   case 4:Tri(g,a,3,8,10,2,10,14);Tri(g,b,10,4,14,8,10,12);R(g,hi,5,7,4,1);Pp(g,'#14101a',5,7);Ln(g,b,7,3,7,13);break;
   case 5:E(g,'#2a2236',8,9,5,4);E(g,a,8,10,3,1.5);Ln(g,b,6,5,4,1);E(g,hsl(h,1,.75),4,1,1.3,1.3);R(g,'#fff',3,9,4,1);Pp(g,'#14101a',6,8);Tri(g,'#2a2236',12,9,15,6,15,12);break;}
  if(c.rar>=3){Pp(g,hi,3,3);Pp(g,hi,13,13);}},
 fossil(g,r,c){const s='#c8b48a',d='#8a7a5a',l='#efe2c0';
  switch(c.form%7){
   case 0:{E(g,s,8,8,6,6);let px=8,py=8;for(let i=0;i<40;i++){const t=i*.42,rr=.2+i*.13;const x=8+Math.cos(t)*rr,y=8+Math.sin(t)*rr;Ln(g,d,px,py,x,y);px=x;py=y;}E(g,l,6,5,1.5,1);break;}
   case 1:E(g,s,8,8,4.5,6);for(let i=0;i<5;i++)R(g,d,4,4+i*2,9,1);R(g,l,7,2,2,12);E(g,d,8,3,3,1.5);break;
   case 2:Ln(g,l,2,8,13,8);for(let i=0;i<5;i++)Ln(g,l,4+i*2,5,4+i*2,11);E(g,l,13,8,2,2.5);Tri(g,l,1,5,1,11,3,8);Pp(g,d,13,7);break;
   case 3:E(g,l,8,7,5,4.5);R(g,l,5,10,6,4);E(g,'#3a3024',6,7,1.4,1.6);E(g,'#3a3024',10,7,1.4,1.6);for(let i=0;i<3;i++)R(g,'#3a3024',6+i*2,12,1,2);break;
   case 4:R(g,'#9a9488',2,3,12,11);R(g,'#b8b2a6',2,3,12,1);Ln(g,d,8,12,8,5);for(let i=0;i<3;i++){Ln(g,d,8,11-i*2,5,9-i*2);Ln(g,d,8,11-i*2,11,9-i*2);}break;
   case 5:E(g,'#e8a030',8,9,5,5.5);E(g,'#ffc860',7,7,3,2.5);R(g,'#3a2a1a',7,8,2,4);Pp(g,'#3a2a1a',6,9);Pp(g,'#3a2a1a',9,9);Pp(g,'#fff',6,5);break;
   case 6:Tri(g,l,3,13,7,2,10,13);Tri(g,s,7,2,10,13,7,13);Tri(g,l,9,13,12,6,14,13);break;}
  if(c.rar>=4)sparkles(g,r,3,'#ffe070');},
 artifact(g,r,c){const gold='#e8c040',st='#8b877b',gem=hsl(c.hue,.85,.6),gem2=hsl(c.hue,1,.85);const rich=c.rar>=3;
  switch(c.form%9){
   case 0:R(g,st,3,2,10,12);R(g,'#a8a398',3,2,10,1);for(let i=0;i<4;i++){R(g,gem,5,4+i*2.5,2,1);R(g,'#4a4640',8,4+i*2.5,3,1);}break;
   case 1:E(g,rich?gold:st,8,5,3,3);R(g,rich?gold:st,5,8,6,6);R(g,sh(rich?gold:st,.7),4,13,8,2);Pp(g,gem,7,5);Pp(g,gem,9,5);break;
   case 2:E(g,'#b8683a',8,9,4.5,5);R(g,'#b8683a',6,2,4,3);R(g,'#8a4a2a',5,2,6,1);for(let i=0;i<3;i++)R(g,'#2a1a10',5+i*2,9,1,1);R(g,gem,4,11,9,1);break;
   case 3:E(g,gold,8,8,5.5,5.5);E(g,sh(gold,.75),8,8,4,4);E(g,gold,8,8,3,3);Pp(g,gem,8,8);Pp(g,'#fff',6,5);break;
   case 4:R(g,gold,3,7,10,6);for(let i=0;i<3;i++)Tri(g,gold,3+i*4,7,5+i*4,2,7+i*4,7);R(g,gem,7,9,2,2);Pp(g,gem2,4,9);Pp(g,gem2,11,9);break;
   case 5:E(g,rich?gold:'#7a6a4a',8,8,5,6);E(g,'#14101a',6,7,1.3,1);E(g,'#14101a',10,7,1.3,1);R(g,'#14101a',7,11,3,1);R(g,gem,7,3,2,2);break;
   case 6:R(g,st,5,12,6,3);Ln(g,st,8,12,8,10);E(g,gem,8,6,4,4);E(g,gem2,7,5,1.5,1.5);break;
   case 7:Ln(g,'#d8dce4',8,1,8,10,2);Pp(g,'#fff',8,2);R(g,gold,5,10,6,1);R(g,'#5a3a20',7,11,2,4);Pp(g,gem,8,10);break;
   case 8:E(g,gold,8,8,5.5,5.5);E(g,'#2a2630',8,8,4,4);Ln(g,gem,8,8,8,5);Ln(g,gold,8,8,10,10);for(let i=0;i<4;i++)Pp(g,gem2,8+Math.cos(i*1.57)*5,8+Math.sin(i*1.57)*5);break;}
  if(c.rar>=4)sparkles(g,r,c.rar-1,gem2);},
 special(g,r,c){const a=hsl(c.hue,.8,.6),b=hsl(c.hue+30,.75,.42),hi=hsl(c.hue,1,.88);
  switch(c.form%6){
   case 0:R(g,'#e8e0d0',6,2,4,3);E(g,'#d8e8f0',8,10,4.5,4.5);E(g,a,8,11,3.5,3);Pp(g,hi,6,9);Pp(g,'#fff',6,7);break;
   case 1:Tri(g,a,8,1,5,9,11,9);Tri(g,b,5,9,11,9,8,15);Tri(g,hi,8,1,6,8,8,8);break;
   case 2:Ln(g,'#e8e0d0',3,14,12,2);for(let i=0;i<6;i++){Ln(g,i%2?a:b,4+i*1.4,11-i*1.4,8+i*1.4,12-i*1.6);}Pp(g,hi,11,3);break;
   case 3:for(let i=0;i<5;i++){const t=-2.4+i*.42;E(g,i%2?a:b,8+Math.cos(t)*4,11+Math.sin(t)*4,2.2,2.2);}E(g,hi,8,11,1.5,1.5);break;
   case 4:E(g,a,8,9,4,5.5);Tri(g,a,8,1,5,6,11,6);E(g,hi,7,7,1.5,2);break;
   case 5:E(g,b,8,8,5.5,5.5);E(g,a,8,8,4,4);E(g,hi,7,7,2,2);for(let i=0;i<6;i++){const t=i/6*6.28;Pp(g,hi,8+Math.cos(t)*6.5,8+Math.sin(t)*6.5);}break;}
  if(c.rar>=3)sparkles(g,r,c.rar,hi);},
};
SPR.reg('coll',(id,flap)=>{const c=COLL_BY_ID[id];if(!c)return SPR.get('missing');
 if(c.cat=='animal'||c.cat=='rare')return SPR.get('cre:'+c.id+':0:0');
 return mkS(16,16,g=>CGEN[c.cat](g,mulberry(c.seed),c,+flap||0));});
/* ===== UI 아이콘 ===== */
const UIIC={
 heart:g=>{E(g,'#e8304a',5,6,3,3);E(g,'#e8304a',11,6,3,3);Tri(g,'#e8304a',2,7,14,7,8,14);Pp(g,'#ffb0c0',4,4);Pp(g,'#ff8aa0',5,5);},
 food:g=>ICONS.meat(g,1),
 water:g=>{Tri(g,'#3aa0f0',8,1,4,9,12,9);E(g,'#3aa0f0',8,10,4,4);E(g,'#a8e0ff',6,10,1.3,2);},
 temp:g=>{R(g,'#e8e0d0',6,1,4,10);E(g,'#e83a3a',8,12,3,3);R(g,'#e83a3a',7,5,2,7);Pp(g,'#fff',7,3);},
 fatigue:g=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const a=(x-6.5)**2+(y-9.5)**2,b=(x-9)**2+(y-7.5)**2;if(a<=25&&b>16){const e=a>17||b<21;Pp(g,e?'#d8b040':(x+y<14?'#fff4b0':'#ffe070'),x,y);}}
  const Z=(c,x,y,s)=>{R(g,c,x,y,s,1);for(let i=1;i<s-1;i++){Pp(g,c,x+s-1-i,y+i);Pp(g,c,x+s-2-i,y+i);}R(g,c,x,y+s-1,s,1);};Z('#f0ecff',9,0,6);},
 sun:g=>{for(let i=0;i<8;i++){const t=i/8*6.28;Ln(g,'#ffc830',8+Math.cos(t)*5,8+Math.sin(t)*5,8+Math.cos(t)*7,8+Math.sin(t)*7);}E(g,'#ffd84a',8,8,4,4);E(g,'#fff4b0',7,7,1.5,1.5);},
 moon:g=>{E(g,'#f0e8b0',8,8,6,6);E(g,'#20283a',11,6,5,5);},
 cloud:g=>{E(g,'#d8e0ea',6,9,4,3);E(g,'#e8eef6',10,8,4.5,3.5);R(g,'#c8d0dc',3,10,12,2);},
 rain:g=>{UIIC.cloud(g);for(let i=0;i<3;i++)Ln(g,'#4aa0f0',5+i*3,13,4+i*3,15);},
 storm:g=>{E(g,'#7a8494',6,8,4,3);E(g,'#8a94a4',10,7,4.5,3.5);for(let i=0;i<4;i++)Ln(g,'#4a90e0',3+i*3,12,2+i*3,15);},
 fog:g=>{for(let i=0;i<4;i++)R(g,i%2?'#c8d0dc':'#e0e6ee',2+(i%2)*2,3+i*3,12,2);},
 snow:g=>{UIIC.cloud(g);for(const[x,y]of[[5,14],[9,13],[12,15]])Pp(g,'#fff',x,y);},
 blizzard:g=>{for(let i=0;i<6;i++){Ln(g,'#fff',1+i*2.5,2+i*2,6+i*2.5,4+i*2);}E(g,'#c8d8e8',8,8,3,3);},
 thunder:g=>{E(g,'#6a7484',6,6,4,3);E(g,'#7a8494',10,5,4.5,3.5);Tri(g,'#ffe040',9,8,5,13,8,13);Tri(g,'#ffe040',8,11,11,11,6,15);},
};
SPR.reg('ui',n=>mkS(16,16,g=>UIIC[n](g)));
