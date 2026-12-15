/* LOST ISLAND 서버 (Cloudflare Workers + Durable Objects)
   - 계정: 닉네임 + 비밀번호 (PBKDF2 해시) → 토큰
   - 클라우드 저장: 압축된 저장 파일을 슬롯별로 보관 (solo, room:코드)
   - 방: 방 코드마다 하나의 Room 객체가 같은 섬(시드)과 월드 변경, 접속자 위치를 중계 */
import { DurableObject } from 'cloudflare:workers';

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

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url);
    const acc = env.ACCOUNTS.get(env.ACCOUNTS.idFromName('accounts'));
    const p = url.pathname;
    try {
      if (p === '/' || p === '/api/health') return json({ ok: true, name: 'lost-island-server' });
      if (p === '/api/register' && req.method === 'POST') return json(...(await acc.register(await req.json())));
      if (p === '/api/login' && req.method === 'POST') return json(...(await acc.login(await req.json())));
      // 관리자 전용 API: 일반 게임 계정 토큰과 완전히 분리
      if (p === '/api/admin/setup' && req.method === 'POST') {
        if (!env.MASTER_SETUP_KEY) return err('서버 관리자 초기 설정 키가 등록되지 않았습니다', 503);
        const d = await req.json();
        return json(...(await acc.adminSetup(d, env.MASTER_SETUP_KEY)));
      }
      if (p === '/api/admin/login' && req.method === 'POST') return json(...(await acc.adminLogin(await req.json())));
      if (p.startsWith('/api/admin/')) {
        const at = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
        if (!at || !(await acc.adminWho(at))) return err('관리자 로그인이 필요합니다', 401);
        if (p === '/api/admin/logout' && req.method === 'POST') { await acc.adminLogout(at); return json({ok:true}); }
        if (p === '/api/admin/overview' && req.method === 'GET') return json(await acc.adminOverview());
        if (p === '/api/admin/users' && req.method === 'GET') return json({users: await acc.adminUsers()});
        if (p === '/api/admin/ban' && req.method === 'POST') return json(...(await acc.adminBan(await req.json())));
        if (p === '/api/admin/unban' && req.method === 'POST') return json(...(await acc.adminUnban(await req.json())));
        if (p === '/api/admin/announcement' && req.method === 'GET') return json({announcement: await acc.getAnnouncement()});
        if (p === '/api/admin/announcement' && req.method === 'POST') return json(...(await acc.setAnnouncement(await req.json())));
        if (p === '/api/admin/logs' && req.method === 'GET') return json({logs: await acc.adminLogs()});
        return err('없는 관리자 API 주소입니다', 404);
      }
      // 이하 로그인 필요
      const tok = (req.headers.get('Authorization') || '').replace(/^Bearer /, '') || url.searchParams.get('token') || '';
      const name = tok ? await acc.who(tok) : null;
      if (!name) return err('로그인이 필요합니다', 401);\n      if (await acc.isBanned(name)) return err('이 계정은 이용이 제한되었습니다', 403);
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

/* ===== 계정 + 저장 ===== */
export class Accounts extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY, salt TEXT, hash TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS tokens(token TEXT PRIMARY KEY, name TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS saves(name TEXT, slot TEXT, data BLOB, at INTEGER, PRIMARY KEY(name,slot));\n      CREATE TABLE IF NOT EXISTS admins(id INTEGER PRIMARY KEY CHECK(id=1), salt TEXT, hash TEXT, created INTEGER);\n      CREATE TABLE IF NOT EXISTS admin_tokens(token TEXT PRIMARY KEY, at INTEGER);\n      CREATE TABLE IF NOT EXISTS bans(name TEXT PRIMARY KEY, reason TEXT, at INTEGER);\n      CREATE TABLE IF NOT EXISTS announcements(id INTEGER PRIMARY KEY CHECK(id=1), message TEXT, at INTEGER);\n      CREATE TABLE IF NOT EXISTS admin_logs(id INTEGER PRIMARY KEY AUTOINCREMENT, action TEXT, target TEXT, detail TEXT, at INTEGER);`);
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
  async login({ name, pass }) {
    name = String(name || '').trim();
    if (this.isBanned(name)) return [{ error: '이 계정은 이용이 제한되었습니다' }, 403];\n    const u = this.sql.exec('SELECT salt,hash FROM users WHERE name=?', name).toArray()[0];
    if (!u || (await hashPass(String(pass || ''), u.salt)) !== u.hash) return [{ error: '닉네임 또는 비밀번호가 틀렸습니다' }, 401];
    return [{ token: this.newToken(name), name }, 200];
  }
  isBanned(name) {
    return this.sql.exec('SELECT 1 FROM bans WHERE name=?', String(name)).toArray().length > 0;
  }
  async adminSetup(d, setupKey) {
    if (this.sql.exec('SELECT 1 FROM admins WHERE id=1').toArray().length) return [{error:'관리자 초기 설정은 이미 완료되었습니다'},409];
    if (String(d.setupKey || '') !== String(setupKey)) return [{error:'초기 설정 키가 올바르지 않습니다'},403];
    const pass=String(d.pass || '');
    if (pass.length < 12 || pass.length > 128) return [{error:'관리자 비밀번호는 12~128자로 설정하세요'},400];
    const salt=rand(16);
    this.sql.exec('INSERT INTO admins(id,salt,hash,created) VALUES(1,?,?,?)',salt,await hashPass(pass,salt),Date.now());
    this.log('admin_setup','master','초기 관리자 생성');
    return [{ok:true},200];
  }
  async adminLogin(d) {
    this.sql.exec('DELETE FROM admin_tokens WHERE at < ?', Date.now() - 12*60*60*1000);
    const a=this.sql.exec('SELECT salt,hash FROM admins WHERE id=1').toArray()[0];
    if (!a || (await hashPass(String(d.pass || ''),a.salt)) !== a.hash) return [{error:'관리자 비밀번호가 올바르지 않습니다'},401];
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
    return this.sql.exec('SELECT u.name,u.at,COUNT(s.slot) AS saves,CASE WHEN b.name IS NULL THEN 0 ELSE 1 END AS banned,b.reason FROM users u LEFT JOIN saves s ON s.name=u.name LEFT JOIN bans b ON b.name=u.name GROUP BY u.name ORDER BY u.at DESC LIMIT 500').toArray();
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
  async adminLogs() { return this.sql.exec('SELECT action,target,detail,at FROM admin_logs ORDER BY id DESC LIMIT 100').toArray(); }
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
    return { code: this.meta('code'), seed, owner: this.meta('owner'), players: this.ctx.getWebSockets().map((w) => w.deserializeAttachment().name) };
  }
  async fetch(req) {
    if (this.meta('seed') == null) return new Response('없는 방 코드입니다', { status: 404 });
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
    const l = this.leaderId();
    for (const w of this.peers()) if (w.deserializeAttachment().id === l) this.send(w, { t: 'leader' });
  }
  async webSocketError(ws) {
    return this.webSocketClose(ws);
  }
}
