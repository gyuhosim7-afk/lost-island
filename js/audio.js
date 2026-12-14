'use strict';
/* ===== 오디오: 버스 믹서 + 효과음 변주 + 적응형 배경음악 + 환경음 (모두 WebAudio로 합성) =====
   버스: 효과음/음악(→덕킹)/환경음 → 리미터 → 출력. 슬라이더 값은 제곱해서 게인으로 쓴다. */
let MVOL=+(localStorage.getItem('li_mvol')??.45),AVOL=+(localStorage.getItem('li_avol')??.5);
const AU={bus:null,noise:null,mood:null,nextBar:0,bar:0,beat:0,int:0,amb:{},timer:null};
function auGain(v){return v*v;}
function setVolumes(){if(!AU.bus)return;const t=AC.currentTime;AU.bus.sfx.gain.setTargetAtTime(auGain(VOL),t,.05);AU.bus.mus.gain.setTargetAtTime(auGain(MVOL)*.9,t,.05);AU.bus.amb.gain.setTargetAtTime(auGain(AVOL),t,.05);}
function initAudio(){if(!AC)try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return;}if(AC.state=='suspended')AC.resume();if(AU.bus)return;
 const lim=AC.createDynamicsCompressor();lim.threshold.value=-8;lim.knee.value=6;lim.ratio.value=12;lim.attack.value=.003;lim.release.value=.25;const mst=AC.createGain();mst.gain.value=4;mst.connect(lim).connect(AC.destination);
 const mk=()=>{const g=AC.createGain();g.connect(mst);return g;};const sfxB=mk(),amb=mk(),duck=mk(),mus=AC.createGain();mus.connect(duck);
 // 음악용 공간감: 짧은 피드백 딜레이
 const dl=AC.createDelay(1),fb=AC.createGain(),wet=AC.createGain(),lp=AC.createBiquadFilter();dl.delayTime.value=.33;fb.gain.value=.32;wet.gain.value=.28;lp.type='lowpass';lp.frequency.value=2200;
 const send=AC.createGain();send.connect(dl);dl.connect(lp).connect(fb).connect(dl);lp.connect(wet).connect(duck);
 AU.bus={sfx:sfxB,mus,duck,amb,send,fb,out:lim};setVolumes();
 // 노이즈 버퍼 (환경음·타격음 공용)
 const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=(b+.02*w)/1.02;d[i]=w*.6+b*3;}AU.noise=nb;
 initAmb();AU.nextBar=AC.currentTime+.3;AU.timer=setInterval(auTick,90);}
/* ---------- 효과음: 피치 ±1반음, 볼륨 ±2dB 무작위 변주 + 타격류는 노이즈 섞기 ---------- */
const NOISY={chop:[900,.07],mine:[2600,.05],dig:[500,.09],hit:[1400,.06],break:[700,.16],hurt:[600,.1],build:[400,.06],swish:[3000,.05]};
const STING={disc:1,rare:1,level:1,research:1};
function sfx(n){if(!AC||!AU.bus||VOL<=0)return;const seq=SFXD[n];if(!seq)return;let t=AC.currentTime;const pm=Math.pow(2,(Math.random()*2-1)/12),vm=Math.pow(10,(Math.random()*4-2)/20);
 for(const[f0,f1,d,type]of seq){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0*pm,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,f1*pm),t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.16*vm,t+.004);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g).connect(AU.bus.sfx);o.start(t);o.stop(t+d+.03);t+=d*.9;}
 const nz=NOISY[n];if(nz){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t0=AC.currentTime;s.buffer=AU.noise;s.playbackRate.value=pm;f.type='bandpass';f.frequency.value=nz[0]*pm;f.Q.value=1.2;
  g.gain.setValueAtTime(.28*vm,t0);g.gain.exponentialRampToValueAtTime(.001,t0+nz[1]);s.connect(f).connect(g).connect(AU.bus.sfx);s.start(t0,Math.random());s.stop(t0+nz[1]+.02);}
 if(STING[n])duckMusic(1.4);}
function duckMusic(sec){if(!AU.bus)return;const g=AU.bus.duck.gain,t=AC.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(.3,t,.03);g.setTargetAtTime(1,t+sec,.35);}
/* ---------- 적응형 음악: 분위기(낮/밤/동굴/비)는 마디 경계에서만 바뀌고, 위험도는 층(타악·베이스)을 얹는다 ---------- */
const MOODS={
 day:{bpm:96,root:60,scale:[0,2,4,7,9],prog:[0,5,3,4],wave:'triangle',mel:.75,pad:.05,lead:.06,bell:0},
 dusk:{bpm:84,root:57,scale:[0,2,4,7,9],prog:[0,3,5,4],wave:'triangle',mel:.55,pad:.06,lead:.05,bell:.2},
 night:{bpm:70,root:57,scale:[0,3,5,7,10],prog:[0,5,3,4],wave:'sine',mel:.4,pad:.07,lead:.045,bell:.45},
 rain:{bpm:76,root:55,scale:[0,2,3,7,10],prog:[0,3,5,4],wave:'sine',mel:.35,pad:.08,lead:.04,bell:.1},
 cave:{bpm:62,root:50,scale:[0,1,5,7,8],prog:[0,1,0,5],wave:'sine',mel:.3,pad:.09,lead:.04,bell:.6},
 snow:{bpm:72,root:62,scale:[0,2,4,7,11],prog:[0,4,5,3],wave:'sine',mel:.45,pad:.07,lead:.045,bell:.55}};
const CHORD={0:[0,4,7],1:[1,5,8],3:[5,9,12],4:[7,11,14],5:[9,12,16]};
const mtof=m=>440*Math.pow(2,(m-69)/12);
function curMood(){if(!G)return'day';const L=curL();if(L.depth)return'cave';const w=pWeather();if(w=='rain'||w=='storm'||w=='thunder')return'rain';if(playerReg()==2||w=='snow'||w=='blizzard')return'snow';const dl=dayLight();return dl<.35?'night':dl<.7?'dusk':'day';}
function threat(){if(!G||!RT.cre)return 0;return RT.cre.some(c=>c.lk==G.lk&&c.st=='chase')?1:0;}
function note(dest,t,f,dur,vol,type='sine',att=.01,send=0){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.setTargetAtTime(.0001,t+Math.max(att,dur*.6),dur*.35);
 o.connect(g).connect(dest);if(send){const s=AC.createGain();s.gain.value=send;g.connect(s).connect(AU.bus.send);}o.start(t);o.stop(t+dur*2+.1);}
function drum(t,f,dur,vol){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(f*2.2,t);o.frequency.exponentialRampToValueAtTime(f,t+.05);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(AU.bus.mus);o.start(t);o.stop(t+dur+.02);}
function shaker(t,vol){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=AU.noise;f.type='highpass';f.frequency.value=6000;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+.06);s.connect(f).connect(g).connect(AU.bus.mus);s.start(t,Math.random());s.stop(t+.08);}
function scheduleBar(t0){const mood=AU.mood=curMood(),M=MOODS[mood],spb=60/M.bpm,ch=M.prog[AU.bar%4],tones=CHORD[ch]||CHORD[0],I=AU.int,mus=AU.bus.mus;
 const seed=AU.bar*7919+mood.length*31;const rnd=mulberry(seed);
 // 패드: 마디 전체를 덮는 화음
 for(const iv of tones)note(mus,t0,mtof(M.root-12+iv),spb*4,M.pad*(G&&G.p.sleeping?.6:1),'sine',spb*.8,.25);
 // 베이스
 note(mus,t0,mtof(M.root-24+tones[0]),spb*1.8,.09+I*.05,'triangle',.02);note(mus,t0+spb*2,mtof(M.root-24+(I>.5?tones[0]+1:tones[0]+7)),spb*1.6,.07+I*.04,'triangle',.02);
 // 멜로디: 음계 위 무작위 걷기 (분위기마다 밀도 다름), 마디 시작은 화음음
 let deg=Math.floor(rnd()*5);for(let s=0;s<8;s++){const t=t0+s*spb/2;if(s>0&&rnd()>M.mel*(s%2?.6:1))continue;deg=clamp(deg+Math.floor(rnd()*3)-1,0,9);
  const iv=s==0?tones[Math.floor(rnd()*3)]%12:M.scale[deg%5]+12*Math.floor(deg/5);note(mus,t,mtof(M.root+iv),spb*(rnd()<.3?1.2:.55),M.lead,M.wave,.01,.35);}
 // 종소리 (밤·동굴·눈)
 if(rnd()<M.bell){const t=t0+spb*(1+Math.floor(rnd()*3));note(mus,t,mtof(M.root+24+M.scale[Math.floor(rnd()*5)]),spb*2,.035,'sine',.005,.6);}
 // 위험 층: 위협 정도에 따라 북·셰이커
 if(I>.15){for(let b=0;b<4;b++){drum(t0+b*spb,b%2?70:52,.25,.18*I);if(I>.5)drum(t0+b*spb+spb*.75,90,.12,.08*I);}for(let s=0;s<8;s++)shaker(t0+s*spb/2,.03*I);}
 else if(mood=='day'&&AU.bar%2==1){for(let s=0;s<8;s+=2)shaker(t0+s*spb/2+spb/2,.012);}
 AU.bar++;return spb*4;}
function auTick(){if(!AC||!AU.bus||AC.state!='running')return;const tgt=threat();AU.int+=(tgt-AU.int)*(tgt>AU.int?.35:.04);if(AU.int<.02)AU.int=0;
 const now=AC.currentTime;if(AU.nextBar<now)AU.nextBar=now+.05;while(AU.nextBar<now+.35){const on=G&&MVOL>0;AU.nextBar+=on?scheduleBar(AU.nextBar):1;}
 tickAmb();}
/* ---------- 환경음: 파도/바람, 빗소리, 밤 귀뚜라미, 동굴 물방울 ---------- */
function loopNoise(type,freq,q){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=AU.noise;s.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.value=0;s.connect(f).connect(g).connect(AU.bus.amb);s.start();return{g,f};}
function initAmb(){AU.amb.sea=loopNoise('lowpass',500,.7);AU.amb.wind=loopNoise('bandpass',900,.6);AU.amb.rain=loopNoise('highpass',2500,.5);AU.amb.t=0;}
function tickAmb(){if(!G)return;const t=AC.currentTime,L=curL(),cave=!!L.depth,w=pWeather(),A=AU.amb,ph=Math.sin(t*.35)*.5+.5;
 let nearSea=0;if(!cave){const[px,py]=pTile();for(let r=2;r<=12;r+=2){if([[r,0],[-r,0],[0,r],[0,-r]].some(([dx,dy])=>{const tt=L.tile(px+dx,py+dy);return tt==T.DEEP||tt==T.WATER;})){nearSea=1-r/14;break;}}}
 const windy={storm:1,blizzard:1,thunder:.8,snow:.4}[w]||0,rain={rain:.6,storm:1,thunder:1}[w]||0,inside=G.lk=='s'&&inHouse(...pTile());const k=inside?.35:1;
 A.sea.g.gain.setTargetAtTime(cave?0:nearSea*(.25+.15*ph)*k,t,.4);A.wind.g.gain.setTargetAtTime(cave?.05:(.04+windy*.22)*(.6+.4*ph)*k,t,.5);A.wind.f.frequency.setTargetAtTime(700+ph*600,t,.5);
 A.rain.g.gain.setTargetAtTime(cave?0:rain*.22*k,t,.4);
 A.t-=.09;if(A.t<=0){A.t=.2+Math.random()*.6;const n=!cave&&timeTok().n&&!rain&&gSeason()!=3;
  if(n&&Math.random()<.7){const f=4200+Math.random()*900,t0=t+Math.random()*.1;for(let i=0;i<3;i++)note(AU.bus.amb,t0+i*.05,f,.03,.018*k,'sine',.004);}
  if(cave&&Math.random()<.35){const t0=t+Math.random()*.2,f=900+Math.random()*900;const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(f,t0);o.frequency.exponentialRampToValueAtTime(f*1.8,t0+.05);g.gain.setValueAtTime(.05,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.25);
   const s=AC.createGain();s.gain.value=.8;o.connect(g).connect(AU.bus.amb);g.connect(s).connect(AU.bus.send);o.start(t0);o.stop(t0+.3);}
  if(!cave&&!n&&!rain&&dayLight()>.6&&Math.random()<.12){const t0=t+.05,f=1800+Math.random()*1400;for(let i=0;i<2+Math.random()*3;i++){note(AU.bus.amb,t0+i*.11,f*(1+(i%2)*.12),.06,.02*k,'sine',.01);}}}
 AU.bus.fb.gain.setTargetAtTime(cave?.5:.32,t,.5);}
