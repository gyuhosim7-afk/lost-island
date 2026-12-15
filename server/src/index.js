/* LOST ISLAND 서버 (Cloudflare Workers + Durable Objects)
   - 계정: 닉네임 + 비밀번호 (PBKDF2 해시) → 토큰
   - 클라우드 저장: 압축된 저장 파일을 슬롯별로 보관 (solo, room:코드)
   - 방: 방 코드마다 하나의 Room 객체가 같은 섬(시드)과 월드 변경, 접속자 위치를 중계 */
import { DurableObject } from 'cloudflare:workers';
import ITEM_LIST from '../../admin/items.json'; // node tools/gen_items.js 로 js/data.js에서 생성

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization,Content-Type',
  'Access-Control-Expose-Headers': 'X-Saved-At',
};
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...CORS } });
const err = (m, s = 400) => json({ error: m }, s);
const NAME_RE = /^[0-9A-Za-z가-힣_]{2,12}$/;
const CODE_RE = /^[A-Z0-9]{5}$/;
const MAX_SAVE = 1800000; // Durable Object 한 행 최대 2MB보다 작게

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const rand = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
async function hashPass(pass, saltHex) {
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256));
}

/* ===== 관리자: 저장 파일 다루기 =====
   저장 = gzip(JSON). 타입 배열은 {__u8:base64} 그대로 두고 손대지 않는다 (클라이언트 js/net.js와 같은 형식). */
const ITEM = Object.fromEntries(ITEM_LIST.map((i) => [i.id, i]));
const TS = 16, DAY = 360, INV_LEN = 36;
const LVLT = [0, 15, 40, 90, 170, 280, 430, 630, 900, 1250, 1700]; // js/game.js와 같게
const STAT_KEYS = ['hp', 'hun', 'thi', 'fat', 'tmp']; // 0~100
const SLOT_RE = /^(solo|room:[A-Z0-9]{5})$/;
async function gunzipJSON(buf) {
  const t = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  return JSON.parse(t);
}
async function gzipJSON(o) {
  return await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
}
const rlvl = (rp) => { let l = 0; for (let i = 0; i < LVLT.length; i++) if (rp >= LVLT[i]) l = i + 1; return l; };
const int = (v) => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && Number.isFinite(+v) ? Math.trunc(+v) : NaN;
/* 관리자 조작 검사: 허용된 것만, 숫자 범위 확인. 통과하면 정리된 조작을 돌려준다 */
function checkOp(o) {
  if (!o || typeof o !== 'object') return '조작 형식이 틀렸다';
  switch (o.op) {
    case 'give': {
      const id = String(o.id || ''), n = int(o.n);
      if (!ITEM[id]) return '없는 아이템 ID다: ' + id;
      if (!(n >= 1 && n <= 9999)) return '개수는 1~9999다';
      return { op: 'give', id, n };
    }
    case 'take': {
      if (o.slot != null && o.slot !== '') {
        const slot = int(o.slot);
        if (!(slot >= 0 && slot < INV_LEN)) return '칸 번호는 0~35다';
        return { op: 'take', slot };
      }
      const id = String(o.id || ''), n = int(o.n);
      if (!ITEM[id]) return '없는 아이템 ID다: ' + id;
      if (!(n >= 1 && n <= 99999)) return '개수는 1 이상이다';
      return { op: 'take', id, n };
    }
    case 'clear': case 'heal': case 'spawn': return { op: o.op };
    case 'set': {
      const f = {}, src = o.f || {};
      for (const k of STAT_KEYS) if (src[k] != null && src[k] !== '') { const v = int(src[k]); if (!(v >= 0 && v <= 100)) return k + ' 값은 0~100이다'; f[k] = v; }
      if (src.sick != null && src.sick !== '') { const v = int(src.sick); if (!(v >= 0 && v <= 9999)) return 'sick 값이 틀렸다'; f.sick = v; }
      if (src.rp != null && src.rp !== '') { const v = int(src.rp); if (!(v >= 0 && v <= 1e7)) return 'rp 값이 틀렸다'; f.rp = v; }
      if (src.level != null && src.level !== '') { const v = int(src.level); if (!(v >= 0 && v <= LVLT.length)) return '레벨은 0~' + LVLT.length + '이다'; f.rp = v ? LVLT[v - 1] : 0; }
      if (!Object.keys(f).length) return '바꿀 값이 없다';
      return { op: 'set', f };
    }
  }
  return '허용되지 않은 조작이다';
}
/* 가방에 넣기: 게임의 stackPut과 같은 규칙 (같은 것끼리 합치고 남은 칸에) */
function stackPut(inv, cap, id, n) {
  const it = ITEM[id], st = it.stack || 1;
  for (let i = 0; i < cap && n > 0; i++) { const s = inv[i]; if (s && s.id === id && s.n < st) { const k = Math.min(n, st - s.n); if (it.perish) s.f = ((s.f ?? 1) * s.n + k) / (s.n + k); s.n += k; n -= k; } }
  for (let i = 0; i < cap && n > 0; i++) if (!inv[i]) { const k = Math.min(n, st); inv[i] = it.perish ? { id, n: k, f: 1 } : { id, n: k }; n -= k; }
  return n;
}
function applyOp(sv, o) {
  const p = sv.p;
  if (!p || typeof p !== 'object') throw new Error('저장에 플레이어 정보가 없다');
  if (!Array.isArray(p.inv)) p.inv = Array(INV_LEN).fill(null);
  while (p.inv.length < INV_LEN) p.inv.push(null);
  const cap = Math.min(INV_LEN, p.cap | 0 || 24);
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
      for (const k in o.f) if (k === 'rp') sv.rp = o.f.rp; else p[k] = o.f[k];
      if (sv.rspent > sv.rp) sv.rspent = sv.rp;
      return { ok: true, msg: '값을 바꿨다' };
    }
    case 'spawn': {
      const start = sv.layers && sv.layers.s && sv.layers.s.meta && sv.layers.s.meta.start;
      const sp = p.spawn || (start ? { lk: 's', x: start.x, y: start.y } : null);
      if (!sp) return { ok: false, msg: '시작 지점을 찾지 못했다' };
      sv.lk = sp.lk || 's'; p.x = sp.x * TS + 8; p.y = sp.y * TS + 14; p.dead = false; p.sleeping = false;
      return { ok: true, msg: '부활 지점으로 옮겼다' };
    }
  }
  throw new Error('허용되지 않은 조작');
}
function summarize(sv) {
  const p = sv.p || {}, inv = Array.isArray(p.inv) ? p.inv : [];
  const r = (v) => Math.round((+v || 0) * 10) / 10;
  return {
    day: Math.floor((+sv.time || 0) / DAY) + 1, seed: sv.seed, variant: sv.variant || '', hard: !!sv.hard, savedAt: sv.savedAt || 0,
    lk: sv.lk || 's', tx: Math.floor((+p.x || 0) / TS), ty: Math.floor(((+p.y || 0) - 2) / TS), spawn: p.spawn || null,
    hp: r(p.hp), hun: r(p.hun), thi: r(p.thi), fat: r(p.fat), tmp: r(p.tmp), sick: r(p.sick), dead: !!p.dead, cap: p.cap | 0 || 24,
    inv: inv.map((s, i) => s && { i, id: s.id, name: ITEM[s.id] ? ITEM[s.id].name : '?' + s.id, n: s.n, f: s.f != null ? r(s.f * 100) : undefined }).filter(Boolean),
    acc: p.acc || {}, pets: (sv.pets || []).map((x) => ({ id: x.id, name: x.name, sp: x.speciesId, level: x.level | 0, job: x.job || '', base: !!x.base })).slice(0, 100),
    rp: +sv.rp || 0, rspent: +sv.rspent || 0, level: rlvl(+sv.rp || 0), techs: Object.keys(sv.techs || {}).length, dex: Object.keys(sv.dex || {}).length,
    quests: Object.keys(sv.qdone || {}).length, blds: (sv.blds || []).length, room: sv.room || '',
  };
}
/* 직접 편집(JSON): layers(지형)는 빼고 보여주고, 저장할 때 원래 layers를 그대로 쓴다 */
function checkRaw(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return 'JSON 객체가 아니다';
  if (!o.p || typeof o.p !== 'object') return 'p(플레이어)가 없다';
  if (!Number.isFinite(+o.seed)) return 'seed가 숫자가 아니다';
  if (!Number.isFinite(+o.time) || o.time < 0) return 'time이 틀렸다';
  for (const k of ['x', 'y', ...STAT_KEYS]) if (typeof o.p[k] !== 'number' || !Number.isFinite(o.p[k])) return 'p.' + k + '는 숫자여야 한다';
  for (const k of STAT_KEYS) if (o.p[k] < 0 || o.p[k] > 100) return 'p.' + k + '는 0~100이다';
  if (!Array.isArray(o.p.inv) || o.p.inv.length > INV_LEN) return 'p.inv는 36칸 이하 배열이다';
  for (let i = 0; i < o.p.inv.length; i++) {
    const s = o.p.inv[i];
    if (s == null) continue;
    if (typeof s !== 'object' || !ITEM[s.id]) return `p.inv[${i}] 아이템 ID가 틀렸다`;
    if (!Number.isInteger(s.n) || s.n < 1 || s.n > 9999) return `p.inv[${i}] 개수가 틀렸다`;
  }
  if (o.pets != null && !Array.isArray(o.pets)) return 'pets는 배열이다';
  if (o.blds != null && !Array.isArray(o.blds)) return 'blds는 배열이다';
  return null;
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url);
    const acc = env.ACCOUNTS.get(env.ACCOUNTS.idFromName('accounts'));
    const p = url.pathname;
    try {
      if (p === '/' || p === '/api/health') return json({ ok: true, name: 'lost-island-server' });
      if (p === '/api/register' && req.method === 'POST') return json(...(await acc.register(await req.json())));
      if (p === '/api/login' && req.method === 'POST') return json(...(await acc.login(await req.json(), req.headers.get('CF-Connecting-IP') || 'local')));
      // 관리자 전용 API: 일반 게임 계정 토큰과 완전히 분리
      const ip = req.headers.get('CF-Connecting-IP') || 'local';
      if (p === '/api/admin/setup' && req.method === 'POST') {
        if (!env.MASTER_SETUP_KEY) return err('서버 관리자 초기 설정 키가 등록되지 않았습니다', 503);
        const d = await req.json();
        return json(...(await acc.adminSetup(d, env.MASTER_SETUP_KEY, ip)));
      }
      if (p === '/api/admin/login' && req.method === 'POST') return json(...(await acc.adminLogin(await req.json(), ip)));
      if (p.startsWith('/api/admin/')) {
        const at = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
        if (!at || !(await acc.adminWho(at))) return err('관리자 로그인이 필요합니다', 401);
        return await adminApi(req, env, acc, p, url, at);
      }
      // 이하 로그인 필요
      const tok = (req.headers.get('Authorization') || '').replace(/^Bearer /, '') || url.searchParams.get('token') || '';
      const name = tok ? await acc.who(tok) : null;
      if (!name) return err('로그인이 필요합니다', 401);
      if (await acc.isBanned(name)) return err('이 계정은 이용이 제한되었습니다', 403);
      const slot = url.searchParams.get('slot') || 'solo';
      if (!/^(solo|room:[A-Z0-9]{5})$/.test(slot)) return err('잘못된 슬롯');
      if (p === '/api/save' && req.method === 'GET') {
        const s = await acc.getSave(name, slot);
        if (!s) return new Response(null, { status: 204, headers: CORS });
        return new Response(s.data, { headers: { 'Content-Type': 'application/octet-stream', 'X-Saved-At': String(s.at), ...CORS } });
      }
      if (p === '/api/save' && req.method === 'PUT') {
        const buf = await req.arrayBuffer();
        if (buf.byteLength > MAX_SAVE) return err('저장 파일이 너무 큽니다', 413);
        return json({ ok: true, at: await acc.putSave(name, slot, buf) });
      }
      if (p === '/api/me') return json({ name });
      if (p === '/api/room/new' && req.method === 'POST') {
        const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        for (let k = 0; k < 8; k++) {
          const code = [...crypto.getRandomValues(new Uint8Array(5))].map((x) => AL[x % AL.length]).join('');
          const room = env.ROOM.get(env.ROOM.idFromName(code));
          const r = await room.create(code, name);
          if (r) return json(r);
        }
        return err('방을 만들지 못했습니다. 다시 시도하세요', 500);
      }
      const m = p.match(/^\/api\/room\/([A-Z0-9]{5})$/);
      if (m) {
        const info = await env.ROOM.get(env.ROOM.idFromName(m[1])).info();
        if (info && info.closed) return err('운영자가 닫은 방입니다', 403);
        return info ? json(info) : err('없는 방 코드입니다', 404);
      }
      const w = p.match(/^\/ws\/([A-Z0-9]{5})$/);
      if (w) {
        if (req.headers.get('Upgrade') !== 'websocket') return err('웹소켓만 가능', 426);
        const room = env.ROOM.get(env.ROOM.idFromName(w[1]));
        const h = new Headers(req.headers);
        h.set('X-Player', encodeURIComponent(name));
        return room.fetch(new Request(req.url, { headers: h }));
      }
      return err('없는 주소', 404);
    } catch (e) {
      return err('서버 오류: ' + (e && e.message), 500);
    }
  },
};

/* ===== 관리자 API (모두 adminWho 통과 후) ===== */
const roomStub = (env, code) => env.ROOM.get(env.ROOM.idFromName(code));
/* 지금 접속 중인 방: 기록된 방에 실제로 물어보고 오래된 기록은 지운다 */
async function livePresence(env, acc, name) {
  const out = [];
  for (const code of await acc.presenceOf(name)) {
    let info = null;
    try { info = await roomStub(env, code).info(); } catch {}
    if (info && info.players.includes(name)) out.push(code);
    else await acc.roomPresence(code, info ? info.owner : '', info ? info.players : []);
  }
  return out;
}
async function kickAll(env, acc, name, why) {
  let n = 0;
  for (const code of await acc.presenceOf(name)) { try { n += await roomStub(env, code).adminKick(name, why); } catch {} }
  return n;
}
async function adminApi(req, env, acc, p, url, at) {
  const G = req.method === 'GET', P = req.method === 'POST';
  const body = P ? await req.json().catch(() => ({})) : {};
  const q = (k) => (G ? url.searchParams.get(k) : body[k]);
  const needName = () => { const n = String(q('name') || '').trim(); if (!NAME_RE.test(n)) throw new UserErr('닉네임 형식이 틀렸다'); return n; };
  const needSlot = () => { const s = String(q('slot') || ''); if (!SLOT_RE.test(s)) throw new UserErr('슬롯 형식이 틀렸다'); return s; };
  try {
    if (p === '/api/admin/logout' && P) { await acc.adminLogout(at); return json({ ok: true }); }
    if (p === '/api/admin/overview' && G) return json(await acc.adminOverview());
    if (p === '/api/admin/users' && G) return json({ users: await acc.adminUsers() });
    if (p === '/api/admin/ban' && P) { const r = await acc.adminBan(body); if (r[1] === 200) await kickAll(env, acc, String(body.name || '').trim(), 'ban'); return json(...r); }
    if (p === '/api/admin/unban' && P) return json(...(await acc.adminUnban(body)));
    if (p === '/api/admin/announcement' && G) return json({ announcement: await acc.getAnnouncement() });
    if (p === '/api/admin/announcement' && P) return json(...(await acc.setAnnouncement(body)));
    if (p === '/api/admin/logs' && G) return json({ logs: await acc.adminLogs() });
    /* --- 플레이어 --- */
    if (p === '/api/admin/player' && G) {
      const name = needName();
      const d = await acc.adminPlayer(name);
      if (!d) return err('해당 계정을 찾을 수 없다', 404);
      d.online = await livePresence(env, acc, name);
      return json(d);
    }
    if (p === '/api/admin/save/op' && P) {
      const name = needName(), slot = needSlot(), op = checkOp(body.op);
      if (typeof op === 'string') return err(op);
      if (!(await acc.userExists(name))) return err('해당 계정을 찾을 수 없다', 404);
      const online = await livePresence(env, acc, name);
      const liveRoom = online.find((c) => slot === 'solo' || slot === 'room:' + c);
      if (liveRoom && body.live !== false) {
        await acc.backupSlot(name, slot, 'live:' + op.op);
        const r = await roomStub(env, liveRoom).adminSend(name, op);
        await acc.log('live_' + op.op, name, `${slot} @${liveRoom} ${JSON.stringify(op)} → ${r.ack ? r.ack.msg : '응답 없음'}`);
        if (!r.delivered) return err('접속 중인 연결을 찾지 못했다', 409);
        return json({ ok: !!(r.ack && r.ack.ok), live: true, room: liveRoom, ack: r.ack, msg: r.ack ? r.ack.msg : '보냈지만 응답이 없다 (게임이 멈췄을 수 있다)' });
      }
      return json(...(await acc.adminEditSave(name, slot, op)));
    }
    if (p === '/api/admin/save/raw' && G) {
      const name = needName(), slot = needSlot();
      return json(...(await acc.adminRawGet(name, slot)));
    }
    if (p === '/api/admin/save/raw' && P) {
      const name = needName(), slot = needSlot();
      if ((await livePresence(env, acc, name)).length) return err('접속 중이다. 먼저 내보낸 뒤 고쳐라', 409);
      return json(...(await acc.adminRawPut(name, slot, body.json)));
    }
    if (p === '/api/admin/save/restore' && P) {
      const name = needName(), slot = needSlot(), id = int(body.id);
      if (!(id > 0)) return err('백업 번호가 틀렸다');
      if ((await livePresence(env, acc, name)).length) return err('접속 중이다. 먼저 내보낸 뒤 되돌려라', 409);
      return json(...(await acc.adminRestore(name, slot, id)));
    }
    /* --- 계정 --- */
    if (p === '/api/admin/password' && P) {
      const name = needName();
      let pass = String(body.pass || '');
      const gen = !pass;
      if (gen) pass = rand(4);
      const r = await acc.adminSetPass(name, pass);
      if (r[1] === 200) { await kickAll(env, acc, name, 'logout'); if (gen) r[0].pass = pass; }
      return json(...r);
    }
    if (p === '/api/admin/rename' && P) {
      const name = needName(), to = String(body.to || '').trim();
      if (!NAME_RE.test(to)) return err('새 닉네임은 한글·영문·숫자 2~12자다');
      await kickAll(env, acc, name, 'logout');
      return json(...(await acc.adminRename(name, to)));
    }
    if (p === '/api/admin/delete' && P) {
      const name = needName();
      if (String(body.confirm || '') !== name) return err('확인용 닉네임이 다르다');
      await kickAll(env, acc, name, 'logout');
      return json(...(await acc.adminDelete(name)));
    }
    if (p === '/api/admin/force-logout' && P) {
      const name = needName();
      const n = await acc.adminForceLogout(name);
      const k = await kickAll(env, acc, name, 'logout');
      return json({ ok: true, tokens: n, kicked: k });
    }
    if (p === '/api/admin/kick' && P) {
      const name = needName();
      const k = await kickAll(env, acc, name, 'kick');
      await acc.log('kick', name, `연결 ${k}개 끊음`);
      return json({ ok: true, kicked: k });
    }
    /* --- 방 --- */
    if (p === '/api/admin/rooms' && G) {
      const rooms = [];
      for (const code of await acc.roomCodes()) {
        let info = null;
        try { info = await roomStub(env, code).info(); } catch {}
        await acc.roomPresence(code, info ? info.owner : '', info ? info.players : []);
        if (info && info.players.length) rooms.push(info);
      }
      return json({ rooms });
    }
    if (p === '/api/admin/broadcast' && P) {
      const msg = String(body.message || '').trim().slice(0, 200), code = String(body.code || '*');
      if (!msg) return err('메시지가 비었다');
      const codes = code === '*' ? await acc.roomCodes() : CODE_RE.test(code) ? [code] : null;
      if (!codes) return err('방 코드가 틀렸다');
      let n = 0;
      for (const c of codes) { try { n += await roomStub(env, c).adminBroadcast(msg); } catch {} }
      await acc.log('broadcast', code, msg);
      return json({ ok: true, sent: n });
    }
    if (p === '/api/admin/room/close' && P) {
      const code = String(body.code || '');
      if (!CODE_RE.test(code)) return err('방 코드가 틀렸다');
      const n = await roomStub(env, code).adminClose();
      await acc.roomPresence(code, '', []);
      await acc.log('room_close', code, `접속자 ${n}명 내보냄`);
      return json({ ok: true, kicked: n });
    }
    return err('없는 관리자 API 주소입니다', 404);
  } catch (e) {
    if (e instanceof UserErr) return err(e.message);
    throw e;
  }
}
class UserErr extends Error {}

/* ===== 계정 + 저장 ===== */
export class Accounts extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY, salt TEXT, hash TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS tokens(token TEXT PRIMARY KEY, name TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS saves(name TEXT, slot TEXT, data BLOB, at INTEGER, PRIMARY KEY(name,slot));
      CREATE TABLE IF NOT EXISTS admins(id INTEGER PRIMARY KEY CHECK(id=1), salt TEXT, hash TEXT, created INTEGER);
      CREATE TABLE IF NOT EXISTS admin_tokens(token TEXT PRIMARY KEY, at INTEGER);
      CREATE TABLE IF NOT EXISTS bans(name TEXT PRIMARY KEY, reason TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS announcements(id INTEGER PRIMARY KEY CHECK(id=1), message TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS admin_logs(id INTEGER PRIMARY KEY AUTOINCREMENT, action TEXT, target TEXT, detail TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS save_backups(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, slot TEXT, data BLOB, at INTEGER, bat INTEGER, why TEXT);
      CREATE INDEX IF NOT EXISTS save_backups_ns ON save_backups(name,slot);
      CREATE TABLE IF NOT EXISTS login_fails(k TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS presence(name TEXT, room TEXT, at INTEGER, PRIMARY KEY(name,room));
      CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, owner TEXT, at INTEGER);`);
  }
  async register({ name, pass }) {
    name = String(name || '').trim();
    pass = String(pass || '');
    if (!NAME_RE.test(name)) return [{ error: '닉네임은 한글·영문·숫자 2~12자로 정해주세요' }, 400];
    if (pass.length < 4 || pass.length > 64) return [{ error: '비밀번호는 4자 이상으로 정해주세요' }, 400];
    if (this.sql.exec('SELECT 1 FROM users WHERE name=?', name).toArray().length) return [{ error: '이미 있는 닉네임입니다' }, 409];
    const salt = rand(16);
    this.sql.exec('INSERT INTO users VALUES(?,?,?,?)', name, salt, await hashPass(pass, salt), Date.now());
    return [{ token: this.newToken(name), name }, 200];
  }
  async login({ name, pass }, ip = 'local') {
    name = String(name || '').trim();
    if (this.limited('game:' + ip, 20)) return [{ error: '로그인 실패가 너무 많습니다. 10분 뒤에 다시 하세요' }, 429];
    if (this.isBanned(name)) return [{ error: '이 계정은 이용이 제한되었습니다' }, 403];
    const u = this.sql.exec('SELECT salt,hash FROM users WHERE name=?', name).toArray()[0];
    if (!u || (await hashPass(String(pass || ''), u.salt)) !== u.hash) { this.fail('game:' + ip); return [{ error: '닉네임 또는 비밀번호가 틀렸습니다' }, 401]; }
    return [{ token: this.newToken(name), name }, 200];
  }
  /* 로그인 실패 제한: 10분 동안 IP마다 max번 */
  limited(k, max) {
    this.sql.exec('DELETE FROM login_fails WHERE at < ?', Date.now() - 10 * 60 * 1000);
    return this.sql.exec('SELECT COUNT(*) AS n FROM login_fails WHERE k=?', k).toArray()[0].n >= max;
  }
  fail(k) { this.sql.exec('INSERT INTO login_fails VALUES(?,?)', k, Date.now()); }
  isBanned(name) {
    return this.sql.exec('SELECT 1 FROM bans WHERE name=?', String(name)).toArray().length > 0;
  }
  async adminSetup(d, setupKey, ip = 'local') {
    if (this.sql.exec('SELECT 1 FROM admins WHERE id=1').toArray().length) return [{error:'관리자 초기 설정은 이미 완료되었습니다'},409];
    if (this.limited('admin:' + ip, 5)) return [{error:'실패가 너무 많다. 10분 뒤에 다시 하라'},429];
    if (String(d.setupKey || '') !== String(setupKey)) { this.fail('admin:' + ip); return [{error:'초기 설정 키가 올바르지 않습니다'},403]; }
    const pass=String(d.pass || '');
    if (pass.length < 12 || pass.length > 128) return [{error:'관리자 비밀번호는 12~128자로 설정하세요'},400];
    const salt=rand(16);
    this.sql.exec('INSERT INTO admins(id,salt,hash,created) VALUES(1,?,?,?)',salt,await hashPass(pass,salt),Date.now());
    this.log('admin_setup','master','초기 관리자 생성');
    return [{ok:true},200];
  }
  async adminLogin(d, ip = 'local') {
    this.sql.exec('DELETE FROM admin_tokens WHERE at < ?', Date.now() - 12*60*60*1000);
    if (this.limited('admin:' + ip, 5)) return [{error:'로그인 실패가 너무 많다. 10분 뒤에 다시 하라'},429];
    const a=this.sql.exec('SELECT salt,hash FROM admins WHERE id=1').toArray()[0];
    if (!a || (await hashPass(String(d.pass || ''),a.salt)) !== a.hash) { this.fail('admin:' + ip); this.log('admin_login_fail', ip, ''); return [{error:'관리자 비밀번호가 올바르지 않습니다'},401]; }
    this.sql.exec('DELETE FROM login_fails WHERE k=?', 'admin:' + ip);
    this.log('admin_login', ip, '');
    const token=rand(32);
    this.sql.exec('INSERT INTO admin_tokens VALUES(?,?)',token,Date.now());
    return [{token},200];
  }
  async adminWho(token) { const r=this.sql.exec('SELECT at FROM admin_tokens WHERE token=?',String(token)).toArray()[0]; if(!r)return false; if(Date.now()-r.at>12*60*60*1000){this.sql.exec('DELETE FROM admin_tokens WHERE token=?',String(token));return false;} return true; }
  async adminLogout(token) { this.sql.exec('DELETE FROM admin_tokens WHERE token=?',String(token)); }
  log(action,target,detail) { this.sql.exec('INSERT INTO admin_logs(action,target,detail,at) VALUES(?,?,?,?)',action,String(target||''),String(detail||'').slice(0,500),Date.now()); }
  async adminOverview() {
    const users=this.sql.exec('SELECT COUNT(*) AS n FROM users').toArray()[0].n;
    const saves=this.sql.exec('SELECT COUNT(*) AS n FROM saves').toArray()[0].n;
    const bans=this.sql.exec('SELECT COUNT(*) AS n FROM bans').toArray()[0].n;
    const latest=this.sql.exec('SELECT name,at FROM users ORDER BY at DESC LIMIT 1').toArray()[0] || null;
    return {users,saves,bans,latest,announcement:await this.getAnnouncement()};
  }
  async adminUsers() {
    return this.sql.exec('SELECT u.name,u.at,COUNT(s.slot) AS saves,MAX(s.at) AS lastSave,CASE WHEN b.name IS NULL THEN 0 ELSE 1 END AS banned,b.reason,(SELECT GROUP_CONCAT(room) FROM presence pr WHERE pr.name=u.name) AS rooms FROM users u LEFT JOIN saves s ON s.name=u.name LEFT JOIN bans b ON b.name=u.name GROUP BY u.name ORDER BY u.at DESC LIMIT 500').toArray();
  }
  async adminBan(d) {
    const name=String(d.name||'').trim(), reason=String(d.reason||'관리자 조치').slice(0,200);
    if (!this.sql.exec('SELECT 1 FROM users WHERE name=?',name).toArray().length) return [{error:'해당 계정을 찾을 수 없습니다'},404];
    this.sql.exec('INSERT OR REPLACE INTO bans VALUES(?,?,?)',name,reason,Date.now());
    this.sql.exec('DELETE FROM tokens WHERE name=?',name);
    this.log('ban',name,reason);
    return [{ok:true},200];
  }
  async adminUnban(d) {
    const name=String(d.name||'').trim();
    this.sql.exec('DELETE FROM bans WHERE name=?',name);
    this.log('unban',name,'이용 제한 해제');
    return [{ok:true},200];
  }
  async getAnnouncement() {
    const r=this.sql.exec('SELECT message,at FROM announcements WHERE id=1').toArray()[0];
    return r || {message:'',at:0};
  }
  async setAnnouncement(d) {
    const message=String(d.message||'').slice(0,500);
    this.sql.exec('INSERT OR REPLACE INTO announcements VALUES(1,?,?)',message,Date.now());
    this.log('announcement','all',message);
    return [{ok:true},200];
  }
  async adminLogs() { return this.sql.exec('SELECT action,target,detail,at FROM admin_logs ORDER BY id DESC LIMIT 200').toArray(); }
  /* ----- 관리자: 플레이어 · 저장 ----- */
  userExists(name) { return this.sql.exec('SELECT 1 FROM users WHERE name=?', String(name)).toArray().length > 0; }
  async adminPlayer(name) {
    const u = this.sql.exec('SELECT u.name,u.at,b.reason,b.at AS bat FROM users u LEFT JOIN bans b ON b.name=u.name WHERE u.name=?', name).toArray()[0];
    if (!u) return null;
    const tokens = this.sql.exec('SELECT COUNT(*) AS n FROM tokens WHERE name=?', name).toArray()[0].n;
    const rows = this.sql.exec('SELECT slot,data,at FROM saves WHERE name=? ORDER BY at DESC', name).toArray();
    const slots = [];
    for (const [i, r] of rows.entries()) {
      const o = { slot: r.slot, size: r.data.byteLength, at: r.at };
      if (i < 12) { try { o.summary = summarize(await gunzipJSON(r.data)); } catch (e) { o.error = '읽기 실패: ' + e.message; } }
      slots.push(o);
    }
    const backups = this.sql.exec('SELECT id,slot,at,bat,why,length(data) AS size FROM save_backups WHERE name=? ORDER BY id DESC LIMIT 60', name).toArray();
    return { name: u.name, joined: u.at, banned: u.reason != null, reason: u.reason || '', tokens, slots, backups };
  }
  /* 쓰기 전 백업: 슬롯마다 최근 10개만 남긴다 */
  backupSlot(name, slot, why) {
    const r = this.sql.exec('SELECT data,at FROM saves WHERE name=? AND slot=?', name, slot).toArray()[0];
    if (!r) return false;
    this.sql.exec('INSERT INTO save_backups(name,slot,data,at,bat,why) VALUES(?,?,?,?,?,?)', name, slot, r.data, r.at, Date.now(), String(why).slice(0, 60));
    this.sql.exec('DELETE FROM save_backups WHERE name=? AND slot=? AND id NOT IN (SELECT id FROM save_backups WHERE name=? AND slot=? ORDER BY id DESC LIMIT 10)', name, slot, name, slot);
    return true;
  }
  async writeSave(name, slot, sv, why) {
    sv.savedAt = Date.now(); // 기기 저장보다 새것으로 보이게 (이어하기 때 클라우드가 이김)
    const buf = await gzipJSON(sv);
    if (buf.byteLength > MAX_SAVE) throw new Error('저장 파일이 너무 크다');
    this.backupSlot(name, slot, why);
    this.sql.exec('INSERT OR REPLACE INTO saves VALUES(?,?,?,?)', name, slot, buf, sv.savedAt);
    return sv.savedAt;
  }
  async loadSlot(name, slot) {
    const r = this.sql.exec('SELECT data FROM saves WHERE name=? AND slot=?', name, slot).toArray()[0];
    return r ? await gunzipJSON(r.data) : null;
  }
  async adminEditSave(name, slot, op) {
    const sv = await this.loadSlot(name, slot);
    if (!sv) return [{ error: '이 슬롯에 저장이 없다' }, 404];
    const r = applyOp(sv, op);
    await this.writeSave(name, slot, sv, 'edit:' + op.op);
    this.log('save_' + op.op, name, `${slot} ${JSON.stringify(op)} → ${r.msg}`);
    return [{ ok: r.ok, live: false, msg: r.msg, summary: summarize(sv) }, 200];
  }
  async adminRawGet(name, slot) {
    const sv = await this.loadSlot(name, slot);
    if (!sv) return [{ error: '이 슬롯에 저장이 없다' }, 404];
    delete sv.layers;
    this.log('save_raw_view', name, slot);
    return [{ json: sv }, 200];
  }
  async adminRawPut(name, slot, j) {
    let o = j;
    if (typeof o === 'string') { if (o.length > 1500000) return [{ error: 'JSON이 너무 크다' }, 413]; try { o = JSON.parse(o); } catch (e) { return [{ error: 'JSON 문법 오류: ' + e.message }, 400]; } }
    const bad = checkRaw(o);
    if (bad) return [{ error: bad }, 400];
    const sv = await this.loadSlot(name, slot);
    if (!sv) return [{ error: '이 슬롯에 저장이 없다' }, 404];
    o.layers = sv.layers; // 지형은 원래 것
    await this.writeSave(name, slot, o, 'raw');
    this.log('save_raw', name, slot + ' 직접 편집');
    return [{ ok: true, summary: summarize(o) }, 200];
  }
  async adminRestore(name, slot, id) {
    const b = this.sql.exec('SELECT data FROM save_backups WHERE id=? AND name=? AND slot=?', id, name, slot).toArray()[0];
    if (!b) return [{ error: '백업을 찾을 수 없다' }, 404];
    const sv = await gunzipJSON(b.data);
    await this.writeSave(name, slot, sv, 'restore#' + id);
    this.log('save_restore', name, `${slot} ← 백업 #${id}`);
    return [{ ok: true, summary: summarize(sv) }, 200];
  }
  /* ----- 관리자: 계정 ----- */
  async adminSetPass(name, pass) {
    if (pass.length < 4 || pass.length > 64) return [{ error: '비밀번호는 4~64자다' }, 400];
    if (!this.userExists(name)) return [{ error: '해당 계정을 찾을 수 없다' }, 404];
    const salt = rand(16);
    this.sql.exec('UPDATE users SET salt=?,hash=? WHERE name=?', salt, await hashPass(pass, salt), name);
    this.sql.exec('DELETE FROM tokens WHERE name=?', name);
    this.log('password_reset', name, '비밀번호 재설정 · 로그인 모두 끊음');
    return [{ ok: true }, 200];
  }
  adminRename(name, to) {
    if (!this.userExists(name)) return [{ error: '해당 계정을 찾을 수 없다' }, 404];
    if (this.userExists(to)) return [{ error: '이미 있는 닉네임이다' }, 409];
    for (const t of ['users', 'saves', 'bans', 'save_backups', 'presence']) this.sql.exec(`UPDATE ${t} SET name=? WHERE name=?`, to, name);
    this.sql.exec('DELETE FROM tokens WHERE name=?', to);
    this.sql.exec('DELETE FROM tokens WHERE name=?', name);
    this.log('rename', name, '→ ' + to);
    return [{ ok: true, name: to }, 200];
  }
  adminDelete(name) {
    if (!this.userExists(name)) return [{ error: '해당 계정을 찾을 수 없다' }, 404];
    const saves = this.sql.exec('SELECT COUNT(*) AS n FROM saves WHERE name=?', name).toArray()[0].n;
    for (const t of ['users', 'tokens', 'saves', 'bans', 'save_backups', 'presence']) this.sql.exec(`DELETE FROM ${t} WHERE name=?`, name);
    this.log('delete_account', name, `계정 삭제 (저장 ${saves}개)`);
    return [{ ok: true }, 200];
  }
  adminForceLogout(name) {
    const n = this.sql.exec('SELECT COUNT(*) AS n FROM tokens WHERE name=?', name).toArray()[0].n;
    this.sql.exec('DELETE FROM tokens WHERE name=?', name);
    this.log('force_logout', name, `토큰 ${n}개 무효화`);
    return n;
  }
  /* ----- 방 접속 기록 (Room이 알려준다) ----- */
  roomPresence(code, owner, names) {
    this.sql.exec('DELETE FROM presence WHERE room=?', code);
    if (!names || !names.length) { this.sql.exec('DELETE FROM rooms WHERE code=?', code); return; }
    this.sql.exec('INSERT OR REPLACE INTO rooms VALUES(?,?,?)', code, String(owner || ''), Date.now());
    for (const n of names.slice(0, 16)) this.sql.exec('INSERT OR REPLACE INTO presence VALUES(?,?,?)', String(n), code, Date.now());
  }
  presenceOf(name) { return this.sql.exec('SELECT room FROM presence WHERE name=? ORDER BY at DESC', String(name)).toArray().map((r) => r.room); }
  roomCodes() { return this.sql.exec('SELECT code FROM rooms ORDER BY at DESC LIMIT 100').toArray().map((r) => r.code); }
  newToken(name) {
    const t = rand(24);
    this.sql.exec('INSERT INTO tokens VALUES(?,?,?)', t, name, Date.now());
    return t;
  }
  async who(token) {
    const r = this.sql.exec('SELECT name FROM tokens WHERE token=?', String(token)).toArray()[0];
    return r ? r.name : null;
  }
  async getSave(name, slot) {
    const r = this.sql.exec('SELECT data,at FROM saves WHERE name=? AND slot=?', name, slot).toArray()[0];
    return r ? { data: r.data, at: r.at } : null;
  }
  async putSave(name, slot, buf) {
    const at = Date.now();
    this.sql.exec('INSERT OR REPLACE INTO saves VALUES(?,?,?,?)', name, slot, buf, at);
    return at;
  }
}

/* ===== 방: 같은 섬을 함께 ===== */
const MAX_PLAYERS = 8;
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS objs(k TEXT PRIMARY KEY, v INTEGER);
      CREATE TABLE IF NOT EXISTS blds(id TEXT PRIMARY KEY, j TEXT);
      CREATE TABLE IF NOT EXISTS farms(k TEXT PRIMARY KEY, j TEXT);`);
  }
  meta(k, v) {
    if (v === undefined) {
      const r = this.sql.exec('SELECT v FROM meta WHERE k=?', k).toArray()[0];
      return r ? JSON.parse(r.v) : null;
    }
    this.sql.exec('INSERT OR REPLACE INTO meta VALUES(?,?)', k, JSON.stringify(v));
  }
  async create(code, owner) {
    if (this.meta('seed') != null) return null; // 이미 있는 코드
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] % 999999;
    this.meta('seed', seed);
    this.meta('code', code);
    this.meta('owner', owner);
    this.meta('created', Date.now());
    return { code, seed };
  }
  async info() {
    const seed = this.meta('seed');
    if (seed == null) return null;
    return { code: this.meta('code'), seed, owner: this.meta('owner'), created: this.meta('created') || 0, closed: !!this.meta('closed'), players: this.peers().map((w) => w.deserializeAttachment().name) };
  }
  /* 계정 쪽에 지금 접속자를 알린다 (관리자 실시간 적용 · 방 목록용) */
  async tellPresence(except) {
    try {
      const names = [...new Set(this.peers().filter((w) => w !== except).map((w) => w.deserializeAttachment().name))];
      await this.env.ACCOUNTS.get(this.env.ACCOUNTS.idFromName('accounts')).roomPresence(this.meta('code'), this.meta('owner'), names);
    } catch {}
  }
  /* ----- 관리자 (서버 안에서만 부른다) ----- */
  sockOf(name) { return this.peers().filter((w) => w.deserializeAttachment().name === name); }
  async adminSend(name, op) {
    const ws = this.sockOf(name);
    if (!ws.length) return { delivered: 0, ack: null };
    const id = rand(6);
    this.wait = this.wait || new Map();
    const p = new Promise((res) => {
      const t = setTimeout(() => { this.wait.delete(id); res(null); }, 8000);
      this.wait.set(id, { name, f: (a) => { clearTimeout(t); res(a); } });
    });
    this.send(ws[0], { t: 'admin', id, op: op.op, a: op });
    return { delivered: ws.length, ack: await p };
  }
  async adminBroadcast(s) {
    const n = this.peers().length;
    this.broadcast({ t: 'admin', op: 'notice', a: { s: String(s).slice(0, 200) } });
    return n;
  }
  async adminKick(name, why) {
    const ws = this.sockOf(name);
    for (const w of ws) try { w.close(why === 'kick' ? 4001 : 4003, why === 'kick' ? '운영자가 내보냄' : '다시 로그인 필요'); } catch {}
    await this.tellPresence(null);
    return ws.length;
  }
  async adminClose() {
    this.meta('closed', true);
    const ws = this.peers();
    for (const w of ws) try { w.close(4002, '운영자가 방을 닫음'); } catch {}
    return ws.length;
  }
  async fetch(req) {
    if (this.meta('seed') == null) return new Response('없는 방 코드입니다', { status: 404 });
    if (this.meta('closed')) return new Response('닫힌 방입니다', { status: 403 });
    const name = decodeURIComponent(req.headers.get('X-Player') || '?');
    const socks = this.ctx.getWebSockets();
    if (socks.length >= MAX_PLAYERS) return new Response('방이 가득 찼습니다', { status: 403 });
    // 같은 이름이 다시 들어오면 이전 연결을 닫는다
    for (const w of socks) if (w.deserializeAttachment().name === name) try { w.close(4000, '다른 곳에서 접속'); } catch {}
    const pair = new WebSocketPair();
    const id = rand(4);
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ id, name, at: Date.now() });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  peers() {
    return this.ctx.getWebSockets().filter((w) => w.readyState === 1);
  }
  leaderId() {
    const l = this.peers().map((w) => w.deserializeAttachment()).sort((a, b) => a.at - b.at)[0];
    return l ? l.id : null;
  }
  send(ws, o) {
    try { ws.send(JSON.stringify(o)); } catch {}
  }
  broadcast(o, except) {
    const s = JSON.stringify(o);
    for (const w of this.peers()) if (w !== except) try { w.send(s); } catch {}
  }
  snapshot() {
    const objs = {};
    for (const r of this.sql.exec('SELECT k,v FROM objs')) objs[r.k] = r.v;
    const farms = {};
    for (const r of this.sql.exec('SELECT k,j FROM farms')) farms[r.k] = JSON.parse(r.j);
    const blds = [...this.sql.exec('SELECT j FROM blds')].map((r) => JSON.parse(r.j));
    return { objs, farms, blds, clock: this.meta('clock') };
  }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 400000) return;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const me = ws.deserializeAttachment();
    switch (m.t) {
      case 'hello': {
        const others = this.peers().filter((w) => w !== ws).map((w) => { const a = w.deserializeAttachment(); return { id: a.id, name: a.name, pos: a.pos || null }; });
        this.send(ws, { t: 'init', id: me.id, name: me.name, seed: this.meta('seed'), code: this.meta('code'), leader: this.leaderId() === me.id, players: others, ...this.snapshot() });
        this.broadcast({ t: 'join', id: me.id, name: me.name }, ws);
        await this.tellPresence(null);
        break;
      }
      case 'adminAck': {
        const w = this.wait && this.wait.get(String(m.id));
        if (!w || w.name !== me.name) return;
        this.wait.delete(String(m.id));
        w.f({ ok: !!m.ok, msg: String(m.msg || '').slice(0, 200), left: m.left | 0, saved: !!m.saved });
        break;
      }
      case 'pos': {
        const pos = { x: +m.x, y: +m.y, dir: m.dir | 0, anim: String(m.anim || 'idle').slice(0, 10), af: +m.af || 0, lk: String(m.lk || 's').slice(0, 10), it: String(m.it || '').slice(0, 30) };
        ws.serializeAttachment({ ...me, pos });
        this.broadcast({ t: 'pos', id: me.id, ...pos }, ws);
        break;
      }
      case 'obj': {
        // 월드 오브젝트 변경 묶음: [[키, 값], ...]
        if (!Array.isArray(m.l)) return;
        const l = m.l.slice(0, 2000).filter((e) => Array.isArray(e) && typeof e[0] === 'string' && e[0].length < 24);
        for (const [k, v] of l) this.sql.exec('INSERT OR REPLACE INTO objs VALUES(?,?)', k, v | 0);
        this.broadcast({ t: 'obj', l }, ws);
        break;
      }
      case 'bld': {
        const b = m.b;
        if (!b || b.id == null) return;
        this.sql.exec('INSERT OR REPLACE INTO blds VALUES(?,?)', String(b.id), JSON.stringify(b));
        this.broadcast({ t: 'bld', b }, ws);
        break;
      }
      case 'bldx': {
        this.sql.exec('DELETE FROM blds WHERE id=?', String(m.id));
        this.broadcast({ t: 'bldx', id: m.id }, ws);
        break;
      }
      case 'farm': {
        if (typeof m.k !== 'string') return;
        if (m.f) this.sql.exec('INSERT OR REPLACE INTO farms VALUES(?,?)', m.k, JSON.stringify(m.f));
        else this.sql.exec('DELETE FROM farms WHERE k=?', m.k);
        this.broadcast({ t: 'farm', k: m.k, f: m.f || null }, ws);
        break;
      }
      case 'clock': {
        if (this.leaderId() !== me.id) return;
        const c = { time: +m.time, weather: m.weather, ev: m.ev };
        this.meta('clock', c);
        this.broadcast({ t: 'clock', ...c }, ws);
        break;
      }
      case 'chat': {
        const s = String(m.s || '').slice(0, 120).trim();
        if (s) this.broadcast({ t: 'chat', id: me.id, name: me.name, s });
        break;
      }
    }
  }
  async webSocketClose(ws, code) {
    try { ws.close(1000); } catch {}
    const me = ws.deserializeAttachment();
    this.broadcast({ t: 'leave', id: me.id, name: me.name }, ws);
    await this.tellPresence(ws);
    const l = this.leaderId();
    for (const w of this.peers()) if (w.deserializeAttachment().id === l) this.send(w, { t: 'leader' });
  }
  async webSocketError(ws) {
    return this.webSocketClose(ws);
  }
}
