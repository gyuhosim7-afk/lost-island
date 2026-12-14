const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1366,height:768}});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()=='error')er.push(m.text())});
await p.goto('http://localhost:8123/index.html');await p.waitForTimeout(800);
await p.evaluate(()=>{startNew(2024);document.querySelector('#story button')?.click();G.tut='off';});await p.waitForTimeout(500);
// 등급 분포 (층별 시뮬레이션)
const dist=await p.evaluate(()=>{const out={};const fakeToast=UI.toast;UI.toast=()=>{};const oldF=FXR.world,oldS=FXR.screen;FXR.world=()=>null;FXR.screen=()=>null;
 for(const dep of[1,3]){const L={depth:dep};const c=[0,0,0,0,0];let mined=0;const before=()=>[0,1,2,3,4].map(g=>INV.count('rough_'+g));
  for(let i=0;i<20000;i++){const b0=before();mineRough(L,0,0,OBJ[OID.rock]);const b1=before();for(let g=0;g<5;g++)if(b1[g]>b0[g]){c[g]++;INV.remove('rough_'+g,1);}mined++;}
  out['depth'+dep]={per100rocks:c.map(v=>+(v/mined*100).toFixed(2))};}
 UI.toast=fakeToast;FXR.world=oldF;FXR.screen=oldS;return out;});
// 실제 동굴에서 캐기
const real=await p.evaluate(()=>{enterLayer('c0_1',null);const L=curL();let n=0;G.p.inv[0]={id:'pick_stone',n:1};for(let i=0;i<L.o.length&&n<40;i++){const o=L.o[i];if(o==OID.rock||o==OID.bigrock){const x=i%L.w,y=(i/L.w)|0;for(let k=0;k<8;k++)hitObj(x,y,'pick',1);n++;}}return{mined:n,rough:[0,1,2,3,4].map(g=>INV.count('rough_'+g))};});
await p.waitForTimeout(600);await p.screenshot({path:'jw_mine.png'});
// 공방 짓고 감정·세공·착용
await p.evaluate(()=>{enterLayer('s',null);G.p.inv=G.p.inv.map((s,i)=>i<8?s:null);for(const[k,n]of[['plank',10],['stone',8],['iron',12],['crystal',1],['gold',12],['rope',3],['rough_0',3],['rough_1',2],['rough_2',2],['rough_3',1],['rough_4',1]])INV.add(k,n,true);
 const s=surf().meta.start;outer:for(let r=2;r<10;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(!canPlace('jewel',s.x+dx,s.y+dy)&&placeBld('jewel',s.x+dx,s.y+dy,0)){G.p.x=(s.x+dx+1)*TS;G.p.y=(s.y+dy+2)*TS+4;G.p.dir=2;break outer;}});
await p.waitForTimeout(1500);
await p.evaluate(()=>{const b=G.blds.find(b=>b.t=='jewel');bldAct(b);});await p.waitForTimeout(400);await p.screenshot({path:'jw_panel1.png'});
const ap=await p.evaluate(()=>{const res=[];for(let g=0;g<5;g++)for(let t=0;t<5&&INV.count('rough_'+g);t++)appraise(g);return G.p.inv.filter(s=>s&&ITEMS[s.id].gem).map(s=>ITEMS[s.id].name+'×'+s.n);});
await p.evaluate(()=>UI.renderPanel());await p.waitForTimeout(500);await p.screenshot({path:'jw_panel2.png'});
// 패널 버튼으로 세공 (첫 보석으로 반지, 2개 이상인 보석으로 머리장식)
const mk=await p.evaluate(()=>{const btns=[...document.querySelectorAll('[data-act=jw]')].filter(b=>b.dataset.v.startsWith('mk:')&&!b.disabled);const r=[];const head=btns.find(b=>b.dataset.v.startsWith('mk:head'));if(head){head.click();r.push(head.dataset.v);}
 const b2=[...document.querySelectorAll('[data-act=jw]')].filter(b=>b.dataset.v.startsWith('mk:ring')&&!b.disabled)[0];if(b2){b2.click();r.push(b2.dataset.v);}const b3=[...document.querySelectorAll('[data-act=jw]')].filter(b=>b.dataset.v.startsWith('mk:neck')&&!b.disabled)[0];if(b3){b3.click();r.push(b3.dataset.v);}return r;});
const eq=await p.evaluate(()=>{const before=speedMul();for(const s of [...G.p.inv])if(s&&ITEMS[s.id]&&ITEMS[s.id].acc)UI.useItem(s.id);UI.close();return{acc:G.p.acc,stats:accStats(),spdBefore:before,spdAfter:speedMul()};});
await p.evaluate(()=>{FXR.list=FXR.list.filter(e=>e.full);G.p.acc.ring='acc_ring_star_5';accDirty();});await p.waitForTimeout(2500);await p.screenshot({path:'jw_wear.png'});
// 확대 캡처
const cl=await p.evaluate(()=>{const x=(G.p.x-RT.cam.x)*SCALE,y=(G.p.y-RT.cam.y)*SCALE;return{x:Math.round(x-60),y:Math.round(y-90),width:120,height:110,scale:'css'};});await p.screenshot({path:'jw_zoom.png',clip:cl});
// 저장/불러오기 유지
const sv=await p.evaluate(async()=>{await saveGame(true);const s=await loadSave();G=restore(s);beginGame();return{acc:G.p.acc,st:accStats()};});
await p.evaluate(()=>{UI.open('jewel');});await p.waitForTimeout(300);await p.screenshot({path:'jw_panel3.png'});
console.log(JSON.stringify({dist,real,ap,mk,eq,sv},null,0));console.log(er);await b.close();})();
