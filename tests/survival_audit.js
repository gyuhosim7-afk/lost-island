const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8123/index.html?seed=2024&autostart=1');await p.waitForTimeout(1500);await p.evaluate(()=>{const b=document.querySelector('#story button');b&&b.click();});
const r=await p.evaluate(async()=>{const out={};
 // 1) 레시피 도달성: 시작 자원 + 채집 가능한 자원에서 출발해 모든 레시피 결과물을 만들 수 있는가
 const raw=new Set();for(const k in OBJ){for(const d of (OBJ[k]&&OBJ[k].drops)||[])raw.add(d[0]);}for(const c of COLLS)raw.add(c.id);['berry','bottle','water_clean','fiber','water_raw','meat','hide','bone','feather','egg'].forEach(x=>raw.add(x));
 for(const k in CROPS){const c=CROPS[k];if(c.yield)raw.add(c.yield[0]);if(c.seed)raw.add(c.seed[0]);}raw.add('sand');
 const have=new Set(raw);let changed=true;while(changed){changed=false;for(const rc of RECIPES){if(have.has(rc.out))continue;const ok=Object.keys(rc.ins).every(k=>k[0]=='#'||have.has(k));if(ok){have.add(rc.out);changed=true;}}}
 out.unreachable=RECIPES.filter(rc=>!have.has(rc.out)).map(rc=>rc.id+'<-'+Object.keys(rc.ins).filter(k=>k[0]!='#'&&!have.has(k)).join(','));
 out.selfRecipe=RECIPES.filter(rc=>rc.ins[rc.out]).map(rc=>rc.id);
 // 2) 가득 찬 가방에서 제작: 아무것도 바뀌지 않아야 함
 const rope=RECIPES.find(r=>r.id=='rope'||r.out=='rope')||RECIPES.find(r=>!r.st&&!r.req);
 G.p.inv=G.p.inv.map(()=>null);for(let i=0;i<G.p.cap;i++)G.p.inv[i]={id:'stone',n:99};for(const k in rope.ins)G.p.inv[0]={id:k,n:rope.ins[k]+1};
 const before=JSON.stringify(G.p.inv);const made=craft(rope);out.fullBag={recipe:rope.id,made,unchanged:JSON.stringify(G.p.inv)==before};
 // 입력이 빠지면서 자리가 생기는 경우는 제작돼야 함
 G.p.inv[0]={id:Object.keys(rope.ins)[0],n:rope.ins[Object.keys(rope.ins)[0]]};out.freedSlot={made:craft(rope),has:INV.count(rope.out)};
 // 3) 욕구 시뮬레이션 (분 단위, 하루=DAY초)
 const sim=(run)=>{const s=G.p;Object.assign(s,{hun:100,thi:100,tmp:50,fat:0,hp:100,anim:run?'run':'idle',sleeping:null});const t={};let sec=0;
  while(sec<4000&&(t.hunE==null||t.thiE==null)){survival(1,false);sec++;s.fat=0;s.anim=run?'run':'idle';if(t.hunW==null&&s.hun<=25)t.hunW=sec;if(t.hunE==null&&s.hun<=0)t.hunE=sec;if(t.thiW==null&&s.thi<=25)t.thiW=sec;if(t.thiE==null&&s.thi<=0)t.thiE=sec;s.hp=100;}
  for(const k in t)t[k]=(t[k]/60).toFixed(1)+'분/'+(t[k]/DAY).toFixed(2)+'일';return t;};
 out.dayMin=DAY/60;out.idle=sim(false);out.sprint=sim(true);
 // 4) 부패: 단계 전환 시점
 G.p.inv=G.p.inv.map(()=>null);G.p.inv[0]={id:'meat',n:4,f:1};const tl={};let d=0;while(G.p.inv[0]&&G.p.inv[0].id=='meat'&&d<10*DAY){tickSpoil(10);d+=10;const t=freshTier(G.p.inv[0]);if(G.p.inv[0].id=='meat'&&tl[t]==null)tl[t]=d;}
 out.spoilMeat={staleAt:(tl[1]/DAY).toFixed(2),spoiledAt:(tl[2]/DAY).toFixed(2),rotAt:(d/DAY).toFixed(2),now:G.p.inv[0]&&G.p.inv[0].id};
 // 병합: 가중 평균
 G.p.inv=G.p.inv.map(()=>null);G.p.inv[0]={id:'berry',n:3,f:.2};INV.add('berry',1,true,1);out.merge=G.p.inv[0].f.toFixed(3);
 // 상한 음식은 효과가 줄어든다
 G.p.hun=0;G.p.inv[1]={id:'cooked_meat',n:1,f:.1};Math.random=()=>.99;eat('cooked_meat');out.spoiledEat=G.p.hun;
 // 5) 저장/불러오기: 보관함 내용 + 신선도
 const L=surf();const s0=L.meta.start;G.p.inv[0]={id:'wood',n:99};G.p.inv[1]={id:'stone',n:99};G.p.inv[2]={id:'fiber',n:99};G.p.inv[3]={id:'rope',n:20};G.p.inv[4]={id:'plank',n:40};outer:for(let r=2;r<14;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(!canPlace('storage',s0.x+dx,s0.y+dy)&&placeBld('storage',s0.x+dx,s0.y+dy,0))break outer;}const st=G.blds.find(b=>b.t=='storage');
 if(st){st.data.inv[0]={id:'bread',n:5,f:.7};}out.storage=!!st;await saveGame(true);return out;});
await p.reload();await p.waitForTimeout(1500);
const r2=await p.evaluate(async()=>{const c=document.querySelector('#btn-cont');if(c)c.click();await new Promise(r=>setTimeout(r,1200));const st=G.blds.find(b=>b.t=='storage');return st&&st.data.inv[0];});
r.afterReload=r2;console.log(JSON.stringify(r,null,1),er);await b.close();})();
