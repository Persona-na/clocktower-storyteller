# -*- coding: utf-8 -*-
from pathlib import Path
import json,html,base64,hashlib,sys
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor,Color
from reportlab.lib.pagesizes import A3
from reportlab.platypus import Paragraph,Table,TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT.parents[1]/'output/pdf';D=json.loads((OUT/'player-roles-data.json').read_text());ROLES=D['rules']['roles'];VERSION=D['rules']['version'];W,H=A3
pdfmetrics.registerFont(TTFont('CJK','/System/Library/Fonts/STHeiti Light.ttc'))
BG='#f7f3e9';INK='#243443';MUTED='#647078';GOLD='#ab854a';COLORS={'t':'#27566c','o':'#5c6890','m':'#93414a','d':'#6b2531'}
TYPE={'t':'镇民','o':'外来者','m':'爪牙','d':'恶魔'}
ALIASES={'virgin':'又称贞洁者','recluse':'又称陌客','scarlet':'又称红唇女郎'}
common=[('阵营与胜利','初始镇民、外来者为善良；爪牙、恶魔为邪恶。通常，无存活恶魔则善良获胜；恶魔仍存活且仅余两人时邪恶获胜。角色的特殊胜负条件优先，例如镜像双子、圣徒、镇长与涡流。'),('死亡不退场','死者仍可讨论并随阵营获胜或落败，但不能提名，通常失去能力，且余下整局只有一张死亡票。写明死后有效或被其他能力保留的能力，按其规则处理。'),('提名与投票','每天每名存活玩家至多提名一次，每名玩家至多被提名一次，死者也可被提名。赞成票须达到存活人数的一半（向上取整）；达标者中唯一最高票者被处决。最高票并列则无人被处决。'),('处决与死亡不同','每天通常至多一次处决。处决死者也属于处决，但不产生再次死亡。恶魔攻击、猎手开枪或女巫诅咒造成的死亡，本身不是处决。'),('醉酒与中毒','醉毒通常使能力失效，但说书人仍照常模拟行动；能力信息可能正确，也可能错误。醉毒不会直接改变角色或阵营。每局一次能力在醉毒时使用，仍会消耗机会。'),('首夜及选择目标','“每夜*”表示每夜但首夜除外。“一名玩家”通常可含自己与死者，除非能力明确要求“其他”“存活”等条件；选择多名玩家时须是不同玩家，杂耍艺人猜测除外。'),('邪恶初始信息','本系统支持的7—15人局：首夜爪牙得知恶魔及其他爪牙；恶魔得知爪牙及三个不在场的善良角色作伪装。此后变成邪恶角色，不因此自动补发初始互认。'),('信息与秘密','角色板列出全部可选角色，不表示它们都在场。角色、能力和阵营是不同概念；改变角色通常不改变阵营，除非能力明确说明。夜间只按说书人指示睁眼，疑问可私下询问。')]
svextra=[('涡流','涡流能力有效时，镇民能力的信息必须为假，醉毒镇民也一样；这不等于玩家自己的发言必须说假话。博学者两条均须为假。'),('疯狂','疯狂是努力使他人相信某件事，不是强制台词。畸形秀演员、洗脑师是否达到处决条件由说书人根据实际言行裁定；“可能被处决”并非必定处决。'),('角色变化','麻脸巫婆、理发师改变角色而不自动改变阵营；舞蛇人交换角色与阵营；方古转化目标为邪恶。角色变化及新获得能力由说书人私下通知。')]
counts=[[str(n),*[str(x) for x in a]] for n,a in [(6,[3,1,1,1]),(7,[5,0,1,1]),(8,[5,1,1,1]),(9,[5,2,1,1]),(10,[7,0,2,1]),(11,[7,1,2,1]),(12,[7,2,2,1]),(13,[9,0,3,1]),(14,[9,1,3,1]),(15,[9,2,3,1])]]
style=ParagraphStyle('body',fontName='CJK',fontSize=10.4,leading=14.2,textColor=HexColor(INK),wordWrap='CJK')
small=ParagraphStyle('small',parent=style,fontSize=9,leading=12.3,textColor=HexColor(MUTED))

def para(c,text,x,y,width,sty=style):
 p=Paragraph(text,sty);_,h=p.wrap(width,2000);p.drawOn(c,x,y-h);return y-h

def header(c,title,sub,page):
 c.setFillColor(HexColor(BG));c.rect(0,0,W,H,fill=1,stroke=0)
 c.setFillColor(HexColor(GOLD));c.setFont('Helvetica',10);c.drawString(32,H-32,'BLOOD ON THE CLOCKTOWER / PLAYER REFERENCE')
 c.setFillColor(HexColor(INK));c.setFont('CJK',34);c.drawString(32,H-78,title)
 c.setFont('CJK',11);c.setFillColor(HexColor(MUTED));c.drawString(33,H-101,sub)
 c.setStrokeColor(HexColor(GOLD));c.line(32,H-117,W-32,H-117)
 c.setFont('CJK',8);c.setFillColor(HexColor(MUTED));c.drawString(32,20,'玩家公开资料 · 中文释义整理 · 非官方角色板 · '+VERSION)
 c.drawRightString(W-32,20,f'{page} / 2')

def section(c,text,x,y,width,typ='t'):
 c.setFillColor(HexColor(COLORS[typ]));c.roundRect(x,y-23,width,23,4,fill=1,stroke=0)
 c.setFillColor(HexColor('#ffffff'));c.setFont('CJK',12);c.drawString(x+10,y-16,text);return y-29

def row(c,id,x,top,width,height=64):
 r=ROLES[id];cy=top-28
 if r.get('portrait'):
  c.saveState();p=c.beginPath();p.circle(x+25,cy,22);c.clipPath(p,stroke=0);c.drawImage(r['portrait'],x+3,cy-22,44,44,mask='auto');c.restoreState()
 else:
  c.setFillColor(HexColor('#ece5d7'));c.circle(x+25,cy,22,fill=1,stroke=0);c.setFillColor(HexColor(GOLD));c.setFont('CJK',17);c.drawCentredString(x+25,cy-6,'醉' if id=='drunk' else r['name'][:2])
 tx=x+57;c.setFont('CJK',12);c.setFillColor(HexColor(COLORS[r['type']]));c.drawString(tx,top-11,r['name']);c.linkURL(r['source'],(tx,top-14,tx+len(r['name'])*13,top+2),relative=0,thickness=0)
 c.setFillColor(HexColor(MUTED));c.setFont('CJK',8.5);c.drawRightString(x+width,top-10,r['timing'])
 bottom=para(c,html.escape(r['text']),tx,top-18,width-57)
 assert bottom>=top-height+3,(id,bottom,top-height)
 c.setStrokeColor(HexColor('#ddd8cf'));c.setLineWidth(.4);c.line(tx,top-height+1,x+width,top-height+1)
 return top-height

def nighttext(script,field):
 return ' → '.join({'evilinfo':'邪恶初始信息','minioninfo':'爪牙初始信息','demoninfo':'恶魔初始信息'}.get(id,ROLES.get(id,{}).get('name',id)) for id in D['scripts'][script][field])

def scriptguide(script):
 s=D['scripts'][script]
 evil='6人使用小局规则：恶魔与爪牙不互认，恶魔不获知三个伪装角色。'
 if s['max']>=7:
  evil=('6人不互认，也不发恶魔伪装。7人起：' if s['min']==6 else '首夜：')+'爪牙得知恶魔及其他爪牙；恶魔得知爪牙及三个不在场的善良角色。中途变成邪恶角色不自动补发互认。'
 if 'marionette' in s['roles']:evil+='提线木偶不参与互认，其他爪牙也不知道他；恶魔单独获知他。'
 if script=='hengxing':
  evil+='罂粟种植者可隐藏队友编号，恶魔仍能获得伪装。'
  return [(n,evil if n=='邪恶初始信息' else ('通常无存活恶魔时善良获胜。恶魔存活且仅余两人则邪恶获胜。按角色能力处理其他胜负条件。' if n=='阵营与胜利' else t.replace('恶魔攻击、猎手开枪或女巫诅咒','恶魔攻击或精神病患者公开选择'))) for n,t in common]+s['boardGuide']
 if script=='asylum':evil+='玩偶不参与互认，但在恶魔的爪牙名单中；魔术师混入对方名单。疯子获得模拟恶魔信息。'
 return [(n,evil if n=='邪恶初始信息' else t) for n,t in common]+([('病房监控',s['fabled'][0]['text']),('相克','普卡杀死玩偶仍可触发玩偶转移。')] if script=='asylum' else [])

def adjustment(script):
 if script=='hengxing':return '表内是标准人数。哨兵调整外来者人数时，镇民作反向调整。巡山人在场须有落难少女。'
 if script=='asylum':return '基础人数见表；气球驾驶员可增加1名外来者，隐士可减少1名外来者（包括自己）。限可改变外来者数量，覆盖其他调整，X固定为初始实际外来者人数。随机配置只采用镇民所见身份的初始玩偶。'
 if script=='sv':return '初始方古：外来者+1、镇民-1；亡骨魔：外来者-1（最低零），镇民相应增加。换角不重新分配人数。'
 if script=='ngj':return '6人基础为3镇民、1外来者、1爪牙、1恶魔。男爵在本剧本最多加入两名外来者，因此为2镇民、2外来者、1爪牙、1恶魔。'
 return '有男爵时外来者+2、镇民-2。'+('提线木偶占爪牙名额，与恶魔相邻；其所见善良身份不另占善良名额。' if script in ['strings','pies'] else '')

def build(script):
 global ROLES,VERSION
 s=D['scripts'][script];title=s['name'];file=OUT/(title+'-玩家角色板.pdf')
 ROLES={**D['rules']['roles'],**s.get('playerRules',{})}
 VERSION=s['version'] if script=='hengxing' else D['rules']['version']
 digest=hashlib.sha256(json.dumps(s,ensure_ascii=False,sort_keys=True).encode()).hexdigest() if script=='hengxing' else D['digest']
 player_range=str(s['min']) if s['min']==s['max'] else str(s['min'])+'—'+str(s['max'])
 english={'tb':'TROUBLE BREWING','sv':'SECTS & VIOLETS','hengxing':'V5.0.0 桌改版'}.get(script,title.upper())
 guide_items=scriptguide(script)
 available_counts=[row for row in counts if s['min']<=int(row[0])<=s['max']]
 c=canvas.Canvas(str(file),pagesize=A3);c.setTitle(title+' · 玩家角色板');c.setAuthor('本地说书人系统');c.setSubject('公开角色资料；不包含对局状态。版本 '+VERSION+'；规则摘要 SHA256 '+digest)
 header(c,title,'完整角色总览 / '+english+' / '+player_range+'人（不含说书人）',1)
 gap=24;width=(W-64-gap)/2;x1=32;x2=x1+width+gap;top=H-136
 y=section(c,'镇民 · 初始善良',x1,top,width,'t')
 for id in s['roles']:
  if ROLES[id]['type']=='t':y=row(c,id,x1,y,width,60 if script=='hengxing' else 64)
 y2=top
 for typ in ['o','m','d']:
  y2=section(c,TYPE[typ]+' · 初始'+('善良' if typ=='o' else '邪恶'),x2,y2,width,typ)
  for id in s['roles']:
   if ROLES[id]['type']==typ:y2=row(c,id,x2,y2,width,64)
  y2-=9
 bottom=min(y,y2);assert bottom>130,bottom
 c.setFillColor(HexColor('#eee8da'));c.roundRect(32,42,W-64,98,8,fill=1,stroke=0)
 c.setFillColor(HexColor(INK));c.setFont('CJK',11);c.drawString(45,128 if script=='hengxing' else 124,'夜间顺序')
 yy=120 if script=="hengxing" else 116
 for field,label in [('first','首夜'),('other','其他夜晚')]:
  yy=para(c,'<b>'+label+'</b>　'+html.escape(nighttext(script,field)),45,yy,W-90,small)-5
 yy=para(c,'每夜*＝首夜除外；仅处理符合条件的角色。死亡触发与新获得能力可插入，说明见第2页。',45,yy,W-90,small)
 assert yy>47,('first-page night order overflow',script,yy)
 c.showPage();header(c,title+' · 玩家速查','通用规则、易错点与基础夜序 / 不包含当前对局的任何秘密信息',2)
 y=section(c,'通用规则',x1,top,width)
 for name,text in guide_items:
  y=para(c,'<b>'+name+'</b>　'+html.escape(text),x1,y,width)-8
 y=section(c,'初始人数配置',x1,y-2,width)
 table_height=18*(len(available_counts)+1)
 tab=Table([['人数','镇民','外来者','爪牙','恶魔']]+available_counts,colWidths=[width/5]*5,rowHeights=[18]*(len(available_counts)+1))
 tab.setStyle(TableStyle([('FONTNAME',(0,0),(-1,-1),'CJK'),('FONTSIZE',(0,0),(-1,-1),10),('TEXTCOLOR',(0,0),(-1,-1),HexColor(INK)),('BACKGROUND',(0,0),(-1,0),HexColor('#e4ded1')),('ALIGN',(0,0),(-1,-1),'CENTER'),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('LINEBELOW',(0,0),(-1,-1),.3,HexColor('#d6d1c6'))]));tab.wrap(width,300);tab.drawOn(c,x1,y-table_height);y-=table_height+10
 adjust=adjustment(script)
 y=para(c,adjust,x1,y,width,small)-12
 y=para(c,'参考：<link href="https://wiki.bloodontheclocktower.com/Rules_Explanation" color="#27566c">官方入门规则</link> · <link href="https://script.bloodontheclocktower.com/" color="#27566c">官方剧本工具</link>。本板采用与系统一致的称呼及中文释义。',x1,y,width,small)
 assert y>42,('left',y)
 y2=section(c,'角色易错点',x2,top,width)
 for id in s['roles']:
  r=ROLES[id]
  if not r['detail']:continue
  y2=para(c,'<link href="'+r['source']+'" color="'+COLORS[r['type']]+'">'+r['name']+'</link>　'+html.escape(r['detail']),x2,y2,width,small)-5
 if script in ['tb','strings','pies']:
  y2=para(c,'称呼对照：纯洁者＝贞洁者；隐士＝陌客；猩红女郎＝红唇女郎。仅名称不同，能力相同。',x2,y2-5,width,small)-10
 elif script=='sv':
  for name,text in svextra:y2=para(c,'<b>'+name+'</b>　'+text,x2,y2,width,small)-6
 y2=section(c,'基础夜序',x2,y2-7,width)
 for field,label in [('first','首夜'),('other','其他夜晚')]:
  y2=para(c,'<b>'+label+'</b>　'+nighttext(script,field),x2,y2,width,small)-8
 y2=para(c,'仅唤醒在场且满足条件的角色。死亡触发、换角通知与新获得的开始时能力会按需要插入。' if script=='hengxing' else '仅唤醒在场且满足行动条件的角色。死亡触发、角色变化通知及新获得的“开始时”能力会即时插入。',x2,y2,width,small)
 assert y2>42,('right',script,y2)
 c.save();print(file)
 # Offline HTML contains only public rules and embedded reviewed portraits.
 cards=''
 for typ in ['t','o','m','d']:
  cards+='<section><h2>'+TYPE[typ]+' · 初始'+('善良' if typ in ['t','o'] else '邪恶')+'</h2>'
  for id in s['roles']:
   r=ROLES[id]
   if r['type']!=typ:continue
   img='<span class="drunk">'+('醉' if id=='drunk' else r['name'][:2])+'</span>'
   if r.get('portraitData'):img='<img alt="'+r['name']+'" src="'+r['portraitData']+'">'
   if r.get('portrait'):img='<img alt="'+r['name']+'" src="data:image/png;base64,'+base64.b64encode(Path(r['portrait']).read_bytes()).decode()+'">'
   cards+='<article class="'+typ+'">'+img+'<div><h3><a href="'+r['source']+'">'+r['name']+'</a><small>'+r['timing']+'</small></h3><p>'+html.escape(r['text'])+'</p><p class="detail">'+html.escape(r['detail'])+'</p></div></article>'
  cards+='</section>'
 guide=''.join('<p><b>'+n+'：</b>'+html.escape(t)+'</p>' for n,t in guide_items+(svextra if script=='sv' else []))
 guide+='<h2>初始人数配置</h2><p>'+html.escape(adjust)+'</p><table><tr><th>人数</th><th>镇民</th><th>外来者</th><th>爪牙</th><th>恶魔</th></tr>'+''.join('<tr>'+''.join('<td>'+x+'</td>' for x in r)+'</tr>' for r in available_counts)+'</table>'
 content='<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+title+' · 玩家角色板</title><style>body{background:'+BG+';color:'+INK+';font-family:system-ui,sans-serif;margin:0;padding:24px;line-height:1.6}main{max-width:1150px;margin:auto}header{border-bottom:2px solid '+GOLD+'}h1{font-size:36px;margin:10px 0}header p,footer{color:'+MUTED+';font-size:13px}h2{border-bottom:1px solid #d8cfbd;padding-bottom:8px}#roles{columns:2;column-gap:30px}section{break-inside:avoid}article{display:flex;gap:14px;padding:12px 0;break-inside:avoid;border-bottom:1px solid #ddd}article img,.drunk{width:66px;height:66px;border-radius:50%;object-fit:cover;flex-shrink:0}.drunk{background:#e6dece;display:grid;place-items:center;font-size:28px}h3,p{margin:0 0 5px}h3 a{color:inherit;text-decoration:none}h3 small{font-size:11px;font-weight:400;float:right}article.t h3{color:#27566c}article.o h3{color:#5c6890}article.m h3,article.d h3{color:#93414a}.detail{font-size:12px;color:#647078}aside{margin-top:35px;padding:22px;background:#eee8da}aside p{margin-bottom:13px}table{border-collapse:collapse;width:100%;max-width:470px}td,th{text-align:center;border-bottom:1px solid #d6d1c6;padding:5px 10px}button{padding:8px 16px;margin:12px 0}footer{margin:25px 0}@media(max-width:720px){#roles{columns:1}body{padding:16px}}@media print{button{display:none}body{padding:0}}</style><main><header><small>BLOOD ON THE CLOCKTOWER / PLAYER REFERENCE</small><h1>'+title+'</h1><p>完整公开角色板 · '+player_range+'人 · '+VERSION+' · 每夜*＝首夜除外 · 点击角色名查看官方规则</p><button onclick="window.print()">打印 / 保存为 PDF</button></header><div id="roles">'+cards+'</div><aside id="player-guide"><h2>玩家速查</h2>'+guide+'<h2 id="night-order">夜间顺序</h2><p><b>首夜：</b>'+nighttext(script,'first')+'</p><p><b>其他夜晚：</b>'+nighttext(script,'other')+'</p><p>仅执行在场且满足条件的步骤；即时触发与新获得能力可插入夜序。</p></aside><footer>中文释义整理 · 非官方角色板 · 不包含当前对局状态<br>规则文本指纹 ' +digest+'</footer></main></html>'
 (OUT/(title+'-玩家角色板.html')).write_text(content)
 (ROOT/'public'/('player-board-'+script+'.html')).write_text(content)
for script in (sys.argv[1:] or D['scripts']):build(script)
