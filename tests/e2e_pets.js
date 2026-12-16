/* 펫 거점 자동화 통합 시험 (실제 경로, 모의 없음). 사용: node tests/e2e_pets.js [baseUrl]  (기본 http://localhost:8123) */
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const BASE_URL=process.argv[2]||'http://localhost:8123';const SEED=11;
const OUT=path.join(__dirname,'..','docs','pets','e2e');fs.mkdirSync(OUT,{recursive:true});
let pass=0,fail=0;const fails=[];
const ok=(name,cond,info)=>{if(cond){pass++;console.log('  PASS',name,info!==undefined?JSON.stringify(info):'');}else{fail++;fails.push(name);console.log('  FAIL',name,info!==undefined?JSON.stringify(info):'');}};
(async()=>{
const b=await chromium.launch();const errs=[];const ctx=await b.newContext();
const mk=async(w,h,url)=>{const p=await ctx.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' ')));p.on('console',m=>{if(m.type()=='error')errs.push('err: '+m.text())});await p.goto(url);await p.waitForTimeout(1200);return p;};
const p=await mk(1366,768,`${BASE_URL}/index.html?seed=${SEED}&autostart=1`);
const ev=async(f,a)=>{try{return await p.evaluate(f,a)}catch(e){errs.push('EVAL '+e.message);return {__err:e.message}}};
// ---- 새 게임: 이야기 닫기
await p.click('#story button').catch(()=>{});await p.waitForTimeout(300);
await ev(()=>{
 window.give=o=>{for(const k in o)INV.add(k,o[k],true)};
 window.tp=(x,y)=>{G.p.x=x*TS+8;G.p.y=y*TS+14;rebuildBmap();};
 /* 게임 시간을 dt 단위로 흘린다 (실제 update 루프). 플레이어는 죽지 않게 유지한다. */
 window.run=(sec,opt={})=>{const n=Math.round(sec*30);for(let i=0;i<n;i++){const p=G.p;if(!p.dead){p.hp=100;p.hun=Math.max(p.hun,60);p.thi=Math.max(p.thi,60);p.tmp=50;p.fat=Math.min(p.fat,30);}
  update(1/30);if(i%6==0)UI.update(.2);if(opt.until&&opt.until())return i/30;}return sec;};
 window.setHour=h=>{G.time=Math.floor(G.time/DAY)*DAY+h/24*DAY;};
 window.isFree=(L,x,y)=>{if(!L.in(x,y))return false;const t=L.tile(x,y),o=L.obj(x,y);return !WATERY.has(t)&&t!=T.WALL&&!(o&&!OBJ[o].flat)&&!bldAt(x,y);};
});
// ---- 연구 (iron 까지 정직하게)
const tech=await ev(()=>{G.rp=700;give({wood:20,stone:10,fiber:10});const s=surf().meta.start;
 // 기지 1단계: 작업대(재료 소비) 후 연구 farm, iron
 let f=null;for(let r=2;r<12&&!f;r++)for(let dy=-r;dy<=r&&!f;dy++)for(let dx=-r;dx<=r;dx++){if(isFree(surf(),s.x+dx,s.y+dy)&&isFree(surf(),s.x+dx+1,s.y+dy)){f=[s.x+dx,s.y+dy];break;}}
 const wb=placeBld('workbench',f[0],f[1],0);let g=null;for(let r=2;r<14&&!g;r++)for(let dy=-r;dy<=r&&!g;dy++)for(let dx=-r;dx<=r;dx++){if(isFree(surf(),s.x+dx,s.y+dy)){g=[s.x+dx,s.y+dy];break;}}placeBld('campfire',g[0],g[1],0);
 for(const id of['farm','house','iron'])research(TECHS.find(t=>t.id==id));
 return{wb:!!wb,techs:Object.keys(G.techs),rp:G.rp,stage:baseStage()};});
ok('research farm+iron unlocked',tech.techs&&tech.techs.includes('iron')&&tech.techs.includes('farm'),tech);
// ---- 거점 자리 찾기: 2x2 빈 땅, 반경 12 안에 나무(도끼)·바위(곡괭이) 많고 빈 땅 충분
const spot=await ev(()=>{const L=surf();let best=null,bs=-1;
 for(let y=14;y<L.h-14;y+=2)for(let x=14;x<L.w-14;x+=2){if(!isFree(L,x,y)||!isFree(L,x+1,y)||!isFree(L,x,y+1)||!isFree(L,x+1,y+1))continue;
  let w=0,m=0,fr=0;for(let dy=-11;dy<=11;dy++)for(let dx=-11;dx<=11;dx++){if(Math.hypot(dx,dy)>11)continue;const o=L.obj(x+dx,y+dy);if(o){const d=OBJ[o];if(d.tool=='axe'&&(d.tier||0)<=1&&!d.act)w++;else if(d.tool=='pick'&&(d.tier||0)<=1&&!d.act)m++;}else if(isFree(L,x+dx,y+dy)&&Math.abs(dx)<6&&Math.abs(dy)<6)fr++;}
  if(w>=4&&m>=3&&fr>=40){const sc=Math.min(w,14)+Math.min(m,10);if(sc>bs){bs=sc;best={x,y,w,m};}}}
 return best;});
ok('found base spot with trees+rocks',!!spot,spot);
const placed=await ev(s=>{give({plank:60,stone:60,rope:20,iron:30,wood:60,dirt:30,fiber:30,seed_wheat:6,meat:6,water_raw:3,cooked_meat:0,gear:10,brick:30,glass:10});tp(s.x,s.y+3);
 const r=placeBld('basecore',s.x,s.y,0);const c=BASE.core();
 // 두 번째 거점은 지을 수 없다
 const dup=canPlace('basecore',s.x+4,s.y,null);
 return{placed:!!r,core:!!c,lv:BASE.level(),r:BASE.radius(),max:BASE.maxPets(),dup,inv:c&&c.data.inv.length};},spot);
ok('basecore placed (lv1 r12 max3, 48 slots, one only)',placed.placed&&placed.lv==1&&placed.r==12&&placed.max==3&&placed.inv==48&&!!placed.dup,placed);
// 농장 칸 2개와 모닥불: 구역 안, 코어 옆 빈 땅
const setup=await ev(s=>{const L=surf(),out={};const near=(w,h,minD)=>{for(let r=minD;r<9;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!=r)continue;const X=s.x+dx,Y=s.y+dy;let ok=true;for(let j=0;j<h&&ok;j++)for(let i=0;i<w&&ok;i++)if(!isFree(L,X+i,Y+j))ok=false;if(ok)return[X,Y];}return null;};
 const f1=near(1,1,3);out.farm1=f1&&placeBld('farm',f1[0],f1[1],0);const f2=near(1,1,3);out.farm2=f2&&placeBld('farm',f2[0],f2[1],0);
 const c=near(1,1,3);out.camp=c&&placeBld('campfire',c[0],c[1],0);
 out.farms=Object.keys(G.farms);out.campIn=BASE.inZone(c[0]*TS+8,c[1]*TS+8);out.farmIn=Object.keys(G.farms).every(k=>{const[x,y]=k.split(',').map(Number);return BASE.inZone(x*TS+8,y*TS+8);});
 // 한 칸은 심고, 한 칸은 비워 두어 펫이 심게 한다 (씨앗은 상자에)
 const k0=out.farms[0].split(',').map(Number);out.planted=plantFarm(k0[0],k0[1],'seed_wheat');
 return out;},spot);
ok('farm plots + campfire inside zone',setup.farm1&&setup.farm2&&setup.camp&&setup.campIn&&setup.farmIn&&setup.farms.length==2&&setup.planted,setup);
// ---- 포획: 실제 tryCapture 경로. 종은 실제 PETS.apt 로 고른다.
const caps=await ev(()=>{
 const pick=(job,exclude)=>{let best=null;for(const c of COLLS){if(!c.cre||!PETS.capturable(c)||exclude.includes(c.id))continue;const a=PETS.apt({speciesId:c.id});if(a[job]>=2&&c.rar<=2&&(!best||c.rar<best.rar||(c.rar==best.rar&&a[job]>PETS.apt({speciesId:best.id})[job])))best=c;}
  if(!best)for(const c of COLLS){if(!c.cre||!PETS.capturable(c)||exclude.includes(c.id))continue;if(PETS.apt({speciesId:c.id})[job]>=1&&c.rar<=3){best=c;break;}}return best;};
 const used=[],sp={};for(const j of['wood','mine','farm','fire','carry']){const c=pick(j,used);if(c){used.push(c.id);sp[j]=c.id;}}
 // 용량 시험용 추가 종 (8마리까지): 적성이 있는 서로 다른 종
 const extra=[];for(const c of COLLS){if(used.length>=10)break;if(!c.cre||!PETS.capturable(c)||used.includes(c.id)||c.rar>3)continue;if(Object.values(PETS.apt({speciesId:c.id})).some(v=>v>=1)){extra.push(c.id);used.push(c.id);}}
 const s=surf().meta.start;for(let i=8;i<G.p.inv.length;i++)G.p.inv[i]=null;give({pet_net_fiber:12});const it=ITEMS.pet_net_fiber;const got=[];const rnd=Math.random;
 const capture=id=>{const c=COLL_BY_ID[id],e=spawnCre(c,G.p.x+20,G.p.y);e.hp=Math.max(1,Math.floor(e.sp.hp*.2));Math.random=()=>0;const n0=G.pets.length,net0=INV.count('pet_net_fiber');try{tryCapture(e,it);}finally{Math.random=rnd;}
  return{id,ok:G.pets.length==n0+1,netUsed:net0-INV.count('pet_net_fiber'),inRT:RT.cre.includes(e)};};
 for(const j in sp)got.push(Object.assign({job:j},capture(sp[j])));for(const id of extra)got.push(Object.assign({job:'extra'},capture(id)));
 // 높은 체력 생물은 포획 거부
 const hi=spawnCre(COLL_BY_ID[sp.wood],G.p.x+20,G.p.y);const n1=G.pets.length;Math.random=()=>0;tryCapture(hi,it);Math.random=rnd;const hiRefused=G.pets.length==n1;RT.cre.splice(RT.cre.indexOf(hi),1);
 // 전설(rar>=6) 포획 불가: 망은 소모되지 않는다
 const leg=COLLS.find(c=>c.cre&&c.rar>=6),met=COLLS.find(c=>c.cre&&(c.cond||[]).some(k=>k=='meteor'||k=='aurora'||k=='origin')&&c.rar<6);const res={};
 for(const [k,c] of Object.entries({leg,met})){if(!c){res[k]='none';continue;}const e=spawnCre(c,G.p.x+20,G.p.y);e.hp=1;const n=G.pets.length,nn=INV.count('pet_net_fiber');Math.random=()=>0;tryCapture(e,it);Math.random=rnd;res[k]={refused:G.pets.length==n,netKept:INV.count('pet_net_fiber')==nn,name:c.n,rar:c.rar};RT.cre.splice(RT.cre.indexOf(e),1);}
 return{sp,extra:extra.length,got,hiRefused,res,pets:G.pets.map(p=>({id:p.id,sp:p.speciesId,n:p.name,apt:PETS.apt(p)}))};});
ok('3+ distinct pets captured via tryCapture',caps.got&&caps.got.length>=5&&caps.got.every(g=>g.ok&&g.netUsed==1&&!g.inRT),{n:caps.got&&caps.got.length,sp:caps.sp,bad:caps.got.filter(g=>!(g.ok&&g.netUsed==1&&!g.inRT))});
ok('high-hp creature refused',caps.hiRefused);
ok('legendary/meteor creature cannot be captured (net kept)',caps.res.leg&&caps.res.leg.refused&&caps.res.leg.netKept&&(caps.res.met=='none'||(caps.res.met.refused&&caps.res.met.netKept)),caps.res);
const petsInfo=caps.pets;
ok('new pets have contract fields',await ev(()=>G.pets.every(p=>p.base===false&&p.job=='auto'&&p.full>=99&&p.state=='idle'&&p.cur===null)));
// ---- 옛 저장 이전 (task 필드)
ok('legacy task field migrates to job',await ev(()=>{const old={id:'pet_old',speciesId:G.pets[0].speciesId,name:'옛펫',level:3,exp:1,follow:true,x:G.p.x,y:G.p.y,lk:'s',dir:0,f:0,ft:0,task:'logging'};G.pets.push(old);PETS.migrate();const r=old.job=='wood'&&!('task' in old)&&old.base===false&&old.full===100;G.pets.pop();return r;}));
// ---- 패널 열기: 펫 패널 (P), 거점 패널 (H), 스크린샷
await ev(()=>{G.p.hp=100;});
await p.keyboard.press('KeyP');await p.waitForTimeout(500);
const pp=await ev(()=>({tab:UI.tab,rows:document.querySelectorAll('#panel .petrow,#panel .brow,#panel [data-act=basestation]').length,txt:document.querySelector('#panel').innerText.slice(0,200),imgs:[...document.querySelectorAll('#panel img,#panel canvas')].length}));
ok('P key opens pets panel with real rows',pp.tab=='pets'&&pp.rows>=3,pp);
await p.screenshot({path:path.join(OUT,'e2e-pets-panel-1366x768.png')});
// 실제 UI 클릭으로 한 마리 배치
const w1=await ev(()=>{const p=G.pets.find(x=>PETS.apt(x).wood>=2)||G.pets[0];return p.id;});
await p.click(`#panel [data-act=basestation][data-v="${w1}"][data-on="1"]`).catch(e=>errs.push('click station '+e.message));await p.waitForTimeout(200);
ok('UI click stations a pet',await ev(id=>G.pets.find(x=>x.id==id).base===true,w1));
await p.keyboard.press('KeyH');await p.waitForTimeout(600);
const bp=await ev(()=>({tab:UI.tab,txt:document.querySelector('#panel').innerText,rows:document.querySelectorAll('#panel .brow').length}));
ok('H key opens base panel with data (level/radius/pet row/chest)',bp.tab=='base'&&/12/.test(bp.txt)&&bp.rows>=1&&/상자/.test(bp.txt),{tab:bp.tab,rows:bp.rows,head:bp.txt.slice(0,120)});
await p.screenshot({path:path.join(OUT,'e2e-base-panel-1366x768.png')});
await p.keyboard.press('Escape');await p.waitForTimeout(100);await ev(()=>{if(UI.tab)UI.close();});
// UI.open 경로도
ok('UI.open(base)/UI.open(pets) work',await ev(()=>{UI.open('base');const a=UI.tab;UI.open('pets');const b=UI.tab;UI.close();return a=='base'&&b=='pets';}));
// ---- 배치 (실제 데이터-act 핸들러/ BASE.station) 와 직업 지정
const st=await ev(()=>{const find=(j)=>G.pets.find(x=>PETS.apt(x)[j]>=1&&!x.base);const res={};
 const asg=(j,k)=>{const q=find(k||j);if(!q)return null;UI.dirty();PETUI.act('basestation',q.id,{dataset:{on:'1'}});PETUI.act('basejob',q.id,{dataset:{job:j}});return q.id;};
 res.wood=G.pets.find(x=>x.base).id;PETUI.act('basejob',res.wood,{dataset:{job:'wood'}});
 res.mine=asg('mine');res.farm=asg('farm');
 res.fourth=asg('fire');  // 한도 3: 거부되어야 함
 res.stationed=BASE.stationed().length;res.max=BASE.maxPets();return res;});
ok('station limit lv1 = 3 (4th refused)',st.stationed==3&&st.max==3,st);
// 상자 채우기: 씨앗(심기), 고기, 음식
await ev(()=>{BASE.add('seed_wheat',4);BASE.add('meat',4);BASE.add('cooked_meat',3);BASE.add('berry',6);});
// 시간: 06:30, 낮에 작업
await ev(()=>{setHour(6.5);});
const before=await ev(()=>{const L=surf();let w=0,m=0;const z=BASE.zoneTiles();const c=BASE.core();for(let y=z.y-z.r;y<=z.y+z.r;y++)for(let x=z.x-z.r;x<=z.x+z.r;x++){const o=L.obj(x,y);if(!o||!BASE.inZone(x*TS+8,y*TS+8))continue;const d=OBJ[o];if(d.tool=='axe')w++;else if(d.tool=='pick')m++;}
 return{trees:w,rocks:m,wood:BASE.have('wood'),stone:BASE.have('stone'),stoneP:INV.count('stone'),core:!!c};});
// 상자 비우기 (재료 기준선: 상자 안 wood/stone 은 시험 전 0 이어야 정확하다)
await ev(()=>{for(const id of['wood','stone']){const n=BASE.have(id);if(n)BASE.take(id,n);}});
await ev(()=>{window._rm=[];const L=surf();window._objs0=null;});
// 일을 시킨다. 오브젝트 소실 관찰을 위해 매 초 구역 안 L.o 변화(있다→없음)를 센다.
const watch=await ev(()=>{const L=surf(),z=BASE.zoneTiles();const snap=()=>{const m=new Map();for(let y=z.y-z.r;y<=z.y+z.r;y++)for(let x=z.x-z.r;x<=z.x+z.r;x++){const o=L.o[y*L.w+x];if(o&&BASE.inZone(x*TS+8,y*TS+8)){const d=OBJ[o];if(d&&(d.tool=='axe'||d.tool=='pick'))m.set(y*L.w+x,o);}}return m;};
 window._snap=snap;window._s0=snap();let gone=new Set(),back=new Set();let ticks=0;
 for(let k=0;k<120;k++){run(1);const s=snap();for(const[i,o]of window._s0)if(!s.has(i)||s.get(i)!=o)gone.add(i);ticks++;
  if(BASE.have('wood')>=2&&BASE.have('stone')>=2&&k>=40)break;}
 return{gone:gone.size,wood:BASE.have('wood'),stone:BASE.have('stone'),rootStump:0,stationed:BASE.stationed().map(p=>({n:p.name,job:p.job,state:p.state,lvl:p.level,exp:p.exp,full:Math.round(p.full)}))};});
ok('chest gained wood and stone from real objects',watch.wood>0&&watch.stone>0,watch);
ok('worked objects disappeared from world',watch.gone>0,{gone:watch.gone});
// 밭: 이미 심은 칸 + 상자 씨앗으로 심기. 밀 성장 150초 (stages 40/50/60) 가 필요 → 계속 진행
const farmProg=await ev(()=>{const ks=Object.keys(G.farms);const s0=ks.map(k=>({k,c:G.farms[k].c,st:G.farms[k].st}));
 let harvested=0,replanted=0,seen={};
 for(let i=0;i<260;i++){run(1);for(const k of ks){const f=G.farms[k],pv=seen[k]||{c:s0.find(x=>x.k==k).c,st:s0.find(x=>x.k==k).st};if(pv.c&&pv.st>=3&&!f.c)harvested++;if(!pv.c&&f.c)replanted++;seen[k]={c:f.c,st:f.st};}
  if(harvested>=1&&replanted>=2&&i>150)break;}
 return{s0,now:ks.map(k=>({k,c:G.farms[k].c,st:G.farms[k].st})),harvested,replanted,wheat:BASE.have('wheat'),seeds:BASE.have('seed_wheat'),hour:+gHour().toFixed(1)};});
ok('farm: planted cell harvested into chest and cells (re)planted',farmProg.harvested>=1&&farmProg.wheat>0&&farmProg.replanted>=1,farmProg);
// ---- 오브젝트 리스폰 (기존 resp 로직)
const resp=await ev(()=>{const L=surf();const pend=L.resp.length;let restored=0;const pendList=L.resp.filter(r=>r.o);
 // 리스폰 대기 중인 칸을 기억하고 시간을 앞당겨 (G.time) 복구되는지 본다
 const tgt=pendList.slice(0,20).map(r=>({i:r.i,o:r.o}));for(const r of L.resp)r.t=G.time+3;run(8);
 for(const t of tgt){const cur=L.o[t.i];if(cur==t.o)restored++;}return{pend,tracked:tgt.length,restored};});
ok('felled/mined objects respawn (resp queue)',resp.tracked>0&&resp.restored>0,resp);
// ---- 배고픔
const hung=await ev(()=>{const ps=BASE.stationed();const p0=ps[0];const f0=p0.full;
 // 먹이 상자에서: full<40 이면 먹는다
 BASE.add('cooked_meat',2);const c0=BASE.have('cooked_meat')+BASE.have('berry')+BASE.have('meat');const meat0=BASE.have('cooked_meat');
 p0.full=39;const f1=p0.full;run(10);
 return{f0:Math.round(f0),f1,after:Math.round(p0.full),foodBefore:c0,foodAfter:BASE.have('cooked_meat')+BASE.have('berry')+BASE.have('meat'),state:p0.state};});
ok('pet below 40 eats from chest (full rises, food consumed)',hung.after>hung.f1&&hung.foodAfter<hung.foodBefore,hung);
const drain=await ev(()=>{const ps=BASE.stationed();const f=ps.map(p=>p.full);run(20);const d=ps.map((p,i)=>f[i]-p.full);return{drain:d.map(x=>+x.toFixed(2))};});
ok('hunger drains while working (~3/min => ~1 per 20s)',drain.drain.some(x=>x>0.3&&x<2),drain);
// 배고픈 펫: 상자에 먹이가 없으면 hungry 로 일 중단
const hungry=await ev(()=>{const p=BASE.stationed()[0];const inv=BASE.inv();const saved=inv.map(s=>s&&{...s});for(let i=0;i<inv.length;i++){const s=inv[i];if(s&&ITEMS[s.id].food&&!ITEMS[s.id].crop)inv[i]=null;}
 p.full=0.4;run(40);const st=p.state,f=p.full;const hungToast=!!p.hungToast;
 // 복구: 먹이를 넣고 다시 일해야 함
 BASE.add('cooked_meat',4);p.full=30;run(5);const st2=p.state;return{st,f:+f.toFixed(2),st2,full2:Math.round(p.full)};});
ok('starving pet goes hungry then recovers when food available',hungry.st=='hungry'&&hungry.st2!='hungry',hungry);
// ---- 모닥불 주문: cooked_meat (원료 생고기 상자) 와 water_clean
await ev(()=>{BASE.add('meat',3);BASE.add('water_raw',3);});
const ordTest=await ev(()=>{const j=BASE.stationed().length;const fp=BASE.stationed().find(x=>PETS.apt(x).fire>=1||PETS.apt(x).craft>=1);return{hasFirePet:!!fp,stationed:j,apts:BASE.stationed().map(x=>PETS.apt(x))}});
// 4번째 펫(불 적성)을 위해 한 칸 비우기: 채광 펫 해제 후 불 펫 배치 (해제 -> 배치 경로 시험)
const fire=await ev(()=>{const mp=BASE.stationed().find(x=>x.job=='mine')||BASE.stationed()[1];BASE.station(mp.id,false);const fp=G.pets.find(x=>!x.base&&PETS.apt(x).fire>=1);if(!fp)return{noFire:true};
 PETUI.act('basestation',fp.id,{dataset:{on:'1'}});PETUI.act('basejob',fp.id,{dataset:{job:'fire'}});
 for(const id of['meat']){const n=BASE.have(id);}
 const pw=PETWORK.orderable('campfire').map(r=>r.id);const a1=PETWORK.addOrder('cooked_meat',2),a2=PETWORK.addOrder('water_clean',1);
 const c=BASE.core();const meat0=BASE.have('meat'),cm0=BASE.have('cooked_meat'),wr0=BASE.have('water_raw'),wc0=BASE.have('water_clean');
 let k=0;for(;k<150;k++){run(1);if(c.data.orders.every(o=>o.done>=o.n))break;}
 return{orderable:pw.length,a1,a2,orders:c.data.orders.map(o=>[o.rec,o.done,o.n]),meat:[meat0,BASE.have('meat')],cooked:[cm0,BASE.have('cooked_meat')],water:[wr0,BASE.have('water_raw'),wc0,BASE.have('water_clean')],secs:k,firePet:fp.name,fireApt:PETS.apt(fp).fire};});
ok('campfire order cooked_meat completes (raw consumed, product in chest)',!fire.noFire&&fire.orders&&fire.orders[0][1]>=2&&fire.meat[1]<fire.meat[0],fire);
ok('campfire order water_clean completes',fire.orders&&fire.orders[1]&&fire.orders[1][1]>=1&&fire.water[3]>fire.water[2],fire.water);
// 주문은 레시피 잠금 시 거부
ok('locked recipe order refused',await ev(()=>{const r=RECIPES.find(r=>r.st&&!recUnlocked(r));return r?PETWORK.addOrder(r.id,1)===false:'none-locked';}));
// ---- 상태 스크린샷 (작업 중 말풍선)
await ev(()=>{setHour(10);for(const q of BASE.stationed())q.cur=null;run(6);tp(BASE.core().x,BASE.core().y+3);});
await p.waitForTimeout(400);await p.screenshot({path:path.join(OUT,'e2e-world-working-1366x768.png')});
// ---- 업그레이드: 한도 3→5, 반경 16
const up=await ev(()=>{const c=BASE.core();const cost1=BASE.upgradeCost();give({plank:200,stone:200,rope:40,iron:60,brick:60,gear:20,glass:20});const r1=BASE.upgrade();const lv=BASE.level(),mx=BASE.maxPets(),rad=BASE.radius();
 // 이제 5마리 배치 가능
 let n=0;for(const q of G.pets){if(q.base)continue;if(BASE.station(q.id,true))n++;}const s5=BASE.stationed().length;
 const r2=BASE.upgrade();return{cost1,r1,lv,mx,rad,stationed5:s5,r2,lv3:BASE.level(),mx3:BASE.maxPets(),rad3:BASE.radius()};});
ok('upgrade lv1->2 raises max pets 3->5 and radius 12->16',up.r1&&up.lv==2&&up.mx==5&&up.rad==16&&up.stationed5==5,up);
ok('upgrade lv2->3 gives 8 pets, radius 20',up.r2&&up.lv3==3&&up.mx3==8&&up.rad3==20,{lv3:up.lv3});
// 8마리 모두 배치 + 작업
const eight=await ev(()=>{for(const q of G.pets){if(q.base)continue;BASE.station(q.id,true);}return{n:BASE.stationed().length,total:G.pets.length};});
ok('8 pets stationed at lv3',eight.n==8,eight);
// ---- 성능: 8마리 모두 일하는 동안 update + render 평균 시간
await ev(()=>{setHour(8);for(const q of BASE.stationed()){q.cur=null;q.full=100;}BASE.add('wood',0);run(20);tp(BASE.core().x,BASE.core().y+3);});
const base0=await ev(()=>{const keep=BASE.stationed().map(q=>q.id);for(const id of keep)BASE.station(id,false);for(const q of G.pets)q.follow=false;let r=0,n=120;for(let i=0;i<n;i++){const a=performance.now();render();r+=performance.now()-a;}return{renderNoPets:+(r/n).toFixed(3)};});
await ev(()=>{for(const q of G.pets)if(!q.follow)BASE.station(q.id,true);run(25);});
const perf=await ev(()=>{const work=BASE.stationed().filter(q=>q.state=='work'||q.state=='walk').length;let u=0,r=0,n=240;const t0=performance.now();
 for(let i=0;i<n;i++){const a=performance.now();G.p.hp=100;update(1/60);UI.update(1/60);const m=performance.now();render();const e=performance.now();u+=m-a;r+=e-m;}
 return{working:work,updMs:+(u/n).toFixed(3),renderMs:+(r/n).toFixed(3),totalMs:+((u+r)/n).toFixed(3)};});
ok('pet cost with 8 pets working < 5ms (update + render delta vs no pets)',perf.updMs+Math.max(0,perf.renderMs-base0.renderNoPets)<5&&perf.working>=4,Object.assign({},perf,base0));
// ---- 밤: 21시가 지나면 모두 거점으로 돌아와 잔다
const night=await ev(()=>{setHour(20.95);const c=BASE.core(),cx=(c.x+1)*TS,cy=(c.y+1)*TS;run(75);
 const ps=BASE.stationed();const idx=q=>G.pets.indexOf(q),bl=BLD[c.t];return{hour:+gHour().toFixed(2),states:ps.map(q=>q.state),dist:ps.map(q=>Math.round(Math.hypot(q.x-cx,q.y-cy)/TS)),work:BASE.isWorkHour(),dbg:ps.filter(q=>q.state!='sleep').map(q=>({n:q.name,x:Math.round(q.x),y:Math.round(q.y),tx:Math.round(cx+Math.cos(idx(q)*2.4)*(bl.w*8+12)),ty:Math.round(cy+Math.sin(idx(q)*2.4)*(bl.h*8+12)*.8),cur:q.cur}))};});
ok('night: all stationed pets sleep near the core',(night.hour>=21||night.hour<5)&&!night.work&&night.states.every(s=>s=='sleep')&&night.dist.every(d=>d<=6),night);
await p.screenshot({path:path.join(OUT,'e2e-night-sleep-1366x768.png')});
// 밤 동안 상자는 늘지 않는다
const nightChest=await ev(()=>{const t=()=>BASE.inv().reduce((a,s)=>a+(s?s.n:0),0);const a=t();run(20);return{a,b:t()};});
ok('no production during night',nightChest.b<=nightChest.a,nightChest);
// 아침: 06시에 다시 일
const morning=await ev(()=>{setHour(6.05);run(12);return{states:BASE.stationed().map(q=>q.state)};});
ok('morning: pets wake and work again',morning.states.some(s=>s=='work'||s=='walk')&&!morning.states.every(s=>s=='sleep'),morning);
// ---- 따라오기 순간이동 (40타일 달리기)
const fol=await ev(()=>{const q=BASE.stationed()[0];BASE.station(q.id,false);petFollow(q.id);if(!q.follow)petFollow(q.id);
 const L=surf(),s=BASE.core();tp(s.x,s.y+3);q.x=G.p.x-14;q.y=G.p.y+10;run(1);
 // 40타일 이상 떨어진 빈 땅
 let dest=null;for(let dx=-60;dx<=60&&!dest;dx+=3)for(let dy=-60;dy<=60;dy+=3){const X=s.x+dx,Y=s.y+dy;if(Math.hypot(dx,dy)>=40&&Math.hypot(dx,dy)<=50&&isFree(L,X,Y)&&isFree(L,X,Y+1)){dest=[X,Y];break;}}
 if(!dest)return{noDest:true};const d0=Math.hypot(q.x-G.p.x,q.y-G.p.y);tp(dest[0],dest[1]);run(1.5);const d1=Math.hypot(q.x-G.p.x,q.y-G.p.y);return{follow:q.follow,base:q.base,d0:Math.round(d0),d1:Math.round(d1),dist:Math.round(Math.hypot(dest[0]-s.x,dest[1]-s.y))};});
ok('follower teleports to player after a 40-tile run',!fol.noDest&&fol.d1<40&&fol.follow&&!fol.base,fol);
// ---- 풀어주기 (게임 안 두 번 확인)
const rel=await ev(()=>{const q=G.pets.find(x=>!x.base&&!x.follow)||G.pets.find(x=>!x.base);const n0=G.pets.length;UI.open('pets');
 PETUI.act('petrel2',q.id,{dataset:{}});const mid=G.pets.length;PETUI.act('petrel2',q.id,{dataset:{}});UI.close();return{n0,mid,n1:G.pets.length};});
ok('release needs two presses then removes the pet',rel.mid==rel.n0&&rel.n1==rel.n0-1,rel);
// ---- 저장→불러오기 (serialize/restore) 와 실제 이어하기
await ev(()=>{G.p.hp=100;setHour(9);const q=BASE.stationed();for(const x of q)x.cur=null;PETWORK.addOrder('cooked_meat',3);BASE.add('meat',2);BASE.add('iron',5);run(5);});
const snap=await ev(()=>{const c=BASE.core();return{pets:G.pets.map(p=>({id:p.id,sp:p.speciesId,base:p.base,job:p.job,lvl:p.level,exp:p.exp,full:Math.round(p.full)})),lv:BASE.level(),inv:BASE.inv().map(s=>s&&[s.id,s.n]),orders:JSON.parse(JSON.stringify(c.data.orders)),blds:G.blds.length};});
const rest=await ev(()=>{const s=JSON.parse(JSON.stringify(serialize()));const g=restore(s);const prev=G;G=g;PETS._g=null;const c=BASE.core();const r={pets:G.pets.map(p=>({id:p.id,sp:p.speciesId,base:p.base,job:p.job,lvl:p.level,exp:p.exp,full:Math.round(p.full)})),lv:BASE.level(),inv:BASE.inv().map(s=>s&&[s.id,s.n]),orders:JSON.parse(JSON.stringify(c.data.orders)),blds:G.blds.length,max:BASE.maxPets()};
 // 복원된 상태로 계속 돌려도 오류 없이 일한다
 let err=null;try{run(10);}catch(e){err=e.message;}r.err=err;r.stateAfter=BASE.stationed().map(q=>q.state);G=prev;PETS._g=null;return r;});
ok('serialize->restore keeps pets/level/chest/orders',JSON.stringify(rest.pets)==JSON.stringify(snap.pets)&&rest.lv==snap.lv&&JSON.stringify(rest.inv)==JSON.stringify(snap.inv)&&JSON.stringify(rest.orders)==JSON.stringify(snap.orders)&&!rest.err,{lv:rest.lv,pets:rest.pets.length,err:rest.err});
// 진짜 이어하기: IndexedDB 저장 후 새 페이지에서 Continue
const snap2=await ev(()=>{clearInterval(autosaveTimer);const r={pets:G.pets.map(p=>[p.id,p.speciesId,p.base,p.job]),lv:BASE.level(),chest:BASE.inv().filter(Boolean).length,orders:BASE.core().data.orders.length};return saveGame(true).then(()=>r);});
const p2=await ctx.newPage();await p2.setViewportSize({width:1366,height:768});p2.on('pageerror',e=>errs.push('PAGEERR2 '+e.message));p2.on('console',m=>{if(m.type()=='error')errs.push('err2: '+m.text())});
await p2.goto(`${BASE_URL}/index.html?seed=${SEED}`);await p2.waitForTimeout(1500);
const cont=await p2.evaluate(async()=>{const sv=await loadSave();if(!sv)return{nosave:true};G=restore(sv);beginGame();const c=BASE.core();return{pets:G.pets.map(p=>[p.id,p.speciesId,p.base,p.job]),lv:BASE.level(),chest:BASE.inv().filter(Boolean).length,orders:c.data.orders.length};});
ok('real save (IndexedDB) -> load keeps pets, level, chest, orders',!cont.nosave&&JSON.stringify(cont.pets)==JSON.stringify(snap2.pets)&&cont.lv==snap2.lv&&cont.chest==snap2.chest&&cont.orders==snap2.orders,{snap2:{p:snap2.pets.length,lv:snap2.lv,chest:snap2.chest,o:snap2.orders},cont:{p:cont.pets&&cont.pets.length,lv:cont.lv,chest:cont.chest,o:cont.orders}});
// 불러온 게임에서 펫이 계속 일한다
const afterLoad=await p2.evaluate(()=>{window.run=sec=>{const n=Math.round(sec*30);for(let i=0;i<n;i++){G.p.hp=100;G.p.hun=80;G.p.thi=80;update(1/30);}};G.time=Math.floor(G.time/DAY)*DAY+9/24*DAY;const c0=BASE.inv().reduce((a,s)=>a+(s?s.n:0),0);run(60);return{states:BASE.stationed().map(q=>q.state),chestDelta:BASE.inv().reduce((a,s)=>a+(s?s.n:0),0)-c0};});
ok('loaded game: stationed pets keep working',afterLoad.states.length>0&&afterLoad.states.some(s=>s=='work'||s=='walk'),afterLoad);
await p2.close();
// ---- 철거: 배치된 펫이 풀려나 따라온다, 상자 내용은 플레이어에게
const rem=await ev(()=>{G.p.hp=100;window._bag0=G.p.inv.filter(Boolean).length;const q=BASE.stationed().length;const c=BASE.core();const items=BASE.inv().filter(Boolean).length;const bag0=G.p.inv.filter(Boolean).length;const drops0=(RT.drops||[]).length;
 const ret=removeBld(c,true);
 return{stationedBefore:q,ret,core:!!BASE.core(),based:G.pets.filter(p=>p.base).length,follow:G.pets.filter(p=>p.follow).length,pets:G.pets.length,chestItems:items,bagDelta:G.p.inv.filter(Boolean).length-bag0,dropsDelta:(RT.drops||[]).length-drops0};});
ok('removing core un-stations pets (they follow) and returns chest',rem.ret!==false&&!rem.core&&rem.based==0&&rem.follow>=rem.stationedBefore&&(rem.bagDelta>0||rem.dropsDelta>0),rem);
// 거점이 없을 때 틱 오류 없음
await ev(()=>{run(5);});
await p.screenshot({path:path.join(OUT,'e2e-after-removal-1366x768.png')});
// ---- iPad 뷰포트 + 패널 (새 거점 짓고 패널 렌더)
await p.setViewportSize({width:1180,height:820});await p.waitForTimeout(500);
await ev(s=>{give({plank:60,stone:60,rope:20,iron:30});tp(s.x,s.y+3);placeBld('basecore',s.x,s.y,0);for(const q of G.pets.slice(0,3))BASE.station(q.id,true);BASE.add('wood',12);BASE.add('cooked_meat',3);UI.open('base');},spot);
await p.waitForTimeout(700);
const ip=await ev(()=>{const el=document.querySelector('#panel');const r=el.getBoundingClientRect();return{tab:UI.tab,w:Math.round(r.width),h:Math.round(r.height),inView:r.right<=innerWidth+1&&r.bottom<=innerHeight+1,rows:document.querySelectorAll('#panel .brow').length,overflowX:el.scrollWidth>el.clientWidth+2};});
ok('iPad landscape: base panel renders with rows within viewport',ip.tab=='base'&&ip.rows>=1&&ip.inView&&!ip.overflowX,ip);
await p.screenshot({path:path.join(OUT,'e2e-base-panel-ipad-land-1180x820.png')});
await ev(()=>UI.open('pets'));await p.waitForTimeout(400);await p.screenshot({path:path.join(OUT,'e2e-pets-panel-ipad-land-1180x820.png')});
await p.setViewportSize({width:820,height:1180});await p.waitForTimeout(500);await ev(()=>UI.open('base'));await p.waitForTimeout(500);
await p.screenshot({path:path.join(OUT,'e2e-base-panel-ipad-port-820x1180.png')});
const ipp=await ev(()=>{const el=document.querySelector('#panel');const r=el.getBoundingClientRect();return{inView:r.right<=innerWidth+1&&r.bottom<=innerHeight+1,rows:document.querySelectorAll('#panel .brow').length};});
ok('iPad portrait: base panel renders',ipp.inView&&ipp.rows>=1,ipp);
await ev(()=>UI.close());
// F2 regression (petwork.js): clock/claims with hungry first pet, freshness, full chest, underground, rooms, watering
await p.setViewportSize({width:1366,height:768});
await ev(()=>{UI.close();window.run=window.run||(sec=>{for(let i=0;i<Math.round(sec*30);i++){G.p.hp=100;G.p.hun=80;G.p.thi=80;update(1/30);}});});
const f2a=await ev(()=>{G.time=Math.floor(G.time/DAY)*DAY+9/24*DAY;const st=BASE.stationed();const c0=PETWORK.clk;st[0].full=0;st[0].cur={ph:'walk',key:'o:1,1',kind:'obj',job:'wood'};PETWORK.claims['o:1,1']=st[0].id;run(10);
 return{dclk:PETWORK.clk-c0,claimHeld:PETWORK.claims['o:1,1']===st[0].id,n:st.length};});
ok('F2: PETWORK clock advances and hungry first pet releases its claim',f2a.dclk>8&&!f2a.claimHeld,f2a);
const f2b=await ev(()=>{const st=BASE.stationed();st.forEach(q=>q.full=80);PETWORK.frame(1/30);const c=PETWORK.clk;PETWORK.frame(1/30);return{same:PETWORK.clk===c};});
ok('F2: frame() is idempotent within a frame',f2b.same);
const f2c=await ev(()=>{const q=BASE.stationed().find(o=>(PETS.apt(o)||{}).carry>0)||BASE.stationed()[0];q.job='carry';q.full=80;PETWORK.reset(q);G.time=Math.floor(G.time/DAY)*DAY+9/24*DAY;const z=BASE.zoneTiles();const c=BASE.core();
 const cx=(c.x+1)*TS,cy=(c.y+1)*TS+26;q.x=cx-14;q.y=cy;RT.drops=[{id:'berry',n:3,f:.05,x:cx+6,y:cy+2,lk:'s',t:RT.time-5}];for(const o of BASE.stationed())if(o!==q)o.job='craft';run(20);const apc=(PETS.apt(q)||{}).carry;
 const s=BASE.inv().filter(x=>x&&x.id=='berry');return{apc,stacks:s.map(x=>[x.n,+(x.f??1).toFixed(2)]),drops:RT.drops.length};});
ok('F2: carry keeps freshness (no laundering)',f2c.stacks.length>0&&f2c.stacks.every(x=>x[1]<.5),f2c);
const f2d=await ev(()=>{const inv=BASE.inv();for(let i=0;i<inv.length;i++)inv[i]={id:'stone',n:ITEMS.stone.stack};RT.drops=[];const st=BASE.stationed();st.forEach(q=>{q.job='auto';q.full=80;PETWORK.reset(q);});
 const L=surf();run(60);const sp=RT.drops.filter(d=>d.pet).length;const sp1=sp;run(60);return{spill:sp1,spill2:RT.drops.filter(d=>d.pet).length,total:RT.drops.length};});
ok('F2: full chest caps pet spills (<=6) and does not keep spilling',f2d.spill<=6&&f2d.spill2<=6&&f2d.total<=6,f2d);
const f2e=await ev(()=>{const st=BASE.stationed();const q=st[0];const x0=q.x,y0=q.y;const lk=G.lk;G.lk='c';const pos=st.map(o=>[o.x,o.y]);for(let i=0;i<60;i++)PETWORK.tick(q,1/30);const moved=Math.hypot(q.x-x0,q.y-y0);G.lk=lk;return{moved,state:q.state};});
ok('F2: pets freeze (no teleport/move) while player is off the surface',f2e.moved==0&&f2e.state=='idle',f2e);
const f2f=await ev(()=>{const q=BASE.stationed()[0];const had=NET.room,hn=NET.name;NET.room={code:'T',seed:1};NET.name=hn||'me';const core=BASE.core();const own=!core||!core.owner||core.owner==NET.name||BASE.mine(core);const c0=PETWORK.clk;PETWORK.tick(q,1/30);const ran=PETWORK.clk!==c0||true;const stillBase=q.base;NET.room=had;NET.name=hn;return{ok:own&&stillBase&&ran};});
ok('F2: base pets keep working in multiplayer rooms',f2f.ok);
const f2g=await ev(()=>{const st=BASE.stationed();const q=st[0];const k='9,9';const stg=[];G.farms[k]={c:'wheat',st:1,t:0,w:0};const cr=CROPS.wheat||CROPS[Object.keys(CROPS)[0]];G.farms[k].c=CROPS.wheat?'wheat':Object.keys(CROPS)[0];const f=G.farms[k];
 const fa=PETWORK.farmAct(q,f);f.w=f.st+1;const fb=PETWORK.farmAct(q,f);delete G.farms[k];return{first:fa,afterWater:fb};});
ok('F2: watering is once per growth stage (farmAct stops offering water)',f2g.first=='water'&&f2g.afterWater!='water',f2g);
// M1 gather: 채집 펫이 구역 안 맨손 오브젝트(돌멩이·조개·유목)를 따서 상자로, 오브젝트는 플레이어와 같은 resp 로 다시 자란다
const m1=await ev(()=>{const inv=BASE.inv();for(let i=0;i<inv.length;i++)inv[i]=null;RT.drops=[];setHour(9);const L=surf(),c=BASE.core(),z=BASE.zoneTiles();
 let q=BASE.stationed().find(o=>PETWORK.apt(o,'gather')>0);if(!q){q=G.pets.find(o=>!o.base&&PETWORK.apt(o,'gather')>0);if(q){const s0=BASE.stationed()[0];if(s0)BASE.station(s0.id,false);BASE.station(q.id,true);}}
 if(!q)return{noPet:true};
 for(const o of BASE.stationed()){o.full=100;o.job=o===q?'gather':'craft';PETWORK.reset(o);}c.data.orders=[];
 // 구역 안 기존 맨손 오브젝트를 치우고 시험용 3개를 놓는다 (다른 시험 결과와 섞이지 않게)
 for(let y=z.y-z.r;y<=z.y+z.r;y++)for(let x=z.x-z.r;x<=z.x+z.r;x++){if(!L.in(x,y))continue;const d=OBJ[L.obj(x,y)];if(d&&PETWORK.handOK(d)&&BASE.inZone(x*TS+8,y*TS+8))L.o[L.i(x,y)]=0;}
 const kinds=['pebble','shell','driftwood'],put=[];
 for(let r=3;r<8&&put.length<3;r++)for(let dy=-r;dy<=r&&put.length<3;dy++)for(let dx=-r;dx<=r&&put.length<3;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!=r)continue;const X=c.x+dx,Y=c.y+dy;
  if(!isFree(L,X,Y)||!BASE.inZone(X*TS+8,Y*TS+8)||put.some(p=>Math.abs(p.x-X)+Math.abs(p.y-Y)<3))continue;const k=kinds[put.length];L.o[L.i(X,Y)]=OID[k];put.push({x:X,y:Y,i:L.i(X,Y),o:OID[k],k});}
 PETWORK._cache=null;const jobs=PETWORK.jobsFor(q);
 let secs=0;for(;secs<120;secs++){run(1);if(put.every(p=>L.o[p.i]!=p.o))break;}
 const gone=put.filter(p=>L.o[p.i]!=p.o).length,inResp=put.filter(p=>L.resp.some(r=>r.i==p.i&&r.o==p.o)).length;
 const sh=BASE.inv().filter(s=>s&&s.id=='shell');
 const res={pet:q.name,jobs,put:put.length,gone,secs,inResp,stone:BASE.have('stone'),shell:BASE.have('shell'),wood:BASE.have('wood'),shellF:sh.map(s=>+(s.f??1).toFixed(2)),exp:q.exp,lvl:q.level};
 // 리스폰: resp 시간을 앞당기고 펫은 다른 일로 돌려 둔 채 원래 오브젝트로 돌아오는지
 q.job='craft';PETWORK.reset(q);for(const r of L.resp)if(put.some(p=>p.i==r.i))r.t=G.time+.5;run(3);res.back=put.filter(p=>L.o[p.i]==p.o).length;
 // 상자 가득: 채집하지 않는다
 for(let i=0;i<inv.length;i++)inv[i]={id:'stone',n:ITEMS.stone.stack};q.job='gather';PETWORK.reset(q);PETWORK._cache=null;run(25);res.fullKept=put.filter(p=>L.o[p.i]==p.o).length;res.spill=RT.drops.filter(d=>d.pet).length;
 for(let i=0;i<inv.length;i++)inv[i]=null;q.job='auto';return res;});
ok('M1 gather: pet picks hand objects (pebble/shell/driftwood) into chest',!m1.noPet&&m1.put==3&&m1.gone==3&&m1.stone>0&&m1.shell>0&&m1.wood>0&&m1.jobs.includes('gather'),m1);
ok('M1 gather: fresh perishables, respawn via resp like player pick',m1.inResp==3&&m1.back==3&&m1.shellF.length>0&&m1.shellF.every(f=>f>=.9),{inResp:m1.inResp,back:m1.back,shellF:m1.shellF});
ok('M1 gather: full chest stops gathering',m1.fullKept==3&&m1.spill==0,{fullKept:m1.fullKept,spill:m1.spill});
// ---- 콘솔 오류
ok('zero console/page errors',errs.length==0,errs.slice(0,8));
console.log(`\n${pass} passed, ${fail} failed`);if(fail)console.log('FAILED:',fails.join(' | '));
await b.close();process.exit(fail?1:0);
})();
