"""Builds the pages, one per language, and the shared 3D data. Run it inside src/.
English goes to ../index.html, every other language in lang/ to its own folder, such as ../de/index.html. The cow itself is ../assets/cow.js."""
import json,re,glob,os,hashlib,sys
from html import escape
site=json.load(open('site.json')); NAME,URL=site['name'],site['url'].rstrip('/')+'/'
ORDER=['en','de','el','es','fr','it']; LANG={k:json.load(open(f'lang/{k}.json')) for k in ORDER}
# ---------- every language must have every text, with the same placeholders and tags
def flat(d,p=''):
    for k,v in (d.items() if isinstance(d,dict) else enumerate(d)):
        if isinstance(v,(dict,list)): yield from flat(v,f'{p}{k}.')
        elif isinstance(v,str): yield f'{p}{k}',v
marks=lambda t:sorted(re.findall(r'\{\d\}|\{\{\w+\}\}|</?[a-z]+',t))
base=dict(flat({k:LANG['en'][k] for k in ('page','ui','in','lands','tok')})); bad=[]
ids=lambda f:re.findall(r"^\{id:'([\w-]+)'",open(f).read(),re.M)
for k in ORDER[1:]:
    L=LANG[k]; mine=dict(flat({q:L[q] for q in ('page','ui','in','lands','tok')}))
    bad+=[f'{k}: missing {x}' for x in base if not mine.get(x)]+[f'{k}: unknown {x}' for x in mine if x not in base]+[f'{k}: marks differ in {x}' for x in base if x in mine and marks(base[x])!=marks(mine[x])]
    bad+=[f'{k}: cut {c}' for c in ids('cuts.js') if [len(t)>5 for t in L['cuts'].get(c,[])]!=[True]*4 or not L['eu'].get(c)]+[f'{k}: German cut {c}' for c in L['decuts'] if c not in ids('europe.js')]
    bad+=[f'{k}: {n}' for n,q in (('face',7),('organs',22),('groups',6),('degroups',5)) if len(L[n])!=q]
if bad: sys.exit('\n'.join(bad))
data='window.COW_DATA='+open('data.json').read()+';\n'; V=hashlib.sha256(data.encode()).hexdigest()[:8]; open('../assets/cow.js','w').write(data)
page=open('page.html').read(); code=open('decode.js').read(); app=open('app.js').read(); cuts=open('cuts.js').read()+open('organs.js').read()+open('europe.js').read()
where=lambda k:URL+('' if k=='en' else k+'/')
def build(k,debug=''):
    L=LANG[k]; root='' if k=='en' else '../'; p={a:b.replace('{{NAME}}',NAME) for a,b in L['page'].items()}; img='preview.jpg' if k=='en' else f'preview-{k}.jpg'; q=lambda t:escape(p[t])
    p['s_scans']=p['s_scans'].replace('{{CCBY}}','<a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a>')
    alt=''.join(f'<link rel="alternate" hreflang="{h}" href="{where(h)}">\n' for h in ORDER)+f'<link rel="alternate" hreflang="x-default" href="{URL}">'
    head=f'''<!doctype html>
<html lang="{k}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{q('title')}</title>
<meta name="description" content="{q('description')}">
<link rel="canonical" href="{where(k)}">
{alt}
<link rel="icon" type="image/png" href="{root}assets/icon.png">
<link rel="apple-touch-icon" href="{root}assets/icon.png">
<meta name="theme-color" content="#dfe6ec" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#10161d" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:locale" content="{L.get('locale','en_US')}">
<meta property="og:site_name" content="{escape(NAME)}">
<meta property="og:title" content="{q('title')}">
<meta property="og:description" content="{q('description')}">
<meta property="og:url" content="{where(k)}">
<meta property="og:image" content="{URL}assets/{img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{q('alt')}">
<meta name="twitter:card" content="summary_large_image">
<style>:root{{color-scheme:light}}[hidden]{{display:none!important}}</style>
'''
    p.update(NAME=escape(NAME),ROOT=root,V=V,G=str(L['g']),G2=str(L['g']-6),LANGS=''.join(f'<option value="{h}" lang="{h}"{" selected" if h==k else ""}>{LANG[h]["own"]}</option>' for h in ORDER))
    body=re.sub(r'\{\{(\w+)\}\}',lambda m:p[m[1]],page).replace('</style>\n','</style>\n</head>\n<body>\n',1)
    js=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    for a,b in (('/*L*/',js({a:b for a,b in L.items() if a not in('page','own','suggest','locale')})),('/*LANGS*/',js({h:LANG[h]['suggest'] for h in ORDER})),('/*CUTS*/',cuts),('/*DECODE*/',code),('/*APP*/',app)): body=body.replace(a,b,1)
    return head+body.replace('/*DEBUG*/',debug)+'\n</body>\n</html>\n'
dbg=open('debug.js').read().split('\n',1)[1]
for k in ORDER:
    d='../' if k=='en' else f'../{k}/'; os.makedirs(d,exist_ok=True); t=build(k); open(d+'index.html','w').write(t); open(d+'debug.html','w').write(build(k,dbg))  # debug.html: self-test build, not committed
    print(d+'index.html',round(len(t.encode())/1e3),'KB')
print('assets/cow.js',round(len(data)/1e6,2),'MB')
