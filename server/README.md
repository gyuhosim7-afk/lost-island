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
