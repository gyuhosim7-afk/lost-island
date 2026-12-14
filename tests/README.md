# 테스트

정적 서버를 띄운 뒤 Playwright로 실행합니다.

```bash
python3 -m http.server 8123
node tests/survival_audit.js   # 레시피 도달성, 가득 찬 가방 제작, 욕구 시간, 부패, 보관함 저장
node tests/e2e_ending.js 2024  # 퀘스트 q1~q10을 엔딩까지 진행 (시드 지정)
node tests/audio_check.js      # 분위기 전환·위험 층·음량(RMS/피크) 측정
node tests/pressure_check.js   # 유품 가방, 밤 습격(예고·방어·빈집 손실), 낙뢰, 하드코어
```
- `multiplayer_check.js` — 두 브라우저로 방 만들기/참가, 위치·월드·건물·채팅·시간 동기화, 클라우드 저장 확인 (로컬 서버 필요)
