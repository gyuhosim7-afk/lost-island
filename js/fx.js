'use strict';
/* ===== pixelfx 연동 (vendor/pixelfx, MIT) : 이펙트·생물·날씨·UI·상태·전환 ===== */
const FXR={list:[],
 _mk(name,opts){if(typeof PFX==='undefined'||!PFX.FX[name])return null;const mod=PFX.FX[name],[w,h]=mod.meta.size,[ox,oy]=mod.meta.origin;
  const frame=PFX.createFrame(w,h),fx=PFX.createFx(mod,Object.assign({},opts,{x:ox,y:oy}));const[c,g]=mk(w,h);return{name,fx,frame,c,g,img:g.createImageData(w,h),w,h,ox,oy,age:0,a:1,loop:!!mod.meta.loop};},
 /* ex: follow()→{x,y}|null(끝), life(초), under(엔티티 아래), skip(앞부분 건너뛰기), a(투명도) */
 world(name,x,y,opts={},ex={}){const e=this._mk(name,opts);if(!e)return null;e.wx=x;e.wy=y;e.lk=G?G.lk:'s';Object.assign(e,ex);if(ex.skip)e.fx.update(ex.skip);this.list.push(e);return e;},
 screen(name,opts={},yf=.42){if(this.list.some(e=>e.screen&&e.name==name))return;const e=this._mk(name,opts);if(!e)return;e.screen=true;e.yf=yf;this.list.push(e);},
 /* 화면 전체를 덮는 전환 효과 (320×180) */
 full(name,opts={},skip=0){this.list=this.list.filter(e=>!e.full);const e=this._mk(name,opts);if(!e)return;e.full=true;if(skip)e.fx.update(skip);this.list.push(e);},
 vis(e){if(e.screen||e.full)return true;if(!G||e.lk!=G.lk)return false;const c=RT.cam;return e.wx-e.ox<c.x+VW+8&&e.wx+e.w-e.ox>c.x-8&&e.wy-e.oy<c.y+VH+8&&e.wy+e.h-e.oy>c.y-8;},
 update(dt){for(const e of this.list){e.age+=dt;if(e.follow){const q=e.follow();if(!q){e.dead=1;continue;}e.wx=q.x;e.wy=q.y;}if(e.life&&e.age>e.life){e.dead=1;continue;}
   e.fx.update(dt);e.on=this.vis(e);if(!e.on)continue;PFX.clearFrame(e.frame);e.fx.draw(e.frame);PFX.composite(e.frame,e.img.data,null);e.g.putImageData(e.img,0,0);}
  this.list=this.list.filter(e=>!e.dead&&(e.loop||!e.fx.done()));},
 drawWorld(ctx,under=false){for(const e of this.list)if(e.on&&!e.screen&&!e.full&&!!e.under==under&&e.lk==G.lk){const a=e.a*(e.life?Math.min(1,(e.life-e.age)*2,e.age*3):1);if(a<=0)continue;ctx.globalAlpha=a;ctx.drawImage(e.c,Math.round(e.wx-e.ox),Math.round(e.wy-e.oy));}ctx.globalAlpha=1;},
 drawScreen(ctx,s,W,H){for(const e of this.list){if(e.screen)ctx.drawImage(e.c,Math.round(W/2-e.ox*s),Math.round(H*e.yf-e.oy*s),e.w*s,e.h*s);
   else if(e.full){const k=Math.max(W/e.w,H/e.h);ctx.drawImage(e.c,Math.round((W-e.w*k)/2),Math.round((H-e.h*k)/2),Math.ceil(e.w*k),Math.ceil(e.h*k));}}}};
/* ===== 효과음 (WebAudio 합성) ===== */
let AC=null,VOL=.5;
const SFXD={pick:[[660,990,.08,'square']],chop:[[180,120,.07,'square']],mine:[[320,260,.05,'square'],[900,700,.03,'triangle']],hit:[[220,90,.08,'sawtooth']],swish:[[500,200,.06,'triangle']],
 craft:[[440,660,.06,'square'],[660,880,.06,'square']],build:[[200,300,.1,'square'],[300,420,.1,'square']],break:[[300,80,.15,'sawtooth']],no:[[160,140,.12,'square']],eat:[[300,200,.05,'triangle'],[260,180,.05,'triangle']],
 water:[[500,800,.1,'sine']],dig:[[120,90,.08,'triangle']],plant:[[500,700,.06,'sine']],hurt:[[300,100,.15,'sawtooth']],disc:[[660,880,.08,'square'],[880,1320,.12,'square']],
 rare:[[523,784,.1,'square'],[659,988,.1,'square'],[784,1568,.25,'square']],level:[[523,523,.08,'square'],[659,659,.08,'square'],[784,784,.08,'square'],[1047,1047,.2,'square']],
 research:[[440,880,.15,'triangle']],chest:[[220,440,.1,'square'],[440,660,.1,'square']],door:[[150,100,.2,'triangle']],cast:[[800,300,.15,'sine']],bite:[[900,1200,.06,'square'],[900,1200,.06,'square']],boom:[[90,40,.35,'sawtooth']]};
/* sfx·initAudio는 audio.js */
