'use strict';
/* ===== 자동 업데이트 =====
   새 버전이 배포되면(version.json 이 바뀌면) 알아채고 → 저장 → 새로고침.
   타이틀 화면이면 바로, 게임 중이면 30초 안내 뒤 (전투 중·창이 열려 있으면 조금 더 기다림).
   함께하기 방에 있었다면 새로고침 뒤 같은 방으로 자동 재접속. */
const UPD={me:(document.querySelector('meta[name=build]')||{}).content||'dev',next:null,t:0,cd:0,later:0,busy:false,
 async check(){if(this.me=='dev'||location.protocol=='file:')return;try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const v=(await r.json()).v;
  if(v&&v!=this.me&&v!=this.next){this.next=v;this.found();}}catch(e){}},
 found(){if(sessionStorage.getItem('li_upd_try')==this.next)return;/* 같은 버전으로 이미 한 번 새로고침했으면 반복하지 않음 */
  if(!G||!$('#game-ui').classList.contains('show')){this.apply();return;}this.cd=30;this.banner();},
 banner(){let el=$('#updbar');if(!el){el=document.createElement('div');el.id='updbar';document.body.appendChild(el);
   el.addEventListener('click',e=>{if(e.target.dataset.u=='now')this.apply();if(e.target.dataset.u=='later'){this.later=600;this.cd=0;el.remove();}});}
  el.innerHTML=`✨ 새 버전이 나왔어요! <b>${Math.ceil(this.cd)}초</b> 뒤 저장하고 업데이트합니다. <button data-u="now">지금 업데이트</button><button data-u="later">10분 뒤에</button>`;},
 safe(){if(!G||G.p.dead||RT.place)return false;if(RT.cre.some(c=>c.st=='chase'&&c.lk==G.lk))return false;if(RT.raid&&RT.raid.ids&&RT.raid.ids.length)return false;return true;},
 async apply(){if(this.busy)return;this.busy=true;const el=$('#updbar');if(el)el.innerHTML='💾 저장하고 업데이트하는 중...';
  try{if(G){if(NET.room){await cloudSave('room:'+NET.room.code,true);sessionStorage.setItem('li_rejoin',NET.room.code);}else await saveGame(false);}}catch(e){}
  sessionStorage.setItem('li_upd_try',this.next||'');const u=new URL(location.href);u.searchParams.set('v',this.next||Date.now());location.replace(u.toString());},
 tick(dt){this.t-=dt;if(this.later>0)this.later-=dt;
  if(this.t<=0){this.t=180;this.check();}
  if(this.next&&this.cd>0&&!this.busy){if(this.safe())this.cd-=dt;const s=Math.ceil(this.cd);if(s!=this._s){this._s=s;this.banner();}if(this.cd<=0)this.apply();}
  else if(this.next&&!this.busy&&this.later<=0&&this.cd<=0){this.cd=30;this.banner();}}};
addEventListener('visibilitychange',()=>{if(!document.hidden)UPD.t=0;});
/* 새로고침 전에 있던 방으로 돌아가기 */
function updRejoin(){const code=sessionStorage.getItem('li_rejoin');if(!code)return;sessionStorage.removeItem('li_rejoin');if(!NET.token||!netOn())return;
 roomJoin(code).then(()=>UI.toast('업데이트 완료! 방에 다시 들어왔어요.','ok')).catch(e=>UI.toast('방 재접속 실패: '+e.message,'warn'));}
