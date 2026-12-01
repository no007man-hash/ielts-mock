import json,re,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
P=json.load(open('src/pieces.json'))
read=P['read'].replace("function readExam(parts,n){\n resetShell();","function readExam(parts,n){\n resetShell();view='exam';")
read=read.replace("cur={mod:m};setMod(MODN[m]+' · Test '+n+' · ফলাফল');","cur={mod:m};view='result';setMod(MODN[m]+' · Test '+n+' · ফলাফল');")
_g="const band=conv(m==='L'?LT:RT,c);addHist(m,n,band,c+'/40 সঠিক');"
assert _g in read
read=read.replace(_g,_g+"try{recordLR(m,n,parts,K)}catch(e){console.warn('recordLR',e)}")
read=read.replace("(n<30?'<button class=\"btn ghost\" id=\"next\">Test '+(n+1)+'</button>':'')","(available(m,n+1)?'<button class=\"btn ghost\" id=\"next\">Test '+(n+1)+'</button>':'')")
js='{\n'+P['head']+P['valid']+P['shell']+read+P['chart']+open('src/new.js').read()+'\n}'
css=open('src/style.css').read()
css=css.replace('Inter,"Hind Siliguri",system-ui,sans-serif','"Inter","Roboto","Noto Sans Bengali","Hind Siliguri",system-ui,sans-serif')
tests=sorted([f for f in os.listdir('app/src/main/assets/tests') if f.endswith('.js')],key=lambda f:int(re.sub(r'\D','',f)))
head='<!DOCTYPE html>\n<html lang="bn">\n<head>\n<meta charset="utf-8">\n<meta http-equiv="Cache-Control" content="no-cache">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>IELTS মক টেস্ট</title>\n<link rel="manifest" href="manifest.json">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="IELTS Mock">\n<meta name="theme-color" content="#111111">\n<style>'+css+'\nbody{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}\n</style>\n'+'<script>(function(){var w=/^https?:/.test(location.protocol),L='+json.dumps([[t,__import__('hashlib').md5(open(os.path.join('app/src/main/assets/tests',t),'rb').read()).hexdigest()[:8]] for t in tests])+';for(var i=0;i<L.length;i++)document.write(\'<script src="tests/\'+L[i][0]+(w?\'?v=\'+L[i][1]:\'\')+\'"><\\/script>\');})();</script>\n'+'</head>\n<body>\n<header class="bar">\n  <button class="brand" id="brand"><i></i>IELTS Mock</button>\n  <span id="mod"></span>\n  <div class="right"><span class="timer" id="timer"></span><button class="xbtn" id="exit" hidden>প্রস্থান</button></div>\n</header>\n<main id="app"></main>\n<footer class="navq" id="nav" hidden><div class="nums" id="nums"></div><button class="btn" id="submit">জমা দিন</button></footer>\n<script>\n'
open('app/src/main/assets/index.html','w').write(head+js+'\n</script>\n</body>\n</html>\n')
open('/tmp/a.js','w').write(js)
print('built with',len(tests),'test files')

import datetime
p='app/src/main/assets/index.html';h=open(p).read().replace('__BUILD__',datetime.date.today().strftime('%d-%m-%Y'));open(p,'w').write(h)

# ---- offline support (service worker) ----
import hashlib,glob
T='app/src/main/assets/tests'
tv=['tests/%s?v=%s'%(t,hashlib.md5(open(os.path.join(T,t),'rb').read()).hexdigest()[:8]) for t in tests]
core=hashlib.md5((open(p,'rb').read().decode('utf8','ignore')+''.join(tv)).encode()).hexdigest()[:10]
ah=hashlib.md5(''.join('%s:%d'%(os.path.basename(f),os.path.getsize(f)) for f in sorted(glob.glob('audio/**/*.mp3',recursive=True))).encode()).hexdigest()[:8]
sw=open('src/sw.js').read().replace('__CORE__','core-'+core).replace('__AUD__','audio-'+ah).replace('__PRE__',json.dumps(['./','index.html','manifest.json','icon-192.png','icon-512.png','apple-touch-icon.png']+tv))
open('app/src/main/assets/sw.js','w').write(sw)
h=open(p).read().replace('__AUDCACHE__','audio-'+ah);open(p,'w').write(h)
print('sw',core,'audio cache','audio-'+ah)
