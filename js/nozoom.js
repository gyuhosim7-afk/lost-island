/* 모바일 확대 고정 방지: 두 번 탭·핀치 확대를 막는다. 지도 스크롤과 입력칸은 그대로 둔다. */
(function(){
 let last=0;
 document.addEventListener('touchend',e=>{const t=e.target;if(t&&t.closest&&t.closest('input,textarea,select,button,[data-act],.slot,.hs,.mapscroll'))return;const n=Date.now();if(n-last<350)e.preventDefault();last=n;},{passive:false});
 document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
 for(const ev of['gesturestart','gesturechange','gestureend'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
 document.addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1&&!(e.target.closest&&e.target.closest('.mapscroll')))e.preventDefault();},{passive:false});
 /* 이미 확대된 채로 굳었으면 회전·크기 변경 때 원래대로 되돌린다 */
 const vp=document.querySelector('meta[name=viewport]');
 if(vp&&window.visualViewport){const base=vp.content;const fix=()=>{if(visualViewport.scale>1.01){vp.content=base+',minimum-scale=1';setTimeout(()=>vp.content=base,300);}};visualViewport.addEventListener('resize',fix);}
})();
