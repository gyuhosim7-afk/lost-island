/* 관리자 콘솔 e2e
   준비: cd server && npx wrangler dev (8787, server/.dev.vars에 MASTER_SETUP_KEY) + 프로젝트 폴더에서 python3 -m http.server 8123
   실행: node tests/admin_e2e.js   (이미 관리자가 있으면 ADMIN_PASS 환경 변수의 비밀번호로 로그인)
   주의: 마지막에 관리자 로그인 실패 제한(5회/10분)을 시험하므로 10분 동안 같은 IP의 관리자 로그인이 막힌다. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const S=process.env.ADMIN_SERVER||'http://localhost:8787',W=process.env.GAME_URL||'http://localhost:8123';
const KEY=(fs.readFileSync(path.join(__dirname,'../server/.dev.vars'),'utf8').match(/MASTER_SETUP_KEY=(.*)/)||[])[1];
const PASS=process.env.ADMIN_PASS||'test-master-pass-123';
const sfx=Math.floor(Math.random()*1e5),NA='관리A'+sfx,NB='관리B'+sfx;
const res=[],errs=[];const ok=(name,cond,info)=>{res.push([cond?'PASS':'FAIL',name,info===undefined?'':JSON.stringify(info)]);};
const api=async(p,o={},tok)=>{const h={'Content-Type':'application/json'};if(tok)h.Authorization='Bearer '+tok;const r=await fetch(S+p,{...o,headers:h});let d=null;try{d=await r.json();}catch{}return{status:r.status,d};};
(async()=>{const b=await chromium.launch();
try{
 /* 게임 계정 2개 */
 const A=await api('/api/register',{method:'POST',body:JSON.stringify({name:NA,pass:'1234'})});
 const B=await api('/api/register',{method:'POST',body:JSON.stringify({name:NB,pass:'1234'})});
 ok('register 2 accounts',A.status==200&&B.status==200,[A.status,B.status]);
 const game=async(tag,name,token)=>{const c=await b.newContext({viewport:{width:1280,height:720}});const p=await c.newPage();p.on('pageerror',e=>errs.push(tag+': '+e.message));
  await p.goto(W+'/index.html?server='+S);await p.evaluate(([n,t])=>{localStorage.setItem('li_token',t);localStorage.setItem('li_name',n);},[name,token]);await p.reload();await p.waitForTimeout(1200);return p;};
 /* B: 혼자 저장 하나 만들고 나간다 (오프라인 편집 대상) */
 const pb=await game('B',NB,B.d.token);
 const bsaved=await pb.evaluate(async()=>{startNew(777);document.querySelector('#story button')?.click();G.p.inv.fill(null);G.p.inv[0]={id:'wood',n:3};return await cloudSave('solo',true);});
 ok('B cloud save',bsaved===true);await pb.context().close();
 /* A: 방에 접속 (실시간 대상) */
 const pa=await game('A',NA,A.d.token);
 await pa.evaluate(()=>startAccountRoom('new'));await pa.waitForFunction(()=>NET.ws&&NET.room&&G,null,{timeout:20000});
 await pa.evaluate(()=>{document.querySelector('#story button')?.click();G.p.inv.fill(null);});
 const code=await pa.evaluate(()=>NET.room.code);
 await pa.evaluate(async()=>{await cloudSave('room:'+NET.room.code,true);await cloudSave('solo',true);});

 /* 관리자 페이지: 등록 → 로그인 */
 const ac=await b.newContext({viewport:{width:1400,height:900}});const ad=await ac.newPage();ad.on('pageerror',e=>errs.push('admin: '+e.message));
 const answers=[];ad.on('dialog',d=>{const a=answers.shift();res.push(['INFO','dialog',JSON.stringify(d.message().slice(0,80))]);if(a===false)d.dismiss();else d.accept(a==null?undefined:String(a));});
 await ad.goto(W+'/admin/?server='+S);
 await ad.click('#setupMode');await ad.fill('#setupKey',KEY||'');await ad.fill('#adminPass',PASS);await ad.click('#authSubmit');await ad.waitForTimeout(800);
 ok('admin setup',/만들었다|이미 완료/.test(await ad.textContent('#authError')),await ad.textContent('#authError'));
 if(!(await ad.isVisible('#setupKeyWrap.hidden'))&&await ad.isVisible('#setupKeyWrap'))await ad.click('#setupMode');
 await ad.fill('#adminPass',PASS);await ad.click('#authSubmit');await ad.waitForSelector('#dashboard:not(.hidden)',{timeout:8000});
 const tok=await ad.evaluate(()=>token);ok('admin login',!!tok);
 const noauth=await api('/api/admin/player?name='+encodeURIComponent(NA));ok('admin api needs token',noauth.status==401);

 /* 방 목록 */
 await ad.click('#roomsRefresh');await ad.waitForTimeout(600);
 ok('rooms list shows A',(await ad.textContent('#rooms')).includes(code)&&(await ad.textContent('#rooms')).includes(NA),code);

 /* B 상세 (오프라인) */
 await ad.evaluate(n=>openPlayer(n),NB);await ad.waitForSelector('#pBody:not(.hidden)');
 ok('B detail summary',(await ad.textContent('#pSummary')).includes('일차')&&(await ad.textContent('#pInv')).includes('나무'),await ad.textContent('#pMode'));
 await ad.waitForFunction(()=>ITEMS.length>100);
 await ad.fill('#itemSearch','돌');await ad.click('#itemList button[data-id="stone"]');await ad.fill('#itemN','150');await ad.click('#giveBtn');await ad.waitForTimeout(900);
 const sumB=async()=>(await api('/api/admin/player?name='+encodeURIComponent(NB),{},tok)).d.slots.find(s=>s.slot=='solo').summary;
 let s=await sumB();const cnt=(s,id)=>s.inv.filter(x=>x.id==id).reduce((a,x)=>a+x.n,0);
 ok('offline give stone 150 (2 stacks)',cnt(s,'stone')==150&&s.inv.filter(x=>x.id=='stone').length==2,await ad.textContent('#opMsg'));
 await ad.fill('#itemId','stone');await ad.fill('#itemN','40');await ad.click('#takeBtn');await ad.waitForTimeout(900);
 s=await sumB();ok('offline take stone 40',cnt(s,'stone')==110,cnt(s,'stone'));
 answers.push(true);await ad.click('#pInv button[data-take="0"]');await ad.waitForTimeout(900);
 s=await sumB();ok('offline take slot 0 (wood)',cnt(s,'wood')==0);
 const bad=await api('/api/admin/save/op',{method:'POST',body:JSON.stringify({name:NB,slot:'solo',op:{op:'give',id:'nope_item',n:1}})},tok);ok('unknown item rejected',bad.status==400,bad.d);
 const bad2=await api('/api/admin/save/op',{method:'POST',body:JSON.stringify({name:NB,slot:'solo',op:{op:'eval',x:1}})},tok);ok('unknown op rejected',bad2.status==400,bad2.d);
 await ad.evaluate(()=>showTab('stats'));await ad.fill('#setForm input[name=hp]','37');await ad.fill('#setForm input[name=level]','3');await ad.click('#setForm button');await ad.waitForTimeout(900);
 s=await sumB();ok('offline set hp/level',s.hp==37&&s.level==3&&s.rp==40,[s.hp,s.level,s.rp]);
 await ad.evaluate(()=>showTab('bag'));await ad.click('#healBtn');await ad.waitForTimeout(900);s=await sumB();ok('offline heal',s.hp==100&&s.fat==0);
 answers.push(true);await ad.click('#spawnBtn');await ad.waitForTimeout(900);ok('offline spawn',/옮겼다/.test(await ad.textContent('#opMsg')),await ad.textContent('#opMsg'));
 answers.push(true);await ad.click('#clearBtn');await ad.waitForTimeout(900);s=await sumB();ok('offline clear',s.inv.length==0);
 /* 백업 되돌리기: 비우기 전 백업 */
 const det=(await api('/api/admin/player?name='+encodeURIComponent(NB),{},tok)).d;const bks=det.backups.filter(x=>x.slot=='solo');
 ok('backups kept (<=10)',bks.length>=5&&bks.length<=10,bks.map(x=>x.why));
 const pre=bks.find(x=>x.why=='edit:clear');answers.push(true);await ad.click(`#pBackups button[data-restore="${pre.id}"]`);await ad.waitForTimeout(1000);
 s=await sumB();ok('restore backup',cnt(s,'stone')==110,cnt(s,'stone'));
 /* 직접 편집 */
 await ad.evaluate(()=>showTab('raw'));await ad.click('#rawBox summary');await ad.click('#rawLoad');await ad.waitForFunction(()=>document.getElementById('rawText').value.length>10);
 const raw=JSON.parse(await ad.inputValue('#rawText'));ok('raw has no layers',!raw.layers&&raw.p&&Array.isArray(raw.p.inv));
 raw.p.hp=33;raw.p.inv[5]={id:'iron',n:4};await ad.fill('#rawText',JSON.stringify(raw));answers.push(true);await ad.click('#rawSave');await ad.waitForTimeout(1000);
 s=await sumB();ok('raw edit saved',s.hp==33&&cnt(s,'iron')==4&&s.tx!=null,[s.hp,cnt(s,'iron')]);
 raw.p.inv[6]={id:'bad_id',n:1};const r3=await api('/api/admin/save/raw',{method:'POST',body:JSON.stringify({name:NB,slot:'solo',json:raw})},tok);ok('raw invalid item rejected',r3.status==400,r3.d);
 /* 되돌린 저장이 게임에서 열린다 */
 const pb2=await game('B2',NB,B.d.token);const back=await pb2.evaluate(async()=>{const sv=await cloudLoad('solo');G=restore(sv);beginGame();return{stone:INV.count('stone'),iron:INV.count('iron'),hp:G.p.hp};});
 ok('edited save loads in game',back.stone==110&&back.iron==4&&back.hp==33,back);await pb2.context().close();

 /* ===== 전권 조작: 오프라인 (B 저장 파일) ===== */
 const opB=o=>api('/api/admin/save/op',{method:'POST',body:JSON.stringify({name:NB,slot:'solo',op:o})},tok);
 const okOp=async(name,o,pred)=>{const r=await opB(o);const sm=await sumB();ok('offline '+name,r.status==200&&r.d.ok&&(!pred||pred(sm,r.d)),[r.status,r.d&&(r.d.msg||r.d.error)]);return sm;};
 await ad.evaluate(n=>openPlayer(n),NB);await ad.waitForSelector('#pBody:not(.hidden)');
 /* UI: 펫 탭에서 전설 탈것 주기 */
 await ad.evaluate(()=>showTab('pets'));await ad.fill('#creSearch','고대 용');await ad.click('#creList button[data-id="c71"]');await ad.fill('#petGiveForm input[name=level]','7');await ad.click('#petGiveForm button');await ad.waitForTimeout(900);
 s=await sumB();ok('offline UI pet_give legend 고대 용',s.pets.some(p=>p.sp=='c71'&&p.level==7&&p.legend),await ad.textContent('#opMsg'));
 s=await okOp('pet_give x2 별빛 사슴 job',{op:'pet_give',sp:'c40',n:2,job:'wood',level:3,name:'사슴이'},sm=>sm.pets.filter(p=>p.sp=='c40'&&p.job=='wood'&&p.name=='사슴이').length==2);
 const pid=s.pets.find(p=>p.sp=='c40').id;
 s=await okOp('pet_edit level/exp/full/job',{op:'pet_edit',pid,f:{level:12,exp:5,full:40,job:'mine',name:'광부'}},sm=>{const p=sm.pets.find(x=>x.id==pid);return p.level==12&&p.exp==5&&p.full==40&&p.job=='mine'&&p.name=='광부';});
 ok('offline pet_edit legend job rejected',!(await opB({op:'pet_edit',pid:s.pets.find(p=>p.sp=='c71').id,f:{job:'wood'}})).d.ok);
 ok('offline pet_edit base needs core',!(await opB({op:'pet_edit',pid,f:{base:1}})).d.ok);
 ok('bad species rejected',(await opB({op:'pet_give',sp:'nope'})).status==400);
 s=await okOp('bld_place basecore lv2 near player',{op:'bld_place',t:'basecore',level:2},sm=>sm.blds.some(b=>b.t=='basecore'&&b.level==2));
 const core=s.blds.find(b=>b.t=='basecore');
 ok('second basecore rejected',!(await opB({op:'bld_place',t:'basecore'})).d.ok);
 s=await okOp('bld_place storage at x,y',{op:'bld_place',t:'storage',x:core.x+4,y:core.y},sm=>sm.blds.some(b=>b.t=='storage'&&b.x==core.x+4));
 const st=s.blds.find(b=>b.t=='storage');
 s=await okOp('bld_inv fill storage',{op:'bld_inv',bid:st.id,id:'iron',n:120},sm=>sm.blds.find(b=>b.id==st.id).store=='2/24');
 s=await okOp('bld_inv fill basecore chest',{op:'bld_inv',bid:core.id,id:'bread',n:30},sm=>sm.blds.find(b=>b.id==core.id).store=='1/48');
 s=await okOp('bld_set basecore level 3',{op:'bld_set',bid:core.id,f:{level:3}},sm=>sm.blds.find(b=>b.id==core.id).level==3);
 s=await okOp('pet_edit station at base',{op:'pet_edit',pid,f:{base:1}},sm=>sm.pets.find(x=>x.id==pid).base);
 const iron0=cnt(s,'iron');s=await okOp('bld_del storage (chest to bag)',{op:'bld_del',bid:st.id},sm=>!sm.blds.some(b=>b.id==st.id)&&cnt(sm,'iron')==iron0+120);
 s=await okOp('tech all',{op:'tech',all:true},sm=>sm.techs==13);
 s=await okOp('tech lock farm',{op:'tech',ids:['farm'],on:false},sm=>!sm.techIds.includes('farm'));
 s=await okOp('recipes unlock (needs farm? glass)',{op:'recipes',ids:['glass','net']},sm=>sm.techIds.includes('glass'));
 s=await okOp('set rspent/cap/spd/god',{op:'set',f:{rp:500,rspent:100,cap:36,spd:1.5,god:1}},sm=>sm.rspent==100&&sm.cap==36&&sm.spd==1.5&&sm.god);
 s=await okOp('quest cur q5',{op:'quest',mode:'cur',id:'q5'},sm=>sm.qcur=='q5'&&sm.quests==4);
 s=await okOp('quest done q5 reward',{op:'quest',mode:'done',ids:['q5'],reward:true},sm=>sm.qcur=='q6'&&cnt(sm,'c_ancient_seed')>=2);
 s=await okOp('quest undo q5',{op:'quest',mode:'undo',ids:'q5'},sm=>sm.qcur=='q5');
 s=await okOp('flag set',{op:'flag',k:'templeSeen',v:1},sm=>sm.flags.templeSeen===1);
 ok('flag __proto__ rejected',(await opB({op:'flag',k:'__proto__',v:1})).status==400);
 s=await okOp('key all',{op:'key',src:'all'},sm=>sm.keys==3&&cnt(sm,'key_ruin')==3);
 s=await okOp('time day 4 21h',{op:'time',day:4,hour:21},sm=>sm.day==4&&Math.abs(sm.hour-21)<.2);
 s=await okOp('weather storm',{op:'weather',k:'storm',hours:5},sm=>sm.weather=='storm');
 s=await okOp('tp temple',{op:'tp',place:'temple'},sm=>sm.lk=='s'&&Math.abs(sm.tx-sm.places.temple.x)<9);
 s=await okOp('tp ruin 0',{op:'tp',place:'ruin',i:0},sm=>sm.places.ruins>0);
 s=await okOp('tp xy',{op:'tp',lk:'s',x:core.x,y:core.y+3},sm=>Math.abs(sm.tx-core.x)<9);
 ok('tp to unknown cave layer refused',!(await opB({op:'tp',lk:'c0_1',x:5,y:5})).d.ok);
 s=await okOp('reveal all',{op:'reveal',all:true});
 s=await okOp('respawn all',{op:'respawn',all:true});
 s=await okOp('dex all',{op:'dex',all:true},sm=>sm.dex==sm.dexN);
 s=await okOp('dex remove one',{op:'dex',ids:['c0'],on:false},sm=>sm.dex==sm.dexN-1);
 s=await okOp('acc equip ring',{op:'acc',slot:'ring',id:'acc_ring_ruby_2'},sm=>sm.acc.ring=='acc_ring_ruby_2');
 ok('acc wrong slot rejected',(await opB({op:'acc',slot:'head',id:'acc_ring_ruby_2'})).status==400);
 const cs=await opB({op:'cre_spawn',sp:'c71',hp:30});ok('offline cre_spawn refused (live only)',cs.status==409,cs.d);
 s=await okOp('pet_del one',{op:'pet_del',pid},sm=>!sm.pets.some(p=>p.id==pid));
 /* 한꺼번에 */
 const bk1=await api('/api/admin/bulk/op',{method:'POST',body:JSON.stringify({target:'all',op:{op:'give',id:'berry',n:2}})},tok);
 s=await sumB();ok('bulk all give',bk1.status==200&&bk1.d.results.some(x=>x.name==NB&&x.ok)&&cnt(s,'berry')>=2,bk1.d&&bk1.d.done);
 const bk2=await api('/api/admin/bulk/op',{method:'POST',body:JSON.stringify({target:'all',op:{op:'pet_del',pid:'pet_1'}})},tok);ok('bulk rejects targeted op',bk2.status==400,bk2.d);
 /* 고친 저장이 게임에서 열리고 무적·건물·펫이 돈다 */
 const pb3=await game('B3',NB,B.d.token);const g3=await pb3.evaluate(async()=>{const sv=await cloudLoad('solo');G=restore(sv);beginGame();await new Promise(r=>setTimeout(r,1500));const hp0=G.p.hp;hurt(30);
  return{god:!!G.god,hp:G.p.hp,hp0,pets:G.pets.length,core:!!BASE.core(),lv:BASE.level(),techs:Object.keys(G.techs).length,acc:accStats().hpReg>0,keys:INV.count('key_ruin'),spd:G.p.spdMul,ex:surf().ex.every(v=>v>0)};});
 ok('edited save plays (god, base lv3, pets, acc, reveal)',g3.god&&g3.hp==g3.hp0&&g3.pets==2&&g3.core&&g3.lv==3&&g3.acc&&g3.keys==3&&g3.spd==1.5&&g3.ex,g3);await pb3.context().close();

 /* A 실시간 */
 await ad.evaluate(n=>openPlayer(n),NA);await ad.waitForSelector('#pBody:not(.hidden)');
 await ad.click(`#pSlots button[data-slot="room:${code}"]`);
 ok('A shows live mode',(await ad.textContent('#pMode')).includes('실시간'),await ad.textContent('#pMeta'));
 await ad.evaluate(()=>showTab('bag'));await ad.fill('#itemId','meat');await ad.fill('#itemN','7');await ad.click('#giveBtn');await ad.waitForFunction(()=>/실시간/.test(document.getElementById('opMsg').textContent),null,{timeout:12000});
 ok('live give meat 7',(await pa.evaluate(()=>INV.count('meat')))==7,await ad.textContent('#opMsg'));
 const stored=(await api('/api/admin/player?name='+encodeURIComponent(NA),{},tok)).d.slots.find(x=>x.slot=='room:'+code).summary;
 ok('live give saved to cloud',cnt(stored,'meat')==7);
 await ad.fill('#itemN','3');await ad.click('#takeBtn');await ad.waitForTimeout(1500);ok('live take meat 3',(await pa.evaluate(()=>INV.count('meat')))==4);
 await ad.evaluate(()=>showTab('stats'));await ad.fill('#setForm input[name=hp]','42');await ad.click('#setForm button');await ad.waitForTimeout(1500);
 const hp=await pa.evaluate(()=>G.p.hp);ok('live set hp 42',Math.abs(hp-42)<5,hp);
 /* ===== 전권 조작: 실시간 (A 접속 중) ===== */
 const opA=o=>api('/api/admin/save/op',{method:'POST',body:JSON.stringify({name:NA,slot:'room:'+code,op:o})},tok);
 const live=async(name,o,check)=>{const r=await opA(o);await pa.waitForTimeout(150);const v=await pa.evaluate(check);ok('live '+name,r.status==200&&r.d.live&&r.d.ok&&!!v,[r.d&&(r.d.msg||r.d.error),v]);return v;};
 await live('give legend lasso',{op:'give',id:'pet_net_legend',n:2},()=>INV.count('pet_net_legend')==2);
 await live('pet_give 불사조',{op:'pet_give',sp:'c57',level:4},()=>G.pets.some(p=>p.speciesId=='c57'&&p.level==4));
 const lp=await pa.evaluate(()=>G.pets.find(p=>p.speciesId=='c57').id);
 await live('pet_edit',{op:'pet_edit',pid:lp,f:{level:9,name:'피닉스'}},()=>{const p=G.pets.find(x=>x.speciesId=='c57');return p.level==9&&p.name=='피닉스';});
 await live('bld_place campfire near',{op:'bld_place',t:'campfire'},()=>G.blds.some(b=>b.t=='campfire')&&RT.bmap&&RT.bmap.some(v=>v>0));
 const cf=await pa.evaluate(()=>G.blds.find(b=>b.t=='campfire').id);
 await live('bld_place storage + fill',{op:'bld_place',t:'storage'},()=>G.blds.some(b=>b.t=='storage'));
 const lst=await pa.evaluate(()=>G.blds.find(b=>b.t=='storage').id);
 await live('bld_inv',{op:'bld_inv',bid:lst,id:'stone',n:50},()=>G.blds.find(b=>b.t=='storage').data.inv.filter(Boolean).length==1);
 await live('bld_del',{op:'bld_del',bid:cf},()=>!G.blds.some(b=>b.t=='campfire'));
 await live('tech all',{op:'tech',all:true},()=>Object.keys(G.techs).length==TECHS.length&&recUnlocked(RECIPES.find(r=>r.id=='glass')));
 await live('set god/spd/cap',{op:'set',f:{god:1,spd:2,cap:36}},()=>{const h=G.p.hp;hurt(40);return G.god&&G.p.hp==h&&G.p.cap==36&&G.p.spdMul==2;});
 await live('quest cur q3',{op:'quest',mode:'cur',id:'q3'},()=>curQuest().id=='q3');
 await live('key sea',{op:'key',src:'sea'},()=>G.flags.k_sea==1&&INV.count('key_ruin')==1);
 await live('time',{op:'time',day:2,hour:12},()=>gDay()==1&&Math.abs(gHour()-12)<.5);
 await live('weather fog',{op:'weather',k:'fog'},()=>G.weather.k=='fog');
 await live('reveal',{op:'reveal',all:true},()=>surf().ex.every(v=>v>0));
 await live('respawn',{op:'respawn',all:true},()=>true);
 await live('dex all',{op:'dex',all:true},()=>Object.keys(G.dex).length==COLLS.length);
 await live('acc equip',{op:'acc',slot:'neck',id:'acc_neck_topaz_3'},()=>G.p.acc.neck=='acc_neck_topaz_3'&&accStats().spd>0);
 await live('tp start',{op:'tp',place:'start'},()=>{const s=surf().meta.start;return G.lk=='s'&&Math.abs(G.p.x/TS-s.x)<9&&Math.abs(G.p.y/TS-s.y)<9;});
 /* 동물 소환: 고대 용 체력 30% → 전설의 올가미로 포획 (확률 고정) */
 await live('cre_spawn 고대 용 30%',{op:'cre_spawn',sp:'c71',n:1,hp:30},()=>RT.cre.some(e=>e.c.id=='c71'&&e.hp<=e.sp.hp*.31));
 const cap=await pa.evaluate(()=>{const e=RT.cre.find(x=>x.c.id=='c71');const n0=G.pets.length,R=Math.random;Math.random=()=>0;try{tryCapture(e,ITEMS.pet_net_legend);}finally{Math.random=R;}return{got:G.pets.some(p=>p.speciesId=='c71'),n:G.pets.length-n0,gone:!RT.cre.includes(e),nets:INV.count('pet_net_legend')};});
 ok('capture spawned 고대 용 with legend lasso',cap.got&&cap.n==1&&cap.gone&&cap.nets==1,cap);
 await live('cre_spawn 3 rabbits aggro',{op:'cre_spawn',sp:'c0',n:3,hp:100,aggro:true},()=>RT.cre.filter(e=>e.c.id=='c0').length>=3);
 await live('cre_clear',{op:'cre_clear',r:30},()=>!RT.cre.some(e=>Math.hypot(e.x-G.p.x,e.y-G.p.y)<30*TS));
 const lstored=(await api('/api/admin/player?name='+encodeURIComponent(NA),{},tok)).d.slots.find(x=>x.slot=='room:'+code).summary;
 ok('live changes saved to cloud',lstored.god&&lstored.pets.some(p=>p.sp=='c71')&&lstored.techs==13,[lstored.god,lstored.pets.length]);
 const rej=await pa.evaluate(()=>new Promise(r=>{const o=NET.ws.send.bind(NET.ws);NET.ws.send=s=>{const m=JSON.parse(s);if(m.t=='adminAck'){NET.ws.send=o;r(m);}o(s);};netMsg({t:'admin',id:'x1',op:'give',a:{op:'give',id:'nope',n:1}});}));
 ok('client re-checks op (rejects bad id)',rej.ok===false&&/거부/.test(rej.msg),rej);
 const bkr=await api('/api/admin/bulk/op',{method:'POST',body:JSON.stringify({target:'room',code,op:{op:'heal'}})},tok);
 ok('bulk room heal (live)',bkr.status==200&&bkr.d.results.length==1&&bkr.d.results[0].live&&bkr.d.results[0].ok,bkr.d);
 /* UI 실시간: 펫 탭에서 소환 */
 await ad.evaluate(n=>openPlayer(n),NA);await ad.waitForSelector('#pBody:not(.hidden)');await ad.click(`#pSlots button[data-slot="room:${code}"]`);
 await ad.evaluate(()=>showTab('pets'));await ad.fill('#creSearch','오로라');await ad.click('#creList button[data-id="c70"]');await ad.fill('#creSpawnForm input[name=hp]','20');await ad.click('#creSpawnForm button');
 await ad.waitForFunction(()=>/실시간/.test(document.getElementById('opMsg').textContent),null,{timeout:12000});
 ok('live UI spawn 오로라 순록',await pa.evaluate(()=>RT.cre.some(e=>e.c.id=='c70')),await ad.textContent('#opMsg'));
 for(const t of ['bag','pets','blds','tech','stats','quest','world','dex','raw']){await ad.evaluate(x=>showTab(x),t);}
 ok('all tabs render',(await ad.$$eval('#pTech .lrow',x=>x.length))==13&&(await ad.$$eval('#pQuests .lrow',x=>x.length))==10&&(await ad.$$eval('#pBlds .lrow',x=>x.length))>=1);
 const inj=await pa.evaluate(()=>{const n=INV.count('gold');netMsg({t:'admin',op:'eval',a:{}});return n;});ok('client ignores unknown admin op',inj==0);
 const bc=await api('/api/admin/broadcast',{method:'POST',body:JSON.stringify({code,message:'점검 공지'})},tok);await pa.waitForTimeout(600);
 ok('room broadcast',bc.d.sent==1&&(await pa.evaluate(()=>NET.chat.some(c=>c.name=='운영자'&&c.s=='점검 공지'))),bc.d);
 /* 강제 로그아웃 → 다시 로그인 → 내보내기 → 방 닫기 */
 answers.push(true,true);await ad.click('#pActions button[data-act=logout]');await pa.waitForTimeout(1200);
 ok('force logout',(await pa.evaluate(()=>({r:NET.room,t:NET.token})))?.t==='',await pa.evaluate(()=>({r:!!NET.room,t:NET.token})));
 const old=await api('/api/me',{},A.d.token);ok('old token invalid',old.status==401);
 const relog=async()=>{await pa.evaluate(async n=>{await netAuth('login',n,'1234');await startAccountRoom('new');},NA);await pa.waitForFunction(()=>NET.ws&&NET.room,null,{timeout:20000});return pa.evaluate(()=>NET.room.code);};
 await relog();const kick=await api('/api/admin/kick',{method:'POST',body:JSON.stringify({name:NA})},tok);await pa.waitForTimeout(800);
 ok('kick from room',kick.d.kicked==1&&(await pa.evaluate(()=>!NET.room&&!NET.ws)),kick.d);
 const c2=await relog();const cl=await api('/api/admin/room/close',{method:'POST',body:JSON.stringify({code:c2})},tok);await pa.waitForTimeout(800);
 ok('close room',cl.d.kicked==1&&(await pa.evaluate(()=>!NET.room)),cl.d);
 const rj=await pa.evaluate(async c=>{try{await roomJoin(c);return'joined';}catch(e){return e.message;}},c2);ok('closed room refuses join',rj!='joined',rj);
 /* 정지: 접속 중이면 끊긴다 */
 await relog();const ban=await api('/api/admin/ban',{method:'POST',body:JSON.stringify({name:NA,reason:'시험'})},tok);await pa.waitForTimeout(800);
 const lg=await api('/api/login',{method:'POST',body:JSON.stringify({name:NA,pass:'1234'})});ok('ban kicks + blocks login',ban.status==200&&lg.status==403&&(await pa.evaluate(()=>!NET.room)),lg.d);
 await api('/api/admin/unban',{method:'POST',body:JSON.stringify({name:NA})},tok);
 /* 비밀번호 재설정 (UI, 빈칸 → 새로 만듦) */
 await ad.evaluate(n=>openPlayer(n),NB);await ad.waitForSelector('#pBody:not(.hidden)');
 let newPass='';ad.once('dialog',()=>{});answers.push('');const waitAlert=new Promise(r=>{const h=d=>{if(d.type()=='alert'&&/새 비밀번호/.test(d.message())){newPass=d.message().split(': ')[1];ad.off('dialog',h);r();}};ad.on('dialog',h);});
 await ad.click('#pActions button[data-act=password]');await waitAlert;
 const l1=await api('/api/login',{method:'POST',body:JSON.stringify({name:NB,pass:'1234'})}),l2=await api('/api/login',{method:'POST',body:JSON.stringify({name:NB,pass:newPass})});
 ok('reset password',l1.status==401&&l2.status==200,[l1.status,l2.status,newPass.length]);
 /* 이름 바꾸기 · 삭제 */
 const NB2='바뀐B'+sfx;const rn=await api('/api/admin/rename',{method:'POST',body:JSON.stringify({name:NB,to:NB2})},tok);
 const rnd=(await api('/api/admin/player?name='+encodeURIComponent(NB2),{},tok)).d;ok('rename keeps saves/backups',rn.status==200&&rnd.slots.length==1&&rnd.backups.length>0,rn.d);
 const del0=await api('/api/admin/delete',{method:'POST',body:JSON.stringify({name:NB2,confirm:'wrong'})},tok);
 const del=await api('/api/admin/delete',{method:'POST',body:JSON.stringify({name:NB2,confirm:NB2})},tok);
 ok('delete needs typed confirm',del0.status==400&&del.status==200&&(await api('/api/admin/player?name='+encodeURIComponent(NB2),{},tok)).status==404);
 /* 기록 */
 const logs=(await api('/api/admin/logs',{},tok)).d.logs.map(l=>l.action);
 ok('admin logs',['save_give','save_take','save_set','save_raw','save_restore','live_give','save_pet_give','save_bld_place','live_cre_spawn','bulk_give','bulk_heal','broadcast','kick','room_close','ban','password_reset','rename','delete_account','force_logout'].every(a=>logs.includes(a)),[...new Set(logs)]);
 if(process.env.SHOT)await ad.screenshot({path:process.env.SHOT,fullPage:true}).catch(()=>{});
 /* 로그인 실패 제한 */
 const codes=[];for(let i=0;i<6;i++)codes.push((await api('/api/admin/login',{method:'POST',body:JSON.stringify({pass:'wrong-pass-xx'})})).status);
 ok('admin login rate limit',codes.slice(0,5).every(c=>c==401)&&codes[5]==429,codes);
}catch(e){errs.push('TEST '+e.stack);}
for(const r of res)console.log(r.join('  '));console.log('errors',errs);
const fails=res.filter(r=>r[0]=='FAIL').length;console.log(fails?fails+' FAIL':'ALL PASS');await b.close();process.exit(fails||errs.length?1:0);})();
