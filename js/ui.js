'use strict';
/* ===== UI: HUD, 메뉴(인벤토리/제작/건축/도감/연구/지도/설정), 모바일 조작 ===== */
const ICU=new Map();
function icUrl(k,sil){const key=k+(sil?'#s':'');let u=ICU.get(key);if(!u){let c=SPR.get(k);if(sil)c=silhouette(c,cssv('frame')||'#444c68');u=c.toDataURL();ICU.set(key,u);}return u;}
const img=(k,sz,sil,cls='')=>`<img class="pix ${cls}" src="${icUrl(k,sil)}" style="width:${sz}px;height:${sz}px">`;
const cssv=n=>getComputedStyle(document.documentElement).getPropertyValue('--'+n).trim();
const ibox=(k,sz=32,sil)=>`<div class="bimg">${img(k,sz,sil)}</div>`;
const none=t=>`<p class="dim empty">${t}</p>`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const itemIc=id=>ITEMS[id]?ITEMS[id].ic:'ic:stone';
function insHTML(ins){return Object.entries(ins).map(([k,n])=>{let have,nm,ic;if(k[0]=='#'){have=INV.countTag(k.slice(1));nm=k=='#dye'?'염료 재료':'물고기';ic=k=='#dye'?'ic:dye:#c060ff':'ic:fishc';}else{have=INV.count(k);nm=ITEMS[k].name;ic=ITEMS[k].ic;}
 return`<span class="ing ${have>=n?'ok':'no'}" title="${esc(nm)}">${img(ic,18)}${esc(nm)} ${have}/${n}</span>`;}).join('');}
const STNAME={workbench:'작업대',campfire:'모닥불',forge:'대장간',processor:'광물 가공기',lab:'연구실',advlab:'고급 연구 시설'};
const TABS=[['inv','인벤토리','I'],['craft','제작','C'],['build','건축','B'],['pets','펫','P'],['base','거점','H'],['dex','도감','K'],['research','연구','R'],['map','지도','M'],['settings','설정','Esc']];
const UI={tab:null,_d:true,st:{craftCat:'전체',buildCat:'기본',dexCat:'all',dexReg:-1,dexSel:null,invSel:null,store:null,mapZ:2,drag:null},
 blocking(){return!!(this.tab||this.storyOn);},
 dirty(){this._d=true;},
 init(){
  this.hud=$('#hud');this.hot=$('#hotbar');this.panel=$('#panel');this.toasts=$('#toasts');this.mini=$('#mini');this.mctx=this.mini.getContext('2d');
  $('#menubtns').innerHTML=TABS.map(([k,n,h])=>`<button data-tab="${k}" title="${n} (${h})">${img(k=='inv'?'ic:bag':k=='craft'?'ic:axe:stone':k=='build'?'ic:plank':k=='pets'?'ic:heart':k=='base'?'ic:torch':k=='dex'?'ic:tablet':k=='research'?'ic:crystal:#7fe0ff':k=='map'?'ic:rope':'ic:gear',20)}<span>${n}</span></button>`).join('');
  $('#menubtns').insertAdjacentHTML('beforeend',`<button data-blk="1" id="mb-blk" title="블록 건축 (G)">${img('bw:wood:0',20)}<span>블록</span></button>`);
  $('#menubtns').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.blk){BLK.toggle();return;}this.toggle(b.dataset.tab);};
  this.mini.onclick=()=>this.toggle('map');
  this.panel.addEventListener('click',e=>this.onPanelClick(e));
  this.panel.addEventListener('input',e=>this.onPanelInput(e));
  this.panel.addEventListener('pointerdown',e=>{const s=e.target.closest('[data-slot]');if(s)this.st.drag={src:s.dataset.slot,from:s.dataset.from||'p',x:e.clientX,y:e.clientY};});
  window.addEventListener('pointerup',e=>{const d=this.st.drag;this.st.drag=null;if(!d||Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return;const t=document.elementFromPoint(e.clientX,e.clientY),s=t&&t.closest('[data-slot]');if(!s)return;this.moveSlot(d.from,+d.src,s.dataset.from||'p',+s.dataset.slot);});
  this.hot.addEventListener('click',e=>{const s=e.target.closest('[data-hs]');if(s){G.p.sel=+s.dataset.hs;this.dirty();sfx('pick');}});
  $('#placebar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;if(a=='rot')this.rotate();if(a=='ok')this.confirmPlace();if(a=='cancel')this.cancelPlace();});
  this.initTouch();},
 /* ---------- 토스트 / 발견 / 스토리 ---------- */
 toast(msg,kind=''){const d=el('div','toast '+kind,esc(msg));this.toasts.appendChild(d);while(this.toasts.children.length>5)this.toasts.firstChild.remove();setTimeout(()=>d.classList.add('out'),kind=='big'?4200:2800);setTimeout(()=>d.remove(),kind=='big'?4800:3400);},
 discQ:[],discover(c){this.discQ.push(c);if(!this.discOn)this.nextDisc();},
 nextDisc(){const c=this.discQ.shift();const box=$('#discover');if(!c){this.discOn=false;box.classList.remove('show');return;}this.discOn=true;
  box.style.setProperty('--rc',RARC[c.rar]);box.innerHTML=`<div class="dtitle">${c.rar>=4?'전설적인 발견':'새 발견'}</div><div class="dimg">${img(c.cre?'cre:'+c.id+':0:0':'coll:'+c.id,64)}</div><div class="dname">${esc(c.n)}</div><div class="drar">${RARN[c.rar]} · ${CATS[c.cat]}</div><div class="dsub">도감 No.${String(c.idx+1).padStart(3,'0')} 등록 · 연구 +${RARPTS[c.rar]}</div>`;
  box.classList.remove('show');void box.offsetWidth;box.classList.add('show');clearTimeout(this.discT);this.discT=setTimeout(()=>this.nextDisc(),c.rar>=3?3600:2400);},
 story(lines,btn='닫기'){this.storyOn=true;const o=$('#story');o.innerHTML=`<div class="sbox">${lines.map((l,i)=>`<p style="animation-delay:${i*.9}s">${esc(l)}</p>`).join('')}<button style="animation-delay:${lines.length*.9}s">${esc(btn)}</button></div>`;o.classList.add('show');
  o.querySelector('button').onclick=()=>{o.classList.remove('show');this.storyOn=false;};},
 /* ---------- 패널 ---------- */
 toggle(tab){if(this.tab==tab)this.close();else this.open(tab);},
 open(tab,station){if(!G||G.p.dead)return;if(RT.place)this.cancelPlace();if(BLK.on)BLK.toggle(false);this.tab=tab;this.st.station=station||null;if(tab!='store')this.st.store=null;if(tab=='craft'&&station)this.st.craftCat='전체';this.panel.classList.add('show');document.body.classList.add('pan');this.dirty();this.renderPanel();sfx('pick');
  for(const b of $('#menubtns').children)b.classList.toggle('on',b.dataset.tab==tab);},
 openStore(b){this.st.store=b;this.open('store');},
 close(){this.tab=null;this.panel.classList.remove('show');document.body.classList.remove('pan');this.st.store=null;for(const b of $('#menubtns').children)b.classList.remove('on');},
 renderPanel(){const t=this.tab;if(!t)return;const head=`<div class="phead"><div class="ptabs">${TABS.map(([k,n])=>`<button data-tab="${k}" class="${k==t?'on':''}">${n}</button>`).join('')}</div><button class="x" data-act="close">✕</button></div>`;
  let body='';try{body=this['P_'+t]();}catch(e){console.error(e);body='<p class="no">오류: '+esc(e.message)+'</p>';}
  const sc=this.panel.querySelector('.pbody');const keep=sc?sc.scrollTop:0;const sc2=this.panel.querySelector('.scroll2');const keep2=sc2?sc2.scrollTop:0;
  this.panel.innerHTML=`<div class="pwin pw-${t}">${head}<div class="pbody">${body}</div></div>`;const ks=this.keepScroll||(t=='base'&&sc&&!!this.panel.querySelector('.pw-base')&&this.st.baseSeen);this.st.baseSeen=t=='base';const nb=this.panel.querySelector('.pbody');if(nb&&ks)nb.scrollTop=keep;const n2=this.panel.querySelector('.scroll2');if(n2&&ks)n2.scrollTop=keep2;this.keepScroll=false;
  if(t=='map')this.drawMap();if(t=='dex'&&this.st.dexSel)this.animDex();},
 onPanelInput(e){const t=e.target;if(t.id=='vol'){VOL=+t.value/100;localStorage.setItem('li_vol',VOL);setVolumes();}if(t.id=='mvol'){MVOL=+t.value/100;localStorage.setItem('li_mvol',MVOL);setVolumes();}if(t.id=='avol'){AVOL=+t.value/100;localStorage.setItem('li_avol',AVOL);setVolumes();}if(t.id=='zoom'){ZOOM=+t.value/100;localStorage.setItem('li_zoom',ZOOM);resize();}},
 onPanelClick(e){const b=e.target.closest('[data-tab],[data-act],[data-slot]');if(!b)return;
  if(b.dataset.tab&&b.closest('.ptabs')){this.open(b.dataset.tab);return;}
  if(b.dataset.slot!=null&&!b.dataset.act){const from=b.dataset.from||'p',i=+b.dataset.slot;if(this.tab=='store'||this.tab=='base'){this.transfer(from,i);return;}this.st.invSel=i;this.keepScroll=true;this.renderPanel();return;}
  const a=b.dataset.act,v=b.dataset.v;this.keepScroll=true;
  switch(a){case'close':this.close();return;
   case'jw':jewelAct(v);return;
   case'petcraft':craftPetNet(v);break;
   case'pettask':petTask(v,b.dataset.task);break;
   case'petfollow':petFollow(v);break;
   case'petrelease':petRelease(v);break;
   case'use':{const s=G.p.inv[this.st.invSel];if(!s)break;this.useItem(s.id);break;}
   case'hold':{const i=this.st.invSel,h=G.p.sel;if(i==null)break;const inv=G.p.inv;[inv[i],inv[h]]=[inv[h],inv[i]];this.st.invSel=h;sfx('pick');break;}
   case'drop':{const s=G.p.inv[this.st.invSel];if(!s)break;const n=v=='all'?s.n:1;INV.remove(s.id,n);dropItem(s.id,n,s.f);RT.drops[RT.drops.length-1].t=RT.time+2;break;}
   case'analyze':{const s=G.p.inv[this.st.invSel];if(s)analyze(s.id);break;}
   case'analyze2':analyze(v);break;
   case'sort':{const inv=G.p.inv,cap=G.p.cap,items=inv.slice(8,cap).filter(Boolean),order=['tool','weapon','food','drink','seed','res','mat','misc','coll'];items.sort((a,b)=>order.indexOf(ITEMS[a.id].type)-order.indexOf(ITEMS[b.id].type)||(a.id<b.id?-1:1));
    const merged=[];for(const s of items){const l=merged.find(m=>m.id==s.id&&m.n<ITEMS[s.id].stack);if(l){const k=Math.min(s.n,ITEMS[s.id].stack-l.n);l.n+=k;s.n-=k;}if(s.n>0)merged.push({...s});}for(let i=8;i<cap;i++)inv[i]=merged[i-8]||null;break;}
   case'craft':{const r=RECIPES.find(r=>r.id==v),n=+b.dataset.n||1;const m=craft(r,n);if(m){sfx('craft');UI.toast(`${ITEMS[r.out].name} ×${m*r.n} 제작.`,'ok');G.flags['crafted_'+r.id]=1;}else{sfx('no');}break;}
   case'ccat':this.st.craftCat=v;break;case'bcat':this.st.buildCat=v;break;
   case'place':{const d=BLD[v];if(!INV.has(d.cost)){sfx('no');UI.toast('재료가 부족하다.','warn');break;}if(G.lk!='s'){UI.toast('동굴에서는 지을 수 없다.','warn');break;}this.close();this.startPlace(v);return;}
   case'blkmode':this.close();BLK.toggle(true);return;
   case'demolish':this.close();RT.demolish=true;RT.moveMode=false;this.showPlacebar();UI.toast('철거 모드. 건물을 누르면 재료가 돌아온다.');return;
   case'move':this.close();RT.moveMode=true;RT.demolish=false;this.showPlacebar();UI.toast('이동 모드. 옮길 건물을 누른다.');return;
   case'dcat':this.st.dexCat=v;this.st.dexSel=null;break;case'dreg':this.st.dexReg=+v;this.st.dexSel=null;break;
   case'dsel':this.st.dexSel=v;break;case'dback':this.st.dexSel=null;break;
   case'claim':claimRegion(+v);break;
   case'tech':{const t=TECHS.find(t=>t.id==v);research(t);break;}
   case'save':saveGame(true);break;
   case'cloudsave':cloudSave(NET.room?'room:'+NET.room.code:'solo');break;
   case'logout':netLogout();break;
   case'qual':QUAL=v;localStorage.setItem('li_q',v);PERF.slow=0;setLowQ(v=='low');break;
   case'newgame':if(confirm('지금 진행을 지우고 새 게임을 시작할까?')){deleteSave().then(()=>location.reload());}return;
   case'mapz':this.st.mapZ=clamp(this.st.mapZ+(+v),1,4);break;
   case'sheet':this.st.sheet=v;break;
   case'take':this.transfer('s',+v);break;
   case'stall':{const b=this.st.store;for(let i=0;i<b.data.inv.length;i++)if(b.data.inv[i])this.transfer('s',i);break;}
   case'putall':{for(let i=8;i<G.p.cap;i++){const s=G.p.inv[i];if(s&&ITEMS[s.id].type!='tool'&&ITEMS[s.id].type!='weapon')this.transfer('p',i);}break;}
   default:if(typeof PETUI!='undefined'&&PETUI.act)PETUI.act(a,v,b);
  }
  this.dirty();this.renderPanel();},
 moveSlot(fa,ia,fb,ib){const A=fa=='p'?G.p.inv:this.st.store&&this.st.store.data.inv,B=fb=='p'?G.p.inv:this.st.store&&this.st.store.data.inv;if(!A||!B)return;if(fa=='p'&&ia>=G.p.cap||fb=='p'&&ib>=G.p.cap)return;
  const a=A[ia],b=B[ib];if(a&&b&&a.id==b.id&&a!==b){const k=Math.min(a.n,ITEMS[a.id].stack-b.n);if(PERISH[a.id]&&k>0)b.f=((b.f??1)*b.n+(a.f??1)*k)/(b.n+k);b.n+=k;a.n-=k;if(!a.n)A[ia]=null;}else{A[ia]=b;B[ib]=a;}sfx('pick');this.dirty();this.keepScroll=true;this.renderPanel();},
 transfer(from,i){const b=this.st.store;if(!b)return;const src=from=='p'?G.p.inv:b.data.inv,s=src[i];if(!s)return;
  if(from=='p'){const before=s.n;const left=storeLeft(b.data.inv,s.id,s.n,s.f);s.n=left;if(!s.n)src[i]=null;if(left==before)UI.toast('보관함이 가득 찼다.','warn');}
  else{const left=INV.add(s.id,s.n,true,s.f);if(left){s.n=left;}else src[i]=null;}sfx('pick');this.dirty();this.keepScroll=true;this.renderPanel();},
 useItem(id){const it=ITEMS[id];if(!it)return;if(it.acc){equipAcc(id);return;}
  if(id=='c_rainbow_butterfly'){INV.remove(id,1);G.weather={k:'clear',until:G.time+DAY*.8,forced:1};UI.toast('무지개 나비를 날려보냈다. 하늘이 활짝 개었다!','big');FXR.screen('confetti',{palette:rarRamp(4)});return;}
  if(it.use=='bag'||it.food){const sel=G.p.sel,idx=G.p.inv.findIndex(s=>s&&s.id==id);if(it.food){if(eat(id)){UI.toast(`${it.name}을(를) 먹었다.`);}}else{G.p.sel=idx;useSel();G.p.sel=sel;}return;}
  if(it.tool||it.type=='weapon'||it.crop||id=='bottle'){const i=this.st.invSel,h=G.p.sel,inv=G.p.inv;[inv[i],inv[h]]=[inv[h],inv[i]];this.st.invSel=h;UI.toast(`${it.name}을(를) 손에 들었다.`);return;}
  UI.toast('직접 쓸 수 없다.');},
 /* ---------- 탭: 인벤토리 ---------- */
 slotHTML(s,i,from,sel){const it=s&&ITEMS[s.id];const r=it&&it.coll?COLL_BY_ID[s.id].rar:-1;return`<div class="slot ${sel?'sel':''} ${i<8&&from=='p'?'hb':''}" data-slot="${i}" data-from="${from}" ${r>=0?`style="--rc:${RARC[r]}"`:''}>${it?img(it.ic,32)+(s.n>1?`<b>${s.n}</b>`:''):''}${r>=1?'<i class="rdot"></i>':''}${PERISH[s&&s.id]?`<i class="fr fr${freshTier(s)}" style="--f:${Math.round((s.f??1)*100)}%"></i>`:''}</div>`;},
 P_inv(){const p=G.p;let h=`<div class="invwrap"><div><div class="sub">핫바</div><div class="grid g8">`;for(let i=0;i<8;i++)h+=this.slotHTML(p.inv[i],i,'p',this.st.invSel==i);h+=`</div><div class="sub">가방${p.bag?' (확장)':''} <button class="mini" data-act="sort">정리</button></div><div class="grid g8">`;
  for(let i=8;i<36;i++)h+=i<p.cap?this.slotHTML(p.inv[i],i,'p',this.st.invSel==i):'<div class="slot lock" title="잠김"></div>';h+='</div><p class="hint">끌어서 자리를 옮기고, 누르면 자세히 본다.</p></div>';
  const s=p.inv[this.st.invSel];h+='<div class="detail">';
  if(s){const it=ITEMS[s.id],c=COLL_BY_ID[s.id];h+=`<div class="big">${img(it.ic,64)}</div><h3 ${c?`style="color:${RARC[c.rar]}"`:''}>${esc(it.name)} ×${s.n}</h3>`;
   if(c)h+=`<div class="tag" style="--rc:${RARC[c.rar]}">${RARN[c.rar]} ${CATS[c.cat]}</div><p>${esc(c.desc)}</p><p class="dim">${USETXT(c.use)}</p>`;else h+=`<p>${esc(it.desc||itemDesc(it))}</p>`;
   if(it.food)h+=`<p class="dim">${foodTxt(it.food)}</p>`;if(PERISH[s.id])h+=`<p class="dim">신선도 ${Math.round((s.f??1)*100)}% · ${FRESHN[freshTier(s)]} (약 ${Math.max(0,(s.f??1)*PERISH[s.id]).toFixed(1)}일 남음)</p>`;if(it.tool)h+=`<p class="dim">${TOOLN[it.tool.kind]||'도구'} · 등급 ${it.tool.tier}</p>`;if(it.dmg)h+=`<p class="dim">공격력 ${it.dmg}</p>`;
   h+='<div class="btns">';if(it.food||it.use=='bag'||s.id=='c_rainbow_butterfly')h+=`<button data-act="use">${it.food?'먹기':'사용'}</button>`;if(it.tool||it.type=='weapon'||it.crop||s.id=='bottle'||it.light)h+=`<button data-act="hold">손에 들기</button>`;
   if(c)h+=`<button data-act="analyze">분석 (연구 +${Math.round(RARPTS[c.rar]*.8+1)})</button>`;h+=`<button data-act="drop">1개 버리기</button><button data-act="drop" data-v="all">모두 버리기</button></div>`;}
  else h+='<p class="dim empty">고른 아이템이 없다.</p>';
  h+=`<div class="stats"><div>체력 ${p.hp|0} · 허기 ${p.hun|0} · 갈증 ${p.thi|0}</div><div>체온 ${bodyC()}°C (주변 ${envTemp()|0}°C) · 피로 ${p.fat|0}</div>${p.sick>0?'<div class="warn">배탈. 허기와 갈증이 빠르게 줄어든다.</div>':''}</div></div></div>`;return h;},
 P_store(){const b=this.st.store,d=BLD[b.t];let h=`<div class="invwrap"><div><div class="sub">가방 <button class="mini" data-act="putall">모두 넣기</button></div><div class="grid g8">`;for(let i=0;i<G.p.cap;i++)h+=this.slotHTML(G.p.inv[i],i,'p');
  h+=`</div></div><div><div class="sub">${d.n} ${b.data.inv.filter(Boolean).length}/${b.data.inv.length} <button class="mini" data-act="stall">모두 꺼내기</button></div><div class="grid g8">`;for(let i=0;i<b.data.inv.length;i++)h+=this.slotHTML(b.data.inv[i],i,'s');h+=`</div>${b.data.inv.some(Boolean)?'':none('보관함이 비어 있다.')}<p class="hint">누르면 반대편으로 옮겨진다.</p></div></div>`;return h;},
 /* ---------- 탭: 제작 ---------- */
 P_craft(){const cats=['전체','도구','무기','재료','음식'];let h=`<div class="chips">${cats.map(c=>`<button data-act="ccat" data-v="${c}" class="${this.st.craftCat==c?'on':''}">${c}</button>`).join('')}</div><div class="list">`;
  const near=Object.keys(STNAME).filter(s=>stationNear(s));h=`<div class="sub">근처 시설</div><p class="dim">${near.length?near.map(s=>STNAME[s]).join(', '):'없다. 맨손으로 만들 수 있는 것만 가능하다.'}</p>`+h;
  const rs=RECIPES.filter(r=>this.st.craftCat=='전체'||r.cat==this.st.craftCat).map(r=>[r,recUnlocked(r),stationNear(r.st),INV.has(r.ins)]).sort((a,b)=>(b[1]&&b[2]&&b[3])-(a[1]&&a[2]&&a[3])||(b[1]-a[1]));
  for(const[r,un,sn,has]of rs){const it=ITEMS[r.out];const ok=un&&sn&&has;const tech=r.req&&r.req.tech&&TECHS.find(t=>t.id==r.req.tech);
   h+=`<div class="row ${ok?'':'dimrow'} ${un?'':'locked'}">${ibox(it.ic,32,!un)}<div class="rinfo"><b>${un?esc(it.name):'???'}${r.n>1?' ×'+r.n:''}</b><div class="ings">${un?insHTML(r.ins):`<span class="no">연구 필요 · ${tech?tech.n:''}</span>`}</div>${r.st?`<div class="${sn?'ok':'no'} st">시설 ${STNAME[r.st]}${sn?'':' · 근처에 없다'}</div>`:''}</div>
   <div class="rbtn"><button data-act="craft" data-v="${r.id}" ${ok?'':'disabled'}>제작</button><button data-act="craft" data-v="${r.id}" data-n="5" ${ok?'':'disabled'}>×5</button></div></div>`;}
  if(!rs.length)h+=none('만들 수 있는 것이 아직 없다.');
  return h+'</div>';},
 /* ---------- 탭: 건축 ---------- */
 P_build(){const cats=['기본','시설','고급','가구','장식','꾸미기','길/바닥'];const bs=baseStage();let h=`<div class="sub">기지 단계</div><p class="dim"><b>${['표류자','야영지','정착지','마을','개척 기지','고대 기지'][bs]}</b> (${bs}/5) · 시설을 지으면 단계가 오르고 연구가 열린다.</p>
  <div class="chips">${cats.map(c=>`<button data-act="bcat" data-v="${c}" class="${this.st.buildCat==c?'on':''}">${c}</button>`).join('')}<span class="sp"></span><button data-act="blkmode" title="블록 건축 모드 (G)">블록 (G)</button><button data-act="move">이동</button><button data-act="demolish">철거</button></div>${this.st.buildCat=='꾸미기'||this.st.buildCat=='길/바닥'?'<p class="dim">울타리·생울타리·다리는 이웃과 이어지고, 조명은 밤에 켜진다.</p>':''}<div class="list">`;
  let bn=0;for(const id in BLD){const d=BLD[id];if(d.cat!=this.st.buildCat)continue;bn++;const un=!d.req||!d.req.tech||G.techs[d.req.tech];const has=INV.has(d.cost);const cnt=G.blds.filter(b=>b.t==id).length;
   const ic=d.house?'bld:house:0':d.auto?'bld:'+id+':10':d.floor&&id!='rug'&&!d.frames?'bld:'+id:'bld:'+id+':0:0';
   h+=`<div class="row ${un&&has?'':'dimrow'}">${ibox(ic,32,!un)}<div class="rinfo"><b>${esc(d.n)}</b> <span class="dim">${d.w}×${d.h}${cnt?` · 보유 ${cnt}`:''}</span><div class="dim">${esc(d.d||'')}</div><div class="ings">${un?insHTML(d.cost):`<span class="no">연구 필요 · ${TECHS.find(t=>t.id==d.req.tech).n}</span>`}</div></div>
   <div class="rbtn"><button data-act="place" data-v="${id}" ${un&&has?'':'disabled'}>배치</button></div></div>`;}
  if(!bn)h+=none('지을 수 있는 것이 아직 없다.');
  return h+'</div><p class="hint">배치 중: R 회전 · 클릭 설치 · Esc 취소. 가구는 나무집 안에 놓는다.</p>';},
 /* ---------- 탭: 도감 ---------- */
 P_dex(){const sel=this.st.dexSel;if(sel)return this.dexDetail(COLL_BY_ID[sel]);const n=DEX.count();const cats=['all',...Object.keys(CATS)];
  let h=`<div class="dexhead"><div class="prog"><div style="width:${n/DEXN*100}%"></div><span>도감 ${n} / ${DEXN} (${(n/DEXN*100).toFixed(1)}%)</span></div></div>
  <div class="chips">${cats.map(c=>{const l=COLLS.filter(x=>c=='all'||x.cat==c),k=l.filter(x=>G.dex[x.id]).length;return`<button data-act="dcat" data-v="${c}" class="${this.st.dexCat==c?'on':''}">${c=='all'?'전체':CATS[c]} <small>${k}/${l.length}</small></button>`;}).join('')}</div>
  <div class="chips">${[-1,...REG.keys()].map(i=>`<button data-act="dreg" data-v="${i}" class="${this.st.dexReg==i?'on':''}">${i<0?'모든 지역':REG[i].n}</button>`).join('')}</div>`;
  if(this.st.dexReg>=0){const i=this.st.dexReg,l=regionDex(i),k=l.filter(c=>G.dex[c.id]).length,st=G.claimed[i];h+=`<div class="regrew">${REG[i].n} 도감 ${k}/${l.length} · 70%에 보상 · 연구 +${REGREW[i].rp}, ${Object.entries(REGREW[i].items).map(([a,b])=>ITEMS[a].name+'×'+b).join(', ')} ${st=='ready'?`<button data-act="claim" data-v="${i}">보상 받기</button>`:st=='done'?'<span class="ok">받았다</span>':''}</div>`;}
  const cell=c=>{const got=G.dex[c.id];return`<div class="dcell ${got?'got':''}" data-act="dsel" data-v="${c.id}" style="--rc:${RARC[c.rar]}" title="${got?esc(c.n):'???'}"><span class="no">${String(c.idx+1).padStart(3,'0')}</span>${img(c.cre?'cre:'+c.id+':0:0':'coll:'+c.id,36,!got)}<span class="nm">${got?esc(c.n):'???'}</span></div>`;};
  h+='<div class="dexlist scroll2">';let dn=0;
  // 종류별 묶음: 분류 제목 + 수집 수, 안에서는 희귀도 → 번호 순
  for(const cat of Object.keys(CATS)){if(this.st.dexCat!='all'&&cat!=this.st.dexCat)continue;
   const l=COLLS.filter(c=>c.cat==cat&&(this.st.dexReg<0||c.regs.includes(this.st.dexReg))).sort((a,b)=>a.rar-b.rar||a.idx-b.idx);if(!l.length)continue;
   const k=l.filter(c=>G.dex[c.id]).length;dn++;h+=`<div class="dsec"><div class="dsech">${CATS[cat]} <small>${k} / ${l.length}</small><i style="width:${k/l.length*100}%"></i></div><div class="dexgrid">${l.map(cell).join('')}</div></div>`;}
  if(!dn)h+=none('이 조건에 맞는 항목이 아직 없다.');
  return h+'</div>';},
 dexDetail(c){const d=G.dex[c.id];const key=c.cre?'cre:'+c.id+':0:0':'coll:'+c.id;let h=`<button class="mini" data-act="dback">← 목록</button><div class="dexd" style="--rc:${RARC[c.rar]}"><div class="dleft"><div class="dbig">${img(key,128,!d)}</div>`;
  if(c.cre&&d)h+=`<div class="views">${[0,1,2,3,4].map(i=>`<div>${img('cre:'+c.id+':'+i+':0',48)}<small>${['정면','왼쪽','뒷면','오른쪽','위'][i]}</small></div>`).join('')}</div><canvas id="dexanim" width="96" height="96" class="pix"></canvas>`;
  h+=`</div><div class="dright"><div class="no">No.${String(c.idx+1).padStart(3,'0')} · ${CATS[c.cat]}</div><h2>${d?esc(c.n):'???'}</h2><div class="tag">${RARN[c.rar]}</div>
  <table><tr><th>서식지</th><td>${c.regs.map(i=>REG[i].n).join(', ')}</td></tr><tr><th>발견 조건</th><td>${d||c.rar<=2?esc(condText(c)):'???'}</td></tr><tr><th>획득 방법</th><td>${esc(SRCTXT[c.src]||(c.cre?'가까이에서 관찰 (E) · 사냥하면 특수 재료':''))}</td></tr>`;
  if(c.cre)h+=`<tr><th>먹이</th><td>${{plant:'초식',meat:'육식',omni:'잡식',fish:'물고기',bug:'곤충',mineral:'광물',light:'빛'}[c.cre.diet]||c.cre.diet}</td></tr><tr><th>성향</th><td>${{shy:'겁이 많음 (도망)',curious:'호기심 (먹이를 들면 다가옴)',calm:'온순함',hostile:'적대적',territorial:'영역 의식',predator:'포식자',guard:'수호자'}[c.cre.beh]}</td></tr><tr><th>속도/체력</th><td>${c.cre.spd} / ${c.cre.hp}</td></tr>`;
  h+=`<tr><th>소지 수</th><td>${INV.count(c.id)}</td></tr>${c.use?`<tr><th>용도</th><td>${USETXT(c.use)}</td></tr>`:''}</table><p class="desc">${d?esc(c.desc):'아직 발견하지 못했다.'}</p>`;
  if(d)h+=`<div class="log"><b>발견 기록</b><br>${d.day+1}일차 ${SEASONK[d.season]} ${String(Math.floor(d.hour)).padStart(2,'0')}:${String(Math.floor(d.hour%1*60)).padStart(2,'0')} · ${d.lk=='s'?REG[d.reg]?.n||'':'지하 동굴'} · ${WEATHERS[d.w]||'동굴'} · (${d.x}, ${d.y})<br>총 ${d.cnt}회 획득</div>`;
  if(d&&INV.count(c.id))h+=`<button data-act="analyze2" data-v="${c.id}">1개 분석하기</button>`;return h+'</div></div>';},
 animDex(){const cv=$('#dexanim');if(!cv)return;const c=COLL_BY_ID[this.st.dexSel],g=cv.getContext('2d');g.imageSmoothingEnabled=false;const step=()=>{if(!cv.isConnected)return;g.clearRect(0,0,96,96);const f=Math.floor(performance.now()/180)%4,dir=Math.floor(performance.now()/1800)%4,im=SPR.get('cre:'+c.id+':'+dir+':'+f);const s=Math.floor(80/im.width);g.drawImage(im,48-im.width*s/2,90-im.height*s,im.width*s,im.height*s);requestAnimationFrame(step);};step();},
 /* ---------- 탭: 연구 ---------- */
 P_research(){const lv=rlvl(),nx=LVLT[lv]||null,pv=LVLT[lv-1]||0;let h=`<div class="rhead"><div><b>레벨 ${lv}</b> · 누적 ${G.rp} · 사용 <b class="rp">${rpAvail()}</b></div><div class="prog"><div style="width:${nx?clamp((G.rp-pv)/(nx-pv),0,1)*100:100}%"></div><span>${nx?`다음 레벨까지 ${nx-G.rp}`:'최대 레벨'}</span></div>
  <p class="dim">연구점수는 도감 등록, 수집품 분석, 퀘스트로 얻는다. 연구실과 책장이 분석 효율을 높인다.</p></div><div class="cols"><div><div class="sub">기술</div>`;
  for(const t of TECHS){const s=techState(t);h+=`<div class="row ${s=='done'?'done':''}">${ibox('ic:tablet',32)}<div class="rinfo"><b>${esc(t.n)}</b> <span class="dim">비용 ${t.cost}</span><div class="dim">${esc(t.d)}</div>${Array.isArray(s)?`<div class="no">${s.join(' · ')}</div>`:''}</div><div class="rbtn">${s=='done'?'<span class="ok">완료</span>':`<button data-act="tech" data-v="${t.id}" ${s=='ok'?'':'disabled'}>연구</button>`}</div></div>`;}
  h+='</div><div><div class="sub">수집품 분석</div>';const cs=[];for(const s of G.p.inv.slice(0,G.p.cap))if(s&&COLL_BY_ID[s.id]&&!cs.includes(s.id))cs.push(s.id);
  if(!cs.length)h+=none('분석할 수집품이 아직 없다.');for(const id of cs){const c=COLL_BY_ID[id];h+=`<div class="row slim">${ibox(ITEMS[id].ic,32)}<span style="color:${RARC[c.rar]}">${esc(c.n)} ×${INV.count(id)}</span><span class="sp"></span><button class="mini" data-act="analyze2" data-v="${id}">분석</button></div>`;}
  h+='<div class="sub">퀘스트</div>';for(const q of QUESTS){const dn=G.qdone[q.id],cur=curQuest()===q;if(!dn&&!cur)continue;h+=`<div class="quest ${dn?'done':'cur'}"><b>${esc(q.n)}${dn?' · 완료':''}</b><div class="dim">${esc(q.d)}</div></div>`;}
  if(!QUESTS.some(q=>G.qdone[q.id]||curQuest()===q))h+=none('진행 중인 퀘스트가 아직 없다.');if(!curQuest())h+='<div class="quest done"><b>모든 이야기를 마쳤다.</b></div>';else h+=`<div class="dim">남은 퀘스트 ${QUESTS.filter(q=>!G.qdone[q.id]).length-1}개</div>`;
  h+=`<div class="sub">섬의 비밀</div><div class="dim">열쇠 ${INV.count('key_ruin')}/3 · 석판 ${['c_tablet_1','c_tablet_2','c_tablet_3'].filter(t=>G.dex[t]).length}/3 · 해독 ${G.techs.origin?'완료':'아직'}</div>`;
  return h+'</div></div>';},
 /* ---------- 탭: 지도 ---------- */
 P_map(){const L=curL();return`<div class="mapwrap"><div class="mapscroll"><canvas id="bigmap" class="pix"></canvas></div><div class="maplegend"><div class="sub">범례</div><div class="chips"><button data-act="mapz" data-v="-1">−</button><button data-act="mapz" data-v="1">＋</button></div>
  ${L.depth?`<div>지하 동굴 ${L.depth}층</div>`:REG.map((r,i)=>`<div><i style="background:${r.col}"></i>${r.n} ${G.visited[i]?'· 방문':''}</div>`).join('')}
  <div class="dim">탐험  ${(L.ex.reduce((a,b)=>a+b,0)/L.ex.length*100).toFixed(1)}%</div><div class="dim">◆ 유적 ● 동굴 ★ 이벤트 ▲ 신전</div>${VARIANTS[G.variant]?`<div class="variant">${VARIANTS[G.variant].n}: ${VARIANTS[G.variant].d}</div>`:''}<div class="dim">시드: ${G.seed}</div></div></div>`;},
 drawMap(){const cv=$('#bigmap');if(!cv)return;const L=curL(),z=this.st.mapZ;cv.width=L.w*z;cv.height=L.h*z;const g=cv.getContext('2d');g.drawImage(mapImage(L,true),0,0,L.w*z,L.h*z);
  const mk=(x,y,ch,col)=>{g.fillStyle=col;g.font=`bold ${6+z*3}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.strokeStyle=cssv('ink');g.lineWidth=2;g.strokeText(ch,x*z,y*z);g.fillText(ch,x*z,y*z);};
  if(!L.depth){const m=L.meta;for(const r of m.ruins)if(L.ex[L.i(r.x,r.y)])mk(r.x,r.y,'◆',cssv('accent'));for(const c of m.caves)if(L.ex[L.i(c.x,c.y)])mk(c.x,c.y,'●',cssv('info'));if(L.ex[L.i(m.temple.x,m.temple.y)])mk(m.temple.x,m.temple.y,'▲',cssv('ok'));
   for(const k of G.markers)mk(k.x,k.y,'★',cssv('no'));for(const gv of G.graves||[])if(gv.lk=='s')mk(gv.x/TS,gv.y/TS,'✚',cssv('accent'));for(const b of G.blds)if(b.t=='house'||b.t=='campfire'||b.t=='bed')mk(b.x+1,b.y+1,b.t=='house'?'⌂':'•',cssv('textHi'));}
  else if(L.ex[L.i(L.meta.start.x,L.meta.start.y)])mk(L.meta.start.x,L.meta.start.y,'↑',cssv('textHi'));
  const[px,py]=pTile();g.fillStyle=cssv('textHi');g.strokeStyle=cssv('no');g.lineWidth=2;g.beginPath();g.arc(px*z,py*z,2+z,0,7);g.fill();g.stroke();
  const wrap=cv.parentElement;wrap.scrollLeft=px*z-wrap.clientWidth/2;wrap.scrollTop=py*z-wrap.clientHeight/2;},
 /* ---------- 탭: 설정 ---------- */
 P_settings(){let h=`<div class="cols"><div><div class="sub">소리</div><label>효과음 <input type="range" id="vol" min="0" max="100" value="${VOL*100}"></label><label>배경음악 <input type="range" id="mvol" min="0" max="100" value="${MVOL*100}"></label><label>환경음 <input type="range" id="avol" min="0" max="100" value="${AVOL*100}"></label><div class="sub">화면</div><label>확대 <input type="range" id="zoom" min="60" max="160" step="10" value="${ZOOM*100}"></label>
  <div class="btns"><span class="dim">그래픽</span> ${[['auto','자동'],['high','높음'],['low','저사양']].map(([k,n])=>`<button data-act="qual" data-v="${k}" class="${QUAL==k?'on':''}">${n}</button>`).join('')}${QUAL=='auto'&&LOWQ?'<span class="dim"> (현재 저사양)</span>':''}</div>
  ${netOn()?`<div class="sub">온라인</div><p>${NET.token?`<b>${esc(NET.name)}</b> 님으로 로그인했다${NET.room?` · 방 <b>${NET.room.code}</b> · 친구에게 코드를 알려 준다`:' · 15초마다 자동 저장'}`:'로그인하지 않았다. 시작 화면에서 로그인한다.'}</p>${NET.token?`<div class="btns"><button data-act="cloudsave">계정에 지금 저장</button>${NET.room?'':'<button data-act="logout">로그아웃</button>'}</div>`:''}`:''}
  <div class="btns"><button data-act="save">지금 저장</button><button data-act="newgame" class="danger">새 게임</button></div><p class="dim">자동 저장 30초 · 시드 ${G.seed}${G.variant?` · 변종 섬: ${VARIANTS[G.variant].n}`:''}</p>
  <div class="sub">조작법</div><table class="keys"><tr><th>WASD/방향키</th><td>이동 · Shift 달리기</td></tr><tr><th>Space / 좌클릭</th><td>도구 사용 · 공격 · 채집</td></tr><tr><th>E / 우클릭</th><td>상호작용 · 관찰 · 줍기 · 수면</td></tr><tr><th>1~8 / 휠</th><td>핫바 선택</td></tr><tr><th>I C B K R M</th><td>인벤토리·제작·건축·도감·연구·지도</td></tr><tr><th>Shift+E</th><td>건물·가구 들어 옮기기 (클릭 배치, Esc 취소)</td></tr><tr><th>G</th><td>블록 건축 모드</td></tr><tr><th>Esc</th><td>닫기 / 설정</td></tr></table>
  <p class="dim">동물을 보고 E로 관찰하며 곁에 머물면 도감에 등록된다. 곤충은 채집망, 물고기는 낚싯대를 쓴다.</p><p class="dim">버전 ${UPD.me} · 새 버전은 자동으로 적용된다.</p></div></div>`;return h;},
 /* ---------- 배치 ---------- */
 startPlace(id,move){if(move&&move.t=='basecore'&&typeof BASE!='undefined'&&!BASE.mine(move)){this.toast((move.owner||'다른 사람')+' 님의 거점 핵심은 옮길 수 없다','warn');return;}RT.place={id,rot:move?move.rot:0,move};RT.demolish=false;this.showPlacebar();},
 pickupBld(b){if(!b)return false;if(BLD[b.t].house&&G.blds.some(o=>o!==b&&!BLD[o.t].house&&bldFoot(o.t,o.x,o.y).some(([x,y])=>houseInterior(b,x,y)))){UI.toast('집 안의 가구를 먼저 옮긴다.','warn');return false;}this.startPlace(b.t,b);UI.toast(`${BLD[b.t].n} 이동 중. 놓을 곳을 누른다.`);return true;},
 showPlacebar(){$('#placebar').classList.add('show');$('#placebar').querySelector('[data-a=rot]').style.display=RT.place?'':'none';$('#placebar').querySelector('[data-a=ok]').style.display=RT.place?'':'none';},
 rotate(){if(!RT.place)return;RT.place.rot=(RT.place.rot+1)%4;sfx('pick');},
 confirmPlace(){const pl=RT.place;if(pl){if(pl.x==null)return;if(pl.move){const ok=!canPlace(pl.id,pl.x,pl.y,pl.move);if(ok){G.blds.splice(G.blds.indexOf(pl.move),1);placeBld(pl.id,pl.x,pl.y,pl.rot,pl.move);RT.place=null;RT.moveMode=false;this.hidePlacebar();}else{UI.toast(canPlace(pl.id,pl.x,pl.y,pl.move),'warn');sfx('no');}return;}
  if(placeBld(pl.id,pl.x,pl.y,pl.rot)){if(!INV.has(BLD[pl.id].cost)){RT.place=null;this.hidePlacebar();}}return;}
  const m=RT.mouse,b=bldAt(Math.floor(m.wx/TS),Math.floor(m.wy/TS));if(!b)return;
  if(RT.demolish){if(removeBld(b,true))UI.toast(`${BLD[b.t].n} 철거. 재료를 돌려받았다.`);}else if(RT.moveMode){if(BLD[b.t].house&&G.blds.some(o=>o!==b&&!BLD[o.t].house&&bldFoot(o.t,o.x,o.y).some(([x,y])=>houseInterior(b,x,y)))){UI.toast('집 안의 가구를 먼저 치운다.','warn');return;}this.startPlace(b.t,b);}},
 cancelPlace(){RT.place=null;RT.demolish=false;RT.moveMode=false;this.hidePlacebar();},
 hidePlacebar(){$('#placebar').classList.remove('show');},
 /* ---------- HUD ---------- */
 hudT:0,update(dt){if(!G)return;if(typeof PETUI!='undefined')PETUI.sync(dt);this.hudT-=dt;if(this.hudT<=0){this.hudT=.2;this.drawHUD();roomBadge();tutBox();}if(this._d){this._d=false;this.drawHot();if(this.tab&&this.tab!='map'&&!this.st.drag&&!(this.tab=='settings'))this.renderPanel();}
  this.miniT=(this.miniT||0)-dt;if(this.miniT<=0){this.miniT=.4;this.drawMini();}},
 drawHUD(){const p=G.p,h=gHour(),w=curL().depth?'cave':pWeather();const bar=(ic,v,col,lbl,warn)=>`<div class="bar ${warn?'warn':''}">${img('ui:'+ic,16)}<div class="bt"><div style="width:${clamp(v,0,100)}%;--c:${col}"></div></div><span>${lbl}</span></div>`;
  const tcol=p.tmp<25?'#5fb0ff':p.tmp>75?'#ff7040':'#7fe08a';
  const wic={clear:timeTok().n?'moon':'sun',cloudy:'cloud',rain:'rain',storm:'storm',fog:'fog',snow:'snow',blizzard:'blizzard',thunder:'thunder'}[w];
  const q=curQuest();const reg=curL().depth?`지하 동굴 ${curL().depth}층`:REG[playerReg()].n;
  this.hud.innerHTML=`<div class="bars">${bar('heart',p.hp,'#e8404a',p.hp|0,p.hp<25)}${bar('food',p.hun,'#e8a040',p.hun|0,p.hun<25)}${bar('water',p.thi,'#40a8f0',p.thi|0,p.thi<25)}${bar('temp',p.tmp,tcol,bodyC()+'°',p.tmp<20||p.tmp>80)}${bar('fatigue',100-p.fat,'#b080f0',(100-p.fat)|0,p.fat>80)}</div>
  <div class="clock">${wic?img('ui:'+wic,24):''}<div><b>${gDay()+1}일차 · ${SEASONK[gSeason()]}</b><br>${String(Math.floor(h)).padStart(2,'0')}:${String(Math.floor(h%1*6)*10).padStart(2,'0')} · ${w=='cave'?'동굴':WEATHERS[w]} · ${reg}</div></div>
  <div class="quest-t">${q?`<b>▶ ${esc(q.n)}</b><br><span>${esc(q.d)}</span>`:'<b>섬의 기원을 밝혀냈다</b>'}<br><span class="dim">도감 ${DEX.count()}/${DEXN} · 연구 ${rpAvail()}점${G.ev.active.length?' · '+G.ev.active.map(e=>EVENTS.find(x=>x.id==e.id).n).join(', '):''}</span></div>`;
  const tg=!RT.place&&!this.tab?findTarget():null;let hint='';if(tg){if(tg.obj&&OBJ[tg.obj.o].act)hint='E: '+OBJ[tg.obj.o].n;else if(tg.bld)hint='E: '+BLD[tg.bld.t].n;else if(tg.cre)hint=`E: 관찰 (${G.dex[tg.cre.c.id]?tg.cre.c.n:'???'})`;else if(tg.node)hint=`${tg.node.kind=='plant'?'E':'Space'}: ${G.dex[tg.node.id]?COLL_BY_ID[tg.node.id].n:'무언가 빛나고 있다'}`;else if(tg.obj)hint=OBJ[tg.obj.o].n;else if(tg.tile==T.POND)hint='E: 물 마시기';}
  if(G.p.sleeping)hint='E: 일어나기';$('#hint').textContent=hint;$('#hint').style.display=hint?'':'none';},
 drawHot(){const p=G.p;let h='';for(let i=0;i<8;i++){const s=p.inv[i],it=s&&ITEMS[s.id];h+=`<div class="hs ${p.sel==i?'sel':''}" data-hs="${i}"><small>${i+1}</small>${it?img(it.ic,32)+(s.n>1?`<b>${s.n}</b>`:''):''}${PERISH[s&&s.id]?`<i class="fr fr${freshTier(s)}" style="--f:${Math.round((s.f??1)*100)}%"></i>`:''}</div>`;}this.hot.innerHTML=h;
  const s=p.inv[p.sel];$('#selname').textContent=s?ITEMS[s.id].name:'맨손';},
 drawMini(){const g=this.mctx,L=curL(),W=this.mini.width,H=this.mini.height,R=40,[px,py]=pTile();g.imageSmoothingEnabled=false;g.fillStyle=cssv('ink');g.fillRect(0,0,W,H);
  const im=mapImage(L);const s=W/(R*2);g.drawImage(im,px-R,py-R,R*2,R*2,0,0,W,H);
  if(!L.depth){for(const m of G.markers){const x=(m.x-px+R)*s,y=(m.y-py+R)*s;g.fillStyle=cssv('no');g.fillRect(x-2,y-2,4,4);}const t=L.meta.temple;if(L.ex[L.i(t.x,t.y)]){g.fillStyle=cssv('ok');g.fillRect((t.x-px+R)*s-2,(t.y-py+R)*s-2,5,5);}}
  g.fillStyle=cssv('textHi');g.fillRect(W/2-2,H/2-2,4,4);g.strokeStyle=cssv('no');g.strokeRect(W/2-2.5,H/2-2.5,5,5);},
 /* ---------- 터치 ---------- */
 initTouch(){const isT='ontouchstart' in window||navigator.maxTouchPoints>0;if(!isT)return;const bd=document.body;bd.classList.add('touch');
  addEventListener('keydown',e=>{if(/^(Key[WASDEJ]|Arrow|Space|Shift)/.test(e.code))bd.classList.remove('touch');},true);
  addEventListener('touchstart',()=>bd.classList.add('touch'),{capture:true,passive:true});const jz=$('#joy'),knob=jz.querySelector('i');let id=null,cx=0,cy=0;
  jz.addEventListener('pointerdown',e=>{id=e.pointerId;const r=jz.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height/2;jz.setPointerCapture(id);mv(e);});
  const mv=e=>{if(e.pointerId!==id)return;let dx=e.clientX-cx,dy=e.clientY-cy;const m=Math.hypot(dx,dy),R=50;if(m>R){dx*=R/m;dy*=R/m;}knob.style.transform=`translate(${dx}px,${dy}px)`;RT.joy={x:dx/R,y:dy/R};};
  jz.addEventListener('pointermove',mv);const up=e=>{if(e.pointerId!==id)return;id=null;knob.style.transform='';RT.joy={x:0,y:0};};jz.addEventListener('pointerup',up);jz.addEventListener('pointercancel',up);
  const bt=(sel,fn)=>$(sel).addEventListener('pointerdown',e=>{e.preventDefault();initAudio();fn();});
  bt('#tb-use',()=>{if(RT.place||RT.demolish||RT.moveMode){this.confirmPlace();return;}useSel();});bt('#tb-act',()=>interact());bt('#tb-run',()=>{RT.runToggle=!RT.runToggle;$('#tb-run').classList.toggle('on',RT.runToggle);});}
};
function storeLeft(inv,id,n,f){return stackPut(inv,inv.length,id,n,f);}
function foodTxt(f){const m={hun:'허기',thi:'갈증',hp:'체력',fat:'피로',tmp:'체온'};return Object.entries(f).filter(([k,v])=>v).map(([k,v])=>`${m[k]} ${v>0?'+':''}${v}`).join(' · ');}
function itemDesc(it){return{res:'기본 자원. 제작과 건축에 쓰인다.',food:'먹을 수 있다.',drink:'마실 수 있다.',tool:'도구. 손에 들고 Space로 사용한다.',weapon:'무기. 손에 들고 Space로 공격한다.',seed:'농장에 심을 수 있다.',mat:'가공된 재료.',misc:'특별한 물건.'}[it.type]||'';}
/* 지도 이미지 (안개 포함) */
const MAPC={0:'#1b4c90',1:'#2f88cc',2:'#38a0c4',3:'#e8d49a',4:'#6fc35a',5:'#2f8a45',6:'#e2bf72',7:'#eef4fa',8:'#5d6b3a',9:'#8a8a92',10:'#b5a68a',11:'#3a3442',12:'#1e1a26',13:'#9a6a3a',14:'#c8b48a',15:'#8a6a48',16:'#bfe6f6',17:'#0a0a12'};
const MAPCACHE=new Map();
function mapImage(L,full){let e=MAPCACHE.get(L.key);if(!e){const[c,g]=mk(L.w,L.h);e={c,g,id:g.createImageData(L.w,L.h),t:-9};MAPCACHE.set(L.key,e);}
 if(RT.time-e.t<(full?0:1.5))return e.c;e.t=RT.time;const d=e.id.data,rgb=MAPRGB;
 for(let i=0;i<L.w*L.h;i++){const j=i*4;if(!L.ex[i]){d[j]=12;d[j+1]=14;d[j+2]=22;d[j+3]=255;continue;}let t=L.t[i];const[r,g,b]=rgb[t]||[255,0,255];const o=L.o[i];let k=o&&!OBJ[o].flat&&!OBJ[o].hidden?.8:1;d[j]=r*k;d[j+1]=g*k;d[j+2]=b*k;d[j+3]=255;}
 if(L.key=='s')for(const b of G.blds){const D=BLD[b.t];for(const[x,y]of bldFoot(b.t,b.x,b.y)){const j=L.i(x,y)*4;d[j]=D.house?200:230;d[j+1]=D.house?120:200;d[j+2]=D.house?70:150;}}
 if(L.key=='s'&&G.blk)for(const k in G.blk){const b=G.blk[k],[x,y]=k.split(',').map(Number);if(!L.in(x,y)||!L.ex[L.i(x,y)])continue;const j=L.i(x,y)*4,c=b.w?[120,80,50]:b.r?[170,90,60]:[210,170,120];d[j]=c[0];d[j+1]=c[1];d[j+2]=c[2];}
 e.g.putImageData(e.id,0,0);return e.c;}
const MAPRGB={};for(const k in MAPC){const h=MAPC[k];MAPRGB[k]=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}
