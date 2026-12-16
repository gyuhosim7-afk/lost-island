'use strict';
/* ===== 게임 상태 & 핵심 시스템 ===== */
const TS=16,DAY=360,SEASON_DAYS=5;
let G=null;            // 저장되는 상태
const RT={cre:[],bugs:[],nodes:[],parts:[],floats:[],fish:null,place:null,demolish:false,moveMode:false,obs:null,keys:{},cam:{x:0,y:0},shake:new Map(),fade:0,time:0,mouse:{x:0,y:0,wx:0,wy:0,in:false},lastQuestChk:0,bmap:null,sleepT:0};
const RW=[100,48,22,10.5,5,2,.8];
function newState(seed,variant){
 return{v:1,seed,variant,layers:{},lk:'s',time:DAY*.31,
  p:{x:0,y:0,dir:0,anim:'idle',af:0,hp:100,hun:85,thi:85,tmp:50,fat:10,inv:Array(36).fill(null),cap:24,sel:0,bag:false,spawn:null,sick:0},
  pets:[],petSeq:1,
  blds:[],blk:{},nextB:1,farms:{},dex:{},techs:{},rp:0,rspent:0,flags:{},qdone:{},visited:{},weather:{k:'clear',until:DAY*.6,forced:0},
  ev:{next:DAY*.5,active:[],last:[]},markers:[],claimed:{},events:0};}
const curL=()=>G.layers[G.lk];
const surf=()=>G.layers.s;
/* ---------- 시간 ---------- */
const gDay=()=>Math.floor(G.time/DAY), gHour=()=>(G.time%DAY)/DAY*24, gSeason=()=>Math.floor(gDay()/SEASON_DAYS)%4;
function dayLight(){const h=gHour();if(h<5||h>=21)return 0;if(h<7)return(h-5)/2;if(h<19)return 1;return 1-(h-19)/2;}
function timeTok(){const h=gHour();return{d:h>=7&&h<18,n:h>=20||h<5,dawn:h>=5&&h<7.5,dusk:h>=17.5&&h<20};}
/* ---------- 날씨 ---------- */
const WW=[{clear:3,cloudy:2,rain:3,fog:1.5,storm:.6,thunder:.6},{clear:4,cloudy:1.5,rain:1.5,storm:1,thunder:1.2,fog:.5},{clear:2.5,cloudy:3,rain:2,fog:2,storm:.8,thunder:.4},{clear:2,cloudy:2.5,snow:3,blizzard:1,fog:1.5}];
function rollWeather(){const w={...WW[gSeason()]};if(G.variant=='mist')w.fog=(w.fog||1)*5;const ks=Object.keys(w);G.weather.k=wpick(Math.random,ks,k=>w[k]);G.weather.until=G.time+rint(Math.random,90,240);}
function effWeather(reg){const k=G.weather.k,s=gSeason();if(reg==6)return'cave';
 if(reg==2)return{rain:'cloudy',storm:'cloudy',thunder:'cloudy',snow:'cloudy',blizzard:'cloudy',fog:'cloudy'}[k]||k;
 if(reg==3||s==3)return{rain:'snow',storm:'blizzard',thunder:'blizzard'}[k]||k;
 if(s!=3)return{snow:'rain',blizzard:'storm'}[k]||k;return k;}
const playerReg=()=>curL().reg(Math.floor(G.p.x/TS),Math.floor((G.p.y-2)/TS));
const pWeather=()=>effWeather(playerReg());
/* ---------- 레벨/조건 ---------- */
const rlvl=()=>{let l=0;for(let i=0;i<LVLT.length;i++)if(G.rp>=LVLT[i])l=i+1;return l;};
const rpAvail=()=>G.rp-G.rspent;
function baseStage(){const w={campfire:1,workbench:1,storage:1,house:2,forge:2,lab:2,greenhouse:2,generator:2,processor:2,harvester:2,advlab:3};let s=0;const seen={};
 for(const b of G.blds)if(w[b.t]&&!seen[b.t]){seen[b.t]=1;s+=w[b.t];}return s>=20?5:s>=14?4:s>=9?3:s>=5?2:s>=2?1:0;}
function evActive(id){return G.ev.active.some(e=>e.id==id);}
function condOK(c,ctx={}){const tt=timeTok(),s=gSeason(),reg=ctx.reg==null?playerReg():ctx.reg,w=effWeather(reg);
 for(const k of c.cond){
  if(k in tt){if(!tt[k])return false;continue;}
  const si=['spring','summer','autumn','winter'].indexOf(k);if(si>=0){if(s!=si)return false;continue;}
  if(k in WEATHERS){if(w!=k)return false;continue;}
  if(k=='meteor'||k=='aurora'){if(!evActive(k))return false;continue;}
  if(k=='origin'){if(!G.flags.ending)return false;continue;}
  if(k.startsWith('depth')){if((ctx.depth||0)<+k.slice(5))return false;continue;}
  if(k.startsWith('research')){if(rlvl()<+k.slice(8))return false;continue;}
  if(k=='deep'){if(!ctx.deep)return false;continue;}if(k=='sea'){if(ctx.water!='sea')return false;continue;}if(k=='pond'){if(ctx.water!='pond')return false;continue;}
 }return true;}
function rollColl(filter,ctx={},ignoreCond){const reg=ctx.reg==null?playerReg():ctx.reg;
 const cand=COLLS.filter(c=>filter(c)&&(c.regs.includes(reg)||ctx.anyReg)&&(ignoreCond||condOK(c,{...ctx,reg})));
 const boost=(G.variant=='ancient'?2:1)*(ctx.boost||1);
 return wpick(Math.random,cand,c=>RW[c.rar]*(c.rar>=3?boost:1)*(c.cond.length?1.6:1));}
/* ---------- 충돌/지형 ---------- */
function bldAt(tx,ty){if(G.lk!='s'||!RT.bmap)return null;const L=surf();if(!L.in(tx,ty))return null;const v=RT.bmap[L.i(tx,ty)];return v?G.blds[v-1]:null;}
function houseInterior(b,tx,ty){return tx>=b.x+1&&tx<=b.x+4&&ty>=b.y+1&&ty<=b.y+3;}
function bldSolidAt(b,tx,ty){const d=BLD[b.t];if(d.house){if(houseInterior(b,tx,ty))return false;if(ty==b.y+4&&tx==b.x+1+b.rot)return false;return true;}return!!d.solid;}
function rebuildBmap(){const L=surf();RT.bmap=new Int32Array(L.w*L.h);const order=G.blds.map((b,i)=>[b,i]).sort((a,b)=>(BLD[b[0].t].house?1:0)-(BLD[a[0].t].house?1:0));
 for(const[b,i]of order){const d=BLD[b.t];for(let y=0;y<d.h;y++)for(let x=0;x<d.w;x++){const tx=b.x+x,ty=b.y+y;const cur=RT.bmap[L.i(tx,ty)];if(cur&&BLD[G.blds[cur-1].t].house&&!d.house){RT.bmap[L.i(tx,ty)]=i+1;}else if(!cur)RT.bmap[L.i(tx,ty)]=i+1;}}}
function solidAt(tx,ty,who){const L=curL();let mt=null;if(who=='p'&&typeof MOUNT!='undefined'&&G.p.mount){mt=MOUNT.solid(L,tx,ty,L.tile(tx,ty));if(mt===true||mt===false)return mt;}if(!L.in(tx,ty))return true;const i=L.i(tx,ty),t=L.t[i];
 if(t==T.WALL||t==T.VOID)return true;if(t==T.DEEP&&mt!='deep'&&!(G.lk=='s'&&bldOnWater(tx,ty)))return true;if(who=='cre'&&(t==T.WATER||t==T.POND))return true;
 const o=L.o[i];if(o&&OBJ[o].solid)return true;const b=bldAt(tx,ty);if(b){if(who=='cre'&&BLD[b.t].house)return true;if(bldSolidAt(b,tx,ty))return true;}if(G.lk=='s'&&G.blk&&BLK.solid(tx,ty,who))return true;return false;}
/* 다리·데크: 물 위에 놓인 바닥 건물 */
function bldOnWater(tx,ty){const b=bldAt(tx,ty);return!!(b&&BLD[b.t].water);}
function boxFree(x,y,hw,who){for(const[ox,oy]of[[-hw,-3],[hw,-3],[-hw,0],[hw,0]]){if(solidAt(Math.floor((x+ox)/TS),Math.floor((y+oy-.01)/TS),who))return false;}return true;}
function moveEnt(e,dx,dy,hw,who){if(dx&&boxFree(e.x+dx,e.y,hw,who))e.x+=dx;else if(dx)dx=0;if(dy&&boxFree(e.x,e.y+dy,hw,who))e.y+=dy;else if(dy)dy=0;return dx||dy;}
function inHouse(tx,ty){const b=bldAt(tx,ty);if(b&&BLD[b.t].house&&houseInterior(b,tx,ty))return b;if(b&&!BLD[b.t].house){for(const h of G.blds)if(BLD[h.t].house&&houseInterior(h,tx,ty))return h;}
 /* 블록으로 지은 방(벽+문+바닥+지붕으로 닫힌 공간)도 집으로 친다 */
 if(G.lk=='s'&&G.blk)return BLK.roomAt(tx,ty);return null;}
const pTile=()=>[Math.floor(G.p.x/TS),Math.floor((G.p.y-2)/TS)];
const DV=[[0,1],[-1,0],[0,-1],[1,0]];
/* ---------- 인벤토리 ---------- */
const INV={
 count(id){let n=0;for(const s of G.p.inv)if(s&&s.id==id)n+=s.n;return n;},
 countTag(tag){let n=0;for(const s of G.p.inv)if(s&&ITEMS[s.id]&&(ITEMS[s.id].tags||[]).includes(tag))n+=s.n;return n;},
 add(id,n=1,quiet,f){const it=ITEMS[id];if(!it){console.warn('item?',id);return n;}const left=stackPut(G.p.inv,G.p.cap,id,n,f);
  if(!quiet&&n-left>0)floatText(`+${n-left} ${it.name}`,'#fff');if(it.coll&&(n-left>0||!quiet))discover(id);
  if(left>0){dropItem(id,left,f);if(!quiet)UI.toast('인벤토리가 가득 찼습니다. 바닥에 떨어뜨렸습니다.','warn');}
  UI.dirty();return left;},
 /* 넣을 수 있는 개수 (ins를 먼저 뺀다고 가정) */
 room(id,ins){const inv=G.p.inv.slice(0,G.p.cap).map(s=>s&&{id:s.id,n:s.n});const sub=(pred,n)=>{for(let i=inv.length-1;i>=0&&n>0;i--){const s=inv[i];if(s&&pred(s.id)){const k=Math.min(n,s.n);s.n-=k;n-=k;if(!s.n)inv[i]=null;}}};
  for(const k in ins||{}){if(k[0]=='#'){const t=k.slice(1);sub(x=>(ITEMS[x].tags||[]).includes(t),ins[k]);}else sub(x=>x==k,ins[k]);}
  const st=ITEMS[id].stack;let r=0;for(const s of inv)r+=!s?st:s.id==id?st-s.n:0;return r;},
 remove(id,n=1){const inv=G.p.inv;for(let i=inv.length-1;i>=0&&n>0;i--){const s=inv[i];if(s&&s.id==id){const k=Math.min(n,s.n);s.n-=k;n-=k;if(!s.n)inv[i]=null;}}UI.dirty();return n==0;},
 removeTag(tag,n){const list=G.p.inv.map((s,i)=>[s,i]).filter(([s])=>s&&(ITEMS[s.id].tags||[]).includes(tag)).sort((a,b)=>(COLL_BY_ID[a[0].id]?COLL_BY_ID[a[0].id].rar:0)-(COLL_BY_ID[b[0].id]?COLL_BY_ID[b[0].id].rar:0));
  for(const[s,i]of list){if(n<=0)break;const k=Math.min(n,s.n);s.n-=k;n-=k;if(!s.n)G.p.inv[i]=null;}UI.dirty();},
 has(ins){for(const k in ins){if(k[0]=='#'){if(INV.countTag(k.slice(1))<ins[k])return false;}else if(INV.count(k)<ins[k])return false;}return true;},
 take(ins){for(const k in ins){if(k[0]=='#')INV.removeTag(k.slice(1),ins[k]);else INV.remove(k,ins[k]);}},
 sel(){return G.p.inv[G.p.sel];},
};
function dropItem(id,n,f){RT.drops=RT.drops||[];RT.drops.push({id,n,f,x:G.p.x,y:G.p.y,lk:G.lk,t:RT.time});}
/* 묶음에 넣기: 같은 물건끼리 합치고, 상하는 음식은 개수 가중 평균으로 신선도를 합친다 */
function stackPut(arr,lim,id,n,f){const st=ITEMS[id].stack,per=PERISH[id];f=f==null?1:f;
 for(let i=0;i<lim&&n>0;i++){const s=arr[i];if(s&&s.id==id&&s.n<st){const k=Math.min(n,st-s.n);if(per)s.f=((s.f??1)*s.n+f*k)/(s.n+k);s.n+=k;n-=k;}}
 for(let i=0;i<lim&&n>0;i++){if(!arr[i]){const k=Math.min(n,st);arr[i]=per?{id,n:k,f}:{id,n:k};n-=k;}}return n;}
const freshTier=s=>!s||!PERISH[s.id]?0:(s.f??1)>=.5?0:(s.f??1)>=.2?1:2;
const FRESHN=['신선함','조금 상함','상함'];
/* 상하기: 가방과 모든 보관함 */
function tickSpoil(gdt){const lists=[G.p.inv];for(const b of G.blds)if(b.data&&b.data.inv)lists.push(b.data.inv);let ch=false,rotted=0;
 for(const arr of lists)for(let i=0;i<arr.length;i++){const s=arr[i];if(!s||!PERISH[s.id])continue;const t0=freshTier(s);s.f=(s.f??1)-gdt/(PERISH[s.id]*DAY);
  if(s.f<=0){arr[i]={id:'rot',n:s.n};if(arr===G.p.inv)rotted+=s.n;ch=true;}else if(freshTier(s)!=t0)ch=true;}
 if(rotted)UI.toast(`음식 ${rotted}개가 썩어버렸다.`,'warn');if(ch)UI.dirty();}
/* ---------- 제작 ---------- */
function stationNear(st){if(!st)return true;const[px,py]=pTile();if(G.lk!='s')return false;
 return G.blds.some(b=>{const d=BLD[b.t];if(d.station!=st&&!(st=='lab'&&d.station=='advlab'))return false;if(d.power&&!powered(b))return false;const cx=b.x+d.w/2,cy=b.y+d.h/2;return Math.abs(cx-px-.5)<d.w/2+3.5&&Math.abs(cy-py-.5)<d.h/2+3.5;});}
function recUnlocked(r){if(!r.req)return true;if(r.req.tech&&!G.techs[r.req.tech])return false;return true;}
function canCraft(r){return recUnlocked(r)&&stationNear(r.st)&&INV.has(r.ins);}
function craft(r,times=1){let made=0;for(let i=0;i<times;i++){if(!canCraft(r))break;if(INV.room(r.out,r.ins)<r.n){if(!made){sfx('no');UI.toast('가방에 자리가 없습니다. 먼저 공간을 비우세요.','warn');}break;}INV.take(r.ins);INV.add(r.out,r.n,true);made++;}
 if(made){G.flags['crafted_'+r.id]=1;sfx('craft');UI.toast(`${ITEMS[r.out].name} ×${made*r.n} 제작 완료`,'ok');if(ITEMS[r.out].coll)discover(r.out);}return made;}
/* ---------- 연구 ---------- */
function techState(t){if(G.techs[t.id])return'done';const why=[];if(rlvl()<t.lvl)why.push(`연구 Lv.${t.lvl}`);if(t.base&&baseStage()<t.base)why.push(`기지 ${t.base}단계`);
 if(t.needs&&!G.blds.some(b=>b.t==t.needs))why.push(`${BLD[t.needs].n} 필요`);if(t.disc&&!G.dex[t.disc])why.push(`${COLL_BY_ID[t.disc].n} 발견`);if(rpAvail()<t.cost)why.push(`연구점수 ${t.cost}`);return why.length?why:'ok';}
function research(t){if(techState(t)!='ok')return;G.rspent+=t.cost;G.techs[t.id]=G.time;sfx('research');UI.toast(`연구 완료: ${t.n}`,'ok');FXR.screen('levelUp',{text:'RESEARCH!'});UI.dirty();}
function gainRP(n,why){n=Math.round(n*(1+accStats().rp));const before=rlvl();G.rp+=n;floatText(`연구 +${n}`,'#9fd8ff');const after=rlvl();if(after>before){UI.toast(`연구 레벨 ${after} 달성!`,'big');FXR.screen('levelUp',{text:'LEVEL '+after});sfx('level');}}
function analyze(id){const c=COLL_BY_ID[id];if(!c||INV.count(id)<1)return;const labB=G.blds.some(b=>b.t=='advlab'&&powered(b))?2:G.blds.some(b=>b.t=='lab')?1.5:1;
 const shelf=G.blds.filter(b=>b.t=='bookshelf').length?1.1:1;const mult=(c.use=='research'||c.cat=='fossil'||c.cat=='artifact'?2:1)*labB*shelf;INV.remove(id,1);gainRP(Math.round(RARPTS[c.rar]*mult*.8+1),'analyze');sfx('research');}
/* ---------- 도감 ---------- */
const DEX={count(){return Object.keys(G.dex).length;}};
function discover(id,where){const c=COLL_BY_ID[id];if(!c)return;let d=G.dex[id];
 if(!d){const[tx,ty]=pTile();d=G.dex[id]={cnt:0,day:gDay(),season:gSeason(),hour:gHour(),reg:playerReg(),x:tx,y:ty,lk:G.lk,w:pWeather()};gainRP(RARPTS[c.rar],'dex');
  UI.discover(c);sfx(c.rar>=3?'rare':'disc');const opts={palette:rarRamp(c.rar)};FXR.world(c.rar>=3?'manaBurst':'collectBurst',G.p.x,G.p.y-14,opts);if(c.rar>=3)FXR.world('collectBurst',G.p.x,G.p.y-14,opts);
  {const n=DEX.count();if(n%25==0)setTimeout(()=>FXR.screen('achievement',{title:'DEX '+n+'/500',text:'DISCOVERED'},.16),900);}
  checkRegionDex();}
 d.cnt++;UI.dirty();}
function rarRamp(r){const c=RARC[r];return[mixc('#06040c',c,.12),mixc('#06040c',c,.3),mixc('#06040c',c,.5),mixc('#06040c',c,.72),c,mixc(c,'#ffffff',.35),mixc(c,'#ffffff',.65),'#ffffff'];}
function regionDex(ri){return COLLS.filter(c=>c.regs[0]==ri);}
function checkRegionDex(){REG.forEach((r,i)=>{if(G.claimed[i]=='ready'||G.claimed[i]=='done')return;const l=regionDex(i);if(l.length&&l.filter(c=>G.dex[c.id]).length>=Math.ceil(l.length*.7)){G.claimed[i]='ready';UI.toast(`${r.n} 도감 70% 달성! 도감 메뉴에서 지역을 골라 보상을 받으세요.`,"big");FXR.screen('confetti',{});}});}
const REGREW=[{rp:300,items:{gear:6}},{rp:300,items:{c_ancient_seed:2}},{rp:300,items:{gold:6}},{rp:300,items:{lantern:1,crystal:8}},{rp:300,items:{c_ancient_seed:1,herb_tea:5}},{rp:300,items:{c_sea_pearl:3}},{rp:500,items:{c_void_crystal:2}},{rp:500,items:{key_ruin:1}}];
function claimRegion(i){if(G.claimed[i]!='ready')return;G.claimed[i]='done';const r=REGREW[i];gainRP(r.rp);for(const k in r.items)INV.add(k,r.items[k]);UI.toast(`${REG[i].n} 도감 보상 획득!`,'big');}
/* ---------- 건축 ---------- */
function bldFoot(id,x,y){const d=BLD[id],a=[];for(let j=0;j<d.h;j++)for(let i=0;i<d.w;i++)a.push([x+i,y+j]);return a;}
function canPlace(id,x,y,ignore){const d=BLD[id],L=surf();if(G.lk!='s')return'동굴에서는 건설할 수 없습니다';if(id=='basecore'&&G.blds.some(b=>b.t=='basecore'&&b!==ignore&&BASE.mine(b)))return BASE.room()?'거점 핵심은 한 사람당 하나만 지을 수 있습니다':'거점 핵심은 섬에 하나만 지을 수 있습니다';const furn=(d.cat=='가구'||d.cat=='장식'||d.cat=='꾸미기'||d.cat=='길/바닥')&&!d.outdoor;
 for(const[tx,ty]of bldFoot(id,x,y)){if(!L.in(tx,ty))return'범위 밖';const t=L.t[L.i(tx,ty)];if(t==T.WALL||t==T.VOID)return'지을 수 없는 곳입니다';if(WATERY.has(t)&&!d.water)return'물 위에는 지을 수 없습니다';
  if(G.blk){const k=G.blk[tx+','+ty];if(k&&k.w)return'벽 블록이 있습니다';if(k&&k.f&&d.floor&&d.tile)return'바닥 블록이 있습니다';}
  const o=L.o[L.i(tx,ty)];if(o&&!OBJ[o].flat&&OBJ[o].key!='grass')return'장애물이 있습니다';if(o&&(OBJ[o].act))return'장애물이 있습니다';
  const b=bldAt(tx,ty);if(b&&b!==ignore){if(!(BLD[b.t].house&&furn&&houseInterior(b,tx,ty)))return'이미 건물이 있습니다';}
  const[px,py]=pTile();if(d.solid&&!d.house&&tx==px&&ty==py)return'플레이어 위치';}
 if(d.house){for(const[tx,ty]of bldFoot(id,x,y))if(bldAt(tx,ty))return'공간이 부족합니다';}
 return null;}
function placeBld(id,x,y,rot,moved){const why=canPlace(id,x,y,moved);if(why){UI.toast(why,'warn');sfx('no');return false;}const d=BLD[id];
 if(!moved){if(!INV.has(d.cost)){UI.toast('재료가 부족합니다','warn');sfx('no');return false;}INV.take(d.cost);}
 const L=surf();for(const[tx,ty]of bldFoot(id,x,y))L.o[L.i(tx,ty)]=0;
 const b=moved?Object.assign(moved,{x,y,rot}):{id:G.nextB++,t:id,x,y,rot,data:{}};if(!moved){if(d.store)b.data.inv=Array(d.store).fill(null);if(d.fuel)b.data.fuel=0;}
 if(id=='basecore')BASE.init(b);G.blds.push(b);if(d.farm){for(const[tx,ty]of bldFoot(id,x,y))G.farms[tx+','+ty]=G.farms[tx+','+ty]||{c:null,st:0,t:0,prot:id=='greenhouse'};}
 if(d.house)G.flags.house=1;rebuildBmap();sfx('build');FXR.world('collectBurst',(x+d.w/2)*TS,(y+d.h)*TS,{palette:rarRamp(0)});UI.dirty();return true;}
function removeBld(b,refund){const d=BLD[b.t];if(d.house&&G.blds.some(o=>o!==b&&!BLD[o.t].house&&bldFoot(o.t,o.x,o.y).some(([x,y])=>houseInterior(b,x,y)))){UI.toast('집 안의 가구를 먼저 치우세요','warn');return false;}
 if(b.t=='basecore'){if(!BASE.mine(b)){UI.toast((b.owner||'다른 사람')+' 님의 거점 핵심은 치울 수 없다','warn');return false;}BASE.onRemove(b);}
 if(b.data.inv&&b.data.inv.some(Boolean)){UI.toast('보관함을 먼저 비우세요','warn');return false;}
 G.blds.splice(G.blds.indexOf(b),1);if(d.farm)for(const[tx,ty]of bldFoot(b.t,b.x,b.y)){const f=G.farms[tx+','+ty];if(f&&f.c&&f.st>=3)harvestFarm(tx,ty,true);delete G.farms[tx+','+ty];}
 if(refund)for(const k in d.cost)INV.add(k,d.cost[k],true);rebuildBmap();sfx('break');UI.dirty();return true;}
function powered(b){return G.blds.some(g=>g.t=='generator'&&g.data.fuel>0&&Math.hypot(g.x-b.x,g.y-b.y)<=10);}
/* ---------- 농사 ---------- */
function plantFarm(tx,ty,itemId){const f=G.farms[tx+','+ty];if(!f||f.c)return false;const it=ITEMS[itemId];if(!it||!it.crop)return false;
 if(!f.prot&&!CROPS[it.crop].seasons.includes(gSeason())){UI.toast(`${CROPS[it.crop].n}은(는) 이 계절에 자라지 않습니다 (온실 이용)`,'warn');return false;}
 f.c=it.crop;f.st=0;f.t=0;INV.remove(itemId,1);sfx('plant');UI.toast(`${CROPS[it.crop].n}을(를) 심었습니다`);return true;}
function harvestFarm(tx,ty,toInv=true,store){const f=G.farms[tx+','+ty];if(!f||!f.c||f.st<3)return false;const cr=CROPS[f.c];
 const out=[[cr.yield[0],rint(Math.random,cr.yield[1],cr.yield[2])]];if(cr.seed){const n=rint(Math.random,cr.seed[1],cr.seed[2]);if(n)out.push([cr.seed[0],n]);}
 for(const[id,n]of out){if(store)storeAdd(store,id,n);else INV.add(id,n);}f.c=null;f.st=0;f.t=0;if(!store)sfx('pick');return true;}
function storeAdd(inv,id,n,f){return stackPut(inv,inv.length,id,n,f);}
function tickFarms(dt){const s=gSeason(),rain=['rain','storm','thunder'].includes(effWeather(0));
 for(const k in G.farms){const f=G.farms[k];if(!f.c||f.st>=3)continue;const cr=CROPS[f.c];if(!f.prot&&!cr.seasons.includes(s))continue;f.t+=dt*(rain&&!f.prot?1.4:1)*(f.prot?1.15:1);if(f.t>=cr.stages[f.st]){f.t=0;f.st++;}}}
function tickMachines(dt){for(const b of G.blds){const d=BLD[b.t];if(d.fuel&&b.data.fuel>0)b.data.fuel=Math.max(0,b.data.fuel-dt);
 if(b.t=='harvester'&&powered(b)){b.data.cd=(b.data.cd||0)-dt;if(b.data.cd<=0){b.data.cd=4;for(const k in G.farms){const[x,y]=k.split(',').map(Number);if(Math.abs(x-b.x-1)<=5&&Math.abs(y-b.y-1)<=5){const f=G.farms[k];if(f.c&&f.st>=3)harvestFarm(x,y,false,b.data.inv);}}}}}}
/* ---------- 생존 ---------- */
function envTemp(){const L=curL();if(L.depth)return 12+L.depth*5;const[tx,ty]=pTile();if(inHouse(tx,ty))return 22;
 const reg=playerReg();let t=REG[reg].t+[0,6,-3,-12][gSeason()];const nf=1-dayLight();t-=nf*(reg==2?18:7);
 t+={rain:-3,storm:-6,snow:-4,blizzard:-12,fog:-2,cloudy:-1,thunder:-4}[pWeather()]||0;
 for(const b of G.blds){const d=BLD[b.t];if(!d.warm)continue;const dd=Math.hypot(b.x+.5-tx-.5,b.y+.5-ty-.5);if(dd<5)t+=d.warm*(1-dd/5);}
 const it=ITEMS[(INV.sel()||{}).id];if(it&&it.tool&&it.tool.kind=='torch')t+=3;const tt=L.tile(tx,ty);if((tt==T.WATER||tt==T.POND)&&!(G.lk=='s'&&bldOnWater(tx,ty)))t-=6;return t;}
const bodyC=()=>(36.5+(G.p.tmp-50)*.06).toFixed(1);
function survival(dt,sleeping){const p=G.p,run=p.anim=='run',k=sleeping?.3:1,hot=p.tmp>70?1.8:1,A=accStats();
 p.hun=clamp(p.hun-dt*.16*k*(run?1.5:1)*(1-A.hun),0,100);p.thi=clamp(p.thi-dt*.26*k*hot*(run?1.4:1)*(1-A.thi),0,100);
 if(!sleeping)p.fat=clamp(p.fat+dt*(run?.07:.035)*(1-A.fat),0,100);
 let target=clamp(50+(envTemp()-20)*1.7,0,100);target+=(50-target)*A.warm;p.tmp+=(target-p.tmp)*Math.min(1,dt*(target<p.tmp?.015:.05));
 if(G.god){p.hun=Math.max(p.hun,90);p.thi=Math.max(p.thi,90);p.fat=Math.min(p.fat,20);p.tmp=clamp(p.tmp,40,60);p.sick=0;p.hp=100;return;} /* 운영자 무적 */
 let dh=0;if(p.hun>35&&p.thi>30&&p.tmp>25&&p.tmp<75)dh+=.5*(sleeping?2:1);if(p.hun<=0)dh-=.6;if(p.thi<=0)dh-=.9;if(p.tmp<18)dh-=p.tmp<6?1.3:.5;if(p.tmp>84)dh-=.5;if(p.sick>0){p.sick-=dt;dh-=.25;}dh+=A.hpReg;
 p.hp=clamp(p.hp+dh*dt,0,100);if(p.hp<=0)die();}
function speedMul(){const p=G.p;let m=(1+accStats().spd)*(+p.spdMul>0?+p.spdMul:1);if(p.thi<20)m*=.8;if(p.fat>75)m*=.82;if(p.hun<10)m*=.9;const L=curL(),[tx,ty]=pTile(),t=L.tile(tx,ty);if(typeof MOUNT!='undefined'&&G.p.mount&&MOUNT.on)return m*MOUNT.mul(t);if((t==T.WATER||t==T.POND)&&!(G.lk=='s'&&bldOnWater(tx,ty)))m*=.55;if(t==T.SNOW||t==T.SWAMP)m*=.88;if(t==T.PATH||(bldAt(tx,ty)&&BLD[bldAt(tx,ty).t].tile))m*=1.15;return m;}
function die(){if(G.p.dead)return;if(G.god){G.p.hp=100;return;}G.p.dead=true;sfx('hurt');
 if(G.hard&&!NET.room){UI.toast('쓰러졌습니다...','big');setTimeout(()=>{deleteSave().then(()=>{UI.story([`${gDay()}일째, 당신의 생존 기록은 여기서 끝났습니다.`,`도감 ${Object.keys(G.dex).length}종 · 연구 레벨 ${rlvl()}`,'하드코어 모드에서는 죽으면 다시 시작해야 합니다.'],'처음으로');$('#story button').onclick=()=>location.href=location.pathname;});},1200);return;}
 const lost=dropGrave();UI.toast(lost?`쓰러졌습니다... 가진 물건 ${lost}개를 모두 쓰러진 자리에 떨궜습니다. 5분 안에 되찾지 못하면 사라집니다! (지도의 ✚)`:'쓰러졌습니다... 정신을 차려보니 거점으로 돌아와 있습니다.','big');
 setTimeout(()=>{const p=G.p,sp=p.spawn||{lk:'s',...surf().meta.start};G.lk=sp.lk;p.x=sp.x*TS+8;p.y=sp.y*TS+14;Object.assign(p,{hp:50,hun:Math.max(p.hun,40),thi:Math.max(p.thi,40),tmp:50,fat:20,dead:false,sick:0});RT.cre=[];RT.bugs=[];RT.fish=null;RT.fade=1;AMB.reset();FXR.world('resurrection',p.x,p.y+2);},900);}
function hurt(n,from){const p=G.p;if(p.dead||p.inv_t>0||G.god)return;const hp0=p.hp;p.hp=clamp(p.hp-n,0,100);if(hp0>=30&&p.hp<30&&p.hp>0)FXR.world('heartLost',p.x,p.y-30);p.hurtT=.35;p.inv_t=.5;if(p.sleeping)wake('공격을 받아 깨어났다!');
 if(from){const a=Math.atan2(p.y-from.y,p.x-from.x);moveEnt(p,Math.cos(a)*6,Math.sin(a)*6,4,'p');}RT.shakeScreen=.25;if(!FXR.world('damageNumber',p.x+4,p.y-22,{text:'-'+Math.round(n)}))floatText('-'+n,'#ff5a5a');sfx('hurt');if(p.hp<=0)die();}
function eat(id){const it=ITEMS[id];if(!it||!it.food)return false;const p=G.p;let st=null;for(let i=p.inv.length-1;i>=0;i--)if(p.inv[i]&&p.inv[i].id==id){st=p.inv[i];break;}
 const tr=freshTier(st),f=Object.assign({},it.food);if(tr==1){if(f.hun)f.hun=Math.round(f.hun*2/3);if(f.hp>0)f.hp=Math.round(f.hp/3);}else if(tr==2){if(f.hun)f.hun=Math.round(f.hun/2);if(f.hp>0)f.hp=0;}
 if(f.hun)p.hun=clamp(p.hun+f.hun,0,100);if(f.thi)p.thi=clamp(p.thi+f.thi,0,100);if(f.hp)p.hp=clamp(p.hp+f.hp,0,100);if(f.fat)p.fat=clamp(p.fat+f.fat,0,100);if(f.tmp)p.tmp=clamp(p.tmp+f.tmp,0,100);
 INV.remove(id,1);G.tutAte=1;if(it.ret)INV.add(it.ret,1,true);if((it.sick||tr==2)&&Math.random()<(it.sick||.3)){p.sick=12;UI.toast('배탈이 났다! (끓인 물을 마시자)','warn');}sfx('eat');return true;}
/* ---------- 수면 ---------- */
function sleep(bed){const p=G.p;if(p.fat<15){UI.toast('아직 졸리지 않습니다.');return;}p.sleeping=bed?'bed':'ground';p.anim='sleep';if(bed){p.spawn={lk:'s',x:bed.x,y:bed.y+2};UI.toast('침대에서 잠들었다. (부활 지점 설정)');}else UI.toast('땅바닥에서 잠들었다. 체온에 주의!');RT.fish=null;FXR.full('iris');FXR.world('sleep',p.x,p.y,{},{follow:()=>G.p.sleeping?{x:G.p.x+6,y:G.p.y-14}:null});}
function wake(msg){const p=G.p;if(!p.sleeping)return;p.sleeping=null;p.anim='idle';if(msg)UI.toast(msg);}
function floatText(s,col){RT.floats.push({s,col,x:G.p.x,y:G.p.y-30-RT.floats.length%3*8,t:0});}
