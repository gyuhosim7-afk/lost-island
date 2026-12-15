/* 관리자 콘솔 e2e
   준비: cd server && npx wrangler dev (8787, server/.dev.vars에 MASTER_SETUP_KEY) + 프로젝트 폴더에서 python3 -m http.server 8123
   실행: node tests/admin_e2e.js   (이미 관리자가 있으면 ADMIN_PASS 환경 변수의 비밀번호로 로그인)
   주의: 마지막에 관리자 로그인 실패 제한(5회/10분)을 시험하므로 10분 동안 같은 IP의 관리자 로그인이 막힌다. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const S='http://localhost:8787',W='http://localhost:8123';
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
 await ad.fill('#setForm input[name=hp]','37');await ad.fill('#setForm input[name=level]','3');await ad.click('#setForm button');await ad.waitForTimeout(900);
 s=await sumB();ok('offline set hp/level',s.hp==37&&s.level==3&&s.rp==40,[s.hp,s.level,s.rp]);
 await ad.click('#healBtn');await ad.waitForTimeout(900);s=await sumB();ok('offline heal',s.hp==100&&s.fat==0);
 answers.push(true);await ad.click('#spawnBtn');await ad.waitForTimeout(900);ok('offline spawn',/옮겼다/.test(await ad.textContent('#opMsg')),await ad.textContent('#opMsg'));
 answers.push(true);await ad.click('#clearBtn');await ad.waitForTimeout(900);s=await sumB();ok('offline clear',s.inv.length==0);
 /* 백업 되돌리기: 비우기 전 백업 */
 const det=(await api('/api/admin/player?name='+encodeURIComponent(NB),{},tok)).d;const bks=det.backups.filter(x=>x.slot=='solo');
 ok('backups kept (<=10)',bks.length>=5&&bks.length<=10,bks.map(x=>x.why));
 const pre=bks.find(x=>x.why=='edit:clear');answers.push(true);await ad.click(`#pBackups button[data-restore="${pre.id}"]`);await ad.waitForTimeout(1000);
 s=await sumB();ok('restore backup',cnt(s,'stone')==110,cnt(s,'stone'));
 /* 직접 편집 */
 await ad.click('#rawBox summary');await ad.click('#rawLoad');await ad.waitForFunction(()=>document.getElementById('rawText').value.length>10);
 const raw=JSON.parse(await ad.inputValue('#rawText'));ok('raw has no layers',!raw.layers&&raw.p&&Array.isArray(raw.p.inv));
 raw.p.hp=33;raw.p.inv[5]={id:'iron',n:4};await ad.fill('#rawText',JSON.stringify(raw));answers.push(true);await ad.click('#rawSave');await ad.waitForTimeout(1000);
 s=await sumB();ok('raw edit saved',s.hp==33&&cnt(s,'iron')==4&&s.tx!=null,[s.hp,cnt(s,'iron')]);
 raw.p.inv[6]={id:'bad_id',n:1};const r3=await api('/api/admin/save/raw',{method:'POST',body:JSON.stringify({name:NB,slot:'solo',json:raw})},tok);ok('raw invalid item rejected',r3.status==400,r3.d);
 /* 되돌린 저장이 게임에서 열린다 */
 const pb2=await game('B2',NB,B.d.token);const back=await pb2.evaluate(async()=>{const sv=await cloudLoad('solo');G=restore(sv);beginGame();return{stone:INV.count('stone'),iron:INV.count('iron'),hp:G.p.hp};});
 ok('edited save loads in game',back.stone==110&&back.iron==4&&back.hp==33,back);await pb2.context().close();

 /* A 실시간 */
 await ad.evaluate(n=>openPlayer(n),NA);await ad.waitForSelector('#pBody:not(.hidden)');
 await ad.click(`#pSlots button[data-slot="room:${code}"]`);
 ok('A shows live mode',(await ad.textContent('#pMode')).includes('실시간'),await ad.textContent('#pMeta'));
 await ad.fill('#itemId','meat');await ad.fill('#itemN','7');await ad.click('#giveBtn');await ad.waitForFunction(()=>/실시간/.test(document.getElementById('opMsg').textContent),null,{timeout:12000});
 ok('live give meat 7',(await pa.evaluate(()=>INV.count('meat')))==7,await ad.textContent('#opMsg'));
 const stored=(await api('/api/admin/player?name='+encodeURIComponent(NA),{},tok)).d.slots.find(x=>x.slot=='room:'+code).summary;
 ok('live give saved to cloud',cnt(stored,'meat')==7);
 await ad.fill('#itemN','3');await ad.click('#takeBtn');await ad.waitForTimeout(1500);ok('live take meat 3',(await pa.evaluate(()=>INV.count('meat')))==4);
 await ad.fill('#setForm input[name=hp]','42');await ad.click('#setForm button');await ad.waitForTimeout(1500);
 const hp=await pa.evaluate(()=>G.p.hp);ok('live set hp 42',Math.abs(hp-42)<5,hp);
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
 ok('admin logs',['save_give','save_take','save_set','save_raw','save_restore','live_give','broadcast','kick','room_close','ban','password_reset','rename','delete_account','force_logout'].every(a=>logs.includes(a)),[...new Set(logs)]);
 if(process.env.SHOT)await ad.screenshot({path:process.env.SHOT,fullPage:true}).catch(()=>{});
 /* 로그인 실패 제한 */
 const codes=[];for(let i=0;i<6;i++)codes.push((await api('/api/admin/login',{method:'POST',body:JSON.stringify({pass:'wrong-pass-xx'})})).status);
 ok('admin login rate limit',codes.slice(0,5).every(c=>c==401)&&codes[5]==429,codes);
}catch(e){errs.push('TEST '+e.stack);}
for(const r of res)console.log(r.join('  '));console.log('errors',errs);
const fails=res.filter(r=>r[0]=='FAIL').length;console.log(fails?fails+' FAIL':'ALL PASS');await b.close();process.exit(fails||errs.length?1:0);})();
