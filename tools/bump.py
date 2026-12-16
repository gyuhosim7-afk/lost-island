#!/usr/bin/env python3
"""배포 전에 실행: 버전 번호를 새로 찍는다.
- version.json 에 새 버전 기록 (열려 있는 게임이 이걸 보고 업데이트를 알아챔)
- index.html 의 js/css 주소 뒤에 ?v=버전 을 붙여 브라우저 캐시를 피함
사용: python3 tools/bump.py"""
import json, re, time, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
v = time.strftime('%Y%m%d-%H%M%S')
(root / 'version.json').write_text(json.dumps({'v': v}) + '\n')
p = root / 'index.html'
s = p.read_text()
s = re.sub(r'((?:src|href)="(?:js|css|vendor)/[^"?]+)(\?v=[^"]*)?"', lambda m: f'{m.group(1)}?v={v}"', s)
s = re.sub(r'<meta name="build" content="[^"]*">', f'<meta name="build" content="{v}">', s)
if '<meta name="build"' not in s:
    s = s.replace('<link rel="stylesheet"', f'<meta name="build" content="{v}">\n<link rel="stylesheet"', 1)
p.write_text(s)
a = root / 'admin' / 'index.html'
if a.exists():
    t = a.read_text()
    t = re.sub(r'((?:src|href)="\./admin\.(?:js|css))(\?v=[^"]*)?"', lambda m: f'{m.group(1)}?v={v}"', t)
    a.write_text(t)
print('version', v)
