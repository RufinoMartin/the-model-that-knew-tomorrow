"""Build a single, offline page using only reviewed local files."""
from pathlib import Path
import subprocess,json,html,hashlib,sys

def read(s):return (Path('src')/s).read_text(encoding='utf8')
def load(k):return json.loads((Path('data')/(k+'.json')).read_text('utf8'))

def bundle():
    page=read('frame.html')
    data='\n'.join('<script type="application/json" id="'+k+'-data">'+
                   json.dumps(load(k),ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')+'</script>'
                   for k in ['sources','panel','context','world','actions','land'])
    src=load('sources')
    for k,v in src.items():
        if str(int(k))!=k or not v['url'].startswith('https://'):raise ValueError(k)
    refs='<h2>Sources</h2>'+''.join(f'<p>[{k}] <a href="{html.escape(s["url"])}" target="_blank" rel="noopener noreferrer">{html.escape(s["title"])}</a></p>' for k,s in src.items())
    js="'use strict';\n"+'\n'.join(read(k+'.js') for k in ['engine','science','ui','forecast','history','globe','story','clock','experiment','model','guide','boot'])
    subprocess.run(['node','--check','-'],input=js.encode(),check=True)
    for token,value in dict(STYLE=read('fonts.css')+read('style.css')+read('science.css')+read('history.css'),SCRIPTS=js,DATA=data,LICENSES=read('licenses.html'),STATIC=refs).items():
        page=page.replace('@@'+token+'@@',value)
    if '@@' in page or '[truncated]' in page:raise ValueError('unresolved source')
    return page.encode('utf8')

if __name__=='__main__':
    out=bundle(); target=Path('index.html')
    if '--check' in sys.argv:
        if target.read_bytes()!=out:raise SystemExit('Reader out of date')
    else:target.write_bytes(out)
    print('index.html',len(out),'bytes',hashlib.sha256(out).hexdigest())