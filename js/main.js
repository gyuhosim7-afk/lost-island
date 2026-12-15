'use strict';
/* ===== 시작 / 게임 루프 / 입력 ===== */
function startNew(seed){const variant=pickVariant(seed);G=newState(seed,variant);const L=genIsland(seed,variant);G.layers.s=L;const s=L.meta.start;G.p.x=s.x*TS+8;G.p.y=s.y*TS+15;G.p.dir=2;
 for(const[k,n]of[['berry',4],['bottle',2],['water_clean',2],['fiber',3]])INV.add(k,n,true);rollWeather();G.weather.k='clear';tutStart();beginGame();
 UI.story(['폭풍우가 지나간 아침, 당신은 낯선 해변에서 눈을 떴다.','배는 부서졌고, 손에 남은 것은 몇 개의 열매와 빈 병뿐.','섬 한가운데서 이상한 빛이 맥동하고 있다.','살아남아, 이 섬의 비밀을 밝혀내자.'],'시작하기');
 if(variant)setTimeout(()=>UI.toast(`희귀한 섬 발견: ${VARIANTS[variant].n} — ${VARIANTS[variant].d}`,'big'),1500);}
let autosaveTimer=0;
function beginGame(){if(!G.flags.fiberStarterFix){if(INV.count('fiber')<3){INV.add('fiber',8,true);UI.toast('섬유 8개를 보급받았습니다. 풀을 맨손으로 채집해 추가로 얻을 수 있습니다.','ok');}G.flags.fiberStarterFix=1;saveGame(false);}accDirty();$('#title').classList.remove('show');$('#game-ui').classList.add('show');rebuildBmap();RT.cre=[];RT.bugs=[];RT.nodes=[];UI.dirty();UI.drawHUD();resize();
 if(!autosaveTimer)autosaveTimer=setInterval(()=>saveGame(false),5000);}
let last=performance.now(),fpsA=0,fpsN=0,FPS=60;
function loop(t){const last0=last,dt=Math.min(.05,(t-last)/1000);last=t;if(G){try{update(dt);if(typeof MOUNT!='undefined')MOUNT.tick(dt);FXR.update(dt);UI.update(dt);netTick(dt);}catch(e){console.error(e);}}UPD.tick(dt);render();perfTick((t-last0)/1000);
 if(G){CX.setTransform(1,0,0,1,0,0);drawFloats();}fpsA+=dt;fpsN++;if(fpsA>1){FPS=Math.round(fpsN/fpsA);fpsA=0;fpsN=0;}requestAnimationFrame(loop);}
function drawFloats(){CX.font='bold 12px "Galmuri11",monospace';CX.textAlign='center';for(const f of RT.floats){const x=Math.round((f.x-RT.cam.x)*SCALE),y=Math.round((f.y-RT.cam.y)*SCALE-f.t*10);CX.globalAlpha=1-f.t/1.3;CX.lineWidth=4;CX.lineJoin='miter';CX.strokeStyle='#0e1019';CX.strokeText(f.s,x,y);CX.fillStyle=f.col;CX.fillText(f.s,x,y);}CX.globalAlpha=1;CX.textAlign='left';}
/* 입력 */
const TABKEY={KeyI:'inv',KeyC:'craft',KeyB:'build',KeyP:'pets',KeyH:'base',KeyK:'dex',KeyR:'research',KeyM:'map',Tab:'inv'};
addEventListener('keydown',e=>{if(!G||e.target.tagName=='INPUT')return;initAudio();RT.keys[e.code]=true;const k=e.code;
 if(UI.storyOn){if(k=='Enter'||k=='Space'||k=='Escape'){$('#story button')?.click();}e.preventDefault();return;}
 if(k=='Enter'&&NET.room&&!UI.tab){openChat();e.preventDefault();return;}
 if(k=='Escape'){if(RT.place||RT.demolish||RT.moveMode)UI.cancelPlace();else if(UI.tab)UI.close();else UI.open('settings');e.preventDefault();return;}
 if(RT.place&&k=='KeyR'){UI.rotate();return;}
 if(TABKEY[k]){UI.toggle(TABKEY[k]);e.preventDefault();return;}
 if(UI.tab)return;
 if(/^Digit[1-8]$/.test(k)){G.p.sel=+k[5]-1;UI.dirty();}
 if(k=='Space'||k=='KeyJ'){if(!e.repeat)useSel();e.preventDefault();}
 if(k=='KeyE'&&e.shiftKey){if(!e.repeat&&!UI.tab&&!RT.place){const tg=findTarget();if(tg.bld)UI.pickupBld(tg.bld);else UI.toast('옮길 건물 가까이에서 Shift+E를 누른다.');}e.preventDefault();return;}
 if(k=='KeyT'){if(!e.repeat&&typeof MOUNT!='undefined')MOUNT.toggle();e.preventDefault();return;}
 if(k=='KeyE'||k=='KeyF'){if(!e.repeat)interact();}
 if(k=='KeyQ'){const s=INV.sel();if(s){INV.remove(s.id,1);dropItem(s.id,1);RT.drops[RT.drops.length-1].t=RT.time+1;}}});
addEventListener('keyup',e=>{RT.keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in RT.keys)RT.keys[k]=false;});
function canvasInput(){const m=RT.mouse;
 CV.addEventListener('pointermove',e=>{m.x=e.clientX;m.y=e.clientY;m.wx=RT.cam.x+e.clientX/SCALE;m.wy=RT.cam.y+e.clientY/SCALE;m.in=true;});
 CV.addEventListener('pointerdown',e=>{if(!G)return;initAudio();m.x=e.clientX;m.y=e.clientY;m.wx=RT.cam.x+e.clientX/SCALE;m.wy=RT.cam.y+e.clientY/SCALE;if(UI.blocking())return;
  if(RT.place||RT.demolish||RT.moveMode){if(e.pointerType=='mouse'||!RT.place)UI.confirmPlace();return;}
  if(e.pointerType!='mouse')return; // 터치는 버튼으로 조작
  const dx=m.wx-G.p.x,dy=m.wy-(G.p.y-8);if(Math.hypot(dx,dy)>6&&!G.p.act)G.p.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?1:3):(dy<0?2:0);
  if(e.button==2)interact();else if(e.button==0)useSel();});
 CV.addEventListener('contextmenu',e=>e.preventDefault());
 CV.addEventListener('wheel',e=>{if(!G||UI.blocking())return;if(RT.place&&e.shiftKey){UI.rotate();return;}G.p.sel=(G.p.sel+(e.deltaY>0?1:7))%8;UI.dirty();},{passive:true});}
/* 타이틀 */
async function boot(){CV=$('#game');CX=CV.getContext('2d');VOL=+(localStorage.getItem('li_vol')??.5);ZOOM=+(localStorage.getItem('li_zoom')??1);resize();addEventListener('resize',resize);canvasInput();UI.init();
 idb().catch(e=>console.error('Save database unavailable',e));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&G)saveGame(false);});addEventListener('pagehide',()=>{if(G)saveGame(false);});addEventListener('beforeunload',()=>{if(G)saveGame(false);});
 const qs=new URLSearchParams(location.search);$('#seed').value=qs.get('seed')||Math.floor(Math.random()*999999);
 $('#btn-rand').onclick=()=>{$('#seed').value=Math.floor(Math.random()*999999);};
 $('#btn-new').onclick=async()=>{initAudio();try{const v=$('#seed').value.trim()||String(Math.random());const seed=/^\\d+$/.test(v)?+v:strSeed(v);$('#btn-new').disabled=$('#btn-cont').disabled=true;await startAccountRoom('new',seed);}catch(e){if(e.status==401)netLogout();UI.toast('새 게임 시작 실패: '+e.message,'warn');onlineUI();}};
 $('#btn-cont').onclick=async()=>{initAudio();try{$('#btn-new').disabled=$('#btn-cont').disabled=true;await startAccountRoom('continue');}catch(e){if(e.status==401)netLogout();UI.toast('이어하기 실패: '+e.message,'warn');onlineUI();}};
 onlineUI();drawTitleBg();requestAnimationFrame(loop);updRejoin();
 if(qs.has('autostart')){startNew(+$('#seed').value);}}
function drawTitleBg(){const c=$('#titlebg'),g=c.getContext('2d');c.width=320;c.height=180;g.imageSmoothingEnabled=false;
 for(let y=0;y<12;y++)for(let x=0;x<20;x++){const d=Math.hypot(x-10,(y-7)*1.6);const t=d<5?'grass':d<6.5?'sand':'water';g.drawImage(SPR.get('tile:'+t+':'+((x*7+y*3)%3)+(t=='grass'?':summer':'')),x*16,y*16);}
 const put=(k,x,y)=>{const i=SPR.get(k);g.drawImage(i,x-i.width/2,y-i.height);};put('palm:1',100,120);put('tree:2:summer',200,100);put('bigtree:summer',160,110);put('rock:0',130,140);put('berrybush:summer:1',190,140);put('wreck',250,160);
 const[sx,sy]=playerFrame('idle',0,0);g.drawImage(SPR.get('player'),sx,sy,24,28,150,125,24,28);}
boot();
