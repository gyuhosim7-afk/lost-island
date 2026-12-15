'use strict';
/* ===== 펫 포획 · 동행 · 거점 작업 (기존 야생 생물 스프라이트 재사용) ===== */
const PET_NETS=[
 {id:'pet_net_fiber',name:'섬유 포획망',tier:0,cost:{fiber:8,rope:3,wood:2}},
 {id:'pet_net_stone',name:'돌테 포획망',tier:1,cost:{stone:8,rope:4,fiber:4}},
 {id:'pet_net_iron',name:'철테 포획망',tier:2,cost:{iron:4,leather:2,rope:4}},
 {id:'pet_net_gold',name:'황금 포획망',tier:3,cost:{gold:3,iron:2,leather:3}},
 {id:'pet_net_crystal',name:'수정 포획망',tier:4,cost:{polished_crystal:2,gold:2,rope:4}},
 {id:'pet_net_meteor',name:'운철 포획망',tier:5,cost:{steel:3,meteor_ore:4,polished_crystal:1}},
 {id:'pet_net_void',name:'공허 포획망',tier:6,cost:{c_void_crystal:2,steel:4,polished_crystal:2}}
];
for(const n of PET_NETS){
 if(!ITEMS[n.id])TOOL(n.id,n.name,'net:iron','petnet',n.tier,{desc:'체력이 낮아진 야생 생물에게 던져 포획한다.'});
 Object.assign(ITEMS[n.id],{petNet:true,netTier:n.tier,desc:'야생 생물의 체력이 35% 이하일 때 포획을 시도한다.'});
}
const PET_TASKS={idle:'대기',logging:'벌목',mining:'채광',farming:'농사',gathering:'채집'};
function petChance(c,tier){
 const base=[88,74,58,40,24,12,1][c.rar]||1;
 const bonus=[0,2,3,4,5,6,4][c.rar]||0;
 return Math.min(95,base+bonus*tier/6);
}
function tryCapture(cre,it){
 if(!cre||!it||!it.petNet)return false;
 const max=cre.sp.hp||1,ratio=cre.hp/max;
 if(ratio>.35){UI.toast('아직 생물이 강하다. 체력을 35% 이하로 낮춰야 한다.','warn');return true;}
 const tier=it.netTier||0,chance=petChance(cre.c,tier);
 INV.remove(it.id,1);
 if(Math.random()*100<chance){
  const id='pet_'+(G.petSeq||1);G.petSeq=(G.petSeq||1)+1;
  G.pets=G.pets||[];
  G.pets.push({id,speciesId:cre.c.id,name:cre.c.n,level:1,exp:0,task:'idle',follow:true,x:cre.x,y:cre.y,lk:cre.lk,workT:0,dir:cre.dir||0,f:0,ft:0});
  RT.cre.splice(RT.cre.indexOf(cre),1);
  if(!G.dex[cre.c.id])discover(cre.c.id);
  UI.toast(cre.c.n+' 포획 성공! 펫 관리에서 작업을 지정할 수 있다.','big');sfx('pick');
 }else{
  UI.toast('포획망이 빗나갔다! ('+Math.round(chance)+'%)','warn');sfx('swish');
 }
 UI.dirty();return true;
}
function craftPetNet(id){
 const n=PET_NETS.find(x=>x.id==id);if(!n)return;
 if(!INV.has(n.cost)){UI.toast('재료가 부족하다.','warn');return;}
 for(const[k,v]of Object.entries(n.cost))INV.remove(k,v);
 INV.add(n.id,1);UI.toast(n.name+' 제작 완료','ok');sfx('craft');
}
function petTask(id,task){const p=(G.pets||[]).find(x=>x.id==id);if(!p||!(task in PET_TASKS))return;p.task=task;p.workT=0;UI.toast(p.name+' · '+PET_TASKS[task]+' 시작');}
function petFollow(id){const p=(G.pets||[]).find(x=>x.id==id);if(!p)return;p.follow=!p.follow;UI.toast(p.name+(p.follow?'이(가) 따라온다.':'이(가) 제자리에 머문다.'));}
function petRelease(id){const i=(G.pets||[]).findIndex(x=>x.id==id);if(i<0)return;const p=G.pets[i];if(!confirm(p.name+'을(를) 야생으로 돌려보낼까?'))return;G.pets.splice(i,1);UI.toast('펫을 야생으로 돌려보냈다.');}
function petsTick(dt){
 if(!G||!G.pets)return;
 for(const p of G.pets){
  const c=COLL_BY_ID[p.speciesId];if(!c||!c.cre)continue;
  if(p.follow&&!G.p.dead){
   if(p.lk!=G.lk){p.lk=G.lk;p.x=G.p.x-14;p.y=G.p.y+10;}
   const dx=G.p.x-p.x,dy=G.p.y-p.y,d=Math.hypot(dx,dy);
   if(d>30){const sp=Math.min(d-22,Math.max(0,c.cre.spd*22))*dt, vx=dx/d*sp,vy=dy/d*sp;moveEnt(p,vx,vy,Math.max(3,c.cre.W*.18),'cre');p.dir=Math.abs(vx)>Math.abs(vy)?(vx<0?1:3):(vy<0?2:0);p.ft=(p.ft||0)+dt*7;p.f=Math.floor(p.ft)%2;}
  }
  if(p.task&&p.task!='idle'&&G.blds.length){
   p.workT=(p.workT||0)+dt;
   if(p.workT>=35){p.workT=0;const bonus=Math.min(2,Math.floor((p.level||1)/5));
    if(p.task=='logging'){INV.add('wood',2+bonus);if(Math.random()<.35)INV.add('fiber',1);}
    if(p.task=='mining'){INV.add('stone',2+bonus);if(Math.random()<.18)INV.add('iron_ore',1);}
    if(p.task=='farming'){INV.add('berry',1+Math.floor(bonus/2));if(Math.random()<.25)INV.add('potato',1);}
    if(p.task=='gathering'){INV.add('fiber',2+bonus);if(Math.random()<.2)INV.add('herb',1);}
    p.exp=(p.exp||0)+1;if(p.exp>=5){p.exp=0;p.level=(p.level||1)+1;UI.toast(p.name+' 레벨 업! Lv.'+p.level,'ok');}
    if(UI.tab=='pets')UI.dirty();
   }
  }
 }
}
UI.P_pets=function(){
 const pets=G.pets||[];let h='<p class="dim">기존 섬 생물을 포획해 동행시키거나 거점 작업을 맡길 수 있다. 포획은 생물 체력이 35% 이하일 때 포획망으로 시도한다.</p>';
 h+='<div class="sub">포획망 제작</div><div class="list">';
 for(const n of PET_NETS){const have=INV.count(n.id);h+=`<div class="row"><div class="rinfo"><b>${n.name}</b><div class="ings">${insHTML(n.cost)}</div><div class="dim">등급 ${n.tier+1} · 보유 ${have}</div></div><div class="rbtn"><button data-act="petcraft" data-v="${n.id}" ${INV.has(n.cost)?'':'disabled'}>제작</button></div></div>`;}
 h+='</div><div class="sub">보유 펫 ('+pets.length+')</div>';
 if(!pets.length)h+='<p class="dim">아직 포획한 펫이 없다. 야생 생물의 체력을 낮춘 뒤 포획망을 사용해 보자.</p>';
 for(const p of pets){const c=COLL_BY_ID[p.speciesId],rar=c?c.rar:0;h+=`<div class="row petrow"><div>${img('cre:'+p.speciesId+':0:0',48)}</div><div class="rinfo"><b style="color:${RARC[rar]}">${esc(p.name)}</b><div class="dim">${RARN[rar]} · Lv.${p.level||1} · 경험치 ${p.exp||0}/5</div><div class="dim">작업: ${PET_TASKS[p.task]||'대기'} · ${p.follow?'따라오는 중':'대기 위치 유지'}</div><div class="btns">${Object.entries(PET_TASKS).map(([k,n])=>`<button class="mini" data-act="pettask" data-v="${p.id}" data-task="${k}">${n}</button>`).join('')}</div><div class="btns"><button class="mini" data-act="petfollow" data-v="${p.id}">${p.follow?'따라오기 끄기':'따라오기'}</button><button class="mini danger" data-act="petrelease" data-v="${p.id}">야생으로 돌려보내기</button></div></div></div>`;}
 return h;
};
