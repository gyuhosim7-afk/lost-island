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
