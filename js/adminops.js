/* ===== 관리자 조작 (서버 Worker · 게임 클라이언트 · 관리자 페이지가 같이 쓴다) =====
   check(o): 허용된 조작인지, 값 범위가 맞는지 검사 → 정리된 조작 또는 오류 문자열
   apply(sv,o): 저장 상태(sv = 게임의 G 또는 저장 파일 JSON)를 고친다 → {ok,msg,left?}
   카탈로그(catalog.json)는 tools/gen_items.js 가 게임 스크립트에서 만든다. 게임에서는 catalogFrom(전역)으로 같은 것을 만든다.
   지형 배열(layers.*.t/o/ex)은 게임에서는 Uint8Array, 저장 파일에서는 {__u8:base64}다. 둘 다 다룬다. */
(function (root) {
  'use strict';
  const ACC_SLOTS = ['head', 'neck', 'ring'];
  const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const KEY_RE = /^(sea|dig|cave|altar\d{1,2})$/;
  const FLAG_RE = /^[A-Za-z_][A-Za-z0-9_]{0,31}$/;
  const LK_RE = /^(s|c\d{1,2}_\d{1,2})$/;
  /* 접속 중일 때만 (생물은 저장되지 않는다) */
  const LIVE_ONLY = ['cre_spawn', 'cre_clear'];
  /* 여러 명에게 한꺼번에 쓸 수 있는 조작 (특정 펫·건물·칸을 가리키는 조작은 뺀다) */
  const BULK_OPS = ['cre_spawn', 'cre_clear', 'give', 'take', 'heal', 'set', 'spawn', 'pet_give', 'tech', 'recipes', 'quest', 'flag', 'time', 'weather', 'reveal', 'respawn', 'dex', 'key', 'tp'];

  /* ---------- 카탈로그 만들기 (게임 전역에서) ---------- */
  function catalogFrom(g) {
    const ITEMS = g.ITEMS, BLD = g.BLD, COLLS = g.COLLS, PER = g.PERISH || {};
    const legends = g.PET_LEGENDS || [], mounts = g.PET_MOUNTS || {};
    const items = Object.values(ITEMS).map((it) => {
      const o = { id: it.id, name: it.name, type: it.type, stack: it.stack | 0 || 1 };
      if (PER[it.id]) o.perish = 1;
      if (it.acc) o.acc = it.acc.s;
      if (it.coll) o.coll = 1;
      return o;
    }).sort((a, b) => a.id.localeCompare(b.id));
    const dex = COLLS.map((c) => ({ id: c.id, n: c.n, cat: c.cat, rar: c.rar | 0 }));
    const cre = COLLS.filter((c) => c.cre).map((c) => {
      const o = { id: c.id, n: c.n, rar: c.rar | 0 };
      if (mounts[c.n]) o.mount = mounts[c.n].kind;
      if (legends.includes(c.n)) o.legend = 1;
      return o;
    });
    const furnCat = new Set(['가구', '장식', '꾸미기', '길/바닥']);
    const blds = Object.values(BLD).map((d) => {
      const o = { id: d.id, n: d.n, cat: d.cat, w: d.w, h: d.h };
      for (const k of ['store', 'farm', 'house', 'fuel', 'water', 'floor', 'station', 'tile', 'power']) if (d[k]) o[k] = d[k];
      if (furnCat.has(d.cat) && !d.outdoor) o.furn = 1;
      if (d.req && d.req.tech) o.tech = d.req.tech;
      return o;
    });
    const techs = g.TECHS.map((t) => ({ id: t.id, n: t.n, cost: t.cost, lvl: t.lvl }));
    const recipes = g.RECIPES.map((r) => { const o = { id: r.id, out: r.out, cat: r.cat }; if (r.req && r.req.tech) o.tech = r.req.tech; return o; });
    const quests = g.QUESTS.map((q) => ({ id: q.id, n: q.n, d: q.d, rw: q.rw || {} }));
    const T = g.T, OID = g.OID;
    return {
      v: 1, items, dex, cre, blds, techs, recipes, quests,
      weathers: Object.assign({}, g.WEATHERS), jobs: Object.assign({}, g.JOBN), accSlots: { head: '머리장식', neck: '목걸이', ring: '반지' },
      regions: g.REG.map((r) => r.n), lvlt: g.LVLT.slice(), petLvCap: g.PET_LVCAP || 20, basePets: (g.BASE_LV && g.BASE_LV.pets) || [3, 5, 8],
      day: g.DAY || 360, ts: g.TS || 16, invLen: 36,
      tiles: { wall: T.WALL, void: T.VOID, watery: [T.DEEP, T.WATER, T.POND] },
      obj: { stump: OID.stump, berrybush_e: OID.berrybush_e },
    };
  }

  /* ---------- base64 <-> Uint8Array ---------- */
  const b64e = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const b64d = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  function u8(L, k) { const v = L && L[k]; if (v instanceof Uint8Array) return v; if (v && typeof v.__u8 === 'string') return b64d(v.__u8); if (Array.isArray(v)) return Uint8Array.from(v); return null; }
  function u8put(L, k, a) { if (!(L[k] instanceof Uint8Array)) L[k] = { __u8: b64e(a) }; }

  /* ---------- 숫자 ---------- */
  const has = (v) => v != null && v !== '';
  const num = (v) => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && Number.isFinite(+v) ? +v : NaN;
  const int = (v) => { const n = num(v); return Number.isNaN(n) ? NaN : Math.trunc(n); };
  const bool = (v) => v === true || v === 1 || v === '1' || v === 'true';

  function create(CAT) {
    const ITEM = Object.fromEntries(CAT.items.map((i) => [i.id, i]));
    const CRE = Object.fromEntries(CAT.cre.map((c) => [c.id, c]));
    const DEX = Object.fromEntries(CAT.dex.map((c) => [c.id, c]));
    const BLD = Object.fromEntries(CAT.blds.map((b) => [b.id, b]));
    const TECH = Object.fromEntries(CAT.techs.map((t) => [t.id, t]));
    const REC = Object.fromEntries(CAT.recipes.map((r) => [r.id, r]));
    const QUEST = Object.fromEntries(CAT.quests.map((q) => [q.id, q]));
    const TS = CAT.ts, DAY = CAT.day, INV_LEN = CAT.invLen, LVLT = CAT.lvlt;
    const WATERY = new Set(CAT.tiles.watery);
    const STAT = ['hp', 'hun', 'thi', 'fat', 'tmp'];
    const rlvl = (rp) => { let l = 0; for (let i = 0; i < LVLT.length; i++) if (rp >= LVLT[i]) l = i + 1; return l; };

    /* 목록 인자: ['a','b'] 또는 'a,b' 또는 all:true */
    function idList(o, map, what) {
      if (bool(o.all)) return { all: true, ids: Object.keys(map) };
      let ids = o.ids != null ? o.ids : o.id;
      if (typeof ids === 'string') ids = ids.split(/[\s,]+/).filter(Boolean);
      if (!Array.isArray(ids) || !ids.length) return what + ' ID를 하나 이상 골라라';
      if (ids.length > 600) return '한 번에 600개까지다';
      ids = [...new Set(ids.map(String))];
      for (const id of ids) if (!map[id]) return '없는 ' + what + ' ID다: ' + id;
      return { all: false, ids };
    }
    function rng(v, lo, hi, name) { const n = int(v); if (!(n >= lo && n <= hi)) throw new CheckErr(name + ' 값은 ' + lo + '~' + hi + '다'); return n; }
    function rngf(v, lo, hi, name) { const n = num(v); if (!(n >= lo && n <= hi)) throw new CheckErr(name + ' 값은 ' + lo + '~' + hi + '다'); return n; }
    const petName = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);

    /* ===== 검사 ===== */
    function check(o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return '조작 형식이 틀렸다';
      try { return check1(o); } catch (e) { if (e instanceof CheckErr) return e.message; throw e; }
    }
    function check1(o) {
      switch (o.op) {
        case 'give': {
          const id = String(o.id || ''), n = int(o.n);
          if (!ITEM[id]) return '없는 아이템 ID다: ' + id;
          if (!(n >= 1 && n <= 9999)) return '개수는 1~9999다';
          return { op: 'give', id, n };
        }
        case 'take': {
          if (has(o.slot)) { const slot = int(o.slot); if (!(slot >= 0 && slot < INV_LEN)) return '칸 번호는 0~35다'; return { op: 'take', slot }; }
          const id = String(o.id || ''), n = int(o.n);
          if (!ITEM[id]) return '없는 아이템 ID다: ' + id;
          if (!(n >= 1 && n <= 99999)) return '개수는 1 이상이다';
          return { op: 'take', id, n };
        }
        case 'clear': case 'heal': case 'spawn': return { op: o.op };
        case 'set': {
          const f = {}, src = o.f || {};
          for (const k of STAT) if (has(src[k])) f[k] = rng(src[k], 0, 100, k);
          if (has(src.sick)) f.sick = rng(src.sick, 0, 9999, 'sick');
          if (has(src.rp)) f.rp = rng(src.rp, 0, 1e7, 'rp');
          if (has(src.rspent)) f.rspent = rng(src.rspent, 0, 1e7, 'rspent');
          if (has(src.level)) { const v = rng(src.level, 0, LVLT.length, '레벨'); f.rp = v ? LVLT[v - 1] : 0; }
          if (has(src.cap)) f.cap = rng(src.cap, 8, INV_LEN, '가방 칸');
          if (has(src.spd)) f.spd = Math.round(rngf(src.spd, 0.2, 5, '이동 속도 배율') * 100) / 100;
          if (has(src.god)) f.god = bool(src.god) ? 1 : 0;
          if (!Object.keys(f).length) return '바꿀 값이 없다';
          return { op: 'set', f };
        }
        /* --- 펫 --- */
        case 'pet_give': {
          const sp = String(o.sp || '');
          const c = CRE[sp];
          if (!c) return '없는 생물 종이다: ' + sp;
          const r = { op: 'pet_give', sp, n: has(o.n) ? rng(o.n, 1, 20, '마리 수') : 1, level: has(o.level) ? rng(o.level, 1, CAT.petLvCap, '레벨') : 1 };
          const nm = petName(o.name); if (nm) r.name = nm;
          if (has(o.job)) { const j = String(o.job); if (j !== 'auto' && !CAT.jobs[j]) return '없는 작업이다: ' + j; if (c.legend && j !== 'auto') return '전설 탈것은 작업을 맡길 수 없다'; r.job = j; }
          return r;
        }
        case 'pet_edit': {
          const pid = String(o.pid || ''); if (!/^pet_\d{1,9}$/.test(pid)) return '펫 ID가 틀렸다';
          const f = {}, src = o.f || {};
          if (has(src.name)) { const nm = petName(src.name); if (!nm) return '이름이 비었다'; f.name = nm; }
          if (has(src.level)) f.level = rng(src.level, 1, CAT.petLvCap, '레벨');
          if (has(src.exp)) f.exp = rng(src.exp, 0, 999, '경험치');
          if (has(src.full)) f.full = rng(src.full, 0, 100, '배부름');
          if (has(src.job)) { const j = String(src.job); if (j !== 'auto' && !CAT.jobs[j]) return '없는 작업이다: ' + j; f.job = j; }
          if (has(src.base)) f.base = bool(src.base);
          if (has(src.follow)) f.follow = bool(src.follow);
          if (has(src.sp)) { if (!CRE[String(src.sp)]) return '없는 생물 종이다'; f.sp = String(src.sp); }
          if (!Object.keys(f).length) return '바꿀 값이 없다';
          return { op: 'pet_edit', pid, f };
        }
        case 'pet_del': {
          if (bool(o.all)) return { op: 'pet_del', all: true };
          const pid = String(o.pid || ''); if (!/^pet_\d{1,9}$/.test(pid)) return '펫 ID가 틀렸다';
          return { op: 'pet_del', pid };
        }
        /* --- 건물 --- */
        case 'bld_place': {
          const t = String(o.t || ''); const d = BLD[t]; if (!d) return '없는 건물이다: ' + t;
          const r = { op: 'bld_place', t, rot: has(o.rot) ? rng(o.rot, 0, 3, '방향') : 0 };
          if (has(o.x) || has(o.y)) { r.x = rng(o.x, 0, 4000, 'x'); r.y = rng(o.y, 0, 4000, 'y'); }
          if (t === 'basecore' && has(o.level)) r.level = rng(o.level, 1, 3, '거점 레벨');
          return r;
        }
        case 'bld_del': {
          if (has(o.t) && bool(o.all)) { const t = String(o.t); if (!BLD[t]) return '없는 건물이다'; return { op: 'bld_del', t, all: true }; }
          const bid = int(o.bid); if (!(bid >= 0 && bid < 2e9)) return '건물 ID가 틀렸다';
          return { op: 'bld_del', bid };
        }
        case 'bld_inv': {
          const bid = int(o.bid); if (!(bid >= 0 && bid < 2e9)) return '건물 ID가 틀렸다';
          if (bool(o.clear)) return { op: 'bld_inv', bid, clear: true };
          const id = String(o.id || ''), n = int(o.n);
          if (!ITEM[id]) return '없는 아이템 ID다: ' + id;
          if (!(n >= 1 && n <= 99999)) return '개수는 1~99999다';
          return { op: 'bld_inv', bid, id, n };
        }
        case 'bld_set': {
          const bid = int(o.bid); if (!(bid >= 0 && bid < 2e9)) return '건물 ID가 틀렸다';
          const f = {}, src = o.f || {};
          if (has(src.level)) f.level = rng(src.level, 1, 3, '거점 레벨');
          if (has(src.fuel)) f.fuel = rng(src.fuel, 0, 100000, '연료');
          if (has(src.rot)) f.rot = rng(src.rot, 0, 3, '방향');
          if (!Object.keys(f).length) return '바꿀 값이 없다';
          return { op: 'bld_set', bid, f };
        }
        /* --- 연구 --- */
        case 'tech': {
          const l = idList(o, TECH, '연구'); if (typeof l === 'string') return l;
          return { op: 'tech', ids: l.ids, all: l.all, on: o.on == null ? true : bool(o.on) };
        }
        case 'recipes': {
          const l = idList(o, REC, '제작법'); if (typeof l === 'string') return l;
          return { op: 'recipes', ids: l.ids, all: l.all };
        }
        /* --- 퀘스트 · 깃발 --- */
        case 'quest': {
          const mode = String(o.mode || '');
          if (mode === 'cur') { const id = String(o.id || ''); if (!QUEST[id]) return '없는 퀘스트다: ' + id; return { op: 'quest', mode, id }; }
          if (mode === 'done' || mode === 'undo') {
            const l = idList(o, QUEST, '퀘스트'); if (typeof l === 'string') return l;
            return { op: 'quest', mode, ids: l.ids, reward: mode === 'done' && bool(o.reward) };
          }
          return 'mode는 cur·done·undo 중 하나다';
        }
        case 'flag': {
          const k = String(o.k || '');
          if (!FLAG_RE.test(k) || BAD_KEYS.has(k)) return '깃발 이름은 영문·숫자·_ 32자 이내다';
          let v = o.v;
          if (v === null || v === undefined || v === '') return { op: 'flag', k, v: null };
          if (typeof v === 'boolean') v = v ? 1 : 0;
          else if (typeof v === 'number') { if (!Number.isFinite(v)) return '값이 틀렸다'; }
          else { const s = String(v).slice(0, 60); v = Number.isFinite(+s) && s.trim() !== '' ? +s : s; }
          return { op: 'flag', k, v };
        }
        case 'key': {
          const src = String(o.src || '');
          if (src === 'all') return { op: 'key', src };
          if (!KEY_RE.test(src)) return '열쇠 출처는 sea·dig·cave·altar0~ 중 하나다';
          return { op: 'key', src, item: o.item == null ? true : bool(o.item) };
        }
        /* --- 세계 --- */
        case 'time': {
          const r = { op: 'time' };
          if (has(o.day)) r.day = rng(o.day, 1, 99999, '날짜');
          if (has(o.hour)) r.hour = rngf(o.hour, 0, 23.99, '시각');
          if (r.day == null && r.hour == null) return '날짜나 시각을 넣어라';
          return r;
        }
        case 'weather': {
          const k = String(o.k || ''); if (!Object.prototype.hasOwnProperty.call(CAT.weathers, k)) return '없는 날씨다: ' + k;
          return { op: 'weather', k, hours: has(o.hours) ? rngf(o.hours, 0.5, 240, '지속 시간') : 6 };
        }
        case 'tp': {
          const place = String(o.place || 'xy');
          if (place === 'xy') { const lk = String(o.lk || 's'); if (!LK_RE.test(lk)) return '층 이름이 틀렸다'; return { op: 'tp', place, lk, x: rng(o.x, 0, 4000, 'x'), y: rng(o.y, 0, 4000, 'y') }; }
          if (['start', 'temple', 'spawn'].includes(place)) return { op: 'tp', place };
          if (place === 'ruin' || place === 'cave') return { op: 'tp', place, i: has(o.i) ? rng(o.i, 0, 99, '번호') : 0 };
          return '장소는 xy·start·temple·spawn·ruin·cave 중 하나다';
        }
        case 'reveal': case 'respawn': {
          if (bool(o.all) || !has(o.lk)) return { op: o.op, all: true };
          const lk = String(o.lk); if (!LK_RE.test(lk)) return '층 이름이 틀렸다';
          return { op: o.op, lk };
        }
        /* --- 생물 소환 (실시간 전용) --- */
        case 'cre_spawn': {
          const sp = String(o.sp || ''); if (!CRE[sp]) return '없는 생물 종이다: ' + sp;
          return { op: 'cre_spawn', sp, n: has(o.n) ? rng(o.n, 1, 10, '마리 수') : 1, hp: has(o.hp) ? rng(o.hp, 1, 100, '체력 %') : 100, aggro: bool(o.aggro) };
        }
        case 'cre_clear': return { op: 'cre_clear', r: has(o.r) ? rng(o.r, 1, 60, '반경') : 20 };
        /* --- 도감 · 장신구 --- */
        case 'dex': {
          const l = idList(o, DEX, '도감'); if (typeof l === 'string') return l;
          return { op: 'dex', ids: l.ids, all: l.all, on: o.on == null ? true : bool(o.on) };
        }
        case 'acc': {
          const slot = String(o.slot || '');
          if (!ACC_SLOTS.includes(slot)) return '장신구 자리는 head·neck·ring 중 하나다';
          if (!has(o.id)) return { op: 'acc', slot, id: null };
          const id = String(o.id), it = ITEM[id];
          if (!it || it.acc !== slot) return '이 자리에 맞는 장신구가 아니다: ' + id;
          return { op: 'acc', slot, id };
        }
      }
      return '허용되지 않은 조작이다';
    }

    /* ===== 적용 ===== */
    function stackPut(inv, cap, id, n) {
      const it = ITEM[id], st = it.stack || 1;
      for (let i = 0; i < cap && n > 0; i++) { const s = inv[i]; if (s && s.id === id && s.n < st) { const k = Math.min(n, st - s.n); if (it.perish) s.f = ((s.f ?? 1) * s.n + k) / (s.n + k); s.n += k; n -= k; } }
      for (let i = 0; i < cap && n > 0; i++) if (!inv[i]) { const k = Math.min(n, st); inv[i] = it.perish ? { id, n: k, f: 1 } : { id, n: k }; n -= k; }
      return n;
    }
    const ptile = (p) => [Math.floor((+p.x || 0) / TS), Math.floor(((+p.y || 0) - 2) / TS)];
    const surf = (sv) => sv.layers && sv.layers.s;
    const meta = (sv) => (surf(sv) && surf(sv).meta) || {};
    const bfoot = (t, x, y) => { const d = BLD[t], a = []; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) a.push([x + i, y + j]); return a; };
    const houseIn = (b, tx, ty) => tx >= b.x + 1 && tx <= b.x + 4 && ty >= b.y + 1 && ty <= b.y + 3;
    function placeWhy(sv, t, x, y, L, T, O) {
      const d = BLD[t];
      if (t === 'basecore' && sv.blds.some((b) => b.t === 'basecore')) return '거점 핵심은 하나만 지을 수 있다';
      for (const [tx, ty] of bfoot(t, x, y)) {
        if (tx < 0 || ty < 0 || tx >= L.w || ty >= L.h) return '지도 밖이다';
        const tt = T[ty * L.w + tx];
        if (tt === CAT.tiles.wall || tt === CAT.tiles.void) return '지을 수 없는 땅이다';
        if (WATERY.has(tt) && !d.water) return '물 위다';
        const k = sv.blk && sv.blk[tx + ',' + ty]; if (k && k.w) return '벽 블록이 있다';
        for (const b of sv.blds) {
          const e = BLD[b.t]; if (!e) continue;
          if (tx >= b.x && tx < b.x + e.w && ty >= b.y && ty < b.y + e.h) { if (!(e.house && d.furn && houseIn(b, tx, ty))) return '이미 건물이 있다'; }
          if (d.house && tx >= b.x && tx < b.x + e.w && ty >= b.y && ty < b.y + e.h) return '공간이 부족하다';
        }
      }
      return null;
    }
    function layerOf(sv, lk) { const L = sv.layers && sv.layers[lk]; if (!L) return null; return L; }
    function walkable(L, T, x, y) { if (x < 0 || y < 0 || x >= L.w || y >= L.h) return false; const t = T[y * L.w + x]; return t !== CAT.tiles.wall && t !== CAT.tiles.void && !WATERY.has(t); }
    /* 걸을 수 있는 가장 가까운 칸 */
    function nearWalk(L, x, y) {
      const T = u8(L, 't'); if (!T) return { x, y };
      for (let r = 0; r <= 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (walkable(L, T, x + dx, y + dy)) return { x: x + dx, y: y + dy };
      }
      return { x, y };
    }
    function moveTo(sv, lk, tx, ty, label) {
      const L = layerOf(sv, lk); if (!L) return { ok: false, msg: '그 층(' + lk + ')은 아직 만들어지지 않았다. 한 번 들어가 본 층만 갈 수 있다' };
      if (tx < 0 || ty < 0 || tx >= L.w || ty >= L.h) return { ok: false, msg: '지도 밖이다 (' + L.w + '×' + L.h + ')' };
      const w = nearWalk(L, tx, ty), p = sv.p;
      sv.lk = lk; p.x = w.x * TS + 8; p.y = w.y * TS + 15; p.dead = false; p.sleeping = null;
      if (p.mount && lk !== 's') p.mount = null;
      return { ok: true, msg: (label || '') + ' ' + lk + ' (' + w.x + ', ' + w.y + ')로 옮겼다', tp: true };
    }
    function findPet(sv, pid) { return (sv.pets || []).find((x) => x.id === pid); }
    function findBld(sv, bid) { return (sv.blds || []).find((b) => +b.id === bid); }

    function apply(sv, o) {
      const p = sv.p;
      if (!p || typeof p !== 'object') throw new Error('저장에 플레이어 정보가 없다');
      if (!Array.isArray(p.inv)) p.inv = Array(INV_LEN).fill(null);
      while (p.inv.length < INV_LEN) p.inv.push(null);
      for (const k of ['pets', 'blds', 'markers']) if (!Array.isArray(sv[k])) sv[k] = [];
      for (const k of ['techs', 'dex', 'flags', 'qdone', 'farms']) if (!sv[k] || typeof sv[k] !== 'object') sv[k] = {};
      const cap = Math.min(INV_LEN, p.cap | 0 || 24), now = +sv.time || 0;
      switch (o.op) {
        case 'give': { const left = stackPut(p.inv, cap, o.id, o.n); return { ok: left < o.n, left, msg: left ? `${o.n - left}개 넣었다. ${left}개는 자리가 없다` : `${o.n}개 넣었다` }; }
        case 'take': {
          if (o.slot != null) { const s = p.inv[o.slot]; p.inv[o.slot] = null; return { ok: !!s, msg: s ? `${o.slot}번 칸 비웠다 (${s.id} ×${s.n})` : '빈 칸이다' }; }
          let n = o.n;
          for (let i = p.inv.length - 1; i >= 0 && n > 0; i--) { const s = p.inv[i]; if (s && s.id === o.id) { const k = Math.min(n, s.n); s.n -= k; n -= k; if (!s.n) p.inv[i] = null; } }
          return { ok: n < o.n, msg: `${o.n - n}개 뺐다`, left: n };
        }
        case 'clear': p.inv = Array(INV_LEN).fill(null); p.sel = 0; return { ok: true, msg: '가방을 비웠다' };
        case 'heal': Object.assign(p, { hp: 100, hun: 100, thi: 100, fat: 0, tmp: 50, sick: 0, dead: false }); return { ok: true, msg: '회복했다' };
        case 'set': {
          const f = o.f;
          for (const k of STAT) if (f[k] != null) p[k] = f[k];
          if (f.sick != null) p.sick = f.sick;
          if (f.rp != null) sv.rp = f.rp;
          if (f.rspent != null) sv.rspent = f.rspent;
          if ((+sv.rspent || 0) > (+sv.rp || 0)) sv.rspent = sv.rp;
          if (f.cap != null) { p.cap = f.cap; if (f.cap >= 36) p.bag = true; }
          if (f.spd != null) { if (f.spd === 1) delete p.spdMul; else p.spdMul = f.spd; }
          if (f.god != null) { if (f.god) sv.god = 1; else delete sv.god; }
          return { ok: true, msg: '값을 바꿨다' + (f.god != null ? (f.god ? ' (무적 켬)' : ' (무적 끔)') : '') };
        }
        case 'spawn': {
          const start = meta(sv).start;
          const sp = p.spawn || (start ? { lk: 's', x: start.x, y: start.y } : null);
          if (!sp) return { ok: false, msg: '시작 지점을 찾지 못했다' };
          if (!layerOf(sv, sp.lk || 's')) return { ok: false, msg: '부활 지점 층이 없다' };
          sv.lk = sp.lk || 's'; p.x = sp.x * TS + 8; p.y = sp.y * TS + 14; p.dead = false; p.sleeping = null;
          return { ok: true, msg: '부활 지점으로 옮겼다', tp: true };
        }
        /* --- 펫 --- */
        case 'pet_give': {
          const c = CRE[o.sp], made = [];
          const [tx, ty] = ptile(p);
          for (let k = 0; k < o.n; k++) {
            const seq = Math.max(1, +sv.petSeq || 1);
            const id = 'pet_' + seq; sv.petSeq = seq + 1;
            const pet = { id, speciesId: c.id, name: o.name || c.n, level: o.level, exp: 0, follow: true, x: (tx * TS + 8) - 14 + (k % 5) * 6, y: (ty * TS + 15) + 10 + Math.floor(k / 5) * 6, lk: sv.lk || 's', dir: 0, f: 0, ft: 0, base: false, job: c.legend ? 'auto' : (o.job || 'auto'), full: 100, state: 'idle', cur: null };
            sv.pets.push(pet); made.push(id);
          }
          if (!sv.dex[c.id]) sv.dex[c.id] = dexEntry(sv);
          return { ok: true, msg: `${c.n} ${o.n}마리를 줬다 (${made.join(', ')})${c.legend ? ' · 전설 탈것' : c.mount ? ' · 탈것 가능' : ''}`, pets: made };
        }
        case 'pet_edit': {
          const pet = findPet(sv, o.pid); if (!pet) return { ok: false, msg: '그 펫이 없다: ' + o.pid };
          const f = o.f, sp = CRE[f.sp || pet.speciesId], legend = !!(sp && sp.legend);
          if (f.sp) pet.speciesId = f.sp;
          if (f.name) pet.name = f.name;
          if (f.level != null) { pet.level = f.level; if (f.level >= CAT.petLvCap) pet.exp = 0; }
          if (f.exp != null) pet.exp = pet.level >= CAT.petLvCap ? 0 : Math.min(f.exp, 4 + 2 * (pet.level || 1) - 1);
          if (f.full != null) { pet.full = f.full; if (f.full > 0 && pet.state === 'hungry') pet.state = 'idle'; }
          if (f.job) { if (legend && f.job !== 'auto') return { ok: false, msg: '전설 탈것은 작업을 맡길 수 없다' }; pet.job = f.job; pet.cur = null; }
          if (f.base != null) {
            if (f.base) {
              if (legend) return { ok: false, msg: '전설 탈것은 거점에 둘 수 없다' };
              if (!sv.blds.some((b) => b.t === 'basecore')) return { ok: false, msg: '거점 핵심이 없다. 먼저 거점 핵심을 지어라' };
              pet.base = true; pet.follow = false; pet.state = 'idle'; pet.cur = null;
              if (p.mount === pet.id) p.mount = null;
            } else { pet.base = false; pet.follow = true; pet.state = 'idle'; pet.cur = null; }
          }
          if (f.follow != null && !pet.base) pet.follow = f.follow;
          if (legend) { pet.base = false; pet.job = 'auto'; }
          return { ok: true, msg: `${pet.name}(${pet.id})를 고쳤다` };
        }
        case 'pet_del': {
          if (o.all) { const n = sv.pets.length; sv.pets = []; p.mount = null; return { ok: n > 0, msg: `펫 ${n}마리를 모두 지웠다` }; }
          const i = sv.pets.findIndex((x) => x.id === o.pid); if (i < 0) return { ok: false, msg: '그 펫이 없다: ' + o.pid };
          const pet = sv.pets[i]; sv.pets.splice(i, 1); if (p.mount === pet.id) p.mount = null;
          return { ok: true, msg: `${pet.name}(${pet.id})를 지웠다` };
        }
        /* --- 건물 --- */
        case 'bld_place': {
          const L = surf(sv); if (!L) return { ok: false, msg: '지상 지형이 없다' };
          const T = u8(L, 't'), O = u8(L, 'o'); if (!T || !O) return { ok: false, msg: '지형을 읽지 못했다' };
          let x = o.x, y = o.y, why = null;
          if (x == null) {
            let [px, py] = (sv.lk || 's') === 's' ? ptile(p) : [meta(sv).start.x, meta(sv).start.y];
            const d = BLD[o.t]; px -= Math.floor(d.w / 2); py -= d.h + 1;
            found: for (let r = 0; r <= 14; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
              if (!placeWhy(sv, o.t, px + dx, py + dy, L, T, O)) { x = px + dx; y = py + dy; break found; }
            }
            if (x == null) return { ok: false, msg: '플레이어 근처에 지을 빈 자리가 없다' };
          } else if ((why = placeWhy(sv, o.t, x, y, L, T, O))) return { ok: false, msg: why };
          const d = BLD[o.t];
          for (const [tx, ty] of bfoot(o.t, x, y)) O[ty * L.w + tx] = 0;
          u8put(L, 'o', O);
          if (Array.isArray(L.resp)) { const cut = new Set(bfoot(o.t, x, y).map(([a, b]) => b * L.w + a)); L.resp = L.resp.filter((r) => !cut.has(r.i)); }
          const nb = Math.max(1, +sv.nextB || 1);
          const b = { id: nb, t: o.t, x, y, rot: o.rot, data: {} }; sv.nextB = nb + 1;
          if (d.store) b.data.inv = Array(d.store).fill(null);
          if (d.fuel) b.data.fuel = 0;
          if (o.t === 'basecore') { b.data.level = o.level || 1; b.data.orders = []; b.rot = b.data.level - 1; }
          sv.blds.push(b);
          if (d.farm) for (const [tx, ty] of bfoot(o.t, x, y)) sv.farms[tx + ',' + ty] = sv.farms[tx + ',' + ty] || { c: null, st: 0, t: 0, prot: o.t === 'greenhouse' };
          if (d.house) sv.flags.house = 1;
          return { ok: true, msg: `${d.n}을(를) (${x}, ${y})에 지었다 · ID ${b.id}`, bid: b.id, bld: true };
        }
        case 'bld_del': {
          const kill = o.all ? sv.blds.filter((b) => b.t === o.t) : sv.blds.filter((b) => +b.id === o.bid);
          if (!kill.length) return { ok: false, msg: '그 건물이 없다' };
          let back = 0;
          for (const b of kill) {
            const d = BLD[b.t] || { w: 1, h: 1 };
            /* 보관함 내용은 가방으로 (넘치면 잃는다) */
            if (b.data && Array.isArray(b.data.inv)) for (const s of b.data.inv) if (s && ITEM[s.id]) { const l = stackPut(p.inv, cap, s.id, s.n); back += s.n - l; }
            if (d.farm) for (const [tx, ty] of bfoot(b.t, b.x, b.y)) delete sv.farms[tx + ',' + ty];
            if (b.t === 'basecore') for (const pet of sv.pets) if (pet.base) { pet.base = false; pet.follow = true; pet.state = 'idle'; pet.cur = null; }
          }
          const ks = new Set(kill);
          sv.blds = sv.blds.filter((b) => !ks.has(b));
          return { ok: true, msg: `건물 ${kill.length}개를 철거했다` + (back ? ` (보관함 물건 ${back}개는 가방으로)` : ''), bld: true };
        }
        case 'bld_inv': {
          const b = findBld(sv, o.bid); if (!b) return { ok: false, msg: '그 건물이 없다' };
          const d = BLD[b.t]; if (!d || !d.store) return { ok: false, msg: '보관함이 없는 건물이다' };
          b.data = b.data || {}; if (!Array.isArray(b.data.inv)) b.data.inv = Array(d.store).fill(null);
          while (b.data.inv.length < d.store) b.data.inv.push(null);
          if (o.clear) { b.data.inv = Array(d.store).fill(null); return { ok: true, msg: d.n + ' 보관함을 비웠다' }; }
          const left = stackPut(b.data.inv, b.data.inv.length, o.id, o.n);
          return { ok: left < o.n, left, msg: `${d.n}에 ${o.n - left}개 넣었다` + (left ? ` (${left}개는 자리가 없다)` : '') };
        }
        case 'bld_set': {
          const b = findBld(sv, o.bid); if (!b) return { ok: false, msg: '그 건물이 없다' };
          b.data = b.data || {};
          if (o.f.level != null) { if (b.t !== 'basecore') return { ok: false, msg: '레벨은 거점 핵심만 있다' }; b.data.level = o.f.level; b.rot = o.f.level - 1; if (!b.data.inv) b.data.inv = Array(48).fill(null); if (!b.data.orders) b.data.orders = []; }
          if (o.f.fuel != null) { if (!BLD[b.t].fuel) return { ok: false, msg: '연료를 쓰지 않는 건물이다' }; b.data.fuel = o.f.fuel; }
          if (o.f.rot != null && b.t !== 'basecore') b.rot = o.f.rot;
          return { ok: true, msg: `${BLD[b.t].n} #${b.id}를 고쳤다`, bld: true };
        }
        /* --- 연구 --- */
        case 'tech': {
          let n = 0;
          for (const id of o.ids) { if (o.on) { if (!sv.techs[id]) { sv.techs[id] = now || 1; n++; } } else if (sv.techs[id] != null) { delete sv.techs[id]; n++; } }
          return { ok: true, msg: o.on ? `연구 ${n}개를 풀었다` : `연구 ${n}개를 잠갔다` };
        }
        case 'recipes': {
          const need = new Set(); let fl = 0;
          for (const id of o.ids) { const r = REC[id]; if (r.tech) need.add(r.tech); if (!sv.flags['crafted_' + id]) { sv.flags['crafted_' + id] = 1; fl++; } }
          let n = 0; for (const t of need) if (!sv.techs[t]) { sv.techs[t] = now || 1; n++; }
          return { ok: true, msg: `제작법 ${o.ids.length}개: 필요한 연구 ${n}개를 풀었다` };
        }
        /* --- 퀘스트 --- */
        case 'quest': {
          const qs = CAT.quests;
          if (o.mode === 'cur') {
            let before = true;
            for (const q of qs) { if (q.id === o.id) before = false; if (before) { if (!sv.qdone[q.id]) sv.qdone[q.id] = now || 1; } else delete sv.qdone[q.id]; }
            return { ok: true, msg: `지금 퀘스트를 "${QUEST[o.id].n}"(으)로 맞췄다` };
          }
          let n = 0, got = 0;
          for (const id of o.ids) {
            if (o.mode === 'done') { if (!sv.qdone[id]) { sv.qdone[id] = now || 1; n++; if (o.reward) for (const k in QUEST[id].rw) if (ITEM[k] && QUEST[id].rw[k]) { got += QUEST[id].rw[k] - stackPut(p.inv, cap, k, QUEST[id].rw[k]); } } }
            else if (sv.qdone[id] != null) { delete sv.qdone[id]; n++; }
          }
          return { ok: true, msg: o.mode === 'done' ? `퀘스트 ${n}개를 완료로 했다` + (o.reward ? ` (보상 ${got}개)` : '') : `퀘스트 ${n}개를 안 한 것으로 되돌렸다` };
        }
        case 'flag': {
          if (o.v === null) { delete sv.flags[o.k]; return { ok: true, msg: `깃발 ${o.k}를 지웠다` }; }
          sv.flags[o.k] = o.v; return { ok: true, msg: `깃발 ${o.k} = ${JSON.stringify(o.v)}` };
        }
        case 'key': {
          const srcs = o.src === 'all' ? ['sea', 'dig', 'cave'] : [o.src];
          let n = 0;
          for (const s of srcs) {
            if (sv.flags['k_' + s]) continue;
            sv.flags['k_' + s] = 1; sv.flags.keys = (+sv.flags.keys || 0) + 1; n++;
            if (o.src === 'all' || o.item) stackPut(p.inv, cap, 'key_ruin', 1);
          }
          return { ok: n > 0, msg: n ? `유적 열쇠 ${n}개를 줬다 (찾은 열쇠 ${sv.flags.keys}개)` : '이미 받은 열쇠다' };
        }
        /* --- 세계 --- */
        case 'time': {
          const d0 = Math.floor(now / DAY), h0 = (now % DAY) / DAY * 24;
          const day = o.day != null ? o.day - 1 : d0, hour = o.hour != null ? o.hour : h0;
          sv.time = day * DAY + hour / 24 * DAY;
          if (sv.weather && sv.weather.until != null && sv.weather.until < sv.time) sv.weather.until = sv.time + DAY * 0.3;
          return { ok: true, msg: `${day + 1}일차 ${Math.floor(hour)}시 ${Math.round((hour % 1) * 60)}분으로 맞췄다` };
        }
        case 'weather': {
          sv.weather = { k: o.k, until: now + o.hours / 24 * DAY, forced: 1 };
          return { ok: true, msg: `날씨를 ${CAT.weathers[o.k]}(으)로 ${o.hours}시간 바꿨다` };
        }
        case 'tp': {
          const m = meta(sv);
          if (o.place === 'xy') return moveTo(sv, o.lk, o.x, o.y, '');
          if (o.place === 'start') return m.start ? moveTo(sv, 's', m.start.x, m.start.y, '시작 지점') : { ok: false, msg: '시작 지점이 없다' };
          if (o.place === 'temple') return m.temple ? moveTo(sv, 's', m.temple.x, m.temple.y + 2, '신전 앞') : { ok: false, msg: '신전이 없다' };
          if (o.place === 'spawn') { const sp = p.spawn || (m.start && { lk: 's', x: m.start.x, y: m.start.y }); return sp ? moveTo(sv, sp.lk || 's', sp.x, sp.y, '부활 지점') : { ok: false, msg: '부활 지점이 없다' }; }
          const list = o.place === 'ruin' ? m.ruins : m.caves;
          if (!Array.isArray(list) || !list[o.i]) return { ok: false, msg: `${o.place === 'ruin' ? '유적' : '동굴'} ${o.i}번이 없다 (모두 ${(list || []).length}개)` };
          const t = list[o.i];
          return moveTo(sv, 's', t.x, t.y + 1, (o.place === 'ruin' ? '유적 ' : '동굴 입구 ') + o.i + '번');
        }
        case 'reveal': {
          const keys = o.all ? Object.keys(sv.layers || {}) : [o.lk];
          let n = 0;
          for (const k of keys) { const L = layerOf(sv, k); if (!L) continue; const E = u8(L, 'ex'); if (!E) continue; E.fill(1); u8put(L, 'ex', E); n++; }
          return { ok: n > 0, msg: n ? `지도 ${n}층을 모두 밝혔다` : '그 층이 없다', map: true };
        }
        case 'respawn': {
          const keys = o.all ? Object.keys(sv.layers || {}) : [o.lk];
          let n = 0;
          for (const k of keys) {
            const L = layerOf(sv, k); if (!L || !Array.isArray(L.resp) || !L.resp.length) continue;
            const O = u8(L, 'o'); if (!O) continue;
            const busy = new Set();
            if (k === 's') for (const b of sv.blds) { if (BLD[b.t]) for (const [tx, ty] of bfoot(b.t, b.x, b.y)) busy.add(ty * L.w + tx); }
            for (const r of L.resp) { const cur = O[r.i]; if ((cur && cur !== CAT.obj.stump && cur !== CAT.obj.berrybush_e) || busy.has(r.i)) continue; O[r.i] = r.o; n++; }
            L.resp = []; u8put(L, 'o', O);
            if (L.hp && !Array.isArray(L.hp) && L.hp.clear) L.hp.clear(); else L.hp = [];
          }
          return { ok: true, msg: `채집물·나무·광맥 ${n}개를 다시 자라게 했다`, map: true };
        }
        /* --- 도감 · 장신구 --- */
        case 'dex': {
          let n = 0;
          for (const id of o.ids) { if (o.on) { if (!sv.dex[id]) { sv.dex[id] = dexEntry(sv); n++; } } else if (sv.dex[id]) { delete sv.dex[id]; n++; } }
          return { ok: true, msg: o.on ? `도감 ${n}종을 등록했다 (모두 ${Object.keys(sv.dex).length}종)` : `도감 ${n}종을 지웠다` };
        }
        case 'acc': {
          p.acc = p.acc && typeof p.acc === 'object' ? p.acc : {};
          const old = p.acc[o.slot];
          if (o.id == null) { if (!old) return { ok: false, msg: '그 자리는 비어 있다' }; const l = ITEM[old] ? stackPut(p.inv, cap, old, 1) : 1; p.acc[o.slot] = null; return { ok: true, msg: '장신구를 벗겼다' + (l ? ' (가방이 꽉 차서 사라졌다)' : ' (가방으로)'), acc: true }; }
          p.acc[o.slot] = o.id;
          let note = '';
          if (old && old !== o.id && ITEM[old]) note = stackPut(p.inv, cap, old, 1) ? ' · 벗은 것은 가방이 꽉 차서 사라졌다' : ' · 벗은 것은 가방으로';
          return { ok: true, msg: `${ITEM[o.id].name}을(를) 씌웠다${note}`, acc: true };
        }
        case 'cre_spawn': case 'cre_clear': return { ok: false, msg: '생물 소환·치우기는 접속 중일 때만 된다' };
      }
      throw new Error('허용되지 않은 조작');
    }
    function dexEntry(sv) {
      const now = +sv.time || 0, [x, y] = ptile(sv.p);
      return { cnt: 1, day: Math.floor(now / DAY), season: Math.floor(Math.floor(now / DAY) / 5) % 4, hour: (now % DAY) / DAY * 24, reg: 0, x, y, lk: sv.lk || 's', w: 'clear', admin: 1 };
    }

    /* 관리자 화면용 요약 (펫·건물 목록 포함) */
    function summarize(sv) {
      const p = sv.p || {}, inv = Array.isArray(p.inv) ? p.inv : [];
      const r = (v) => Math.round((+v || 0) * 10) / 10;
      const L = surf(sv) || {}, m = L.meta || {}, now = +sv.time || 0;
      const prim = {}; for (const k in sv.flags || {}) { const v = sv.flags[k]; if (v == null || typeof v !== 'object') prim[k] = v; }
      return {
        day: Math.floor(now / DAY) + 1, hour: r((now % DAY) / DAY * 24), seed: sv.seed, variant: sv.variant || '', hard: !!sv.hard, savedAt: sv.savedAt || 0,
        lk: sv.lk || 's', tx: Math.floor((+p.x || 0) / TS), ty: Math.floor(((+p.y || 0) - 2) / TS), spawn: p.spawn || null,
        hp: r(p.hp), hun: r(p.hun), thi: r(p.thi), fat: r(p.fat), tmp: r(p.tmp), sick: r(p.sick), dead: !!p.dead, cap: p.cap | 0 || 24,
        god: !!sv.god, spd: +p.spdMul || 1, mount: p.mount || null, weather: sv.weather ? sv.weather.k : '',
        inv: inv.map((s, i) => s && { i, id: s.id, name: ITEM[s.id] ? ITEM[s.id].name : '?' + s.id, n: s.n, f: s.f != null ? r(s.f * 100) : undefined }).filter(Boolean),
        acc: p.acc || {},
        pets: (sv.pets || []).slice(0, 200).map((x) => ({ id: x.id, name: x.name, sp: x.speciesId, spn: CRE[x.speciesId] ? CRE[x.speciesId].n : '?', level: x.level | 0, exp: x.exp | 0, full: Math.round(+x.full || 0), job: x.job || '', base: !!x.base, follow: !!x.follow, legend: !!(CRE[x.speciesId] && CRE[x.speciesId].legend), mount: CRE[x.speciesId] ? CRE[x.speciesId].mount || '' : '' })),
        blds: (sv.blds || []).slice(0, 400).map((b) => ({ id: b.id, t: b.t, n: BLD[b.t] ? BLD[b.t].n : b.t, x: b.x, y: b.y, rot: b.rot | 0, level: b.data && b.data.level, store: BLD[b.t] && BLD[b.t].store ? (b.data && Array.isArray(b.data.inv) ? b.data.inv.filter(Boolean).length : 0) + '/' + BLD[b.t].store : '', fuel: b.data && b.data.fuel != null ? Math.round(b.data.fuel) : undefined })),
        nblds: (sv.blds || []).length,
        rp: +sv.rp || 0, rspent: +sv.rspent || 0, level: rlvl(+sv.rp || 0), techs: Object.keys(sv.techs || {}).length, techIds: Object.keys(sv.techs || {}),
        dex: Object.keys(sv.dex || {}).length, dexN: CAT.dex.length, dexIds: Object.keys(sv.dex || {}),
        quests: Object.keys(sv.qdone || {}).length, qdone: Object.keys(sv.qdone || {}), qcur: (CAT.quests.find((q) => !(sv.qdone || {})[q.id]) || {}).id || '',
        flags: prim, keys: +(sv.flags || {}).keys || 0, room: sv.room || '',
        layers: Object.keys(sv.layers || {}).map((k) => ({ k, w: sv.layers[k].w, h: sv.layers[k].h, depth: sv.layers[k].depth | 0 })),
        places: { start: m.start || null, temple: m.temple || null, ruins: (m.ruins || []).length, caves: (m.caves || []).length },
      };
    }
    return { check, apply, summarize, BULK_OPS, LIVE_ONLY, ITEM, CRE, BLD, TECH, QUEST, DEX };
  }
  class CheckErr extends Error {}
  const API = { create, catalogFrom, BULK_OPS, LIVE_ONLY };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.ADMINOPS_LIB = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
