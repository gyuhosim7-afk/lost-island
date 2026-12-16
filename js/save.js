'use strict';
/* ===== IndexedDB 저장 ===== */
const DB_NAME='lost-island',DB_STORE='saves',SLOT='slot1';
let dbPromise=null;function idb(){if(!dbPromise)dbPromise=new Promise((res,rej)=>{const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>r.result.createObjectStore(DB_STORE);r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>{db.close();dbPromise=null;};res(db);};r.onerror=()=>{dbPromise=null;rej(r.error);};});return dbPromise;}
async function dbOp(mode,fn){const db=await idb();return new Promise((res,rej)=>{let tx,r;try{tx=db.transaction(DB_STORE,mode,{durability:'strict'});r=fn(tx.objectStore(DB_STORE));}catch(e){rej(e);return;}tx.oncomplete=()=>res(r&&r.result);tx.onerror=()=>rej(tx.error||(r&&r.error)||new Error('IndexedDB transaction failed'));tx.onabort=()=>rej(tx.error||new Error('IndexedDB transaction aborted'));});}
function serialize(){const s=Object.assign({},G);s.layers={};for(const k in G.layers)s.layers[k]=G.layers[k].ser();s.savedAt=Date.now();return s;}
let saving=false,pendingSave=null,savePromise=Promise.resolve();
function saveGame(manual=false){if(!G)return Promise.resolve(false);if(NET.room){if(manual)cloudSave('room:'+NET.room.code);return Promise.resolve(false);}if(manual&&NET.token&&!G.hard)cloudSave('solo',true);
 try{pendingSave={data:serialize(),manual:!!manual};}catch(e){console.error(e);UI.toast('저장 준비 실패: '+e.message,'warn');return Promise.resolve(false);}
 if(saving)return savePromise;saving=true;
 savePromise=(async()=>{let ok=true;try{while(pendingSave){const job=pendingSave;pendingSave=null;await dbOp('readwrite',st=>st.put(job.data,SLOT));if(job.manual)UI.toast('저장 완료','ok');}}catch(e){ok=false;console.error(e);UI.toast('저장 실패: '+e.message,'warn');}finally{saving=false;}return ok;})();return savePromise;}
async function loadSave(){try{return await dbOp('readonly',st=>st.get(SLOT));}catch(e){console.error(e);return null;}}
async function deleteSave(){try{await dbOp('readwrite',st=>st.delete(SLOT));}catch(e){}}
/* 불러올 때 같은 아이템의 덜 찬 칸을 합친다 (묶음 크기가 커진 아이템, 예: 포획망) */
function compactInv(a){if(!Array.isArray(a))return;for(let i=0;i<a.length;i++){const s=a[i];if(!s||!ITEMS[s.id])continue;const st=ITEMS[s.id].stack||1;if(st<=1)continue;
 for(let j=i+1;j<a.length&&s.n<st;j++){const t=a[j];if(!t||t.id!==s.id)continue;const k=Math.min(t.n,st-s.n);if(PERISH[s.id])s.f=((s.f??1)*s.n+(t.f??1)*k)/(s.n+k);s.n+=k;t.n-=k;if(!t.n)a[j]=null;}}}
function restore(s){const g=Object.assign(newState(s.seed,s.variant),s);g.layers={};for(const k in s.layers)g.layers[k]=Layer.de(s.layers[k]);
 try{if(g.p)compactInv(g.p.inv);for(const b of g.blds||[])if(b.data&&b.data.inv)compactInv(b.data.inv);}catch(e){}return g;}
