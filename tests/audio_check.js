const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:1280,height:720}});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()=='error')er.push(m.text())});
await p.goto('http://localhost:8123/index.html?seed=2024&autostart=1');await p.waitForTimeout(1200);await p.mouse.click(640,360);await p.keyboard.press('Enter');await p.waitForTimeout(300);
const r=await p.evaluate(async()=>{initAudio();await AC.resume();const an=AC.createAnalyser();an.fftSize=2048;AU.bus.out.connect(an);const buf=new Float32Array(2048);
 const meas=async(ms)=>{let pk=0,ss=0,n=0;const t1=performance.now()+ms;while(performance.now()<t1){an.getFloatTimeDomainData(buf);for(const v of buf){pk=Math.max(pk,Math.abs(v));ss+=v*v;n++;}await new Promise(r=>setTimeout(r,40));}
  return{rmsDb:(10*Math.log10(ss/n+1e-12)).toFixed(1),peakDb:(20*Math.log10(pk+1e-9)).toFixed(1),mood:AU.mood,bar:AU.bar,int:AU.int.toFixed(2)};};
 const o={};o.state=AC.state;o.day=await meas(3000);
 G.time=Math.floor(G.time/DAY)*DAY+DAY*22/24;await new Promise(r=>setTimeout(r,3500));o.night=await meas(2500);
 const c=COLLS.find(c=>c.cre&&c.cre.beh=='hostile');const e=spawnCre(c,G.p.x+30,G.p.y);e.st='chase';e.aggro=99;await new Promise(r=>setTimeout(r,2500));o.threat=await meas(2500);
 for(let i=0;i<6;i++){sfx(['chop','mine','hit','rare','pick','craft'][i]);await new Promise(r=>setTimeout(r,120));}o.sfxBurst=await meas(800);
 return o;});
console.log(JSON.stringify(r,null,1),er);await b.close();})();
