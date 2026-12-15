'use strict';
/* ===== IndexedDB 저장 ===== */
const DB_NAME='lost-island',DB_STORE='saves',SLOT='slot1';
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>r.result.createObjectStore(DB_STORE);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function dbOp(mode,fn){const db=await idb();return new Promise((res,rej)=>{let tx,r;const close=()=>{try{db.close();}catch(e){}};try{tx=db.transaction(DB_STORE,mode);r=fn(tx.objectStore(DB_STORE));}catch(e){close();rej(e);return;}tx.oncomplete=()=>{const value=r&&r.result;close();res(value);};tx.onerror=()=>{const e=tx.error||(r&&r.error)||new Error('IndexedDB transaction failed');close();rej(e);};tx.onabort=()=>{const e=tx.error||new Error('IndexedDB transaction aborted');close();rej(e);};});}
function serialize(){const s=Object.assign({},G);s.layers={};for(const k in G.layers)s.layers[k]=G.layers[k].ser();s.savedAt=Date.now();return s;}
let saving=false,pendingSave=null,savePromise=Promise.resolve();
function saveGame(manual=false){if(!G)return Promise.resolve(false);if(NET.room){if(manual)cloudSave('room:'+NET.room.code);return Promise.resolve(false);}if(manual&&NET.token&&!G.hard)cloudSave('solo',true);
 try{pendingSave={data:serialize(),manual:!!manual};}catch(e){console.error(e);UI.toast('저장 준비 실패: '+e.message,'warn');return Promise.resolve(false);}
 if(saving)return savePromise;saving=true;
 savePromise=(async()=>{let ok=true;try{while(pendingSave){const job=pendingSave;pendingSave=null;await dbOp('readwrite',st=>st.put(job.data,SLOT));if(job.manual)UI.toast('저장 완료','ok');}}catch(e){ok=false;console.error(e);UI.toast('저장 실패: '+e.message,'warn');}finally{saving=false;}return ok;})();return savePromise;}
async function loadSave(){try{return await dbOp('readonly',st=>st.get(SLOT));}catch(e){console.error(e);return null;}}
async function deleteSave(){try{await dbOp('readwrite',st=>st.delete(SLOT));}catch(e){}}
function restore(s){const g=Object.assign(newState(s.seed,s.variant),s);g.layers={};for(const k in s.layers)g.layers[k]=Layer.de(s.layers[k]);return g;}
