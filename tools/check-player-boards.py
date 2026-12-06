from pathlib import Path
import json,re,hashlib
from pypdf import PdfReader
root=Path(__file__).resolve().parents[1];out=root.parents[1]/'output/pdf';d=json.loads((out/'player-roles-data.json').read_text())
norm=lambda s:re.sub(r'\s+','',s)
for sid,script in d['scripts'].items():
 p=out/(script['name']+'-玩家角色板.pdf');reader=PdfReader(p);assert len(reader.pages)==2
 text=norm(reader.pages[0].extract_text());guide=norm(reader.pages[1].extract_text());web=(out/(script['name']+'-玩家角色板.html')).read_text()
 assert d['digest'] in reader.metadata.subject
 for field,label in [('first','首夜'),('other','其他夜晚')]:
  order=' → '.join({'evilinfo':'邪恶初始信息','minioninfo':'爪牙初始信息','demoninfo':'恶魔初始信息'}.get(rid,d['rules']['roles'].get(rid,{}).get('name',rid)) for rid in script[field])
  assert norm(label+order) in text,(sid,field,'night order missing from first page')
 assert 'href="#night-order"' not in web
 for rid in script['roles']:
  r=d['rules']['roles'][rid]
  assert norm(r['name']) in text,(sid,rid,'name')
  assert norm(r['text']) in text,(sid,rid,'ability')
  if r['detail']:assert norm(r['detail']) in guide,(sid,rid,'detail')
  assert r['source'] in web and r['text'] in web
 assert web==(root/'public'/('player-board-'+sid+'.html')).read_text()
 assert 'fetch(' not in web and '/api/' not in web
 print('PASS',sid,len(script['roles']),'role names, ability text, detail text, embedded sources, offline HTML; PDF has 2 pages')
