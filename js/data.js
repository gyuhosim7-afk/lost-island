'use strict';
/* ===================== 지역 ===================== */
const REG=[{n:'초원',k:'g',t:18,col:'#6fc35a'},{n:'열대 밀림',k:'j',t:28,col:'#2f8a45'},{n:'사막',k:'d',t:34,col:'#e2bf72'},{n:'설산',k:'s',t:-8,col:'#eef4fa'},
 {n:'늪지',k:'w',t:20,col:'#5a683b'},{n:'해안',k:'c',t:24,col:'#e9d79c'},{n:'지하 동굴',k:'v',t:12,col:'#3c3446'},{n:'고대 유적',k:'r',t:17,col:'#8b877b'}];
const RK=s=>[...s].map(ch=>'gjdswcvr'.indexOf(ch)).filter(i=>i>=0);
const RARN=['일반','고급','희귀','영웅','전설','신화','고대'],RARC=['#c4ccd4','#5fd068','#4aa8ff','#b266ff','#ffa629','#ff4f6d','#3ff2d0'];
const RARPTS=[2,4,8,15,30,60,120];
const SEASONK=['봄','여름','가을','겨울'];
const WEATHERS={clear:'맑음',cloudy:'흐림',rain:'비',storm:'폭우',fog:'안개',snow:'눈',blizzard:'폭설',thunder:'뇌우'};
const CATS={plant:'식물',mineral:'광물',insect:'곤충',fish:'물고기',animal:'동물',rare:'희귀 생물',fossil:'화석',artifact:'유물',special:'특수 재료'};
/* ===================== 아이템 ===================== */
const ITEMS={};
function IT(id,name,type,ic,o={}){ITEMS[id]=Object.assign({id,name,type,ic:'ic:'+ic,stack:type=='tool'||type=='weapon'?1:99,desc:''},o);}
IT('wood','나무','res','log',{desc:'가장 기본적인 건축 재료.'});IT('stone','돌','res','stone');IT('dirt','흙','res','dirt',{desc:'삽으로 땅을 파서 얻는다.'});
IT('fiber','섬유','res','fiber',{desc:'풀과 덤불에서 얻는 질긴 섬유.'});IT('sand','모래','res','sand',{desc:'해변이나 사막에서 삽으로 얻는다.'});
IT('berry','열매','food','berry',{food:{hun:8,thi:3}});IT('herb','약초','res','herb',{food:{hp:3},desc:'그대로 먹어도 되지만 차나 붕대로 만들면 효과가 크다.'});
IT('coal','석탄','res','coal',{fuel:30});IT('iron_ore','철광석','res','ore:iron');IT('gold_ore','금광석','res','ore:gold');IT('meteor_ore','운철','res','ore:meteor',{desc:'유성에서 떨어진 금속. 제련하면 철괴가 많이 나온다.'});
IT('crystal','수정','res','crystal:7ae0ff');IT('iron','철괴','mat','ingot:d8dce4');IT('gold','금괴','mat','ingot:ffd84a');IT('plank','판자','mat','plank');IT('rope','밧줄','mat','rope');
IT('brick','돌벽돌','mat','brick');IT('glass','유리','mat','glass');IT('gear','기어','mat','gear');
IT('meat','생고기','food','meat:0',{food:{hun:10,hp:-4},desc:'날로 먹으면 배탈이 날 수 있다.'});IT('cooked_meat','구운 고기','food','meat:1',{food:{hun:35,hp:5}});
IT('hide','가죽','res','hide');IT('bone','뼈','res','bone');IT('feather','깃털','res','feather');IT('egg','알','food','egg',{food:{hun:6}});IT('cooked_egg','삶은 알','food','egg',{food:{hun:20,hp:3}});
IT('fish_cooked','구운 생선','food','fishc',{food:{hun:30,hp:4}});IT('bottle','빈 병','misc','bottle:empty',{desc:'물가에서 사용하면 물을 담는다.'});
IT('water_raw','떠온 물','drink','bottle:raw',{food:{thi:25},sick:.3,ret:'bottle',desc:'끓이지 않은 물. 배탈이 날 수 있다.'});IT('water_clean','끓인 물','drink','bottle:clean',{food:{thi:45},ret:'bottle'});
IT('mushroom','버섯','food','mush:c8803a',{food:{hun:6}});IT('mush_soup','버섯 수프','food','bowl:c8a070',{food:{hun:30,thi:10,tmp:8}});
IT('stew','고기 스튜','food','bowl:a8582a',{food:{hun:50,thi:15,hp:10,tmp:10}});IT('herb_tea','약초차','drink','cup:8ac860',{food:{thi:30,hp:8,fat:-12,tmp:8}});
IT('rot','썩은 음식','food','mush:6a7a3a',{food:{hun:2},sick:.6,desc:'상해버린 음식. 먹으면 탈이 나기 쉽다. 밭에 뿌리면 거름이 되어 작물이 한 단계 자란다.'});IT('bandage','붕대','food','bandage',{food:{hp:25}});IT('potato','감자','seed','crop:potato',{food:{hun:8},crop:'potato'});IT('baked_potato','군감자','food','potatob',{food:{hun:25}});
IT('wheat','밀','res','crop:wheat');IT('bread','빵','food','bread',{food:{hun:40,fat:-4}});IT('tomato','토마토','food','crop:tomato',{food:{hun:10,thi:8}});IT('corn','옥수수','food','crop:corn',{food:{hun:12}});
IT('salad','샐러드','food','bowl:5ab84a',{food:{hun:30,thi:12,hp:6}});IT('seed_wheat','밀 씨앗','seed','seed:e8c860',{crop:'wheat'});IT('seed_tomato','토마토 씨앗','seed','seed:e86a4a',{crop:'tomato'});
IT('seed_corn','옥수수 씨앗','seed','seed:ffd84a',{crop:'corn'});IT('cactus_fruit','선인장 열매','food','cfruit',{food:{hun:5,thi:15}});IT('coconut','코코넛','food','egg',{food:{hun:8,thi:14}});
IT('shell','조개','food','shell',{food:{hun:6}});IT('special_dye','특수 염료','mat','dye:c83a8a',{desc:'희귀 식물로 만든 염료. 장식 깃발 제작에 쓴다.'});
IT('key_ruin','유적 열쇠','misc','key:3ae8d0',{desc:'섬 곳곳에 숨겨진 고대의 열쇠. 유적 제단에 제물을 바치거나, 아무도 찾지 않는 곳을 뒤져야 얻는다. 중앙 신전의 봉인과 공명한다.'});IT('ancient_grain','고대 곡물','food','crop:ancient',{food:{hun:45,hp:15,fat:-15}});IT('moonlily_bloom','달빛 연꽃잎','food','crop:ancient',{food:{hp:30,tmp:5}});
const TOOL=(id,n,ic,kind,tier,o={})=>IT(id,n,'tool',ic,Object.assign({tool:{kind,tier,pow:tier}},o));
TOOL('axe_stone','돌도끼','axe:stone','axe',1);TOOL('pick_stone','돌곡괭이','pick:stone','pick',1);TOOL('sickle','낫','sickle:stone','sickle',1);TOOL('shovel','돌삽','shovel:stone','shovel',1);
TOOL('rod','낚싯대','rod','rod',1);TOOL('net','곤충채집망','net','net',1);TOOL('torch','횃불','torch','torch',1,{light:5,desc:'들고 있으면 주변을 밝히고 조금 따뜻하다.'});TOOL('lantern','랜턴','lantern','torch',2,{light:8});
TOOL('axe_iron','철도끼','axe:iron','axe',2);TOOL('pick_iron','철곡괭이','pick:iron','pick',2);TOOL('pick_crystal','수정 곡괭이','pick:crystal','pick',3);TOOL('sickle_iron','철낫','sickle:iron','sickle',2);
IT('club','나무 몽둥이','weapon','club',{dmg:3});IT('spear','돌창','weapon','spear:stone',{dmg:5,reach:1.4});IT('sword','철검','weapon','sword:iron',{dmg:9});IT('backpack','가방','misc','bag',{use:'bag',desc:'사용하면 인벤토리가 12칸 늘어난다. (최대 1회)'});
/* ----- 추가 도구 / 무기 / 재료 / 음식 ----- */
TOOL('shovel_iron','철삽','shovel:iron','shovel',2,{desc:'흙과 모래를 더 많이 퍼낸다.'});TOOL('axe_crystal','수정 도끼','axe:crystal','axe',3,{desc:'수정 날이 박힌 도끼. 나무를 몇 번 만에 베어낸다.'});
TOOL('sickle_crystal','수정 낫','sickle:crystal','sickle',3,{desc:'풀과 덤불을 단번에 베어낸다.'});TOOL('shovel_crystal','수정 삽','shovel:crystal','shovel',3,{desc:'땅을 파면 흙과 모래가 넉넉히 나온다.'});
TOOL('rod_iron','철 낚싯대','rod:iron','rod',2,{desc:'더 멀리 던지고 입질이 빨리 온다.'});TOOL('rod_crystal','수정 낚싯대','rod:crystal','rod',3,{desc:'아주 멀리 던지고 입질이 매우 빠르다.'});
TOOL('net_iron','튼튼한 채집망','net:iron','net',2,{desc:'테가 넓어 곤충을 더 쉽게 잡는다.'});TOOL('lantern_crystal','수정 등불','lantern:crystal','torch',3,{light:11,desc:'수정이 차갑게 빛나 넓은 범위를 밝힌다.'});
IT('bone_dagger','뼈 단검','weapon','dagger:bone',{dmg:4,reach:.9,desc:'짧지만 가볍고 날카롭다.'});IT('bone_spear','뼈창','weapon','spear:bone',{dmg:6,reach:1.5,desc:'뼈 촉을 단 긴 창. 멀리서 찌를 수 있다.'});
IT('machete','철 마체테','weapon','machete',{dmg:8,reach:1,desc:'밀림을 헤치며 쓰기 좋은 넓적한 칼.'});IT('spear_iron','철창','weapon','spear:iron',{dmg:10,reach:1.5,desc:'철 촉을 단 창. 거리를 두고 싸울 수 있다.'});
IT('warhammer','전투 망치','weapon','hammer:iron',{dmg:12,reach:1.1,desc:'강철 머리가 달린 무거운 망치.'});IT('crystal_spear','수정창','weapon','spear:crystal',{dmg:14,reach:1.6,desc:'수정 촉이 달린 창. 가장 멀리 닿는다.'});
IT('crystal_sword','수정검','weapon','sword:crystal',{dmg:15,desc:'수정을 갈아 만든 푸른 검.'});IT('void_blade','공허의 검','weapon','sword:void',{dmg:20,reach:1.2,desc:'공허 수정이 깃든 검. 섬에서 가장 강한 무기.'});
IT('sharp_stone','뗀돌','mat','flint',{desc:'돌을 깨뜨려 만든 날카로운 조각.'});IT('leather','무두질한 가죽','mat','leather',{desc:'손잡이와 끈에 쓰는 질긴 가죽.'});
IT('glue','뼈 아교','mat','glue',{desc:'뼈를 고아 만든 접착제.'});IT('steel','강철','mat','ingot:8a9ab4',{desc:'철에 탄소를 더해 단단하게 만든 금속.'});
IT('polished_crystal','연마 수정','mat','gem:9ae8ff:2',{desc:'정교하게 깎은 수정. 수정 장비의 핵심 재료.'});
IT('fish_soup','생선 수프','food','bowl:e8d8b0',{food:{hun:40,thi:15,hp:8,tmp:10}});IT('kebab','고기 꼬치','food','skewer',{food:{hun:40,hp:6}});
IT('corn_roast','군옥수수','food','cornr',{food:{hun:22}});IT('omelette','오믈렛','food','omelet',{food:{hun:35,hp:5}});
IT('shell_soup','조개탕','food','bowl:d8e8e0',{food:{hun:30,thi:18,tmp:8}});IT('veggie_stew','채소 스튜','food','bowl:d86a3a',{food:{hun:55,thi:15,hp:6,tmp:8}});
IT('berry_jam','열매잼','food','jar:d83a5a',{food:{hun:25,fat:-3},desc:'오래 두어도 상하지 않는다.'});IT('coconut_water','코코넛 물','drink','cup:f4f0e0',{food:{thi:35,hp:2}});
IT('trail_mix','곡물 바','food','grainbar',{food:{hun:20,fat:-6},desc:'가볍게 먹을 수 있는 휴대 식량.'});IT('salve','약초 연고','food','jar:6ac860',{food:{hp:40},desc:'상처에 바르면 빠르게 회복된다.'});
IT('ancient_bread','고대 곡물빵','food','bread:3ae8d0',{food:{hun:70,hp:20,fat:-20}});
/* ===================== 월드 오브젝트 ===================== */
const OBJ=[null];const OID={};
function OB(key,o){o.key=key;o.id=OBJ.length;OBJ.push(o);OID[key]=o.id;}
OB('tree',{n:'나무',tool:'axe',tier:1,hits:4,drops:[['wood',2,4],['fiber',0,1,.3]],leave:'stump',resp:300,solid:1,spr:(v,s)=>'tree:'+(v%3)+':'+s});
OB('bigtree',{n:'거대한 고목',tool:'axe',tier:2,hits:14,drops:[['wood',8,12]],sp:{src:'bigtree',ch:.35},leave:'stump',resp:1200,solid:1,spr:(v,s)=>'bigtree:'+s});
OB('palm',{n:'야자수',tool:'axe',tier:1,hits:4,drops:[['wood',2,3],['coconut',0,2,.6]],leave:'stump',resp:300,solid:1,spr:v=>'palm:'+(v%2)});
OB('jungletree',{n:'밀림 나무',tool:'axe',tier:1,hits:6,drops:[['wood',3,5],['seed_tomato',0,1,.15]],leave:'stump',resp:360,solid:1,spr:v=>'jungletree:'+(v%2)});
OB('pine',{n:'침엽수',tool:'axe',tier:1,hits:5,drops:[['wood',3,4]],leave:'stump',resp:320,solid:1,spr:()=>'pine:0'});
OB('snowpine',{n:'설산 침엽수',tool:'axe',tier:1,hits:5,drops:[['wood',3,4]],leave:'stump',resp:320,solid:1,spr:()=>'pine:1'});
OB('deadtree',{n:'고사목',tool:'axe',tier:1,hits:3,drops:[['wood',1,2]],resp:400,solid:1,spr:v=>'deadtree:'+(v%2)});
OB('bush',{n:'덤불',tool:'sickle',hand:1,hits:2,drops:[['fiber',1,2],['wood',0,1,.4]],resp:200,spr:(v,s)=>'bush:'+s});
OB('berrybush',{n:'열매 덤불',tool:'hand',hits:1,drops:[['berry',2,4]],leave:'berrybush_e',resp:180,seasons:[0,1,2],spr:(v,s)=>'berrybush:'+s+':1'});
OB('berrybush_e',{n:'빈 덤불',tool:'sickle',hand:1,hits:2,drops:[['fiber',1,1]],spr:(v,s)=>'berrybush:'+s+':0'});
OB('grass',{n:'풀',tool:'sickle',hand:1,hits:1,drops:[['fiber',1,2],['seed_wheat',0,1,.1],['seed_corn',0,1,.03]],resp:150,flat:1,spr:(v,s)=>'grass:'+s+':'+(v%3)});
OB('flower',{n:'들꽃',tool:'hand',hits:1,drops:[['herb',0,1,.35],['fiber',0,1,.5]],resp:200,flat:1,seasons:[0,1,2],spr:(v,s)=>'flower:'+(v%7)+':'+s});
OB('rock',{n:'바위',tool:'pick',tier:1,hits:3,drops:[['stone',3,5],['coal',0,1,.12]],sp:{cat:'mineral',ch:.06},resp:500,solid:1,spr:()=>'rock:0'});
OB('bigrock',{n:'큰 바위',tool:'pick',tier:1,hits:6,drops:[['stone',7,10],['iron_ore',0,2,.35]],sp:{cat:'mineral',ch:.1},resp:900,solid:1,spr:()=>'rock:1'});
OB('ore_iron',{n:'철광맥',tool:'pick',tier:1,hits:5,drops:[['iron_ore',2,3],['stone',1,1]],sp:{cat:'mineral',ch:.08},resp:700,solid:1,spr:()=>'ore:iron'});
OB('ore_coal',{n:'석탄맥',tool:'pick',tier:1,hits:4,drops:[['coal',2,4]],resp:600,solid:1,spr:()=>'ore:coal'});
OB('ore_gold',{n:'금광맥',tool:'pick',tier:2,hits:6,drops:[['gold_ore',1,2]],sp:{cat:'mineral',ch:.12},resp:900,solid:1,spr:()=>'ore:gold'});
OB('ore_crystal',{n:'수정 광맥',tool:'pick',tier:2,hits:6,drops:[['crystal',1,3]],sp:{cat:'mineral',ch:.18},resp:900,solid:1,light:2,spr:()=>'ore:crystal'});
OB('ore_void',{n:'공허 광맥',tool:'pick',tier:3,hits:9,drops:[['crystal',1,2]],sp:{id:'c_void_crystal',ch:.6},resp:1500,solid:1,light:3,spr:()=>'ore:void'});
OB('mushroom',{n:'버섯',tool:'hand',hits:1,drops:[['mushroom',1,2]],resp:240,seasons:[0,1,2],spr:v=>'mushroom:'+(v%4)+':0'});
OB('glowshroom',{n:'발광 버섯',tool:'hand',hits:1,drops:[['mushroom',1,1]],sp:{cat:'plant',ch:.15},resp:400,light:2,spr:()=>'mushroom:0:1'});
OB('herb',{n:'약초',tool:'sickle',hand:1,hits:1,drops:[['herb',1,2]],resp:220,seasons:[0,1,2],spr:(v,s)=>'herb:'+s});
OB('cactus',{n:'선인장',tool:'sickle',hand:0,tier:1,hits:2,drops:[['cactus_fruit',1,2],['fiber',0,1]],resp:400,solid:1,spr:v=>'cactus:'+(v%2)});
OB('reed',{n:'갈대',tool:'sickle',hand:1,hits:1,drops:[['fiber',2,3]],resp:200,spr:()=>'reed'});
OB('shell',{n:'조개껍데기',tool:'hand',hits:1,drops:[['shell',1,1]],sp:{src:'shell',ch:.1},resp:300,flat:1,spr:v=>'shell:'+(v%3)});
OB('driftwood',{n:'유목',tool:'hand',hits:1,drops:[['wood',2,3]],resp:400,flat:1,spr:()=>'driftwood'});
OB('stump',{n:'그루터기',tool:'axe',tier:1,hits:2,drops:[['wood',1,1]],flat:1,spr:()=>'stump:0'});
OB('pillar',{n:'고대 기둥',tool:'pick',tier:2,hits:8,drops:[['stone',3,5],['brick',1,2]],solid:1,spr:()=>'pillar:0'});
OB('pillar_b',{n:'무너진 기둥',tool:'pick',tier:1,hits:4,drops:[['stone',2,4],['brick',0,1]],sp:{cat:'artifact',ch:.08},solid:1,spr:()=>'pillar:1'});
OB('statue',{n:'수호자 석상',solid:1,act:'statue',spr:()=>'statue'});
OB('chest_ruin',{n:'고대 상자',act:'chest',solid:1,spr:()=>'chestruin:0'});
OB('chest_open',{n:'열린 상자',act:'altar',solid:1,spr:()=>'chestruin:1'});
OB('cave',{n:'동굴 입구',act:'cave',solid:1,spr:()=>'cave'});
OB('stairs_up',{n:'올라가는 계단',act:'up',spr:()=>'stairs:0',flat:1});
OB('stairs_down',{n:'내려가는 계단',act:'down',spr:()=>'stairs:1',flat:1});
OB('fossil',{n:'화석 지층',tool:'shovel',alt:'pick',hits:3,drops:[['stone',1,2],['bone',0,1,.4]],sp:{cat:'fossil',ch:.8},resp:1000,spr:()=>'fossil',flat:1});
OB('crate',{n:'떠밀려온 보급품',act:'crate',solid:1,spr:()=>'crate'});
OB('meteor',{n:'유성 낙하지',tool:'pick',tier:1,hits:5,drops:[['meteor_ore',2,4]],sp:{src:'meteor',ch:.7},light:3,spr:()=>'meteor',flat:1});
OB('withered',{n:'시든 숲의 흔적',act:'withered',spr:()=>'withered',flat:1});
OB('ancienttree',{n:'되살아난 고대수',act:'ancienttree',solid:1,light:5,spr:()=>'ancienttree'});
OB('temple',{n:'중앙 신전',act:'temple',solid:1,light:4,spr:()=>'temple'});
OB('wreck',{n:'난파선 잔해',act:'wreck',solid:1,spr:()=>'wreck'});
OB('icecryst',{n:'얼음 결정',tool:'pick',tier:1,hits:2,drops:[['crystal',0,1,.3],['stone',0,1]],sp:{cat:'mineral',ch:.08},resp:600,solid:1,spr:()=>'icecryst'});
OB('arch',{n:'유적 아치',solid:0,spr:()=>'arch'});
OB('part',{n:'',solid:1,hidden:1});
// 맨손으로 줍는 돌멩이 (초반 돌 공급원) — 저장 호환을 위해 항상 목록 맨 끝에 추가
OB('pebble',{n:'돌멩이',tool:'hand',hits:1,drops:[['stone',1,2]],resp:260,flat:1,spr:v=>'pebble:'+(v%3)});
OB('rosebush',{n:'장미 덤불',tool:'sickle',hand:1,hits:2,drops:[['fiber',1,2],['herb',0,1,.45]],resp:240,spr:v=>'rosebush:'+(v%3)+':'+((Math.floor(RT.time*1.6)+v)%4)});
// 숨겨진 열쇠 · 희귀 발견 (저장 호환: 항상 맨 끝에 추가)
OB('digspot',{n:'꿈틀대는 흔적',tool:'shovel',hits:1,drops:[['dirt',1,1]],flat:1,spr:v=>'digspot:'+((Math.floor(RT.time*3)+v)%4)});
OB('crackwall',{n:'금이 간 암벽',tool:'pick',tier:2,hits:6,drops:[['stone',2,4]],solid:1,spr:()=>'crackwall'});
OB('chest_cave',{n:'잊힌 상자',act:'cavechest',solid:1,spr:()=>'chestruin:0'});
/* ===================== 작물 ===================== */
const CROPS={potato:{n:'감자',stages:[45,60,70],seasons:[0,2],yield:['potato',2,4],seed:['potato',0,1]},wheat:{n:'밀',stages:[40,50,60],seasons:[0,1,2],yield:['wheat',2,3],seed:['seed_wheat',1,2]},
 tomato:{n:'토마토',stages:[50,60,70],seasons:[1],yield:['tomato',2,4],seed:['seed_tomato',0,2]},corn:{n:'옥수수',stages:[60,70,80],seasons:[1,2],yield:['corn',1,3],seed:['seed_corn',0,2]},
 ancient:{n:'고대 곡물',stages:[90,120,150],seasons:[0,1,2,3],yield:['ancient_grain',1,2],seed:null},moonlily:{n:'달빛 연꽃',stages:[80,90,100],seasons:[0,1],yield:['moonlily_bloom',1,2],seed:null}};
/* ===================== 연구 ===================== */
const LVLT=[0,15,40,90,170,280,430,630,900,1250,1700];
const TECHS=[
 {id:'farm',n:'농경',cost:8,lvl:1,d:'농장을 만들고 씨앗을 심을 수 있다.'},
 {id:'house',n:'목조 건축',cost:12,lvl:1,d:'나무집, 침대, 탁자, 의자, 카펫, 바닥을 지을 수 있다.'},
 {id:'bio',n:'생물학',cost:15,lvl:2,d:'곤충채집망과 허수아비. 생물 도감에 행동 정보가 표시된다.'},
 {id:'iron',n:'제련술',cost:25,lvl:2,base:1,d:'대장간, 철 도구·무기, 강철, 전투 망치, 기어.'},
 {id:'glass',n:'유리 공예',cost:30,lvl:3,d:'유리, 빈 병, 랜턴, 램프.'},
 {id:'lab',n:'연구소 설립',cost:40,lvl:3,base:2,d:'연구실 건설. 고급 연구가 가능해진다.'},
 {id:'dye',n:'염색학',cost:35,lvl:3,d:'희귀 식물로 특수 염료와 장식 깃발을 만든다.'},
 {id:'greenhouse',n:'온실 재배',cost:60,lvl:4,needs:'lab',d:'온실: 계절과 날씨에 상관없이 작물이 자란다.'},
 {id:'power',n:'동력학',cost:100,lvl:4,needs:'lab',d:'발전기와 광물 가공기.'},
 {id:'auto',n:'자동화',cost:130,lvl:5,needs:'lab',d:'자동 수확기: 주변 농장을 자동으로 수확한다(전력 필요).'},
 {id:'crystal',n:'수정 가공',cost:150,lvl:5,needs:'lab',d:'연마 수정과 수정 도구·무기 (수정 곡괭이로 공허 광맥 채굴 가능).'},
 {id:'adv',n:'고대 공학',cost:250,lvl:6,needs:'lab',disc:'c_void_crystal',d:'고급 연구 시설. 공허 수정이 필요하다.'},
 {id:'origin',n:'기원 해독',cost:400,lvl:8,needs:'advlab',d:'고대 석판의 문자를 해독한다. 중앙 신전의 봉인을 풀 단서.'},
];
/* ===================== 제작법 ===================== */
// st: null(손) workbench campfire forge processor lab / req: {tech, disc}
const RECIPES=[];
function RC(id,out,n,ins,st,req,cat){RECIPES.push({id,out,n,ins,st:st||null,req:req||null,cat:cat||'도구'});}
RC('pick_stone','pick_stone',1,{wood:2,stone:3,fiber:2});RC('axe_stone','axe_stone',1,{wood:3,stone:3,fiber:2});RC('sickle','sickle',1,{wood:2,stone:2,fiber:2});
RC('shovel','shovel',1,{wood:3,stone:2});RC('torch','torch',1,{wood:2,fiber:1});RC('club','club',1,{wood:4},null,null,'무기');RC('rope','rope',1,{fiber:3},null,null,'재료');
RC('bandage','bandage',1,{fiber:3,herb:2},null,null,'음식');RC('salad','salad',1,{tomato:1,herb:1,corn:1},null,null,'음식');
RC('plank','plank',2,{wood:2},'workbench',null,'재료');RC('brick','brick',1,{stone:3},'workbench',null,'재료');RC('rod','rod',1,{wood:3,fiber:4},'workbench');
RC('net','net',1,{wood:2,fiber:6},'workbench',{tech:'bio'});RC('spear','spear',1,{wood:3,stone:2,rope:1},'workbench',null,'무기');RC('backpack','backpack',1,{hide:4,rope:3,fiber:6},'workbench');
RC('gear','gear',1,{iron:2},'workbench',{tech:'iron'},'재료');RC('bottle','bottle',2,{glass:1},'workbench',{tech:'glass'},'재료');RC('lantern','lantern',1,{iron:2,glass:1,coal:1},'workbench',{tech:'glass'});
RC('special_dye','special_dye',1,{'#dye':2,bottle:1},'workbench',{tech:'dye'},'재료');
RC('cooked_meat','cooked_meat',1,{meat:1},'campfire',null,'음식');RC('fish_cooked','fish_cooked',1,{'#fish':1},'campfire',null,'음식');RC('cooked_egg','cooked_egg',1,{egg:1},'campfire',null,'음식');
RC('water_clean','water_clean',1,{water_raw:1},'campfire',null,'음식');RC('baked_potato','baked_potato',1,{potato:1},'campfire',null,'음식');RC('mush_soup','mush_soup',1,{mushroom:2,water_clean:1},'campfire',null,'음식');
RC('stew','stew',1,{meat:2,potato:1,water_clean:1},'campfire',null,'음식');RC('herb_tea','herb_tea',1,{herb:2,water_clean:1},'campfire',null,'음식');RC('bread','bread',1,{wheat:3},'campfire',null,'음식');
RC('iron','iron',1,{iron_ore:2,coal:1},'forge',null,'재료');RC('gold','gold',1,{gold_ore:2,coal:1},'forge',null,'재료');RC('glass','glass',1,{sand:3,coal:1},'forge',{tech:'glass'},'재료');
RC('meteor_iron','iron',3,{meteor_ore:2,coal:1},'forge',null,'재료');RC('axe_iron','axe_iron',1,{iron:3,wood:2},'forge');RC('pick_iron','pick_iron',1,{iron:3,wood:2},'forge');RC('sickle_iron','sickle_iron',1,{iron:2,wood:1},'forge');
RC('sword','sword',1,{iron:4,wood:1},'forge',null,'무기');
RC('proc_iron','iron',2,{iron_ore:2},'processor',null,'재료');RC('proc_gold','gold',2,{gold_ore:2},'processor',null,'재료');RC('proc_gear','gear',2,{iron:3},'processor',null,'재료');
RC('pick_crystal','pick_crystal',1,{crystal:5,iron:3,gold:1},'processor',{tech:'crystal'});
/* ----- 추가 제작법 ----- */
// 재료
RC('sharp_stone','sharp_stone',1,{stone:2},null,null,'재료');RC('rope_hide','rope',2,{hide:1},'workbench',null,'재료');RC('leather','leather',1,{hide:2,fiber:1},'workbench',null,'재료');
RC('charcoal','coal',1,{wood:3},'campfire',null,'재료');RC('glue','glue',2,{bone:2,water_clean:1},'campfire',null,'재료');RC('steel','steel',1,{iron:2,coal:2},'forge',{tech:'iron'},'재료');
RC('proc_brick','brick',3,{stone:4},'processor',null,'재료');RC('proc_plank','plank',3,{wood:2},'processor',null,'재료');RC('proc_glass','glass',2,{sand:2,coal:1},'processor',{tech:'glass'},'재료');
RC('polished_crystal','polished_crystal',1,{crystal:2},'processor',{tech:'crystal'},'재료');
// 도구 (업그레이드: 하위 도구 + 재료)
RC('axe_iron_up','axe_iron',1,{axe_stone:1,iron:2},'forge');RC('pick_iron_up','pick_iron',1,{pick_stone:1,iron:2},'forge');RC('sickle_iron_up','sickle_iron',1,{sickle:1,iron:1},'forge');
RC('shovel_iron','shovel_iron',1,{shovel:1,iron:2},'forge');RC('rod_iron','rod_iron',1,{rod:1,iron:2,rope:1},'forge');RC('net_iron','net_iron',1,{net:1,iron:2,rope:2},'forge',{tech:'bio'});
RC('axe_crystal','axe_crystal',1,{axe_iron:1,polished_crystal:2,steel:1,gold:1},'processor',{tech:'crystal'});RC('sickle_crystal','sickle_crystal',1,{sickle_iron:1,polished_crystal:2,gold:1},'processor',{tech:'crystal'});
RC('shovel_crystal','shovel_crystal',1,{shovel_iron:1,polished_crystal:2,gold:1},'processor',{tech:'crystal'});RC('rod_crystal','rod_crystal',1,{rod_iron:1,polished_crystal:1,gold:1,rope:1},'processor',{tech:'crystal'});
RC('lantern_crystal','lantern_crystal',1,{lantern:1,polished_crystal:2,gold:1},'processor',{tech:'crystal'});
// 무기
RC('bone_dagger','bone_dagger',1,{bone:2,sharp_stone:1,fiber:2},null,null,'무기');RC('bone_spear','bone_spear',1,{wood:3,bone:2,sharp_stone:1,glue:1},'workbench',null,'무기');
RC('machete','machete',1,{iron:3,leather:1},'forge',null,'무기');RC('spear_iron','spear_iron',1,{spear:1,iron:3,rope:1},'forge',null,'무기');
RC('warhammer','warhammer',1,{steel:3,plank:2,leather:1},'forge',{tech:'iron'},'무기');RC('crystal_spear','crystal_spear',1,{spear_iron:1,polished_crystal:3,gold:1},'processor',{tech:'crystal'},'무기');
RC('crystal_sword','crystal_sword',1,{sword:1,polished_crystal:3,steel:1,gold:2},'processor',{tech:'crystal'},'무기');RC('void_blade','void_blade',1,{crystal_sword:1,c_void_crystal:1,steel:2,gold:3},'advlab',{tech:'adv'},'무기');
// 음식
RC('fish_soup','fish_soup',1,{'#fish':1,water_clean:1,herb:1},'campfire',null,'음식');RC('kebab','kebab',1,{meat:1,mushroom:1,wood:1},'campfire',null,'음식');
RC('corn_roast','corn_roast',1,{corn:1},'campfire',null,'음식');RC('omelette','omelette',1,{egg:2,mushroom:1},'campfire',null,'음식');
RC('shell_soup','shell_soup',1,{shell:3,water_clean:1},'campfire',null,'음식');RC('veggie_stew','veggie_stew',1,{potato:1,tomato:1,corn:1,water_clean:1},'campfire',null,'음식');
RC('berry_jam','berry_jam',1,{berry:5,bottle:1},'campfire',null,'음식');RC('coconut_water','coconut_water',1,{coconut:1},null,null,'음식');
RC('trail_mix','trail_mix',2,{berry:3,wheat:2},'workbench',null,'음식');RC('salve','salve',1,{herb:3,glue:1},'workbench',null,'음식');
RC('ancient_bread','ancient_bread',1,{ancient_grain:2,water_clean:1},'campfire',null,'음식');
/* ===================== 건축물 ===================== */
const BLD={};
function BD(id,n,cat,w,h,cost,o={}){BLD[id]=Object.assign({id,n,cat,w,h,cost,solid:1},o);}
BD('campfire','모닥불','기본',1,1,{wood:5,stone:3},{station:'campfire',light:6,warm:20,anim:1,d:'요리, 물 끓이기, 온기와 빛. 근처에서 휴식하면 체온이 오른다.'});
BD('workbench','작업대','기본',2,1,{wood:10,stone:4,fiber:4},{station:'workbench',d:'기본 재료와 도구 제작.'});
BD('storage','창고','기본',1,1,{plank:8,rope:2},{store:24,d:'아이템 24칸 보관.'});
BD('fence','울타리','기본',1,1,{wood:2},{auto:1,d:'연결되는 울타리.'});
BD('farm','농장','기본',1,1,{wood:2,dirt:4},{req:{tech:'farm'},solid:0,floor:1,farm:1,d:'씨앗을 심어 작물을 기른다. 작물마다 자라는 계절이 다르다.'});
BD('house','나무집','기본',6,5,{plank:40,wood:20,rope:6,stone:10},{req:{tech:'house'},house:1,d:'비바람을 막아준다. 내부에 가구를 배치할 수 있고 실내는 항상 따뜻하다.'});
BD('forge','대장간','시설',2,2,{stone:20,coal:4},{req:{tech:'iron'},station:'forge',light:3,d:'광석 제련, 철 도구 제작.'});
BD('lab','연구실','시설',2,2,{plank:12,glass:4,iron:4,herb:4},{req:{tech:'lab'},station:'lab',d:'수집품 분석 효율 +50%. 고급 연구의 조건.'});
BD('greenhouse','온실','시설',3,3,{glass:12,plank:15,iron:3},{req:{tech:'greenhouse'},farm:9,d:'9칸의 보호된 밭. 계절에 상관없이 작물이 자란다.'});
BD('generator','발전기','고급',2,2,{iron:10,gear:6,brick:6},{req:{tech:'power'},fuel:1,anim:1,d:'석탄/나무를 넣으면 반경 10칸에 전력을 공급한다.'});
BD('processor','광물 가공기','고급',2,2,{brick:15,iron:8,gear:3},{req:{tech:'power'},station:'processor',power:1,anim:1,d:'전력으로 광석을 효율적으로 가공한다.'});
BD('harvester','자동 수확기','고급',2,2,{gear:4,iron:6,plank:6,rope:4},{req:{tech:'auto'},power:1,store:16,anim:1,d:'반경 5칸의 다 자란 작물을 자동 수확해 보관한다(전력 필요).'});
BD('advlab','고급 연구 시설','고급',3,2,{c_void_crystal:2,gear:8,iron:15,glass:10,crystal:5},{req:{tech:'adv'},station:'advlab',power:1,light:4,anim:1,d:'고대 공학의 정수. 분석 효율 +100%, 기원 해독 연구.'});
BD('bed','침대','가구',1,2,{plank:6,fiber:10,hide:2},{req:{tech:'house'},bed:1,d:'잠을 자서 피로를 회복하고 시간을 보낸다. 부활 지점이 된다.'});
BD('table','탁자','가구',1,1,{plank:6},{req:{tech:'house'}});BD('chair','의자','가구',1,1,{plank:3},{req:{tech:'house'},solid:0});
BD('rug','카펫','가구',2,2,{fiber:8},{req:{tech:'house'},solid:0,floor:1});BD('lamp','램프','가구',1,1,{iron:1,glass:1,coal:1},{req:{tech:'glass'},light:7});
BD('bookshelf','책장','가구',1,1,{plank:8},{req:{tech:'house'},d:'근처의 연구 분석 효율 +10%.'});BD('plantpot','화분','장식',1,1,{dirt:2,herb:1});
BD('banner','장식 깃발','장식',1,1,{plank:2,special_dye:1},{req:{tech:'dye'}});BD('torchstand','횃불대','장식',1,1,{wood:3,coal:1},{light:6,anim:1});
BD('scarecrow','허수아비','장식',1,1,{wood:4,fiber:4},{req:{tech:'bio'},d:'주변 농작물을 동물로부터 지킨다.'});
BD('floor','나무 바닥','장식',1,1,{plank:1},{solid:0,floor:1,tile:1});BD('path','돌길','장식',1,1,{stone:2},{solid:0,floor:1,tile:1});
/* ===================== 생물 (동물 40 + 희귀 생물 40) ===================== */
// 이름|원형|크기|색1|색2|색3|특징|희귀도|지역|조건|행동|먹이|속도|체력|공격|설명
const CRE_SRC=`토끼|quad|16|#f4f0ec|#ffffff|#f0a0b0|longears|0|g|d|shy|plant|1.3|6|0|풀밭을 뛰어다니는 겁 많은 토끼. 발소리에 민감하다.
여우|quad|16|#e87a2a|#fff0e0|#3a2a20|bushy|0|gj|a|shy|meat|1.2|10|0|꼬리가 탐스러운 붉은 여우. 작은 동물을 사냥한다.
사슴|quad|24|#b8804a|#f0dcc0|#e8d8b0|antlers,spots|1|gj|d|shy|plant|1.4|18|0|우아한 뿔을 가진 사슴. 새벽 풀밭에서 풀을 뜯는다.
멧돼지|quad|24|#6a4a32|#8a6a4a|#fff8e0|tusks|0|gj|a|territorial|plant|1.1|22|6|건드리면 사납게 돌진하는 멧돼지.
늑대|quad|24|#9aa0aa|#e0e4ea|#4a4e56|bushy|1|gs|n|predator|meat|1.3|24|7|밤이 되면 무리를 지어 사냥에 나선다.
들닭|bird|16|#f4f0e8|#e8d8c0|#e03a3a|crest,wattle|0|g|d|calm|insect|.9|5|0|섬 곳곳에서 벌레를 쪼아 먹는 들닭.
들소|quad|32|#5a3e2a|#7a5a40|#e8e0d0|horns|1|g|d|territorial|plant|.8|40|9|거대한 체구의 들소. 평소엔 온순하지만 화나면 무섭다.
산양|quad|24|#f0ece0|#fff8f0|#6a5a4a|wool,horns|0|gs|d|calm|plant|.9|16|0|복슬복슬한 털의 산양. 바위 지대를 좋아한다.
거북|turtle|16|#4a8a4a|#2a5a2a|#8ab86a||0|cw|a|calm|plant|.4|20|0|느릿느릿 해변을 걷는 거북.
갈매기|bird|16|#ffffff|#c8d0dc|#f0a030|flyer|0|c|d|shy|meat|1.5|5|0|파도 위를 맴도는 갈매기.
게|crawl|16|#e0482a|#ff8a5a|#b83a20|claws|0|c|a|territorial|meat|.8|8|3|집게를 치켜드는 해변의 게.
도마뱀|quad|16|#c8a050|#e8c880|#6a8a3a|longtail,stripes|0|d|d|shy|insect|1.4|6|0|뜨거운 모래 위를 재빠르게 달린다.
전갈|crawl|16|#3a2a22|#6a4a32|#2a1a14|claws,stinger|1|d|n|hostile|insect|1|12|6|밤의 사막을 배회하는 독전갈.
독사|snake|16|#6a8a3a|#c8c060|#3a5a2a|bands|1|jw|a|hostile|meat|.9|12|7|풀숲에 숨어 있다가 공격하는 독사.
개구리|quad|16|#4ab04a|#c8e880|#2a6a2a|spots|0|w|a|shy|insect|1.2|4|0|늪지의 노래꾼. 비가 오면 더 많아진다.
원숭이|quad|16|#8a5a34|#e8c8a0|#6a4424|longtail|1|j|d|curious|fruit|1.3|10|0|호기심 많은 원숭이. 열매를 들고 있으면 다가온다.
앵무새|bird|16|#e83a3a|#3a8ae8|#ffd84a|crest,flyer|1|j|d|curious|fruit|1.3|5|0|화려한 깃털의 앵무새. 사람을 졸졸 따라다닌다.
재규어|quad|24|#e8b040|#fff0c8|#3a2a14|spots,longtail|2|j|n|predator|meat|1.6|30|9|밀림의 밤을 지배하는 맹수.
북극여우|quad|16|#ffffff|#e8f0f8|#a8b8c8|bushy|1|s|a|shy|meat|1.3|9|0|눈과 같은 흰 털로 몸을 숨긴다.
눈토끼|quad|16|#ffffff|#eef4fa|#c8d8e8|longears|0|s|a|shy|plant|1.3|6|0|설산의 하얀 토끼.
펭귄|bird|16|#1a1a2a|#ffffff|#ffa030||1|s|d|curious|meat|.6|8|0|뒤뚱뒤뚱 다가오는 호기심 많은 펭귄.
백곰|quad|32|#f4f4f0|#ffffff|#3a3a40||2|s|a|territorial|meat|1|60|14|설산의 거대한 포식자. 영역에 들어오면 공격한다.
순록|quad|24|#8a6a4a|#e8e0d0|#d8c8a8|antlers|1|s|d|shy|plant|1.3|22|0|눈 속 이끼를 찾아다니는 순록.
악어|quad|24|#4a6a3a|#a8b870|#3a5a2a|longtail,spikes|2|w|a|hostile|meat|.7|40|12|늪의 물가에 숨어 기다리는 악어.
왜가리|bird|24|#c8d0dc|#ffffff|#e8a040|longneck,crest|1|w|d|shy|meat|1|8|0|외다리로 서서 물고기를 노린다.
슬라임|blob|16|#5ad8e8|#c0f8ff|#2a8aa0||0|gjw|a|territorial|none|.6|10|3|말랑한 몸의 작은 마물. 건드리면 튕겨 온다.
늪 슬라임|blob|16|#7a9a3a|#c8e080|#4a6a2a|drip|0|w|n|hostile|none|.6|12|4|늪의 진흙을 머금은 슬라임.
거미|crawl|16|#3a3040|#8a4a6a|#2a2030|fangs,manyeyes|0|vj|n|hostile|insect|1.1|10|5|어둠 속에서 거미줄을 치는 거미.
박쥐|bird|16|#4a3a52|#6a5a72|#e83a3a|flyer|0|v|a|hostile|insect|1.6|6|3|동굴 천장에서 떼지어 날아오른다.
동굴 도마뱀|quad|16|#6a7a8a|#a8b8c8|#3ae8d0|longtail,glowmark|1|v|a|shy|insect|1.2|10|0|등의 무늬가 희미하게 빛난다.
돌 골렘|golem|24|#7e818a|#6a6d76|#ffd070|moss|1|vr|a|guard|mineral|.6|60|12|바위에 깃든 정령. 광물을 먹는다.
유적 수호자|golem|32|#8b877b|#6a665c|#3ae8d0|crystal,moss|2|r|a|guard|none|.7|90|16|유적을 지키도록 만들어진 고대의 병기.
낙타|quad|24|#d8b070|#f0d8a0|#8a6a3a||1|d|d|calm|plant|.8|28|0|사막을 묵묵히 걷는 낙타.
사막여우|quad|16|#f0d098|#fff4dc|#e8a060|longears|1|d|n|shy|insect|1.4|6|0|커다란 귀로 모래 밑 벌레 소리를 듣는다.
소라게|crawl|16|#e8a0b0|#f8d8c0|#c86a7a|claws,shell|0|c|n|shy|plant|.6|6|0|밤의 해변을 기어다니는 소라게.
홍학|bird|24|#ff8aa8|#ffb8c8|#2a1a1a|longneck|1|cw|d|shy|insect|1|8|0|분홍빛 깃털의 홍학.
너구리|quad|16|#8a8a92|#e0e0e4|#2a2a30|stripes,bushy|0|gw|n|curious|fruit|1.1|8|0|밤마다 먹을 것을 찾아 기웃거린다.
고슴도치|quad|16|#8a6a4a|#e8d8c0|#5a4a3a|spikes|0|g|n|shy|insect|.7|6|0|위협을 느끼면 가시를 세운다.
코브라|snake|16|#c8a040|#e8d070|#8a6a20|hood|2|d|d|hostile|meat|.9|16|9|목을 부풀려 경고하는 사막의 독사.
공작|bird|24|#2a8ae8|#3ab8a8|#ffd84a|crest|2|j|d|calm|insect|.9|10|0|화려한 꽁지깃을 뽐내는 새.`;
const RARE_SRC=`별빛 사슴|quad|24|#c8d8ff|#ffffff|#ffe070|antlers,aura|4|g|n,clear|shy|plant|1.6|30|0|맑은 밤에만 초원에 내려오는 사슴. 뿔에 별빛이 맺혀 있다.
은빛 여우|quad|16|#d8e0ea|#ffffff|#a8c8ff|bushy,aura|3|gs|n|curious|meat|1.5|14|0|달빛을 받으면 털이 은색으로 빛난다.
황금 토끼|quad|16|#ffd84a|#fff4b0|#ffb0c0|longears,aura|3|g|d,spring|shy|plant|1.6|8|0|봄날 낮에만 모습을 보이는 행운의 토끼.
숲의 정령|blob|16|#7aff8a|#e0ffe0|#ffffff|crown|3|j|fog|curious|none|.7|20|0|안개 낀 밀림에서 사람을 따라다니는 작은 정령.
왕 슬라임|blob|24|#5ad8e8|#c0f8ff|#ffd84a|crown|4|g|rain|territorial|none|.6|80|8|비 오는 날 슬라임들이 모여 탄생한 왕.
용암 도롱뇽|quad|16|#e85a2a|#ffb040|#ffe070|longtail,glowmark|3|v|depth3|shy|mineral|1.2|20|0|동굴 가장 깊은 곳의 열기 속에서 산다.
수정 골렘|golem|24|#7ae0ff|#3aa8e8|#ffffff|crystal|4|v|depth2|guard|mineral|.6|100|14|수정 광맥이 의지를 가진 존재.
서리 늑대|quad|24|#d8ecf8|#ffffff|#7ac8ff|bushy,aura|4|s|snow|predator|meat|1.6|50|12|눈보라 속에서만 나타나는 설산의 늑대.
설인|golem|32|#f0f4f8|#c8d8e8|#7ac8ff||4|s|blizzard|territorial|meat|.9|120|18|폭설이 내릴 때 산 정상에서 내려온다는 전설의 존재.
보라 비룡|quad|32|#8a4ad8|#c8a0ff|#ffd84a|wings,horns,spikes,longtail|5|r|n,thunder|territorial|meat|1.1|200|22|뇌우가 치는 밤, 유적 위를 맴도는 비룡.
해룡 새끼|snake|24|#2a8ab8|#7ae0e8|#ffffff|hood,bands|4|c|storm|hostile|meat|1|70|14|폭우가 몰아칠 때 해안으로 올라오는 바다뱀.
안개 유령|blob|16|#e0e8f8|#ffffff|#a8b8ff|aura|3|w|fog,n|curious|none|.5|15|0|안개 낀 늪의 밤을 떠도는 희미한 존재.
황금 거북|turtle|16|#ffd84a|#c8a020|#fff4b0|spikes|3|c|d,summer|calm|plant|.4|40|0|여름 한낮의 해변에서 일광욕을 즐긴다.
고대 거북|turtle|32|#6a8a6a|#4a6a4a|#3ae8d0|spikes|5|r|research5|calm|plant|.3|200|0|등껍질에 고대 문자가 새겨진 거북. 섬보다 오래 살았다고 한다.
불꽃 여우|quad|16|#ff6a1a|#ffd070|#ffe070|bushy,aura|4|d|n,summer|shy|meat|1.7|18|0|여름밤 사막에 불꽃 꼬리를 흔들며 나타난다.
모래 웜|snake|24|#d8b070|#a8804a|#ff8a4a|bands|3|d|d|hostile|meat|.9|50|12|모래 속을 헤엄치듯 움직이는 거대 벌레.
달빛 부엉이|bird|16|#c8c0ff|#ffffff|#ffe070|crest,flyer,aura|3|j|n|curious|meat|1.3|10|0|달빛을 머금은 깃털의 부엉이.
불사조|bird|24|#ff5a2a|#ffd040|#ffffff|crest,flyer,aura|6|dg|meteor|shy|none|1.8|120|0|유성우가 내리는 밤, 불꽃 속에서 다시 태어나는 새.
무지개 앵무|bird|16|#e83a8a|#3ae8a8|#ffd84a|crest,flyer|3|j|rain|curious|fruit|1.3|6|0|비가 그친 뒤 무지개 빛 깃털을 말린다.
그림자 표범|quad|24|#2a2236|#4a3a5a|#c060ff|spots,longtail,aura|4|j|n,fog|predator|meat|1.8|60|14|안개 낀 밤 밀림의 그림자 그 자체.
왕두꺼비|quad|24|#4a8a3a|#a8c870|#2a5a2a|spots|3|w|rain|territorial|insect|.6|60|10|비가 오면 늪의 왕좌에 오르는 두꺼비.
얼음 정령|blob|16|#c0f0ff|#ffffff|#7ac8ff|crown|3|s|snow|curious|none|.6|20|0|눈이 내리면 태어나는 작은 얼음 정령.
수정 거미|crawl|16|#7ae0ff|#c0f8ff|#3aa8e8|fangs,manyeyes|3|v|depth2|hostile|insect|1.2|30|8|수정으로 된 거미줄을 친다.
심연 박쥐|bird|16|#3a1a4a|#6a3a8a|#c060ff|flyer,aura|4|v|depth3|hostile|insect|1.8|25|8|동굴 최심층의 공허를 날아다닌다.
유적 고양이|quad|16|#e8d8b0|#fff8e0|#3ae8d0|longtail,glowmark|3|r|n|curious|meat|1.3|12|0|유적의 밤을 지키는 신비한 고양이.
황금 스카라브|crawl|16|#ffd84a|#c89a20|#3ae8d0|shell,mark|3|d|d|shy|none|.9|10|0|태양을 굴린다는 전설의 풍뎅이.
바위게|crawl|24|#7e818a|#a8abb4|#5e616a|claws,shell|2|c|n|territorial|meat|.6|50|10|바위로 위장한 거대한 게.
산호 거북|turtle|24|#ff8a8a|#ffb0b0|#3ae8d0|spikes|3|c|summer|calm|plant|.4|50|0|등에 산호가 자라는 거북.
백사|snake|16|#ffffff|#f0e8f0|#e83a6a||4|j|spring,rain|shy|meat|1|20|0|봄비 내리는 밀림에 나타나는 하얀 뱀. 길조로 여겨진다.
뿔토끼|quad|16|#c8a070|#f0dcc0|#e8d8b0|longears,antlers|3|g|dawn|shy|plant|1.7|10|0|새벽녘에만 볼 수 있는 뿔 달린 토끼.
오로라 순록|quad|24|#e0f0ff|#ffffff|#7affd0|antlers,aura|5|s|aurora|shy|plant|1.5|60|0|오로라가 뜬 밤 설산을 달리는 순록.
고대 용|quad|32|#2ab8a8|#7affd0|#ffd84a|wings,horns,spikes,longtail,aura|6|r|research8|calm|none|1|400|0|섬의 기원을 지켜본 마지막 용.
늪 히드라|snake|24|#3a6a4a|#6a9a5a|#e8e070|hood,bands|4|w|n,storm|hostile|meat|.9|90|16|폭풍우 치는 밤 늪에서 솟아오르는 괴물.
모래 정령|blob|16|#e8c880|#fff0c0|#ff8a4a|crown|3|d|cloudy|curious|none|.6|18|0|흐린 날 사막의 모래가 뭉쳐 태어난다.
숲의 수호자|golem|32|#5a7a4a|#3a5a2a|#7aff8a|moss|4|j|fog|guard|none|.6|150|18|안개 속 밀림 깊은 곳을 지키는 이끼 거인.
갈기 사자|quad|24|#e8b860|#fff0c8|#a85a2a|mane,longtail|3|g|d,summer|territorial|meat|1.3|60|14|여름 초원의 왕.
유니콘|quad|24|#ffffff|#f0e8ff|#ffd0f0|horns,mane,aura|5|g|n,spring,clear|shy|plant|1.8|80|0|맑은 봄밤에만 나타난다는 전설의 말.
거대 사마귀|crawl|24|#6ac04a|#a8e080|#3a7a2a|claws|3|j|a|hostile|insect|1.3|40|10|사람만 한 크기의 사마귀.
공허 슬라임|blob|24|#4a1a6a|#8a4ad8|#c060ff|horns,drip|5|v|depth3,research5|hostile|none|.6|120|16|공허 수정을 삼킨 슬라임.
태초의 새|bird|32|#3ae8d0|#ffffff|#ffd84a|crest,flyer,aura|6|r|origin|curious|none|1.4|200|0|섬이 태어나던 날 함께 깨어난 새.`;
/* ===================== 수집품 500종 ===================== */
const COLLS=[],COLL_BY_ID={};
function addColl(c){c.id=c.id||('c'+COLLS.length);c.idx=COLLS.length;COLLS.push(c);COLL_BY_ID[c.id]=c;return c;}
const parseCre=(src,cat)=>src.trim().split('\n').forEach(line=>{const a=line.split('|');
 addColl({cat,n:a[0],rar:+a[7],regs:RK(a[8]),cond:a[9]=='a'?[]:a[9].split(','),seed:strSeed(a[0]),
  cre:{arch:a[1],W:+a[2],c1:a[3],c2:a[4],c3:a[5],feat:a[6],beh:a[10],diet:a[11],spd:+a[12],hp:+a[13],dmg:+a[14]},desc:a[15]});});
parseCre(CRE_SRC,'animal');parseCre(RARE_SRC,'rare');
// 손으로 설계한 대표 수집품: 고유 기능 포함
const SIG=[
 ['c_deep_flower','plant','심해의 꽃',4,'c','n,deep','fish','dye','깊은 바다 밑에서 빛나는 꽃. 낚싯대로 깊은 바다를 노려야 건질 수 있다. 특수 염료의 재료.',7,200],
 ['c_moonlily','plant','달빛 연꽃',3,'w','n','spawn','seed:moonlily','밤에만 꽃잎을 여는 연꽃. 심으면 달빛 연꽃을 재배할 수 있다.',7,250],
 ['c_fog_orchid','plant','안개 난초',3,'j','fog','spawn','heal:40','안개 속에서만 피는 난초. 먹으면 체력이 크게 회복된다.',2,300],
 ['c_rainbow_flower','plant','무지개 꽃',4,'g','rain,spring','spawn','dye','봄비가 내릴 때 일곱 빛깔로 피어난다. 특수 염료의 재료.',0,0],
 ['c_frost_flower','plant','서리꽃',2,'s','snow','spawn','warm:25','눈 속에서 피는 꽃. 먹으면 몸속에서 열이 난다.',6,190],
 ['c_desert_rose','plant','사막 장미',2,'d','d','spawn','hydrate:40','꽃잎에 물을 저장하는 사막의 장미.',6,350],
 ['c_fire_pepper','plant','화염 고추',1,'j','summer','spawn','warm:20','한 입이면 온몸이 화끈해지는 고추.',5,10],
 ['c_glow_cap','plant','반딧불 버섯',2,'v','','spawn','light','동굴 속에서 은은하게 빛나는 버섯. 들고 있으면 주변이 밝아진다.',3,170],
 ['c_eternal_lily','plant','영원의 백합',5,'r','research6','spawn','heal:100','시들지 않는 백합. 유적의 깊은 곳에서 연구자에게만 모습을 보인다.',2,60],
 ['c_void_crystal','mineral','공허 수정',5,'v','depth3','mine','material','동굴 최심층 공허 광맥에서 나오는 수정. 고급 시설의 핵심 재료.',0,280],
 ['c_meteor_iron','mineral','유성 철',3,'gdsjw','meteor','meteor','material','유성우와 함께 떨어진 별의 금속.',2,20],
 ['c_star_shard','mineral','별의 조각',6,'gdsjwc','meteor,n','meteor','light','유성우의 밤에만 극히 드물게 발견되는 별의 파편. 은은한 빛을 낸다.',1,50],
 ['c_sunstone','mineral','태양석',4,'d','d,summer','spawn','warm:30','여름 사막의 햇빛을 머금은 돌.',4,40],
 ['c_moonstone','mineral','월장석',4,'s','n,clear','spawn','energy:40','맑은 밤 설산에서만 빛을 내는 돌. 쥐고 있으면 피로가 풀린다.',4,220],
 ['c_fire_ruby','mineral','화염 루비',3,'v','depth2','mine','material','동굴 중층의 열기로 단련된 루비.',3,0],
 ['c_sea_pearl','mineral','바다 진주',2,'c','','shell','research','조개 속에서 드물게 나오는 진주.',4,190],
 ['c_rainbow_butterfly','insect','무지개 나비',4,'gj','rain','bug','research','비가 내릴 때에만 날아다니는 나비. 날개 빛이 매 순간 바뀐다.',0,300],
 ['c_golden_beetle','insect','황금 풍뎅이',3,'d','d','bug','research','햇빛에 반짝이는 황금빛 풍뎅이.',1,45],
 ['c_moon_moth','insect','달빛 나방',3,'j','n','bug','research','달빛을 따라 날아다니는 커다란 나방.',4,230],
 ['c_firefly','insect','반딧불이',1,'wg','n,summer','bug','light','여름밤 늪을 수놓는 반딧불이.',6,60],
 ['c_crystal_dragonfly','insect','수정 잠자리',4,'w','fog','bug','research','안개 낀 늪에서만 보이는 투명한 날개의 잠자리.',2,190],
 ['c_angler','fish','심해 아귀',4,'c','deep,n','fish','food:30','깊은 바다의 어둠 속에서 등불을 흔든다.',5,200],
 ['c_rainbow_trout','fish','무지개 송어',3,'gj','pond,rain','fish','food:25','비 오는 날 연못에서 잡히는 송어.',0,320],
 ['c_golden_carp','fish','황금 잉어',4,'gj','pond,d,spring','fish','research','봄날 연못에서 행운을 가져다준다는 잉어.',0,45],
 ['c_ice_cod','fish','얼음 대구',2,'s','pond','fish','food:20','얼음장 같은 물에서 사는 대구.',0,200],
 ['c_coelacanth','fish','고대 실러캔스',6,'c','deep,storm','fish','research','폭풍우 치는 날 깊은 바다에서 올라오는 살아있는 화석.',2,230],
 ['c_ghost_jelly','fish','유령 해파리',3,'c','sea,n,fog','fish','research','안개 낀 밤바다를 떠도는 투명한 해파리.',3,260],
 ['c_crown_puffer','fish','왕관 복어',3,'c','sea,summer','fish','food:20','여름 바다의 복어. 가시가 왕관 같다.',3,40],
 ['c_primeval_fossil','fossil','태고의 화석',5,'dr','research4','dig','research','섬이 생기기 전의 생명을 담은 화석. 분석하면 막대한 연구 성과를 얻는다.',0,0],
 ['c_dragon_skull','fossil','용의 두개골',6,'r','research7','dig','research','거대한 용의 두개골 화석.',3,0],
 ['c_amber_bug','fossil','호박 속 곤충',3,'j','','dig','research','수만 년 전 곤충이 갇힌 호박.',5,0],
 ['c_ancient_seed','special','고대의 씨앗',4,'jgr','','bigtree','seed:ancient','거대한 고목과 유적 상자에서 발견되는 씨앗. 고대 곡물을 재배하거나 시든 숲을 되살린다.',4,170],
 ['c_phoenix_feather','special','불사조의 깃털',6,'dg','','creature','heal:100','불사조가 남기고 간 깃털. 쥐면 온기가 느껴진다.',2,15],
 ['c_aurora_essence','special','오로라 정수',5,'s','aurora','aurora','energy:60','오로라가 뜬 밤에만 얻을 수 있는 빛의 정수.',0,150],
 ['c_guardian_core','special','수호자의 핵',4,'r','','creature','material','유적 수호자의 심장부에 박힌 핵.',5,175],
 ['c_spider_silk','special','거미 비단',1,'vj','','creature','material','거미가 남긴 질긴 실.',4,280],
 ['c_slime_gel','special','슬라임 젤',0,'gjw','','creature','heal:10','말랑말랑한 슬라임의 젤.',4,190],
 ['c_tablet_1','artifact','고대 석판 조각 I',3,'r','','ruin','research','섬의 기원이 새겨진 석판의 첫 조각. "바다 위로 별이 떨어졌다..."',0,170],
 ['c_tablet_2','artifact','고대 석판 조각 II',3,'r','','ruin','research','두 번째 조각. "별의 심장은 땅이 되었고..."',0,175],
 ['c_tablet_3','artifact','고대 석판 조각 III',4,'r','','ruin','research','세 번째 조각. "수호자들은 심장을 신전에 봉인했다..."',0,180],
 ['c_guardian_eye','artifact','수호자의 눈',4,'r','','ruin','research','유적 수호자의 눈을 본뜬 보주.',6,170],
 ['c_star_disc','artifact','별자리 원반',5,'r','research5','ruin','research','별의 위치가 새겨진 청동 원반.',8,50],
 ['c_origin_book','artifact','기원의 서',6,'r','research8','ruin','research','섬의 모든 비밀이 기록된 책.',0,160],
];
const SRCDEF={plant:'spawn',mineral:'spawn',insect:'bug',fish:'fish',fossil:'dig',artifact:'ruin',special:'creature'};
for(const s of SIG){addColl({id:s[0],cat:s[1],n:s[2],rar:s[3],regs:RK(s[4]),cond:s[5]?s[5].split(','):[],src:s[6],use:s[7],desc:s[8],form:s[9],hue:s[10],seed:strSeed(s[0]),sig:1});}
// 절차 생성 수집품
const NOUN={plant:[['데이지',0],['방울꽃',1],['튤립',2],['버섯',3],['고사리',4],['덩굴',5],['다육초',6],['연꽃',7],['제비꽃',0],['초롱꽃',1],['백합',2],['송이',3],['이끼',4],['나팔꽃',5],['로제트',6],['수련',7],['국화',0],['종꽃',1],['엉겅퀴',2],['갓버섯',3]],
 mineral:[['수정',0],['정동석',1],['원석',2],['보석',3],['구슬',4],['결정주',5],['덩이',6],['석영',0],['마노',4],['광맥석',2],['금강석',3],['방해석',5],['흑요석',6],['자수정',0],['옥',4]],
 insect:[['나비',0],['풍뎅이',1],['잠자리',2],['벌',3],['나방',4],['무당벌레',5],['반딧불',6],['사슴벌레',1],['호박벌',3],['실잠자리',2],['부전나비',0],['박각시',4],['점벌레',5],['개똥벌레',6]],
 fish:[['송어',0],['장어',1],['가자미',2],['복어',3],['나비고기',4],['아귀',5],['잉어',0],['곰치',1],['넙치',2],['가시복',3],['엔젤피시',4],['초롱아귀',5],['연어',0],['메기',0],['도미',0]],
 fossil:[['암모나이트',0],['삼엽충',1],['물고기 화석',2],['두개골',3],['잎 화석',4],['호박',5],['발톱 화석',6],['고둥 화석',0],['갑각 화석',1],['이빨 화석',6]],
 artifact:[['석판',0],['우상',1],['항아리',2],['주화',3],['왕관',4],['가면',5],['보주',6],['단검',7],['원반',8],['토기',2],['신상',1],['문장',3],['나침반',8]],
 special:[['정수',0],['파편',1],['깃털',2],['비늘',3],['수액',4],['핵',5],['결정',1],['방울',4],['구체',5],['날개깃',2]]};
const ADJ=[['들','작은','풀빛','모래빛','흙빛','이슬','갈색','회색','줄무늬','점박이','바람','둥근','수수한','새벽'],['푸른','붉은','노란','은은한','향기로운','단단한','반짝이는','물결','해변','숲','초록','하얀'],
 ['청옥','호박색','자줏빛','산호','안개','서리','노을','비취','은빛','구릿빛'],['월광','태양','폭풍','오로라','심홍','황혼','유리','비단','별무늬'],['별빛','황금','무지개','불꽃','심연','천둥','설화','영롱한'],['신성한','용의','천공의','공허의','영원의','정령의'],['태고의','고대의','기원의','시원의']];
const QUOTA={plant:90,mineral:80,insect:60,fish:60,fossil:50,artifact:50,special:30};
const CATREG={plant:'gjdswcvr',mineral:'gjdswcvr',insect:'gjdswc',fish:'cgjsw',fossil:'dsvcr',artifact:'rvc',special:'gjdswcvr'};
const RDIST=[.34,.25,.17,.12,.07,.035,.015];
const USES={plant:['heal:15','food:12','energy:15','warm:15','cool:15','hydrate:20','dye','research'],mineral:['research','material','dye','research'],insect:['research','research','light'],
 fish:['food:20','food:15','research'],fossil:['research'],artifact:['research'],special:['material','heal:30','energy:30','research']};
const SPSRC=['creature','crate','meteor','bigtree','aurora','ruin'];
function validWeather(reg){const r='gjdswcvr'[reg];return{g:['rain','fog','storm','thunder','cloudy','clear'],j:['rain','fog','storm','thunder','cloudy'],d:['cloudy','clear'],s:['snow','blizzard','fog','clear'],w:['rain','fog','storm','cloudy'],c:['rain','storm','fog','clear','cloudy'],v:[],r:['fog','rain','thunder','clear']}[r];}
(function genColls(){
 for(const cat in QUOTA){const have=COLLS.filter(c=>c.cat==cat).length,need=QUOTA[cat]-have,used=new Set(COLLS.map(c=>c.n));let k=0;
  for(let i=0;i<need;i++){const r=mulberry(strSeed(cat)+i*7919);
   let rar=0,acc=0,u=(i+.5)/need;for(let q=0;q<7;q++){acc+=RDIST[q];if(u<=acc){rar=q;break;}rar=q;}rar=6-rar;if(i<need*RDIST[0])rar=0;
   // 희귀도 순서 재정렬: 앞쪽은 흔한 것
   rar=(function(){let a=0;for(let q=0;q<7;q++){a+=RDIST[q];if(u<=a)return q;}return 6;})();
   let name,nn;for(let t=0;t<200;t++){const ad=ADJ[rar][(k+t*3)%ADJ[rar].length];nn=NOUN[cat][(k*7+t+rar)%NOUN[cat].length];name=ad+' '+nn[0];if(!used.has(name))break;}k++;used.add(name);
   const regsStr=CATREG[cat];let reg=regsStr[(i*5+rar)%regsStr.length];const regs=RK(reg);
   if(cat=='fish'&&reg!='c'&&reg=='s'&&false)reg='s';
   const cond=[];const ri=regs[0];const wv=validWeather(ri);
   if(cat=='fish')cond.push(reg=='c'?(rar>=3&&r()<.5?'deep':'sea'):'pond');
   if(ri==6&&(cat=='mineral'||cat=='plant'||cat=='fossil')&&rar>=2)cond.push('depth'+Math.min(3,1+Math.floor(rar/2)));
   const tp=r();
   if(rar==1&&tp<.5)cond.push(r()<.5?'d':'n');
   if(rar==2){if(tp<.4)cond.push(rpick(r,['d','n','dawn','dusk']));else if(tp<.75)cond.push(rpick(r,['spring','summer','autumn',ri==3?'winter':'autumn']));}
   if(rar==3){if(wv.length&&tp<.6)cond.push(rpick(r,wv));else cond.push(rpick(r,['n','d']),rpick(r,['spring','summer','autumn']));}
   if(rar==4){if(wv.length)cond.push(rpick(r,wv));cond.push(rpick(r,['n','d','dusk']));}
   if(rar==5){cond.push(rpick(r,['research3','research4','research5']));if(wv.length&&r()<.6)cond.push(rpick(r,wv));}
   if(rar==6){cond.push(rpick(r,['research6','research7']));cond.push(rpick(r,['n','d']));}
   let src=SRCDEF[cat];if(cat=='special')src=SPSRC[i%SPSRC.length];
   if(src=='aurora'){regs.length=0;regs.push(3);}if(src=='meteor'&&!cond.includes('meteor'))cond.push('meteor');if(src=='aurora'&&!cond.includes('aurora'))cond.push('aurora');
   const use=rpick(r,USES[cat]);
   addColl({cat,n:name,rar,regs,cond:[...new Set(cond)],src,use,form:nn[1]+Math.floor(r()*3)*({plant:8,mineral:7,insect:7,fish:6,fossil:7,artifact:9,special:6}[cat]),hue:Math.floor(r()*360),seed:strSeed(name)});
  }}
})();
// 생물에게 드롭 특수 재료 연결
COLLS.filter(c=>c.cre).forEach((c,i)=>{const sp=COLLS.filter(s=>s.cat=='special'&&s.src=='creature');c.cre.drop=c.n.includes('슬라임')?'c_slime_gel':c.n.includes('거미')?'c_spider_silk':c.n=='유적 수호자'||c.n=='숲의 수호자'?'c_guardian_core':c.n=='불사조'?'c_phoenix_feather':(c.rar>=3?sp[i%sp.length].id:null);});
COLLS.forEach(c=>{if(c.cat=='special'&&c.src=='creature'&&!COLLS.some(a=>a.cre&&a.cre.drop==c.id)){const cand=COLLS.filter(a=>a.cre&&!a.cre.drop&&a.rar>=1);if(cand.length){cand[c.seed%cand.length].cre.drop=c.id;}}});
function condText(c){const m={d:'낮',n:'밤',dawn:'새벽',dusk:'해질녘',spring:'봄',summer:'여름',autumn:'가을',winter:'겨울',deep:'깊은 바다',sea:'바다',pond:'민물',meteor:'유성우',aurora:'오로라',origin:'섬의 기원을 밝힌 뒤',...WEATHERS};
 const t=c.cond.map(k=>m[k]||(k.startsWith('depth')?'동굴 '+k.slice(5)+'층 이하':k.startsWith('research')?'연구 Lv.'+k.slice(8)+' 이상':k));return t.length?t.join(' · '):'언제든';}
const SRCTXT={spawn:'야생에서 채집',mine:'광맥 채굴',fish:'낚시',bug:'곤충채집망',dig:'화석 지층 발굴',ruin:'유적 상자 / 유적 발굴',creature:'생물에게서 획득',meteor:'유성 낙하지',bigtree:'거대한 고목 / 유적 상자',aurora:'오로라 이벤트',crate:'떠밀려온 보급품',shell:'조개껍데기'};
const USETXT=u=>{if(!u)return'';const[a,b]=u.split(':');return{heal:`사용: 체력 +${b}`,food:`사용: 허기 +${b} (요리 가능)`,energy:`사용: 피로 -${b}`,warm:`사용: 체온 상승`,cool:`사용: 체온 하강`,hydrate:`사용: 갈증 +${b}`,dye:'특수 염료의 재료',research:'분석 시 연구 점수 2배',material:'고급 제작 재료',light:'들고 있으면 빛을 낸다',seed:`심을 수 있다 (${CROPS[b]?CROPS[b].n:''})`}[a]||'';};
COLLS.forEach(c=>{if(!c.desc){const rn=c.regs.map(i=>REG[i].n).join('·');const fl={plant:['잎맥이 독특하다.','향기가 오래 남는다.','손대면 살짝 움츠러든다.','바람에 맞춰 흔들린다.'],mineral:['빛을 비추면 색이 변한다.','두드리면 맑은 소리가 난다.','손에 쥐면 미세하게 떨린다.','결이 아름답다.'],insect:['날갯짓 소리가 독특하다.','무리를 지어 다닌다.','사람의 기척에 민감하다.','빛에 이끌린다.'],fish:['물살을 거슬러 헤엄친다.','비늘이 단단하다.','입질이 까다롭다.','잡으면 힘차게 퍼덕인다.'],fossil:['오래된 생명의 흔적이다.','고대의 바다를 기억한다.','섬의 나이를 짐작하게 한다.'],artifact:['알 수 없는 문자가 새겨져 있다.','누군가 정성껏 만든 흔적이 있다.','희미한 힘이 느껴진다.'],special:['신비한 기운이 감돈다.','다른 재료와 섞으면 변한다.','은은하게 빛난다.']}[c.cat];
 c.desc=`${rn}에서 ${condText(c)==='언제든'?'':condText(c)+'에 '}발견되는 ${RARN[c.rar]} ${CATS[c.cat]}. ${fl[c.seed%fl.length]}`;}
 if(c.use){const[a,b]=c.use.split(':');ITEMS[c.id]={id:c.id,name:c.n,type:'coll',ic:'coll:'+c.id,stack:99,coll:1,tags:[c.cat,a=='dye'?'dye':'',c.cat=='fish'?'fish':''].filter(Boolean),use:c.use,
  food:a=='food'?{hun:+b,hp:-2}:a=='heal'?{hp:+b}:a=='energy'?{fat:-b}:a=='warm'?{tmp:+b}:a=='cool'?{tmp:-b}:a=='hydrate'?{thi:+b}:null,light:a=='light'?4:0,crop:a=='seed'?b:null};}
 if(!c.cre&&!ITEMS[c.id])ITEMS[c.id]={id:c.id,name:c.n,type:'coll',ic:'coll:'+c.id,stack:99,coll:1,tags:[c.cat]};
 if(c.form==null)c.form=c.seed%12;if(c.hue==null)c.hue=c.seed%360;});
const DEXN=COLLS.length;
/* ===================== 장기 퀘스트: 섬의 비밀 ===================== */
const QUESTS=[
 {id:'q1',n:'생존의 첫걸음',d:'돌멩이를 주워 돌곡괭이를 만들고 모닥불을 피우자.',chk:g=>g.flags.crafted_pick_stone&&g.blds.some(b=>b.t=='campfire'),rw:{rope:2,water_clean:2,stone:6}},
 {id:'q2',n:'정착',d:'작업대를 짓고 첫 연구(농경 또는 목조 건축)를 완료하자.',chk:g=>g.blds.some(b=>b.t=='workbench')&&Object.keys(g.techs).length>=1,rw:{cooked_meat:3,torch:1}},
 {id:'q3',n:'탐험가',d:'섬의 5개 지역을 방문하고 도감에 10종을 등록하자.',chk:g=>Object.keys(g.visited).length>=5&&g.dexCount()>=10,rw:{bandage:3,backpack:1}},
 {id:'q4',n:'안식처',d:'나무집을 짓고 그 안에 침대를 놓자.',chk:g=>g.blds.some(b=>b.t=='bed'&&g.inHouse(b.x,b.y)),rw:{herb_tea:3,lantern:1}},
 {id:'q5',n:'숨겨진 열쇠',d:'섬 곳곳에 숨겨진 유적 열쇠 3개를 찾자. 유적 상자 속 제단은 제물을 원하고, 석상들은 다른 곳의 비밀을 속삭인다.',chk:g=>(g.flags.keys||0)>=3,rw:{c_ancient_seed:2}},
 {id:'q6',n:'생태계 복원',d:'시든 숲의 흔적 2곳에 고대의 씨앗을 심어 되살리자.',chk:g=>(g.flags.restored||0)>=2,rw:{gear:4,iron:6}},
 {id:'q7',n:'연구자',d:'연구실을 짓고 연구 레벨 5에 도달하자.',chk:g=>g.blds.some(b=>b.t=='lab')&&g.rlvl()>=5,rw:{crystal:6}},
 {id:'q8',n:'심연',d:'동굴 3층에서 공허 수정을 발견하자.',chk:g=>!!g.dex.c_void_crystal,rw:{c_void_crystal:1}},
 {id:'q9',n:'기원 해독',d:'고급 연구 시설을 짓고 "기원 해독"을 연구하자. 석판 조각 I·II·III이 도감에 있어야 한다.',chk:g=>!!g.techs.origin&&g.dex.c_tablet_1&&g.dex.c_tablet_2&&g.dex.c_tablet_3,rw:{}},
 {id:'q10',n:'섬의 기원',d:'섬 중앙의 신전으로 가서 봉인을 풀자.',chk:g=>!!g.flags.ending,rw:{}},
];

/* 상하는 음식: 신선도가 0이 되기까지의 날 수 (게임일) */
const PERISH={meat:2,berry:4,mushroom:3,egg:3,shell:2,tomato:5,coconut:8,cactus_fruit:6,corn:6,cooked_meat:5,fish_cooked:4,cooked_egg:5,mush_soup:4,stew:5,baked_potato:6,bread:7,salad:3,fish_soup:4,kebab:3,corn_roast:5,omelette:4,shell_soup:3,veggie_stew:5,coconut_water:3};
