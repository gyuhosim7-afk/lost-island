# LOST ISLAND 서버 (Cloudflare Workers + Durable Objects)

- 계정(닉네임+비밀번호), 클라우드 저장, 실시간 함께하기(방 코드, 최대 8명)
- 무료 플랜으로 동작 (Workers Free + SQLite Durable Objects)

## 로컬 실행
```
cd server && npm install && npx wrangler dev        # http://localhost:8787
```
게임을 `index.html?server=http://localhost:8787` 로 열면 이 서버를 씁니다.

## 배포
```
npx wrangler deploy
```
나온 주소(https://lost-island-server.<계정>.workers.dev)를 `js/net.js`의 `SERVER_URL`에 넣습니다.

## 동기화 방식
- 위치 10회/초, 월드 변경(나무·돌·건물·밭)은 0.5초마다 바뀐 것만, 시간·날씨는 방장(먼저 들어온 사람)이 3초마다
- 방의 월드 변경은 서버에 저장되어 나중에 들어온 사람도 같은 섬을 봅니다
- 각자 가방·스탯은 `room:코드` 슬롯에 클라우드 저장 (2분마다 + 수동 저장)

 
## 관리자 콘솔 설정 및 배포

관리자 페이지는 게임과 분리된 `/admin/` 경로를 사용하며, 게임 계정과 별도의 마스터 비밀번호를 사용합니다.

1. Cloudflare Workers 프로젝트의 `server` 폴더에서 `npx wrangler secret put MASTER_SETUP_KEY` 를 실행하고, 충분히 길고 임의적인 초기 설정 키를 입력합니다.
2. `npx wrangler deploy` 로 Worker를 배포합니다.
3. GitHub Pages 배포가 완료되면 `/lost-island/admin/` 에 접속해 **최초 관리자 등록**을 누릅니다.
4. Cloudflare에 등록한 초기 설정 키와 별도의 마스터 비밀번호(12자 이상)를 입력합니다. 초기 설정 키는 관리자 생성 후 서버 환경 변수에서 제거해도 됩니다.

관리자 API는 별도의 관리자 토큰으로 보호됩니다. 일반 게임 로그인 토큰과 분리되어 있으며, 관리자 비밀번호는 PBKDF2 해시로 저장됩니다. 관리자 기능은 계정 목록, 계정 이용 제한/해제, 전체 공지, 운영 기록을 제공합니다.

### 관리자 API (모두 관리자 토큰 필요, 모든 조치는 admin_logs에 기록)
- 플레이어: `GET /api/admin/player?name=` (슬롯·요약·백업·접속 방)
- 저장: `POST /api/admin/save/op` {name,slot,op} — op: give{id,n} · take{slot}|{id,n} · clear · heal · spawn · set{f:{hp,hun,thi,fat,tmp,sick,rp,level}}.
  접속 중(같은 슬롯)이면 방 웹소켓으로 바로 적용하고 게임이 저장한다. 아니면 저장 파일을 고친다.
- 직접 편집: `GET|POST /api/admin/save/raw` (layers 제외, 검사 후 저장, 접속 중이면 거부) · 되돌리기 `POST /api/admin/save/restore` {name,slot,id}
- 쓰기 전마다 백업(슬롯마다 최근 10개)
- 계정: `POST /api/admin/password` · `rename` · `delete`(confirm=닉네임) · `force-logout` · `kick` · `ban`/`unban`
- 방: `GET /api/admin/rooms` · `POST /api/admin/broadcast` {code|'*',message} · `POST /api/admin/room/close` {code}
- 로그인 실패 제한: 관리자 5회/10분, 게임 20회/10분 (IP마다)

### 로컬 시험
`server/.dev.vars`에 `MASTER_SETUP_KEY=...` (git에 올리지 않는다) → `npx wrangler dev` → `admin/?server=http://localhost:8787`.
e2e: `node tests/admin_e2e.js` (마지막에 로그인 제한을 시험하므로 다시 돌리려면 wrangler 상태를 지우거나 10분 기다린다).
아이템 목록 `admin/items.json`은 `node tools/gen_items.js`로 만든다 (data.js를 바꾸면 다시 실행, 서버도 이 파일로 아이템 ID를 검사).
