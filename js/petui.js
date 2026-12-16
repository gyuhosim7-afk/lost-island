'use strict';
/* ===== 펫·거점 화면: 거점 패널(H), 펫 패널, 구역 윤곽선, 상태 말풍선 ===== */
const PETUI=(()=>{
 const JOB_KEYS=['wood','mine','farm','carry','craft','fire'];
 const JOB_NAME={wood:'벌목',mine:'채광',farm:'농사',carry:'운반',craft:'제작',fire:'점화'};
 const JOB_IC={wood:'ic:axe:stone',mine:'ic:pick:stone',farm:'ic:sickle:stone',carry:'ic:bag',craft:'ic:hammer:stone',fire:'ic:torch'};
 const ST_NAME={idle:'대기 중',walk:'이동 중',work:'작업 중',sleep:'잠자는 중',hungry:'배가 고파 쉬는 중'};
 const ORDER_ST=['workbench','campfire','forge','processor'];
 const JN=()=>(typeof JOBN!=='undefined'&&JOBN)||JOB_NAME;
 const jobs=()=>(typeof JOBS!=='undefined'&&JOBS)||JOB_KEYS;
 const B=()=>(typeof BASE!=='undefined'&&BASE)||null;
 const PW=()=>(typeof PETWORK!=='undefined'&&PETWORK)||null;
 const call=(o,f,...a)=>{try{return o&&typeof o[f]==='function'?o[f](...a):undefined;}catch(e){console.error(e);return undefined;}};
 const core=()=>call(B(),'core')||null;
 const apt=p=>{const r=(typeof PETS!=='undefined'&&PETS&&typeof PETS.apt==='function')?call(PETS,'apt',p):null;return r||null;};
 const aptOf=(a,j)=>a?(a[j]|0):1;
 const rarOf=p=>{const c=typeof COLL_BY_ID!=='undefined'?COLL_BY_ID[p.speciesId]:null;return c?c.rar:0;};
 const rarCol=r=>(typeof RARC!=='undefined'&&RARC[r])||'var(--text)';
 const rarName=r=>(typeof RARN!=='undefined'&&RARN[r])||'';
 const pets=()=>(typeof G!=='undefined'&&G&&G.pets)||[];
 const num=(v,d=0)=>typeof v==='number'&&isFinite(v)?v:d;

 /* ---------- 펫 그림: 투명 여백을 잘라 정수 배율로 맞춘다 ----------
    야생 생물 그림은 16/24/32 칸 캔버스의 한쪽 구석에 그려져 있어 그대로 48px로 늘리면
    작고 치우쳐 보인다. 그림을 비동기로 읽어 내용 영역만 잘라 칸 안에 가운데 아래 맞춤으로 넣는다. */
 const FIT=new Map();
 function fitUrl(key,size){
  const k=key+'@'+size,e=FIT.get(k);
  if(e)return e.url||null;
  FIT.set(k,{url:null});
  try{
   const im=new Image();
   im.onload=()=>{try{
    const w=im.naturalWidth,h=im.naturalHeight,c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,w,h).data;
    let x0=w,y0=h,x1=-1,y1=-1;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
    if(x1<0)return;
    const cw=x1-x0+1,ch=y1-y0+1,sc=Math.max(1,Math.floor(size/Math.max(cw,ch))),o=document.createElement('canvas');o.width=size;o.height=size;
    const og=o.getContext('2d');og.imageSmoothingEnabled=false;
    const dw=cw*sc,dh=ch*sc;og.drawImage(c,x0,y0,cw,ch,Math.floor((size-dw)/2),size-dh,dw,dh);
    FIT.get(k).url=o.toDataURL();
    if(typeof UI!=='undefined'&&(UI.tab=='base'||UI.tab=='pets')){UI.keepScroll=true;UI.dirty();}
   }catch(er){}};
   im.src=icUrl(key);
  }catch(er){}
  return null;
 }
 function petImg(p,size){
  const key='cre:'+p.speciesId+':0:0',u=fitUrl(key,size);
  if(u)return `<img class="pix psp-img" src="${u}" style="width:${size}px;height:${size}px">`;
  return img(key,size,false,'psp-img');
 }
 const spBox=(p,size=48)=>`<div class="psp" style="width:${size+8}px;height:${size+8}px">${petImg(p,size)}</div>`;

 /* ---------- 공통 조각 ---------- */
 const pips=n=>{let s='';for(let i=0;i<3;i++)s+=`<i class="pip${i<n?' on':''}"></i>`;return `<span class="pips" title="적성 ${n}/3">${s}</span>`;};
 function fullBar(p){
  const v=CUR['fl:'+p.id]||fullV(p);
  return `<div class="pfull" title="배고픔 ${Math.round(v.w)}/100"><span class="dim">포만</span><div class="pbar"><i data-live="fl:${p.id}" style="width:${v.w}%;background:${v.bg}"></i></div><span class="pnum" data-live="fn:${p.id}">${Math.round(v.w)}</span></div>`;
 }
 const fullV=p=>{const f=Math.max(0,Math.min(100,num(p.full,100)));return{w:Math.round(f),bg:f>=60?'var(--ok)':f>=30?'#d8a838':'var(--no)'};};
 const inRoom=()=>typeof NET!=='undefined'&&!!(NET&&NET.room)&&!NET.leader;
 const ROOMMSG='멀티 방에서는 방장만 펫을 거점에 둘 수 있다.';
 const roomNote=()=>inRoom()?`<p class="roomnote">${ROOMMSG}</p>`:'';
 function stateText(p){
  const cur=p.cur||{};
  if(cur.full)return '상자가 가득 차서 멈춤';
  let s=ST_NAME[p.state]||ST_NAME.idle;
  if(p.state=='work'){const j=cur.job||(p.job!='auto'?p.job:null);if(j&&JN()[j])s=JN()[j]+' 중';
   if(typeof cur.prog=='number'){const pr=cur.prog<=1?cur.prog*100:cur.prog;s+=' '+Math.round(Math.max(0,Math.min(100,pr)))+'%';}}
  return s;
 }
 function chips(p){
  const a=apt(p),cur=p.job||'auto',J=JN();
  let h=`<button class="jb${cur=='auto'?' on':''}" data-act="basejob" data-v="${p.id}" data-job="auto" title="적성이 높은 일부터 자동으로">자동</button>`;
  for(const j of jobs()){const n=aptOf(a,j);h+=`<button class="jb${cur==j?' on':''}" data-act="basejob" data-v="${p.id}" data-job="${j}" ${n<=0?'disabled':''} title="${esc(J[j]||j)} 적성 ${n}/3">${img(JOB_IC[j]||'ic:stone',16)}<span>${esc(J[j]||j)}</span>${pips(n)}</button>`;}
  return h;
 }

 /* 주문 재료는 플레이어 가방이 아니라 거점 상자 기준으로 보여 준다 */
 function insChest(ins,rid){return Object.entries(ins).map(([k,n])=>{if(k[0]=='#')return insHTML({[k]:n});const it=ITEMS[k];if(!it)return '';const have=num(call(B(),'have',k),0);return `<span class="ing ${have>=n?'ok':'no'}" data-live="ing:${rid}:${k}" title="${esc(it.name)}">${img(it.ic,18)}${esc(it.name)} <span data-live="ingt:${rid}:${k}">${have}/${n}</span></span>`;}).join('');}
 /* ---------- 거점 패널 ---------- */
 function noCore(){
  const n=pets().length;
  let h=`${roomNote()}<div class="baseempty"><div class="sub">거점 핵심이 아직 없다</div>
   <p>거점 핵심을 짓고 펫을 배치하면 펫이 걸어 다니며 벌목, 채광, 농사, 채집, 운반, 제작을 대신한다. 펫은 나보다 느리고, 모든 결과물은 실제 나무, 바위, 밭에서 나온다.</p>
   <ol class="steps"><li>철 연구를 마치고 건축 메뉴에서 <b>거점 핵심</b>을 고른다</li><li>섬 지상의 구역 윤곽선 안쪽에 놓는다 (섬에 하나만)</li><li>펫 메뉴에서 펫을 거점에 배치한다</li></ol>
   <div class="btns"><button data-act="basebuild">건축 메뉴 열기 (B)</button><button data-act="basepets">펫 메뉴 열기 (P)</button></div>
   <p class="dim">보유 펫 ${n}마리</p></div>`;
  return h;
 }
 function head(c){
  const b=B(),lv=num(call(b,'level'),1),r=num(call(b,'radius'),0),mx=num(call(b,'maxPets'),0),st=(call(b,'stationed')||[]).length;
  const cost=call(b,'upgradeCost');
  let h=`<div class="basehead"><div class="bstat"><b>거점 Lv.${lv}</b><span class="dim">구역 반경 ${r}칸</span><span>배치 펫 <b>${st}/${mx}</b></span></div><div class="bup">`;
  if(cost&&typeof INV!=='undefined'){const ok=!!INV.has(cost);h+=`<div class="ings">${insHTML(cost)}</div><button data-act="baseupgrade" ${ok?'':'disabled'}>레벨 ${lv+1}로 올리기</button>`;}
  else h+=`<span class="dim">최고 레벨</span>`;
  return h+'</div></div>';
 }
 function petRows(){
  const st=call(B(),'stationed')||[];
  let h=`<div class="sub">배치된 펫 (${st.length})</div>`;
  if(!st.length)return h+'<div class="empty">배치된 펫이 없다. 아래 목록이나 펫 메뉴에서 배치한다.</div>';
  h+='<div class="list">';
  for(const p of st){
   const r=rarOf(p);
   h+=`<div class="row brow" data-pet="${p.id}">${spBox(p)}<div class="rinfo"><div class="bname"><b style="color:${rarCol(r)}">${esc(p.name)}</b> <span class="dim">Lv.${p.level||1}</span><span class="bstate" data-live="st:${p.id}">${esc(CUR['st:'+p.id].t)}</span></div>${fullBar(p)}<div class="jobs">${chips(p)}</div></div><div class="rbtn"><button data-act="basestation" data-v="${p.id}" data-on="0">거점에서 해제</button></div></div>`;
  }
  return h+'</div>';
 }
 function idleRows(){
  const f=pets().filter(p=>!p.base);if(!f.length)return '';
  let h=`<div class="sub">따라오는 펫 (${f.length})</div><div class="list">`;
  for(const p of f)h+=`<div class="row slim brow2">${spBox(p,32)}<div class="rinfo"><b style="color:${rarCol(rarOf(p))}">${esc(p.name)}</b> <span class="dim">Lv.${p.level||1}</span></div><div class="rbtn"><button data-act="basestation" data-v="${p.id}" data-on="1" ${inRoom()?'disabled':''}>거점에 배치</button></div></div>`;
  return h+'</div>';
 }
 function bagGrid(){let h='';for(let i=0;i<G.p.cap;i++)h+=UI.slotHTML(G.p.inv[i],i,'p');return h;}
 function chestGrid(inv){let h='';for(let i=0;i<inv.length;i++)h+=UI.slotHTML(inv[i],i,'s');return h;}
 const chestN=inv=>`(${inv.filter(Boolean).length}/${inv.length})`;
 function chest(c){
  const inv=c.data&&c.data.inv;if(!inv)return '';
  UI.st.store=c; /* UI.transfer / moveSlot 이 상자를 찾는 자리 */
  const S=UI.st,arm=S.putT&&Date.now()-S.putT<4000;
  return `<div><div class="sub">내 가방 <button class="mini" data-act="baseputall">${arm?'한 번 더 눌러 모두 넣기':'가방 물건 모두 넣기'}</button></div><div class="grid g8" data-live="bag">${CUR.bag.h}</div></div>
   <div><div class="sub">거점 상자 <span data-live="chestn">${CUR.chestn.t}</span> <button class="mini" data-act="stall">모두 꺼내기</button></div><div class="grid g8" data-live="chest">${CUR.chest.h}</div><p class="hint">칸을 누르면 반대편으로 옮겨진다. 펫이 일한 결과물과 펫의 먹이가 여기에 모인다.</p></div>`;
 }
 function orders(c){
  const pw=PW();if(!pw)return '';
  const S=UI.st,here=call(pw,'stations'),sts=(Array.isArray(here)?here:ORDER_ST).filter(s=>{const l=call(pw,'orderable',s);return l&&l.length;});
  let h=`<div class="sub">작업 주문</div>`;
  const ords=c.data.orders||[];
  if(ords.length){h+='<div class="list">';ords.forEach((o,i)=>{const rc=typeof RECIPES!=='undefined'?RECIPES.find(r=>r.id==o.rec):null,it=rc&&ITEMS[rc.out];
   const n=num(o.n,1),dn=num(o.done,0),pr=Math.max(0,Math.min(1,dn/Math.max(1,n)));
   h+=`<div class="row slim"><span class="oimg">${it?img(it.ic,24):''}</span><div class="rinfo"><b>${esc(it?it.name:o.rec)}</b> <span class="dim">${esc((typeof STNAME!=='undefined'&&STNAME[o.st])||o.st||'')}</span><div class="pbar thin"><i data-live="op:${i}" style="width:${Math.round(pr*100)}%"></i></div></div><span class="pnum" data-live="on:${i}">${dn}/${n}</span><button class="mini" data-act="ordrm" data-v="${i}">취소</button></div>`;});h+='</div>';}
  else h+='<div class="empty">주문이 없다. 넣으면 제작·점화 적성이 있는 펫이 상자 재료로 만든다.</div>';
  if(!sts.length)return h+'<div class="empty">구역 안에 주문할 수 있는 제작대가 없다.</div>';
  if(!sts.includes(S.ordSt))S.ordSt=sts[0];
  h+=`<div class="chips">${sts.map(s=>`<button data-act="ordst" data-v="${s}" class="${S.ordSt==s?'on':''}">${esc((typeof STNAME!=='undefined'&&STNAME[s])||s)}</button>`).join('')}</div><div class="bscroll scroll2 list">`;
  const rl=call(pw,'orderable',S.ordSt)||[];
  for(const r of rl){const it=ITEMS[r.out];if(!it)continue;
   h+=`<div class="row slim"><span class="oimg">${img(it.ic,24)}</span><div class="rinfo"><b>${esc(it.name)}</b>${r.n>1?` ×${r.n}`:''}<div class="ings">${insChest(r.ins,r.id)}</div></div><div class="rbtn"><button class="mini" data-act="ordadd" data-v="${r.id}" data-n="1">+1</button><button class="mini" data-act="ordadd" data-v="${r.id}" data-n="5">+5</button></div></div>`;}
  return h+'</div>';
 }
 function P_base(){
  const c=core();
  if(!c)return noCore();
  if(!c.data)c.data={};
  CUR=liveVals('base');LV.clear();for(const k in CUR)LV.set(k,JSON.stringify(CUR[k]));
  return roomNote()+head(c)+petRows()+idleRows()+`<div class="invwrap bcols">${chest(c)}</div><div class="bord">${orders(c)}</div>`;
 }

 /* ---------- 펫 패널 (P_pets 덮어쓰기) ---------- */
 function P_pets(){
  const list=pets(),b=B(),hasCore=!!core(),room=inRoom();
  CUR=liveVals('pets');LV.clear();for(const k in CUR)LV.set(k,JSON.stringify(CUR[k]));
  let h=roomNote()+'<p class="dim">야생 생물의 체력이 35% 이하일 때 포획망으로 포획한다. 포획한 펫은 따라오거나 거점에 배치해 일을 맡길 수 있다.</p>';
  h+='<div class="sub">포획망 제작</div><div class="list">';
  for(const n of (typeof PET_NETS!=='undefined'?PET_NETS:[]))h+=`<div class="row"><div class="rinfo"><b>${n.name}</b><div class="ings">${insHTML(n.cost)}</div><div class="dim">등급 ${n.tier+1} · 보유 ${INV.count(n.id)}</div></div><div class="rbtn"><button data-act="petcraft" data-v="${n.id}" ${INV.has(n.cost)?'':'disabled'}>제작</button></div></div>`;
  h+='</div>'+(!hasCore?'<p class="roomnote">거점 배치 버튼을 쓰려면 먼저 <b>거점 핵심</b>을 지어야 한다. 건축 → 기본 → 거점 핵심 (판자 30 · 돌 20 · 밧줄 8 · 철 3, 연구에서 제련술 필요).</p>':'');h+=`<div class="sub">보유 펫 (${list.length})${hasCore?` <span class="dim">배치 ${(call(b,'stationed')||[]).length}/${call(b,'maxPets')}</span>`:''}</div>`;
  if(!list.length)return h+'<div class="empty">포획한 펫이 없다. 야생 생물의 체력을 낮춘 뒤 포획망으로 잡는다.</div>';
  const S=UI.st,now=Date.now();
  for(const p of list){
   const r=rarOf(p),a=apt(p),ap=a?jobs().filter(j=>aptOf(a,j)>0).map(j=>`<span class="apt">${esc(JN()[j])}${pips(aptOf(a,j))}</span>`).join(''):'';
   const arm=S.relPet==p.id&&now-S.relT<4000;
   h+=`<div class="row petrow">${spBox(p)}<div class="rinfo"><b style="color:${rarCol(r)}">${esc(p.name)}</b> <span class="dim">${rarName(r)} · Lv.${p.level||1} · 경험치 <span data-live="px:${p.id}">${p.exp||0}</span></span>
    <div class="dim" data-live="ps:${p.id}">${esc(CUR['ps:'+p.id].t)}</div>${ap?`<div class="dim aptl">적성 ${ap}</div>`:''}
    <div class="btns">${p.base?`<button class="mini" data-act="basestation" data-v="${p.id}" data-on="0">거점에서 해제</button>`:`<button class="mini" data-act="basestation" data-v="${p.id}" data-on="1" ${hasCore&&!room?'':'disabled'} title="${room?ROOMMSG:hasCore?'거점에 배치':'거점 핵심이 필요하다'}">거점에 배치</button><button class="mini" data-act="petfollow" data-v="${p.id}">${p.follow?'따라오기 끄기':'따라오기'}</button>`}${typeof MOUNT!=='undefined'?MOUNT.panelBtn(p):''}<button class="mini danger" data-act="petrel2" data-v="${p.id}">${arm?'정말 보낼까? 한 번 더':'야생으로 돌려보내기'}</button></div></div></div>`;
  }
  return h;
 }

 /* ---------- 패널 버튼 처리 (ui.js 의 switch 기본 분기에서 호출) ---------- */
 function act(a,v,btn){
  const S=UI.st,d=btn?btn.dataset:{};
  switch(a){
   case 'basejob':{const p=pets().find(x=>x.id==v);if(!p)break;const j=d.job;if(j!='auto'&&!jobs().includes(j))break;p.job=j;p.cur=null;sfx('pick');break;}
   case 'basestation':{const on=d.on=='1';if(on&&inRoom()){UI.toast(ROOMMSG,'warn');break;}const ok=call(B(),'station',v,on);if(ok&&on)sfx('pick');break;}
   case 'baseputall':{
    const c=core();if(!c||!c.data||!c.data.inv)break;S.store=c;const now=Date.now();
    if(S.putT&&now-S.putT<4000){S.putT=0;for(let i=8;i<G.p.cap;i++){const s=G.p.inv[i];if(s&&ITEMS[s.id].type!='tool'&&ITEMS[s.id].type!='weapon')UI.transfer('p',i);}}
    else{S.putT=now;UI.toast('4초 안에 한 번 더 누르면 가방 물건을 모두 넣는다.');setTimeout(()=>{if(S.putT&&Date.now()-S.putT>=3900){S.putT=0;if(UI.tab=='base'){UI.keepScroll=true;UI.dirty();}}},4000);}
    break;}
   case 'baseupgrade':call(B(),'upgrade');break;
   case 'basebuild':UI.open('build');return;
   case 'basepets':UI.open('pets');return;
   case 'ordst':S.ordSt=v;break;
   case 'ordadd':{const pw=PW();if(pw){const rc=typeof RECIPES!=='undefined'?RECIPES.find(r=>r.id==v):null;call(pw,'addOrder',(rc&&rc.id)||v,+d.n||1);sfx('pick');}break;}
   case 'ordrm':call(PW(),'removeOrder',+v);break;
   case 'petrel2':{
    const now=Date.now();
    if(S.relPet==v&&now-S.relT<4000){S.relPet=null;if(typeof petReleaseNow==='function')petReleaseNow(v);else{const i=pets().findIndex(x=>x.id==v);if(i>=0){G.pets.splice(i,1);UI.toast('펫을 야생으로 돌려보냈다.');}}}
    else{S.relPet=v;S.relT=now;setTimeout(()=>{if(S.relPet==v&&Date.now()-S.relT>=3900){S.relPet=null;if(UI.tab=='pets'){UI.keepScroll=true;UI.dirty();}}},4000);}
    break;}
  }
 }

 /* ---------- 화면 갱신 ----------
    구조가 바뀔 때(펫 추가·제거·배치, 상자 칸 수, 주문 목록 등)만 패널을 다시 그린다.
    진행 막대·포만 막대·상태 글자·상자 칸·재료 개수는 data-live 자리를 제자리에서 고쳐 스크롤과 눌림을 지킨다. */
 let CUR={};const LV=new Map();
 function liveVals(tab){
  const v={};
  if(tab=='base'){
   const c=core();
   for(const p of (call(B(),'stationed')||[])){v['st:'+p.id]={t:stateText(p)};v['fl:'+p.id]=fullV(p);v['fn:'+p.id]={t:String(Math.round(fullV(p).w))};}
   if(c&&c.data){
    const inv=c.data.inv||[];v.chest={h:chestGrid(inv)};v.chestn={t:chestN(inv)};v.bag={h:bagGrid()};
    (c.data.orders||[]).forEach((o,i)=>{const n=num(o.n,1),dn=num(o.done,0);v['op:'+i]={w:Math.round(Math.max(0,Math.min(1,dn/Math.max(1,n)))*100)};v['on:'+i]={t:dn+'/'+n};});
    const pw=PW();
    for(const st of ORDER_ST)for(const r of (call(pw,'orderable',st)||[]))for(const[k,n]of Object.entries(r.ins||{})){if(k[0]=='#'||!ITEMS[k])continue;const have=num(call(B(),'have',k),0);v['ing:'+r.id+':'+k]={c:have>=n?'ok':'no'};v['ingt:'+r.id+':'+k]={t:have+'/'+n};}
   }
  }else{
   for(const p of pets()){v['ps:'+p.id]={t:p.base?'거점 배치 · '+stateText(p):(p.follow?'따라오는 중':'대기 위치 유지')};v['px:'+p.id]={t:String(p.exp||0)};}
  }
  return v;
 }
 function applyLive(tab){
  const root=UI.panel;if(!root)return;const v=liveVals(tab);
  for(const k in v){const js=JSON.stringify(v[k]);if(LV.get(k)===js)continue;LV.set(k,js);
   const o=v[k],e=root.querySelector('[data-live="'+k.replace(/"/g,'\\"')+'"]');if(!e)continue;
   if('t' in o&&e.textContent!==o.t)e.textContent=o.t;
   if('w' in o)e.style.width=o.w+'%';
   if('bg' in o)e.style.background=o.bg;
   if('h' in o)e.innerHTML=o.h;
   if('c' in o){e.classList.toggle('ok',o.c=='ok');e.classList.toggle('no',o.c=='no');}}
 }
 /* 구조 서명: 값이 아니라 목록의 모양만 담는다 */
 let sig='',acc=0,down=false,bsig='';
 function structure(tab){
  let s=(inRoom()?'R':'')+'|';const c=core();
  for(const p of pets())s+=[p.id,p.base?1:0,p.follow?1:0,p.job,p.level,p.name,p.speciesId].join(',')+';';
  s+='|'+(c?1:0)+'|'+UI.st.relPet+'|'+(UI.st.putT?1:0);
  if(tab=='base'&&c&&c.data){const inv=c.data.inv||[];s+='|'+c.data.level+'|'+inv.length+'|'+(call(B(),'maxPets'))+'|'+UI.st.ordSt+'|';for(const o of (c.data.orders||[]))s+=o.rec+':'+o.n+',';
   const cost=call(B(),'upgradeCost');s+='|'+(cost&&typeof INV!=='undefined'?(INV.has(cost)?1:0):'-');
   const pw=PW(),st=call(pw,'stations');s+='|'+(Array.isArray(st)?st.join(','):'');}
  if(tab=='pets'){for(const n of (typeof PET_NETS!=='undefined'?PET_NETS:[]))s+=(INV.has(n.cost)?1:0)+':'+INV.count(n.id)+',';}
  return s;
 }
 function sync(dt){
  if(typeof TABKEY!=='undefined'&&TABKEY.KeyH!=='base')TABKEY.KeyH='base'; /* 단축키 H (main.js 의 const 객체에 항목 추가) */
  if(typeof G==='undefined'||!G)return;
  acc+=dt;if(acc<.5)return;acc=0;
  const tab=UI.tab,open=tab=='base'||tab=='pets';
  if(open&&!down){
   if(tab=='base'){const c=core();if(c&&c.data&&c.data.inv)UI.st.store=c;} /* 방 동기화로 상자 객체가 바뀌어도 늘 현재 것을 가리킨다 */
   const s=tab+structure(tab);
   if(s!==sig){sig=s;UI.keepScroll=true;UI.dirty();}else applyLive(tab);
  }
  const bs=(core()?(call(B(),'stationed')||[]).length+'/'+num(call(B(),'maxPets'),0):'')+'|'+pets().length;
  if(bs!==bsig){bsig=bs;const m=document.getElementById('menubtns');if(m){
   const bb=m.querySelector('button[data-tab=base]'),pb=m.querySelector('button[data-tab=pets]');
   const set=(btn,t)=>{if(!btn)return;let i=btn.querySelector('.pbadge');if(!t){if(i)i.remove();return;}if(!i){i=document.createElement('i');i.className='pbadge';btn.appendChild(i);}i.textContent=t;};
   set(bb,core()?bs.split('|')[0]:'');set(pb,pets().length?String(pets().length):'');}}
 }
 if(typeof window!=='undefined'){
  window.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('#panel'))down=true;},true);
  window.addEventListener('pointerup',()=>{down=false;},true);
  window.addEventListener('pointercancel',()=>{down=false;},true);
 }

 /* ---------- 월드: 구역 윤곽선 (단계 픽셀, 단색, 투명 번짐 없음) ---------- */
 function zoneInfo(){
  const pl=typeof RT!=='undefined'&&RT.place;
  if(UI.tab=='base'&&core()){const z=call(B(),'zoneTiles');if(z)return{inside:(tx,ty)=>!!call(B(),'inZone',tx*TS+TS/2,ty*TS+TS/2),x:z.x,y:z.y,r:z.r};}
  if(pl&&pl.id=='basecore'&&!pl.move&&pl.x!=null){
   const d=BLD.basecore,cx=pl.x+d.w/2,cy=pl.y+d.h/2,r=Math.max(1,num(call(B(),'radius'),12)||12);
   return{inside:(tx,ty)=>Math.hypot(tx+.5-cx,ty+.5-cy)<=r,x:cx,y:cy,r};
  }
  return null;
 }
 function drawWorld(){
  try{
   if(typeof G==='undefined'||!G||G.lk!='s')return;
   const z=zoneInfo();if(!z)return;
   const R0=Math.ceil(z.r)+1,x0=Math.floor(z.x)-R0,y0=Math.floor(z.y)-R0,n=R0*2+1,ins=new Uint8Array(n*n);
   for(let j=0;j<n;j++)for(let i=0;i<n;i++)ins[j*n+i]=z.inside(x0+i,y0+j)?1:0;
   const at=(i,j)=>i<0||j<0||i>=n||j>=n?0:ins[j*n+i];
   const rects=[];
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){if(!ins[j*n+i])continue;
    const px=(x0+i)*TS,py=(y0+j)*TS,dash=((x0+i+y0+j)&1)==0; /* 타일마다 번갈아 점선 */
    if(!dash)continue;
    if(!at(i,j-1))rects.push([px,py,TS,1]);
    if(!at(i,j+1))rects.push([px,py+TS-1,TS,1]);
    if(!at(i-1,j))rects.push([px,py,1,TS]);
    if(!at(i+1,j))rects.push([px+TS-1,py,1,TS]);
   }
   CX.fillStyle='#0e1019';for(const[x,y,w,h]of rects)CX.fillRect(x-1,y-1,w+2,h+2);
   CX.fillStyle='#8cc8f0';for(const[x,y,w,h]of rects)CX.fillRect(x,y,w,h);
  }catch(e){}
 }

 /* ---------- 월드: 펫 상태 말풍선 ---------- */
 const BUB=new Map();
 const ZG=['11111','00010','00100','01000','11111'];
 function bubbleCanvas(kind,job){
  const key=kind+(job||'');let c=BUB.get(key);if(c)return c;
  const W=18,H=22;c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const edge=kind=='hungry'?'#e8706a':kind=='full'?'#8cc8f0':'#444c68';
  g.fillStyle='#0e1019';g.fillRect(1,0,W-2,18);g.fillRect(0,1,W,16);
  g.fillStyle=edge;g.fillRect(2,1,W-4,16);g.fillRect(1,2,W-2,14);
  g.fillStyle='#1a1e2c';g.fillRect(2,2,W-4,14);
  g.fillStyle='#0e1019';g.fillRect(7,18,4,1);g.fillRect(8,19,2,1); // 꼬리
  g.fillStyle=edge;g.fillRect(8,17,2,1);g.fillRect(8,18,2,1);
  if(kind=='sleep'){g.fillStyle='#cdd2e0';const put=(ox,oy,A)=>{for(let y=0;y<A.length;y++)for(let x=0;x<A[y].length;x++)if(A[y][x]=='1')g.fillRect(ox+x,oy+y,1,1);};put(3,8,ZG);put(10,4,['111','010','111']);}
  else{let ic=kind=='hungry'?'ic:berry':kind=='full'?'ic:bag':(JOB_IC[job]||'ic:stone');
   try{const s=SPR.get(ic);const w=s.width||16;g.imageSmoothingEnabled=false;g.drawImage(s,1,1,16,16);}catch(e){}}
  BUB.set(key,c);return c;
 }
 function bubble(pet,x,y){
  try{
   if(!pet||!pet.base||typeof CX==='undefined')return;
   const cur=pet.cur||{};let kind=null,job=null;
   if(pet.state=='hungry'||num(pet.full,100)<=0)kind='hungry';
   else if(cur.full)kind='full';
   else if(pet.state=='sleep')kind='sleep';
   else if(pet.state=='work'){kind='job';job=cur.job||(pet.job&&pet.job!='auto'?pet.job:null);if(!job){const a=apt(pet);let bv=-1;for(const j of jobs()){const v=aptOf(a,j);if(v>bv){bv=v;job=j;}}}}
   if(!kind)return;
   const c=bubbleCanvas(kind,job),bob=Math.round(Math.sin(RT.time*3+(pet.x||0))*1);
   CX.drawImage(c,Math.round(x-9),Math.round(y-22+bob));
  }catch(e){}
 }

 /* ---------- 첫 포획 안내 ---------- */
 function firstCapture(pet){
  try{
   if(!G||!G.flags||G.flags.petBaseHint)return;G.flags.petBaseHint=1;
   UI.toast(core()?'펫을 얻었다. 거점 메뉴(H)에서 일을 맡길 수 있다':'펫을 얻었다. 건축 메뉴(B)에서 거점 핵심을 지으면 펫이 일을 대신한다','big');
  }catch(e){}
 }

 return{P_base,P_pets,act,sync,drawWorld,bubble,firstCapture,petImg,stateText};
})();
UI.P_base=function(){return PETUI.P_base();};
UI.P_pets=function(){return PETUI.P_pets();};
