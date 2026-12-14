'use strict';
/* ===== pixelfx 연동 (vendor/pixelfx, MIT) : 발견·도감 등록·레벨업·퀘스트·이벤트 이펙트 ===== */
const FXR={list:[],
 _mk(name,opts){if(typeof PFX==='undefined'||!PFX.FX[name])return null;const mod=PFX.FX[name],[w,h]=mod.meta.size,[ox,oy]=mod.meta.origin;
  const frame=PFX.createFrame(w,h),fx=PFX.createFx(mod,Object.assign({},opts,{x:ox,y:oy}));const[c,g]=mk(w,h);return{name,fx,frame,c,g,img:g.createImageData(w,h),w,h,ox,oy};},
 world(name,x,y,opts={}){const e=this._mk(name,opts);if(!e)return;e.wx=x;e.wy=y;e.lk=G?G.lk:'s';this.list.push(e);},
 screen(name,opts={}){if(this.list.some(e=>e.screen&&e.name==name))return;const e=this._mk(name,opts);if(!e)return;e.screen=true;this.list.push(e);},
 update(dt){for(const e of this.list){e.fx.update(dt);PFX.clearFrame(e.frame);e.fx.draw(e.frame);PFX.composite(e.frame,e.img.data,null);e.g.putImageData(e.img,0,0);}this.list=this.list.filter(e=>!e.fx.done());},
 drawWorld(ctx){for(const e of this.list)if(!e.screen&&e.lk==G.lk)ctx.drawImage(e.c,Math.round(e.wx-e.ox),Math.round(e.wy-e.oy));},
 drawScreen(ctx,s,W,H){for(const e of this.list)if(e.screen)ctx.drawImage(e.c,Math.round(W/2-e.ox*s),Math.round(H*.42-e.oy*s),e.w*s,e.h*s);}};
/* ===== 효과음 (WebAudio 합성) ===== */
let AC=null,VOL=.5;
const SFXD={pick:[[660,990,.08,'square']],chop:[[180,120,.07,'square']],mine:[[320,260,.05,'square'],[900,700,.03,'triangle']],hit:[[220,90,.08,'sawtooth']],swish:[[500,200,.06,'triangle']],
 craft:[[440,660,.06,'square'],[660,880,.06,'square']],build:[[200,300,.1,'square'],[300,420,.1,'square']],break:[[300,80,.15,'sawtooth']],no:[[160,140,.12,'square']],eat:[[300,200,.05,'triangle'],[260,180,.05,'triangle']],
 water:[[500,800,.1,'sine']],dig:[[120,90,.08,'triangle']],plant:[[500,700,.06,'sine']],hurt:[[300,100,.15,'sawtooth']],disc:[[660,880,.08,'square'],[880,1320,.12,'square']],
 rare:[[523,784,.1,'square'],[659,988,.1,'square'],[784,1568,.25,'square']],level:[[523,523,.08,'square'],[659,659,.08,'square'],[784,784,.08,'square'],[1047,1047,.2,'square']],
 research:[[440,880,.15,'triangle']],chest:[[220,440,.1,'square'],[440,660,.1,'square']],door:[[150,100,.2,'triangle']],cast:[[800,300,.15,'sine']],bite:[[900,1200,.06,'square'],[900,1200,.06,'square']],boom:[[90,40,.35,'sawtooth']]};
function sfx(n){if(!AC||VOL<=0)return;const seq=SFXD[n];if(!seq)return;let t=AC.currentTime;for(const[f0,f1,d,type]of seq){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+d);
 g.gain.setValueAtTime(.08*VOL,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02);t+=d*.9;}}
function initAudio(){if(!AC)try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){}if(AC&&AC.state=='suspended')AC.resume();}
