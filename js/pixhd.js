'use strict';
/* ===== 고밀도 픽셀(HD) 엔진 =====
   모든 스프라이트를 2배 해상도로 다시 만든다. 기존 그리기 코드는 그대로 두고,
   캔버스의 width/height는 '논리 크기'(세계 픽셀)로 보이게 하며 drawImage가 알아서 축소해 그린다.
   1) EPX 확대(가장자리를 계단 대신 매끈한 사선으로)  2) 외곽선을 반 픽셀 두께로 얇게
   3) 왼쪽 위 빛 기준 1px 림라이트  4) 미세 질감.  저사양 모드면 끈다. */
const HDK=(()=>{try{return localStorage.getItem('li_q')=='low'?1:2;}catch(e){return 2;}})();
function hdMark(c,w,h,k){Object.defineProperty(c,'width',{configurable:true,get:()=>w,set(){}});Object.defineProperty(c,'height',{configurable:true,get:()=>h,set(){}});c._hd=k;c._bw=w*k;c._bh=h*k;return c;}
/* 논리 크기 w×h, 실제 비트맵은 k배인 캔버스 (그리기 좌표는 논리 단위) */
function mkHD(w,h,k=HDK){const c=document.createElement('canvas');c.width=w*k;c.height=h*k;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.setTransform(k,0,0,k,0,0);if(k>1)hdMark(c,w,h,k);return[c,g];}
(()=>{const P=CanvasRenderingContext2D.prototype,_di=P.drawImage;
 P.drawImage=function(img,a,b,c,d,e,f,g,h){const k=img&&img._hd;if(!k)return _di.apply(this,arguments);
  if(arguments.length==3)return _di.call(this,img,0,0,img._bw,img._bh,a,b,img.width,img.height);
  if(arguments.length==5)return _di.call(this,img,0,0,img._bw,img._bh,a,b,c,d);
  return _di.call(this,img,a*k,b*k,c*k,d*k,e,f,g,h);};})();
function hdUp(src){const w=src.width,h=src.height;if(!w||!h)return src;
 const sd=src.getContext('2d').getImageData(0,0,w,h).data,W=w*2,Hh=h*2,o=new Uint8ClampedArray(W*Hh*4);
 const ix=(x,y)=>((y<0?0:y>=h?h-1:y)*w+(x<0?0:x>=w?w-1:x))*4;
 const sim=(i,j)=>{const a=sd[i+3]>20,b=sd[j+3]>20;if(!a||!b)return a==b;return Math.abs(sd[i]-sd[j])+Math.abs(sd[i+1]-sd[j+1])+Math.abs(sd[i+2]-sd[j+2])<40;};
 const put=(x,y,s)=>{const q=(y*W+x)*4;o[q]=sd[s];o[q+1]=sd[s+1];o[q+2]=sd[s+2];o[q+3]=sd[s+3];};
 // 1) EPX
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const P=ix(x,y),A=ix(x,y-1),B=ix(x+1,y),C=ix(x-1,y),D=ix(x,y+1);
  let p1=P,p2=P,p3=P,p4=P;
  if(sim(C,A)&&!sim(C,D)&&!sim(A,B))p1=A;if(sim(A,B)&&!sim(A,C)&&!sim(B,D))p2=B;if(sim(D,C)&&!sim(D,B)&&!sim(C,A))p3=C;if(sim(B,D)&&!sim(B,A)&&!sim(D,C))p4=D;
  put(x*2,y*2,p1);put(x*2+1,y*2,p2);put(x*2,y*2+1,p3);put(x*2+1,y*2+1,p4);}
 const al=(x,y)=>x<0||y<0||x>=W||y>=Hh?255:o[(y*W+x)*4+3],L=q=>o[q]*.3+o[q+1]*.59+o[q+2]*.11;
 // 2) 외곽선 얇게: 바깥쪽이 투명이고 안쪽이 같은 어두운 색이면 바깥 반 픽셀을 지움
 const clr=[];
 for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const q=(y*W+x)*4;if(o[q+3]<20||L(q)>80)continue;
  for(const[dx,dy]of[[0,-1],[0,1],[-1,0],[1,0]]){if(al(x+dx,y+dy)>=20)continue;const ix2=x-dx,iy=y-dy;if(ix2<0||iy<0||ix2>=W||iy>=Hh)break;const r=(iy*W+ix2)*4;
   if(o[r+3]>20&&Math.abs(o[r]-o[q])+Math.abs(o[r+1]-o[q+1])+Math.abs(o[r+2]-o[q+2])<36){clr.push(q);}break;}}
 for(const q of clr)o[q+3]=0;
 // 3) 림라이트 + 4) 미세 질감
 const out=new Uint8ClampedArray(o);
 for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const q=(y*W+x)*4;if(o[q+3]<20)continue;const l=L(q);if(l<70)continue;
  const edge=(dx,dy)=>{const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=Hh)return false;const r=(yy*W+xx)*4;return o[r+3]<20||L(r)<l*.55;};
  let f=1;if(edge(0,-1))f=1.13;else if(edge(-1,0))f=1.06;if(edge(0,1))f*=.86;else if(edge(1,0))f*=.93;
  let hsh=(x*374761393+y*668265263+w*97+h)|0;hsh=Math.imul(hsh^(hsh>>>13),1274126177);f*=1+((((hsh^(hsh>>>16))>>>0)/4294967296)-.5)*.05;
  for(let c=0;c<3;c++){const v=o[q+c];out[q+c]=f>1?v+(255-v)*(f-1):v*f;}}
 const c=document.createElement('canvas');c.width=W;c.height=Hh;c.getContext('2d').putImageData(new ImageData(out,W,Hh),0,0);return hdMark(c,w,h,2);}
