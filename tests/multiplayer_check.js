const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const er=[];const U='http://localhost:8123/index.html?server=http://localhost:8787';
// 실행: cd server && npx wrangler dev (8787) + 프로젝트 폴더에서 python3 -m http.server 8123 → node tests/multiplayer_check.js
const mkp=async(tag)=>{const c=await b.newContext({viewport:{width:1280,height:720}});const p=await c.newPage();p.on('pageerror',e=>er.push(tag+': '+e.message));p.on('console',m=>{if(m.type()=='error')er.push(tag+' console: '+m.text())});await p.goto(U);await p.waitForTimeout(1200);return p;};
const A=await mkp('A'),Bp=await mkp('B');const sfx=Math.floor(Math.random()*1e4);
for(const [p,n] of [[A,'철수'+sfx],[Bp,'영희'+sfx]]){await p.fill('#o-name',n);await p.fill('#o-pass','1234');await p.click('#o-reg');await p.waitForSelector('#o-new',{timeout:8000});}

await A.click('#o-new');await A.waitForFunction(()=>NET.room&&NET.ws&&G,null,{timeout:20000});await A.evaluate(()=>document.querySelector('#story button')?.click());
const code=await A.evaluate(()=>NET.room.code);
await Bp.fill('#o-code',code);await Bp.click('#o-join');await Bp.waitForFunction(()=>NET.room&&NET.ws&&G,null,{timeout:20000});await Bp.evaluate(()=>document.querySelector('#story button')?.click());await Bp.waitForTimeout(800);
const r={code};r.sameSeed=(await A.evaluate(()=>G.seed))==(await Bp.evaluate(()=>G.seed));
// A가 B 옆으로 이동 → B 화면에 A가 보임
await A.evaluate(()=>{G.p.x+=20;});await A.waitForTimeout(600);r.Bsees=await Bp.evaluate(()=>Object.values(NET.peers).map(p=>({n:p.name,x:Math.round(p.x),lk:p.lk})));r.Ax=await A.evaluate(()=>Math.round(G.p.x));
// A가 나무 하나 제거 → B에서도 사라짐
const k=await A.evaluate(()=>{const L=surf();for(let i=0;i<L.o.length;i++)if(L.o[i]==OID.tree){L.o[i]=OID.stump;return i;}});await A.waitForTimeout(1200);
r.objSync=await Bp.evaluate(k=>surf().o[k]==OID.stump,k);
// A가 모닥불 설치 → B에 보임
await A.evaluate(()=>{G.p.inv[5]={id:'wood',n:20};G.p.inv[6]={id:'stone',n:20};G.p.inv[7]={id:'fiber',n:20};const s=surf().meta.start;outer:for(let r=2;r<10;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(!canPlace('campfire',s.x+dx,s.y+dy)&&placeBld('campfire',s.x+dx,s.y+dy,0))break outer;});
await A.waitForTimeout(1200);r.bldSync=await Bp.evaluate(()=>G.blds.map(b=>b.t));
// 채팅
await Bp.keyboard.press('Enter');await Bp.keyboard.type('안녕 철수!');await Bp.keyboard.press('Enter');await A.waitForTimeout(700);r.chat=await A.evaluate(()=>NET.chat.map(c=>c.name+': '+c.s));
// 시간: 리더(A) 시간이 B에 반영
await A.evaluate(()=>{G.time+=500;NET.clockT=0;});await A.waitForTimeout(800);r.time=[await A.evaluate(()=>Math.round(G.time)),await Bp.evaluate(()=>Math.round(G.time))];

// 클라우드 저장 (방 슬롯) → 다시 들어오면 내 가방 유지
await Bp.evaluate(()=>{G.p.inv[3]={id:'meat',n:7};});await Bp.evaluate(()=>cloudSave('room:'+NET.room.code,true));
await Bp.reload();await Bp.waitForTimeout(1200);await Bp.fill('#o-code',code);await Bp.click('#o-join');await Bp.waitForFunction(()=>NET.room&&NET.ws&&G,null,{timeout:20000});await Bp.waitForTimeout(800);
r.rejoin={meat:await Bp.evaluate(()=>INV.count('meat')),campfire:await Bp.evaluate(()=>G.blds.some(b=>b.t=='campfire')),same:(await Bp.evaluate(k=>surf().o[k],k))==(await A.evaluate(k=>surf().o[k],k))};
// 혼자 하기 클라우드 저장
const C=await mkp('C');await C.fill('#o-name','민수'+sfx);await C.fill('#o-pass','1234');await C.click('#o-reg');await C.waitForSelector('#o-cloud');await C.evaluate(()=>startNew(4242));await C.evaluate(()=>{document.querySelector('#story button')?.click();G.p.inv[4]={id:'bread',n:9};});await C.evaluate(()=>cloudSave('solo',true));
await C.reload();await C.waitForTimeout(1200);await C.click('#o-cloud');await C.waitForFunction(()=>G,null,{timeout:15000});r.solo={seed:await C.evaluate(()=>G.seed),bread:await C.evaluate(()=>INV.count('bread'))};
console.log(JSON.stringify(r,null,1),er);await b.close();})();
