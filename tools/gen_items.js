// 관리자 페이지와 서버가 쓰는 아이템 목록(admin/items.json)을 js/data.js에서 만든다.
// 실행: node tools/gen_items.js   (data.js를 바꾸면 다시 실행)
'use strict';
const vm=require('vm'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const ctx={console,document:{querySelector:()=>null,createElement:()=>({})},window:{}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root,'js/util.js'),'utf8'),ctx);
vm.runInContext(fs.readFileSync(path.join(root,'js/data.js'),'utf8')+'\n;this.__ITEMS=ITEMS;this.__PERISH=typeof PERISH!="undefined"?PERISH:{};',ctx);
const out=Object.values(ctx.__ITEMS).map(it=>{const o={id:it.id,name:it.name,type:it.type,stack:it.stack|0||1};if(ctx.__PERISH[it.id])o.perish=1;return o;}).sort((a,b)=>a.id.localeCompare(b.id));
fs.writeFileSync(path.join(root,'admin/items.json'),JSON.stringify(out)+'\n');
console.log('admin/items.json:',out.length,'items');
