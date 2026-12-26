"""Builds ../index.html from page.html, cuts.js, europe.js, organs.js, decode.js, app.js and data.json. Run it inside src/."""
import json
from html import escape
site=json.load(open('site.json')); name,url=escape(site['name']),site['url'].rstrip('/')+'/'
desc=escape(site['description'])
page=open('page.html').read(); data=open('data.json').read(); app=open('app.js').read()
assert '</script' not in data
head=f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{name}: find your steak in the cow</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<link rel="icon" type="image/png" href="assets/icon.png">
<link rel="apple-touch-icon" href="assets/icon.png">
<meta name="theme-color" content="#dfe6ec" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#10161d" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{name}">
<meta property="og:title" content="{name}: find your steak in the cow">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{url}assets/preview.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A cow with a see-through body, its skeleton visible and the T-bone marked in red on its back, next to a drawn T-bone steak">
<meta name="twitter:card" content="summary_large_image">
<style>:root{{color-scheme:light}}[hidden]{{display:none!important}}</style>
'''
body=page.replace('{{NAME}}',name).replace('</style>\n','</style>\n</head>\n<body>\n',1).replace('/*DATA*/',data).replace('/*CUTS*/',open('cuts.js').read()+open('europe.js').read()+open('organs.js').read()).replace('/*DECODE*/',open('decode.js').read()).replace('/*APP*/',app)
def write(path,extra): open(path,'w').write(head+body.replace('/*DEBUG*/',extra)+'\n</body>\n</html>\n')
write('../index.html','')
write('../debug.html',open('debug.js').read().split('\n',1)[1])  # self-test build, not committed
print('index.html',round(len(head+body)/1e6,2),'MB')
