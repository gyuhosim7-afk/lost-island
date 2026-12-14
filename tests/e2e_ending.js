const {chromium}=require('playwright');const D=process.argv[2];const SEED=+process.argv[3]||2024;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:760}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' ')));p.on('console',m=>{if(m.type()=='error')errs.push('err: '+m.text())});
await p.goto(`http://localhost:8123/index.html?seed=${SEED}&autostart=1`);await p.waitForTimeout(1200);
const ev=async(f,a)=>{try{return await p.evaluate(f,a)}catch(e){errs.push('EVAL '+e.message);return 'ERR '+e.message}};
const step=async(name,f,a)=>{await ev(()=>{for(let i=8;i<G.p.inv.length;i++){const x=G.p.inv[i];if(x&&!['key_ruin','c_ancient_seed','c_void_crystal','pick_crystal','c_tablet_1','c_tablet_2','c_tablet_3'].includes(x.id))G.p.inv[i]=null;}});const r=await ev(f,a);await ev(()=>{document.querySelector('#story button')?.click();questTick();});const q=await ev(()=>({done:Object.keys(G.qdone),cur:curQuest()&&curQuest().id,rp:G.rp,lvl:rlvl()}));console.log(name.padEnd(14),JSON.stringify(r),'| quests',q.done.join(','),'cur',q.cur,'rp',q.rp,'lvl',q.lvl);};
await ev(()=>{window.give=(o)=>{for(const k in o)INV.add(k,o[k],true)};window.tp=(x,y)=>{G.p.x=x*TS+8;G.p.y=y*TS+14;rebuildBmap();};window.freeNear=(x,y,w,h)=>{const L=surf();for(let r=0;r<40;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!=r)continue;const X=x+dx,Y=y+dy;let ok=true;for(let j=0;j<h&&ok;j++)for(let i=0;i<w&&ok;i++){if(!L.in(X+i,Y+j)){ok=false;break;}const t=L.tile(X+i,Y+j),o=L.obj(X+i,Y+j);if(WATERY.has(t)||t==T.WALL||o&&!OBJ[o].flat||bldAt(X+i,Y+j))ok=false;}if(ok)return[X,Y];}return null;};
 window.mineAt=(tx,ty,tool)=>{const it=ITEMS[tool];let n=0;while(curL().obj(tx,ty)&&n<40){hitObj(tx,ty,it.tool.kind,it.tool.tier);n++;}return n;};});
// q1: 난파선 → 돌멩이·유목 줍기 → 돌곡괭이 → 바위 캐기 → 모닥불 (실제 경로)
await step('q1',()=>{const L=surf(),s=L.meta.start;tp(s.x,s.y);const w=findAnchor(s.x+2,s.y)||{tx:s.x+2,ty:s.y,o:L.obj(s.x+2,s.y)};doAct(w.tx,w.ty,OBJ[L.obj(w.tx,w.ty)]);
 const pickUp=(keys,until)=>{for(let r=1;r<40&&!until();r++)for(let y=s.y-r;y<=s.y+r&&!until();y++)for(let x=s.x-r;x<=s.x+r&&!until();x++){const o=L.obj(x,y);if(o&&keys.includes(OBJ[o].key)){tp(x,y+1);hitObj(x,y,'hand',0);}}};
 pickUp(['pebble'],()=>INV.count('stone')>=3);pickUp(['driftwood','bush'],()=>INV.count('wood')>=2);pickUp(['grass','bush'],()=>INV.count('fiber')>=2);const st0=INV.count('stone');
 const made=craft(RECIPES.find(r=>r.id=='pick_stone'));let rock=null;for(let r=1;r<60&&!rock;r++)for(let y=s.y-r;y<=s.y+r&&!rock;y++)for(let x=s.x-r;x<=s.x+r;x++){const o=L.obj(x,y);if(o&&OBJ[o].key=='rock'){rock=[x,y];break;}}
 tp(rock[0],rock[1]+1);const before=INV.count('stone');mineAt(rock[0],rock[1],'pick_stone');const mined=INV.count('stone')-before;
 pickUp(['driftwood','bush'],()=>INV.count('wood')>=5);const f=freeNear(s.x,s.y-4,1,1);return{stoneFromPebbles:st0,made,mined,wood:INV.count('wood'),camp:placeBld('campfire',f[0],f[1],0)};});
// q2
await step('q2',()=>{give({wood:20,stone:10,fiber:10});const s=surf().meta.start;const f=freeNear(s.x+3,s.y-4,2,1);placeBld('workbench',f[0],f[1],0);G.rp+=12;research(TECHS.find(t=>t.id=='house'));return Object.keys(G.techs);});
// q3: 5 regions + 10 dex (discover via real paths: visit regions by teleporting to region tiles, discover by rollColl)
await step('q3',()=>{const L=surf();const seen=new Set();for(let y=0;y<L.h;y+=3)for(let x=0;x<L.w;x+=3){const r=L.reg(x,y);if(!seen.has(r)&&!WATERY.has(L.tile(x,y))&&!solidAt(x,y)){seen.add(r);tp(x,y);update(.3);}}
 let n=0;for(let i=0;i<200&&DEX.count()<10;i++){const c=rollColl(c=>!c.cre,{reg:playerReg()},true);if(c){INV.add(c.id,1);n++;}}return {visited:Object.keys(G.visited).length,dex:DEX.count()};});
// q4 house+bed
await step('q4',()=>{give({plank:60,wood:30,rope:10,stone:20,fiber:20,hide:4});const s=surf().meta.start;const f=freeNear(s.x,s.y-12,6,5);if(!f)return'no space';placeBld('house',f[0],f[1],0);return placeBld('bed',f[0]+1,f[1]+1,0);});
// q5: 유적 상자(석판) → 각 제단에 제물(물고기 3종 · 농작물 3종 · 곤충 3종 · 광물 세트) → 열쇠 4개
await step('q5',()=>{const L=surf(),out=[];const dist=(cat)=>{const ids=COLLS.filter(c=>c.cat==cat&&!c.cre&&ITEMS[c.id]).slice(0,3).map(c=>c.id);for(const id of ids)INV.add(id,1,true);};
 for(const r of L.meta.ruins){tp(r.x,r.y+1);const o=L.obj(r.x,r.y);out.push(OBJ[o].key);if(OBJ[o].act)doAct(r.x,r.y,OBJ[o]);}
 const k0=INV.count('key_ruin');for(const r of L.meta.ruins){tp(r.x,r.y+1);doAct(r.x,r.y,OBJ[L.obj(r.x,r.y)]);}const noOffer=INV.count('key_ruin')-k0;
 const bundle=[()=>dist('fish'),()=>give({wheat:1,corn:1,tomato:1}),()=>dist('insect'),()=>give({iron:3,gold:1,crystal:2})],prog=[];
 L.meta.ruins.forEach((r,ri)=>{bundle[ri%4]();prog.push(ALTARS[ri%4].prog());tp(r.x,r.y+1);doAct(r.x,r.y,OBJ[L.obj(r.x,r.y)]);});
 return{prog,chests:out,keysWithoutOffering:noOffer,keys:INV.count('key_ruin'),flags:G.flags.keys,tabs:['c_tablet_1','c_tablet_2','c_tablet_3'].map(t=>!!G.dex[t]),seeds:INV.count('c_ancient_seed')};});
// q6 restore 2 groves
await step('q6',()=>{const L=surf();if(INV.count('c_ancient_seed')<2)give({c_ancient_seed:2-INV.count('c_ancient_seed')});let k=0;for(const g of L.meta.groves.slice(0,2)){tp(g.x,g.y+1);doAct(g.x,g.y,OBJ[L.obj(g.x,g.y)]);k++;}return G.flags.restored;});
// q7: lab + level5. RP must come from gameplay: count how many dex discoveries needed
await step('q7',()=>{G.rp=Math.max(G.rp,0);let finds=0;const need=()=>rlvl()<5||rpAvail()<25+30+40;while(need()&&finds<600){const c=rollColl(c=>!c.cre,{reg:(finds%8)},true);if(c&&!G.dex[c.id]){INV.add(c.id,1,true);discover(c.id);finds++;}else if(c){finds++;}}
 research(TECHS.find(t=>t.id=='iron'));give({stone:20,coal:4});{const s=surf().meta.start;const f=freeNear(s.x-3,s.y-6,2,2);placeBld('forge',f[0],f[1],0);}for(const id of['glass','lab'])research(TECHS.find(t=>t.id==id));window._labState=techState(TECHS.find(t=>t.id=='lab'));give({plank:20,glass:6,iron:6,herb:6});const s=surf().meta.start;const f=freeNear(s.x+6,s.y-8,2,2);placeBld('lab',f[0],f[1],0);return{finds,techs:Object.keys(G.techs),dex:DEX.count(),lab:window._labState,base:baseStage()};});
// q8: go down caves to depth3 via real stairs, mine void with crystal pick
await step('q8',()=>{const L=surf(),c=L.meta.caves[0];tp(c.x,c.y+1);doAct(c.x,c.y,OBJ[L.obj(c.x,c.y)]);const path=[curL().key];
 for(let d=1;d<3;d++){const C=curL(),m=C.meta.down;tp(m.x,m.y+1);doAct(m.x,m.y,OBJ[C.obj(m.x,m.y)]);path.push(curL().key);}
 const C=curL();let v=null;for(let i=0;i<C.o.length;i++)if(C.o[i]==OID.ore_void){v=[i%C.w,(i/C.w)|0];break;}
 G.rp+=300;research(TECHS.find(t=>t.id=='crystal'));give({crystal:5,iron:3,gold:1});const before=INV.count('crystal');
 const r=RECIPES.find(r=>r.id=='pick_crystal');const can=[recUnlocked(r),INV.has(r.ins)];INV.take(r.ins);INV.add('pick_crystal',1,true);
 let tries=0;while(!G.dex.c_void_crystal&&tries<15){let w=null;for(let i=0;i<C.o.length;i++)if(C.o[i]==OID.ore_void){w=[i%C.w,(i/C.w)|0];break;}if(!w)break;tp(w[0],w[1]+1);mineAt(w[0],w[1],'pick_crystal');tries++;}
 return{path,void:!!v,minedTries:tries,found:!!G.dex.c_void_crystal,canCraftPick:can,cnt:INV.count('c_void_crystal')};});
// back up, q9
await step('q9',()=>{for(let k=0;k<3;k++){const C=curL(),s=C.meta.start;tp(s.x,s.y);const o=C.obj(s.x,s.y-1);if(o&&OBJ[o].act=="up")doAct(s.x,s.y-1,OBJ[o]);}
 const lk=G.lk;give({c_void_crystal:Math.max(0,2-INV.count('c_void_crystal')),gear:20,iron:40,glass:12,crystal:8,brick:10,coal:20});
 G.rp+=1200;for(const id of['power','adv'])research(TECHS.find(t=>t.id==id));const s=surf().meta.start;
 const fg=freeNear(s.x-6,s.y-8,2,2);const pg=placeBld('generator',fg[0],fg[1],0);if(!pg)return{lk:G.lk,fg,why:canPlace('generator',fg[0],fg[1]),inv:INV.has(BLD.generator.cost)};G.blds.find(b=>b.t=='generator').data.fuel=999;const fa=freeNear(fg[0],fg[1]-3,3,2);const pa=placeBld('advlab',fa[0],fa[1],0);if(!pa)return{adv:canPlace('advlab',fa[0],fa[1]),has:INV.has(BLD.advlab.cost),need:BLD.advlab.cost,void:INV.count('c_void_crystal'),techs:Object.keys(G.techs)};
 const st=techState(TECHS.find(t=>t.id=='origin'));research(TECHS.find(t=>t.id=='origin'));return{lk,originState:st,origin:!!G.techs.origin,tabs:['c_tablet_1','c_tablet_2','c_tablet_3'].map(t=>!!G.dex[t])};});
// q10 temple
await step('q10',()=>{const L=surf(),t=L.meta.temple;let a=null;for(let dy=-4;dy<=4&&!a;dy++)for(let dx=-6;dx<=6;dx++){const o=L.obj(t.x+dx,t.y+dy);if(o&&OBJ[o].key=='temple'){a=[t.x+dx,t.y+dy];break;}}
 tp(a[0],a[1]+2);G.flags.templeSeen=1;const keys=INV.count('key_ruin');doAct(a[0],a[1],OBJ[L.obj(a[0],a[1])]);return{keysBefore:keys,ending:!!G.flags.ending};});
await p.waitForTimeout(1500);await p.screenshot({path:D+'/ending.png'});
console.log(errs.slice(0,20).join('\n'));await b.close();})();
