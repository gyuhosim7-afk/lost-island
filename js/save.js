'use strict';
/* ===== IndexedDB 저장 ===== */
const DB_NAME='lost-island',DB_STORE='saves',SLOT='slot1';
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>r.result.createObjectStore(DB_STORE);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function dbOp(mode,fn){const db=await idb();return new Promise((res,rej)=>{const tx=db.transaction(DB_STORE,mode),st=tx.objectStore(DB_STORE);const r=fn(st);tx.oncomplete=()=>res(r&&r.result);tx.onerror=()=>rej(tx.error);});}
function serialize(){const s=Object.assign({},G);s.layers={};for(const k in G.layers)s.layers[k]=G.layers[k].ser();s.savedAt=Date.now();return s;}
let saving=false;
async function saveGame(manual){if(!G||saving)return;if(NET.room){if(manual)cloudSave('room:'+NET.room.code);return;}if(manual&&NET.token&&!G.hard)cloudSave('solo',true);saving=true;try{await dbOp('readwrite',st=>st.put(serialize(),SLOT));if(manual)UI.toast('저장 완료','ok');}catch(e){console.error(e);UI.toast('저장 실패: '+e.message,'warn');}saving=false;}
async function loadSave(){try{return await dbOp('readonly',st=>st.get(SLOT));}catch(e){console.error(e);return null;}}
async function deleteSave(){try{await dbOp('readwrite',st=>st.delete(SLOT));}catch(e){}}
function restore(s){const g=Object.assign(newState(s.seed,s.variant),s);g.layers={};for(const k in s.layers)g.layers[k]=Layer.de(s.layers[k]);return g;}
