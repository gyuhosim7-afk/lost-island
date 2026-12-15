# 계획: 펫 거점 자동화 (팰월드식)

목표: 포획한 펫을 거점에 배치하면 실제로 걸어가서 벌목·채광·농사·운반·제작·점화를 대신한다.
공짜 자원 없음: 모든 산출물은 실제 오브젝트·밭·레시피에서 나온다. 펫은 플레이어보다 50% 느리다.

## 담당 나누기 (파일이 겹치지 않는다)

| 에이전트 | 만지는 파일 | 하는 일 |
|---|---|---|
| A 거점 | js/base.js, js/game.js(거점 설치/제한/초기화만), js/life.js(거점 E 상호작용 한 줄만) | 거점 핵심 건물, 레벨, 구역, 상자, 배치, 저장 |
| B 작업 AI | js/petwork.js | 펫이 걸어가 일하는 상태 기계, 작업 주문(제작·점화) |
| C 펫 데이터 | js/pets.js | 적성, 레벨, 배고픔, 따라오기 순간이동, 포획 제외, 옛 데이터 이전 |
| D 화면 | js/petui.js, css/pets.css, js/ui.js, js/render.js | 거점 패널, 펫 패널, 구역 윤곽선, 상태 말풍선, 메뉴·단축키(H) |

index.html에는 위 스크립트 태그와 css가 이미 들어 있다 (pets.js → base.js → petwork.js → petui.js 순서). **index.html은 아무도 만지지 않는다.**
다른 사람 담당 파일은 읽기만 한다. 필요한 변경은 보고서에 적는다.

## 공통 약속 (계약)

### 펫 객체 `G.pets[i]` (기존 필드 유지 + 추가)
`{id,speciesId,name,level,exp,follow,x,y,lk,dir,f,ft}` 기존.
추가: `base:false`(거점 배치 여부), `job:'auto'`(선호 작업), `full:100`(배고픔 0~100), `state:'idle'`(idle|walk|work|sleep|hungry), `cur:null`(작업 상태, B 전용, 저장해도 되는 작은 객체).
옛 `task` 필드: 'logging'→job 'wood', 'mining'→'mine', 'farming'→'farm', 'gathering'→'carry', 나머지 'auto'. 이전 후 삭제.

### 작업 키 (JOBS)
`wood`(벌목) `mine`(채광) `farm`(농사) `carry`(운반) `craft`(제작) `fire`(점화). 이름표: `JOBN={wood:'벌목',mine:'채광',farm:'농사',carry:'운반',craft:'제작',fire:'점화'}` (pets.js가 전역으로 정의).

### C가 제공 (js/pets.js)
- `PETS.apt(pet)` → `{wood,mine,farm,carry,craft,fire}` 각 0~3, 종(speciesId)과 희귀도로 결정론적으로 계산 (같은 종은 항상 같은 값). 큰 몸집·포식은 wood/mine, 작은 몸집·날개·빠름은 carry, 영리한(희귀) 종은 craft/fire. 희귀할수록 합계가 크다. 최소 한 가지는 1 이상.
- `PETS.speed(pet,job)` → 작업 속도 배율 (0이면 못 함). `0.5*(0.6+0.25*apt)*(1+0.05*(level-1))`, apt 0이면 0.
- `PETS.tier(pet,job)` → 도구 등급 (채광/벌목에서 부술 수 있는 최대 tier): apt 1→1, 2→2, 3→3.
- `PETS.needs(pet,dt)` : 일하는 동안 full이 분당 ~3 감소(쉬면 1). full<40이면 `BASE.take`로 상자의 먹을 것(food 속성)을 하나 먹고 full+값. full=0이면 state 'hungry'(작업 안 함).
- `PETS.exp(pet,n)` : 작업 한 번당 경험치, 레벨업 토스트.
- `petsTick(dt)` 를 오케스트레이터로 유지: 따라오는 펫(`!p.base`)은 기존 따라오기(+멀면 순간이동, >12타일), 배치된 펫(`p.base`)은 `PETWORK.tick(p,dt)` 호출. 둘 다 `PETS.needs` 호출.
- 포획 제외: rar>=6 이거나 cond에 meteor/aurora/origin 이 들어간 생물, 'cre' 가 아닌 것 → 토스트 "이 생물은 포획할 수 없다".
- 옛 task 필드 이전은 `PETS.migrate()` (G 로드 후 petsTick 첫 호출에서 한 번).
- 옛 타이머식 작업(35초마다 아이템 생성)은 삭제.
- UI.P_pets 는 pets.js 에 그대로 둔다 (D가 petui.js에서 덮어쓴다).

### A가 제공 (js/base.js)
건물 `basecore` (거점 핵심, 2x2, 섬 지상에 1개만, 상자 48칸 `store:48`, `b.data.inv` 배열, `b.data.level`(1~3), `b.data.orders`=[]). 재료는 중반 수준(판자·돌·밧줄·철).
- `BASE.core()` → 건물 또는 null. `BASE.level()` 1~3. `BASE.radius()` 12/16/20 (타일). `BASE.maxPets()` 3/5/8.
- `BASE.inZone(px,py)` 월드 픽셀 좌표가 구역 안인지. `BASE.zoneTiles()` 구역 중심 타일 {x,y,r}.
- `BASE.have(id)` 상자 개수. `BASE.add(id,n)` → 못 넣고 남은 수. `BASE.take(id,n)` → 실제로 꺼낸 수. `BASE.takeFood()` → 먹을 수 있는 아이템 id 또는 null (food 속성이 있는 것, 거름 제외).
- `BASE.upgradeCost()` / `BASE.upgrade()` : 레벨 2, 3 재료 소비. 메시지는 토스트.
- `BASE.stationed()` 배치된 펫 목록. `BASE.station(petId,on)` → 성공 여부(한도·거점 없음이면 토스트).
- `BASE.isWorkHour()` 게임 시간 06:00~21:00.
- 거점이 철거되면 배치된 펫은 모두 `base:false` 로 돌아가 따라온다. 철거 시 상자 내용은 기존 창고처럼 플레이어에게 돌려준다.
- 거점 핵심에 E → `UI.open('base')` (D가 패널 구현). 거점 핵심은 일반 창고 패널(P_store)로 열리지 않는다.
- newState 초기화/저장: 거점 정보는 건물 `data` 안에만 두어 `G.blds` 저장에 그대로 실린다.

### B가 제공 (js/petwork.js)
- `PETWORK.tick(p,dt)` : 배치된 펫 한 마리의 한 프레임. 상태 기계: 일 찾기 → 걸어가기(`moveEnt(p,vx,vy,hw,'cre')`, dir/f 갱신) → 작업(진행 막대 `p.cur.prog`) → 결과를 `BASE.add` → 반복. 못 찾으면 거점 근처에서 어슬렁. 밤(`!BASE.isWorkHour()`)에는 거점으로 돌아와 `state:'sleep'`.
- 작업 선택: `p.job!='auto'`면 그 작업만, 'auto'면 apt가 높은 순으로 가능한 일. `PETS.speed(p,job)==0` 이면 못 함. 같은 대상을 두 펫이 잡지 않도록 `PETWORK.claims` (대상 키 → 펫 id, 매 프레임 청소).
- 벌목/채광: `BASE.inZone` 안의 L.obj 중 tool이 axe(벌목) / pick(채광)인 오브젝트, `PETS.tier` 이하만. 플레이어와 같은 hits·drops 규칙(`OBJ[...]`, `rollDrops` 같은 기존 함수가 있으면 재사용, 없으면 drops 배열을 직접 굴림). 오브젝트는 기존 resp 로직으로 다시 자란다 (기존 hitObj 가 처리하는 방식 확인 후 같은 방식으로 제거·리스폰 예약).
- 농사: 구역 안 `G.farms` 칸. 말라 있으면 물 주기(기존 농장에 물 개념이 없으면 성장 가속 f.t 보너스로 대체하되 문서화), 다 자랐으면 `harvestFarm(tx,ty,false,…)` 로 수확해 상자로, 비면 상자의 씨앗(ITEMS[id].crop)으로 `plantFarm`.
- 운반: `RT.drops` 중 구역 안에 떨어진 것을 주워 `BASE.add`. 상자가 꽉 차면 멈춤 + 말풍선용 상태 `p.state='hungry'` 가 아닌 `p.cur.full=true`.
- 제작/점화: `core.data.orders=[{id,st:'campfire'|'workbench'|'forge'|…,rec:'bread',n:3,done:0}]`. 구역 안에 해당 station 건물이 있고 `RECIPES` 에 있으며 재료가 상자에 있으면 펫(craft 또는 fire 적성)이 그 건물 옆으로 걸어가 시간(레시피 비용 합 × 2초 ÷ 속도) 후 재료를 `BASE.take`, 산출물을 `BASE.add`. fire = campfire·forge, craft = workbench·그 외. 연구(tech)가 잠긴 레시피는 주문 불가(`recUnlocked`).
- `PETWORK.orderable(st)` → 주문 가능한 레시피 목록, `PETWORK.addOrder(rec,n)`, `PETWORK.removeOrder(i)` (D의 화면이 호출).
- 성능: 펫 8마리가 있어도 렌더 포함 프레임 5ms 미만. 대상 탐색은 구역 안에서 0.5초마다만 (매 프레임 전체 스캔 금지).

### D가 제공 (js/petui.js, css/pets.css + ui.js/render.js 최소 수정)
- `UI.P_base()` 거점 패널: 레벨·반경·펫 한도, 업그레이드 버튼과 비용, 배치된 펫 줄(그림 48px, 이름, Lv, 작업 선택 드롭다운 자동/6가지, 적성 점 0~3, 배고픔 막대, 상태), 상자 내용(칸 그리드, 꺼내기), 작업 주문(스테이션 선택 → 레시피 → 수량 → 추가, 진행 줄).
- `UI.P_pets()` 덮어쓰기: 포획망 제작은 유지, 펫 줄에 그림이 보이게(`img('cre:<id>:0:0',48)` 가 안 보이는 원인을 찾아 고친다), 거점 배치/해제 버튼, 풀어주기는 브라우저 `confirm` 대신 두 번 누르는 게임 안 확인 버튼.
- 메뉴 탭 '거점'(단축키 H), 거점 핵심이 없으면 안내 문구와 건축 메뉴 위치.
- 월드 그리기 훅: `PETUI.drawWorld()` (render.js 에서 `VLT.drawTop()` 근처에 한 줄로 호출): 거점 패널이 열려 있거나 거점 설치 중일 때 구역을 단계 픽셀 윤곽선(투명 번짐 없음)으로 표시. `PETUI.bubble(pet,x,y)` (기존 펫 그리기 코드에서 호출): 상태 말풍선(작업 도구 아이콘 / zzz / 배고픔 / 상자 가득).
- 첫 포획 때 한 번 거점 안내 토스트 (pets.js tryCapture 성공 후 `PETUI.firstCapture?.()` 호출 — C가 호출 줄을 넣는다).
- DESIGN.md 의 규칙을 따른다 (색 톤, 금색은 포커스·선택만, 4상태 버튼, 이모지 금지, 한국어 keep-all).

## 테스트 (각자)
- 상대 모듈이 아직 없을 수 있다: `page.evaluate` 로 계약대로 만든 임시 모의 객체를 주입해서 시험한다. 최종 통합 시험은 2단계(리뷰·통합)에서 한다.
- 모두: `node --check js/*.js`, 콘솔 오류 0, 저장→불러오기, `git checkout -- jw_*.png`, `rm -rf undefined`. 커밋·푸시 금지.

## 단계
1. A·B·C·D 병렬 구현 (이 문서).
2. 통합 시험 에이전트(tests/e2e_pets.js 작성, 전체 흐름) + 코드 리뷰 에이전트(밸런스·저장·성능·계약 위반)를 병렬로.
3. 합치고 e2e_ending, 보석 시험, 노트북·아이폰·아이패드 점검 후 배포.
