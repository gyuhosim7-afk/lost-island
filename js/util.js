'use strict';
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
function strSeed(s){let h=2166136261>>>0;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hash2(x,y,s){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,2147483647);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;}
class Noise{constructor(seed){this.s=seed|0;}
 v(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),w=yf*yf*(3-2*yf);
  return lerp(lerp(hash2(xi,yi,this.s),hash2(xi+1,yi,this.s),u),lerp(hash2(xi,yi+1,this.s),hash2(xi+1,yi+1,this.s),u),w);}
 f(x,y,o=4){let a=1,f=1,s=0,n=0;for(let i=0;i<o;i++){s+=this.v(x*f,y*f)*a;n+=a;a*=.5;f*=2;}return s/n;}}
const rint=(r,a,b)=>a+Math.floor(r()*(b-a+1));
const rpick=(r,a)=>a[Math.floor(r()*a.length)];
function wpick(r,arr,wf){let t=0;for(const a of arr)t+=wf(a);if(t<=0)return null;let v=r()*t;for(const a of arr){v-=wf(a);if(v<=0)return a;}return arr[arr.length-1];}
const $=(s,e=document)=>e.querySelector(s);
function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
