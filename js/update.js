'use strict';
/* ===== 자동 업데이트: 배포 버전이 실제로 달라졌을 때만 한 번 적용 ===== */
const UPD={me:(document.querySelector('meta[name=build]')||{}).content||'dev',next:null,t:0,cd:0,later:0,busy:false,
 async check(){if(this.me=='dev'||location.protocol=='file:')return;try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const v=(await r.json()).v;
  if(!v||v===this.me||sessionStorage.getItem('li_upd_try')===v)return;
  if(v!==this.next){this.next=v;this.found();}}catch(e){}},
 found(){if(!this.next||sessionStorage.getItem('li_upd_try')===this.next)return;
  if(!G||!$('#game-ui').classList.contains('show')){this.apply();return;}this.cd=30;this.banner();},
 banner(){let el=$('#updbar');if(!el){el=document.createElement('div');el.id='updbar';document.body.appendChild(el);
   el.addEventListener('click',e=>{if(e.target.dataset.u=='now')this.apply();if(e.target.dataset.u=='later'){this.later=600;this.cd=0;el.remove();}});}
  el.innerHTML=`새 버전이 나왔다. <b>${Math.ceil(this.cd)}초</b> 뒤 저장하고 업데이트한다. <button data-u="now">지금 업데이트</button><button data-u="later">10분 뒤에</button>`;},
 safe(){if(!G||G.p.dead||RT.place)return false;if(RT.cre.some(c=>c.st=='chase'&&c.lk==G.lk))return false;if(RT.raid&&RT.raid.ids&&RT.raid.ids.length)return false;return true;},
 async apply(){if(this.busy||!this.next||sessionStorage.getItem('li_upd_try')===this.next)return;this.busy=true;const el=$('#updbar');if(el)el.innerHTML='저장하고 업데이트하는 중이다.';
  try{if(G){if(NET.room){await cloudSave('room:'+NET.room.code,true);sessionStorage.setItem('li_rejoin',NET.room.code);}else await saveGame(false);}}catch(e){}
  sessionStorage.setItem('li_upd_try',this.next);const u=new URL(location.href);u.searchParams.set('v',this.next);location.replace(u.toString());},
 tick(dt){this.t-=dt;if(this.later>0)this.later-=dt;
  if(this.t<=0){this.t=180;this.check();}
  if(!this.next||this.busy||sessionStorage.getItem('li_upd_try')===this.next)return;
  if(this.cd>0){if(this.safe())this.cd-=dt;const s=Math.ceil(this.cd);if(s!==this._s){this._s=s;this.banner();}if(this.cd<=0)this.apply();}
  else if(this.later<=0){this.cd=30;this.banner();}}};
addEventListener('visibilitychange',()=>{if(!document.hidden)UPD.t=0;});
/* 새로고침 전에 있던 방으로 돌아가기 */
function updRejoin(){const code=sessionStorage.getItem('li_rejoin');if(!code)return;sessionStorage.removeItem('li_rejoin');if(!NET.token||!netOn())return;
 roomJoin(code).then(()=>UI.toast('업데이트를 마쳤다. 방에 다시 들어왔다.','ok')).catch(e=>UI.toast('방에 다시 들어가지 못했다. '+e.message,'warn'));}
