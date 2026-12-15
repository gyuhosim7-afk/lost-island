// 관리자 페이지와 서버가 쓰는 목록을 게임 스크립트에서 만든다.
//   admin/items.json   : 아이템 목록 (예전 형식)
//   admin/catalog.json : 아이템 · 생물(펫 종) · 도감 · 건물 · 연구 · 제작법 · 퀘스트 · 날씨 · 장신구 자리 (js/adminops.js 의 catalogFrom)
// 실행: node tools/gen_items.js   (js/*.js 의 데이터를 바꾸면 다시 실행)
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const AOPS = require(path.join(root, 'js/adminops.js'));
/* 브라우저 없이 게임 스크립트를 읽는다: DOM·캔버스·소리는 무엇이든 받아 주는 가짜로 둔다 */
const mkStub = () => { const f = function () {}; const p = new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : p, apply: () => p, construct: () => p, set: () => true }); return p; };
const S = mkStub();
const ctx = {
  console, Math, JSON, Date, Object, Array, String, Number, Map, Set, WeakMap, Uint8Array, Int32Array, Float32Array, Uint32Array, Uint16Array, Int16Array, Uint8ClampedArray, Float64Array,
  Promise, Symbol, Error, RegExp, Proxy, Reflect, Boolean, Infinity, NaN, parseInt, parseFloat, isFinite, isNaN, URLSearchParams,
  setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame() {}, addEventListener() {},
  document: S, window: S, navigator: S, indexedDB: S, matchMedia: () => S, performance: { now: () => 0 },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: { search: '', pathname: '/', href: '' },
  Image: function () { return S; }, AudioContext: function () { return S; }, OffscreenCanvas: function () { return S; }, fetch: () => Promise.reject(new Error('no')), WebSocket: function () {},
};
ctx.self = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
/* index.html 과 같은 순서 (그림·소리·화면 일부는 데이터가 기대므로 같이 읽는다) */
const FILES = ['util', 'art_core', 'art_icons', 'art_creatures', 'art_build', 'data', 'world', 'game', 'life', 'ui', 'pets', 'base', 'petwork', 'mount', 'jewel', 'vault', 'deco', 'blocks'];
for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
const names = ['ITEMS', 'BLD', 'COLLS', 'PERISH', 'PET_LEGENDS', 'PET_MOUNTS', 'TECHS', 'RECIPES', 'QUESTS', 'WEATHERS', 'JOBN', 'REG', 'LVLT', 'PET_LVCAP', 'BASE_LV', 'DAY', 'TS', 'T', 'OID'];
const g = vm.runInContext('({' + names.map((n) => n + ':typeof ' + n + '!="undefined"?' + n + ':undefined').join(',') + '})', ctx);
const cat = AOPS.catalogFrom(g);
const items = cat.items.map((i) => { const o = { id: i.id, name: i.name, type: i.type, stack: i.stack }; if (i.perish) o.perish = 1; return o; });
fs.writeFileSync(path.join(root, 'admin/items.json'), JSON.stringify(items) + '\n');
fs.writeFileSync(path.join(root, 'admin/catalog.json'), JSON.stringify(cat) + '\n');
console.log('admin/items.json:', items.length, 'items · admin/catalog.json:', ['items', 'cre', 'dex', 'blds', 'techs', 'recipes', 'quests'].map((k) => k + ' ' + cat[k].length).join(', '));
