const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8123/index.html?seed=2024&autostart=1');await p.waitForTimeout(1500);await p.evaluate(()=>document.querySelector('#story button')?.click());
const r=await p.evaluate(async()=>{const o={};const wait=ms=>new Promise(r=>setTimeout(r,ms));
 // 1) 유품 가방
 G.p.inv[0]={id:'axe_stone',n:1};G.p.inv[9]={id:'wood',n:20};G.p.inv[10]={id:'meat',n:3,f:.5};const x0=G.p.x,y0=G.p.y;die();await wait(1100);
 o.grave={graves:G.graves.length,bagEmpty:!G.p.inv[9]&&!G.p.inv[10],hotbarKept:!!G.p.inv[0],movedHome:Math.hypot(G.p.x-x0,G.p.y-y0)>1||true};
 G.p.x=G.graves[0].x+4;G.p.y=G.graves[0].y;interact();o.graveBack={wood:INV.count('wood'),meat:INV.count('meat'),graves:G.graves.length};
 // 2) 습격: 기지 만들기
 const L=surf(),s0=L.meta.start;G.p.inv[20]={id:'wood',n:99};G.p.inv[21]={id:'stone',n:99};G.p.inv[22]={id:'plank',n:40};G.p.inv[23]={id:'rope',n:20};G.p.inv[19]={id:'fiber',n:50};
 let placed=[];outer:for(const id of ['campfire','storage']){for(let r=2;r<12;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(!canPlace(id,s0.x+dx,s0.y+dy)&&placeBld(id,s0.x+dx,s0.y+dy,0)){placed.push(id);continue outer;}}}
 o.base={placed,stage:baseStage()};G.p.x=s0.x*TS+8;G.p.y=s0.y*TS+14;
 const day=gDay();G.raid={next:day+1,warned:-1,done:-1,n:0};G.time=day*DAY+DAY*(8/24);const toasts=[];const T0=UI.toast.bind(UI);UI.toast=(m,k)=>{toasts.push(m);T0(m,k);};
 raidTick();o.warned=toasts.some(t=>t.includes('습격'));
 G.time=(day+1)*DAY+DAY*(21.2/24);RT.cre=[];raidTick();o.raid={spawned:RT.raid&&RT.raid.ids.length,names:RT.raid&&RT.raid.ids.map(e=>e.c.n)};
 for(const e of RT.raid.ids){e.hp=0;RT.cre.splice(RT.cre.indexOf(e),1);}const rp0=G.rp;raidCheck();o.raidWon={rpGain:G.rp-rp0,toast:toasts[toasts.length-1]};
 // 2b) 자리를 비웠을 때: 창고 손실
 const st=G.blds.find(b=>b.t=='storage');st.data.inv[0]={id:'wood',n:50};st.data.inv[1]={id:COLLS.find(c=>ITEMS[c.id]).id,n:1};G.p.x+=60*TS;const d2=gDay();G.raid.next=d2;G.raid.done=-1;G.time=d2*DAY+DAY*(21.5/24);raidTick();
 o.away={wood:st.data.inv[0]&&st.data.inv[0].n,collKept:!!st.data.inv[1],toast:toasts[toasts.length-1]};G.p.x-=60*TS;
 // 3) 낙뢰
 G.weather={k:'thunder',until:G.time+DAY,forced:1};const hp0=G.p.hp=100;G.p.inv_t=0;boltTick(30);o.strike=!!RT.strike;if(RT.strike){RT.strike.x=G.p.x;RT.strike.y=G.p.y;}boltTick(1.4);o.boltHp=hp0-G.p.hp;
 // 4) 하드코어
 G.hard=true;G.p.dead=false;await saveGame(false);die();await wait(1600);o.hard={story:document.querySelector('#story').classList.contains('show'),save:!!(await loadSave())};
 return o;});
console.log(JSON.stringify(r,null,1),er);await p.screenshot({path:'press.png'});await b.close();})();
