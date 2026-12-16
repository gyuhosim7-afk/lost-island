'use strict';
/* ===== 탈것 (동행 펫 타기) =====
   G.p.mount = 타고 있는 펫 id (저장에 그대로 남는다). 종류는 PETS.mountOf(c) 가 정한다.
   ground: 땅 위 빠르게 / swim: 깊은 물도 건넘, 물에서 빠름 / fly: 물·장애물 무시 (지도 안에서만)
   지하(G.lk!='s'), 멀티플레이 방(NET.room), 잠·쓰러짐 중에는 자동으로 내린다. 타는 동안 도구·공격 금지. */
const MOUNT_FALLBACK={ // PETS.mountOf 가 아직 없을 때 쓰는 이름표
 '별빛 사슴':'ground','서리 늑대':'ground','그림자 표범':'ground','갈기 사자':'ground','유니콘':'ground','오로라 순록':'ground',
 '해룡 새끼':'swim','고대 거북':'swim','보라 비룡':'fly','고대 용':'fly','불사조':'fly','태초의 새':'fly'};
const MOUNT_SPD={ground:1.7,swim:1.3,fly:2.0};
const MOUNT={
 S:2,_g:null,ft:0,lx:0,ly:0,mv:false,
 /* 종 → {kind,spd,h} 또는 null */
 of(c){
  if(!c||!c.cre)return null;let m=null;
  if(typeof PETS!='undefined'&&typeof PETS.mountOf=='function'){
   try{m=PETS.mountOf(c);}catch(e){m=null;}
   if(!m)try{m=PETS.mountOf(c.id);}catch(e){m=null;}
  }else{const k=MOUNT_FALLBACK[c.n];if(k)m={kind:k,spd:MOUNT_SPD[k],h:0};}
  if(!m||!MOUNT_SPD[m.kind])return null;
  return{kind:m.kind,spd:+m.spd||MOUNT_SPD[m.kind],h:+m.h||0};},
 petOf(id){return(G&&G.pets||[]).find(p=>p.id==id)||null;},
 pet(){return G&&G.p&&G.p.mount?this.petOf(G.p.mount):null;},
 get on(){return!!this.pet();},
 info(){const p=this.pet();return p?this.of(COLL_BY_ID[p.speciesId]):null;},
 get kind(){const m=this.info();return m?m.kind:null;},
 /* 탈 수 있는지: 사유 문자열(불가) 또는 '' */
 why(pet){
  if(!G||!pet)return'펫이 없어.';
  const c=COLL_BY_ID[pet.speciesId];if(!this.of(c))return(pet.name||'이 펫')+'은(는) 태울 수 없어.';
  if(G.lk!='s')return'땅속에서는 못 타.';
  if(!this.room()&&(pet.base||!pet.follow))return'따라오는 펫만 탈 수 있어.'; // 방에서는 보관 중인 펫도 불러 탄다
  const p=G.p;if(p.dead||p.sleeping)return'지금은 못 타.';
  return'';},
 room(){return false;}, // 방에서도 혼자일 때와 같은 규칙 (펫이 따라오고 거점에서 일한다)
 can(pet){if(typeof pet=='string')pet=this.petOf(pet);return!!pet&&!this.why(pet);},
 ride(id){
  const pet=this.petOf(id),w=this.why(pet);
  if(w){UI.toast(w,'warn');return false;}
  if(G.p.mount&&G.p.mount!=id)this.off(true);
  G.p.mount=id;RT.fish=null;G.p.act=null;G.p.anim='idle';
  this.sync(pet);UI.toast(pet.name+' 타고 간다! (T: 내리기)','ok');if(typeof sfx=='function')sfx('pick');this.ui();UI.dirty();return true;},
 off(quiet){
  if(!G||!G.p||!G.p.mount)return false;
  const pet=this.pet();G.p.mount=null;
  this.land();
  if(pet){pet.lk=G.lk;pet.x=G.p.x-14;pet.y=G.p.y+4;pet.state='idle';
   if(!boxFree(pet.x,pet.y,4,'cre')){pet.x=G.p.x;pet.y=G.p.y;}}
  if(!quiet)UI.toast('내렸어.');this.ui();UI.dirty();return true;},
 toggle(id){if(this.on){const same=!id||G.p.mount==id;this.off();if(same)return;}
  if(!id){const pt=this.first();if(!pt){UI.toast('탈 수 있는 펫이 따라오고 있지 않아.','warn');return;}id=pt.id;}
  this.ride(id);},
 /* 따라오는 펫 중 탈 수 있는 첫 펫 */
 first(){const r=this.room();return(G&&G.pets||[]).find(p=>(r||p.follow&&!p.base)&&this.of(COLL_BY_ID[p.speciesId]))||null;},
 /* 막힌 칸(물·벽·장애물)에서 내리면 가까운 걸을 수 있는 땅으로 */
 okTile(L,tx,ty){if(!L.in(tx,ty))return false;const t=L.tile(tx,ty);
  if((t==T.WATER||t==T.POND||t==T.DEEP)&&!(G.lk=='s'&&bldOnWater(tx,ty)))return false;
  return boxFree(tx*TS+8,ty*TS+14,4,'p');},
 land(){
  const p=G.p,L=curL(),tx=Math.floor(p.x/TS),ty=Math.floor((p.y-.01)/TS);
  if(boxFree(p.x,p.y,4,'p')&&this.okTile(L,tx,ty))return;
  for(let r=1;r<=40;r++){let best=null,bd=1e9;
   for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!=r)continue;
    if(this.okTile(L,tx+dx,ty+dy)){const d=dx*dx+dy*dy;if(d<bd){bd=d;best=[tx+dx,ty+dy];}}}
   if(best){p.x=best[0]*TS+8;p.y=best[1]*TS+14;return;}}
  const s=surf().meta.start;p.x=s.x*TS+8;p.y=s.y*TS+15;}, // 최후의 수단
 /* 이동 속도 배율 (지형 t) */
 mul(t){const m=this.info();if(!m)return 1;const wet=(t==T.WATER||t==T.POND||t==T.DEEP);
  if(m.kind=='fly')return m.spd;
  if(m.kind=='swim')return wet?m.spd:1;
  return wet?m.spd*.55:m.spd;},
 /* game.js solidAt 훅: 플레이어가 탄 상태의 통행 판정. null 이면 기본 판정 */
 solid(L,tx,ty,t){const k=this.kind;if(!k)return null;
  if(k=='fly')return!L.in(tx,ty);
  if(k=='swim'&&t==T.DEEP)return'deep';return null;},
 sync(pet){const p=G.p;pet.lk=G.lk;pet.x=p.x;pet.y=p.y;pet.dir=p.dir;pet.state='idle';pet.cur=null;},
 tick(dt){
  if(!G||!G.p)return;
  if(this._g!==G){this._g=G;this.lx=G.p.x;this.ly=G.p.y; // 불러온 직후: 저장된 탈것 검증
   if(G.p.mount){const pet=this.pet();if(!pet||!this.of(COLL_BY_ID[pet.speciesId])||(pet.base&&!this.room())||G.lk!='s'){G.p.mount=null;this.land();}}
   this.ui();}
  if(!G.p.mount){this.btn();return;}
  const pet=this.pet(),p=G.p;
  if(!pet){G.p.mount=null;this.land();this.ui();return;}
  if(G.lk!='s'){this.off(true);UI.toast('땅속에서는 못 타. 내렸어.','warn');return;}
  if((!this.room()&&(pet.base||!pet.follow))||p.dead||p.sleeping){this.off(true);return;}
  if(this.room()){pet.base=false;pet.follow=true;}
  this.sync(pet);
  this.mv=Math.hypot(p.x-this.lx,p.y-this.ly)>.05;this.lx=p.x;this.ly=p.y;
  if(this.mv){this.ft+=dt*7;pet.ft=this.ft;pet.f=Math.floor(this.ft)%2;}else pet.f=0;
  if(p.anim=='run')p.anim='walk';
  this.btn();},
 /* 탄 모습 높이(세계 픽셀) */
 lift(c,m){const W=c.cre.W,S=this.S;let h=m.h?m.h*S:Math.round(W*S*(c.cre.arch=='snake'?.28:c.cre.arch=='turtle'?.36:.42));
  if(m.kind=='fly')h+=6+Math.round(Math.sin(RT.time*3.2)*2);return h;},
 /* render.js 훅: 내 탈것을 그리고 플레이어를 올려 그린다 */
 draw(p,lights,drawRider){
  const pet=this.pet(),c=pet&&COLL_BY_ID[pet.speciesId],m=c&&this.of(c);if(!m){drawRider(p,lights);return;}
  this.drawOn(p.x,p.y,p.dir|0,pet.f||0,c,m,lights,dy=>{const y0=p.y;p.y=y0-dy;try{drawRider(p,lights,true);}finally{p.y=y0;}});},
 /* 공통: (x,y)=발 위치. rider(dy) 는 dy 만큼 올려 그리는 함수 (net.js 다른 플레이어도 사용) */
 drawOn(x,y,dir,f,c,m,lights,rider){
  const sp=c.cre,S=this.S,W=sp.W*S,h=this.lift(c,m),fly=m.kind=='fly',air=fly?6+Math.round(Math.sin(RT.time*3.2+x*.01)*2):0;
  const sw=fly?W*.8:W;CX.globalAlpha=fly?.7:1;CX.drawImage(SPR.get('shadow'),Math.round(x-sw/2),Math.round(y-sw/4),Math.round(sw),Math.round(sw/2));CX.globalAlpha=1;
  if(lights&&(sp.feat.includes('aura')||c.rar>=4))lights.push([x,y-W/2-air,3*TS,sp.c3]);
  const img=SPR.get('cre:'+c.id+':'+(dir|0)+':'+(f|0)),dx=Math.round(x-W/2),dy=Math.round(y-W-air);
  const body=()=>CX.drawImage(img,dx,dy,W,W);body();
  // 플레이어: 부츠 아래는 탈것 몸에 가려 보이게 잘라서 올린다
  CX.save();CX.beginPath();CX.rect(x-40,y-h-air-60,80,60-7);CX.clip();try{rider(h+air);}finally{CX.restore();}
  if((dir|0)==0&&sp.arch!='turtle'){CX.save();CX.beginPath();CX.rect(dx,dy+Math.round(W*.5),W,W);CX.clip();body();CX.restore();}},
 /* net.js: 다른 플레이어 탈것 (pos 패킷의 mt=종 id, mk=종류 첫 글자) */
 peer(p){const c=p.mt&&COLL_BY_ID[p.mt];if(!c||!c.cre)return null;const m=this.of(c)||{kind:{g:'ground',s:'swim',f:'fly'}[p.mk]||'ground',spd:1,h:0};return{c,m};},
 pkt(o){const pet=this.pet();if(pet){o.mt=pet.speciesId;const k=this.kind;o.mk=k?k[0]:'g';}return o;},
 /* 펫 패널용 버튼 (petui.js 통합 시 사용) */
 panelBtn(pet){if(!pet||!this.of(COLL_BY_ID[pet.speciesId]))return'';const riding=G&&G.p&&G.p.mount==pet.id;
  const w=riding?'':this.why(pet);
  return`<button class="mini" onclick="MOUNT.toggle('${String(pet.id).replace(/[^\w-]/g,'')}');UI.dirty()"${w?' title="'+esc(w)+'"':''}>${riding?'내리기':'타기'}</button>`;},
 /* 터치 버튼 */
 _bs:null,
 btn(){const b=document.getElementById('tb-ride');if(!b)return;const on=this.on,show=on||(!!this.first()&&G.lk=='s');
  const s=(show?1:0)+(on?2:0);if(s===this._bs)return;this._bs=s;b.style.display=show?'':'none';b.textContent=on?'내리기':'타기';b.classList.toggle('on',on);},
 ui(){this._bs=null;this.btn();},
 init(){const b=document.getElementById('tb-ride');if(b)b.addEventListener('pointerdown',e=>{e.preventDefault();if(typeof initAudio=='function')initAudio();if(G)MOUNT.toggle();});
  /* 타는 동안 도구 사용·공격 금지 */
  if(typeof useSel=='function'&&!useSel._mount){const f=useSel;useSel=function(){if(MOUNT.on){if(!MOUNT._nt||RT.time-MOUNT._nt>1.2){MOUNT._nt=RT.time;UI.toast('타고 있을 땐 못 써. 내리고 해. (T)','warn');}return;}return f.apply(this,arguments);};useSel._mount=1;}}
};
MOUNT.init();
