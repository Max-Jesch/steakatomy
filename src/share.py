"""Share pictures, one per language: ../assets/preview*.jpg. Run it after make.py. Needs Chrome on a Mac and Pillow."""
import json,os,subprocess,sys,tempfile; from PIL import Image
CSS='<style>.app{grid-template-columns:760px 440px!important}.lang,.picker,.tools,.tray>*:not(header):not(#steak),#steak>*:not(.face),#de{display:none!important}.brand{top:44px!important;left:44px!important}.brand h1{font-size:88px!important}.brand p{font-size:26px!important;max-width:none!important;margin-top:14px!important;color:var(--ink)!important}.tray{justify-content:center;gap:26px!important}.name{font-size:76px!important}</style></head>'
for k in sys.argv[1:] or ['en','de','el','es','fr','it']:
    d=os.path.abspath('..' if k=='en' else f'../{k}'); p=json.load(open(f'lang/{k}.json'))['page']; t=open(d+'/debug.html').read(); assert t.count(p['intro'])==1
    open(d+'/debug_share.html','w').write(t.replace('</head>',CSS,1).replace(p['intro'],p['slogan']))
    with tempfile.TemporaryDirectory() as q:
        subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','--headless=new','--user-data-dir='+q,'--use-angle=metal','--hide-scrollbars','--allow-file-access-from-files','--force-device-scale-factor=2','--window-size=1200,630','--virtual-time-budget=8000',f'--screenshot={q}/s.png',f'file://{d}/debug_share.html?th=light&az=36&el=16&d=5.3&tx=.17&ty=.24#t-bone'],stderr=subprocess.DEVNULL)
        out='../assets/preview.jpg' if k=='en' else f'../assets/preview-{k}.jpg'; Image.open(q+'/s.png').convert('RGB').resize((1200,630),1).save(out,quality=88,optimize=True); print(out,os.path.getsize(out)//1000,'KB')
    os.remove(d+'/debug_share.html')
