"""Reconstruct the frozen release panel from public source bytes; no live data during build."""
from pathlib import Path
import re, html, datetime as dt, hashlib, json, subprocess, sys, time, urllib.request

RAW = Path('.local/raw')
SOURCES = json.loads(Path('data/sources.json').read_text('utf8'))
COUNTRIES = dict(zip('AT BE DE EL ES FI FR IE IT LU NL PT'.split(),
                     'Austria Belgium Germany Greece Spain Finland France Ireland Italy Luxembourg Netherlands Portugal'.split(), strict=True))
# Reading aids, not a quality certification. See each issue's reservations and amendments.
RESERVATIONS = {38:'EL',39:'EL',43:'IE',46:'AT',47:'NL',49:'PT',50:'AT',51:'BE FR',
                52:'BE',53:'BE LU',54:'BE FR',55:'FR',20:'LU',63:'FR'}


def plain(buf):
    t = re.sub(r'<(script|style)\b.*?</\1>', '', buf.decode('utf8'),flags=re.S|re.I)
    return ' '.join(html.unescape(re.sub(r'<[^>]*>', ' ', t)).split())


def source(num):
    info = SOURCES[str(num)]
    f = RAW / str(num)
    if not f.exists() and '--fetch' in sys.argv:
        time.sleep(2)
        with urllib.request.urlopen(info['url'],timeout=40) as r:
            data = r.read(10_000_000)
        if not (data.startswith(b'%PDF-') and b'%%EOF' in data[-1024:] or
                (num == 35 and 'Deposit facility Main refinancing' in plain(data)) or
                ('Euro indicators' in plain(data) and 'Government debt (million euro)' in plain(data))):
            raise ValueError(f'not a release: {num}')
        RAW.mkdir(parents=True,exist_ok=True)
        with f.open('xb') as out: out.write(data)
    b = f.read_bytes()
    if b.startswith(b'%PDF-'):
        if hashlib.sha256(b).hexdigest()!=info['sha256']: raise ValueError(f'changed PDF [{num}]')
        txt=subprocess.check_output(['pdftotext','-raw','-enc','UTF-8',str(f),'-']).decode('utf8')
        return [' '.join(p.split()) for p in txt.split('\f')]
    return [plain(b)]


def fiscal(num, date):
    pages = source(num)
    fiscal_year, edition = date.year-1, 1 if date.month==4 else 2
    heading = pages[0].lower()
    label = ['','first','second'][edition]
    if (date.strftime('%d %B %Y').lower() not in heading or
            not re.search(f'deficit and debt data for {fiscal_year} .{{0,4}}{label} notification',heading)):
        raise ValueError(('edition',num,heading[:170]))
    for iso,name in COUNTRIES.items():
        matches = [(page,part) for page,p in enumerate(pages,1) for part in p.split(name+' GDP mp ')[1:]]
        if len(matches)!=1: raise ValueError((num,name,len(matches)))
        page,part=matches[0]
        block=part[:500].replace('−','-').replace('‑','-')
        ratio=r'% of GDP\)? ((?:[+-]?\d+\.\d+ ){3}[+-]?\d+\.\d+)'
        def field(word):
            m=re.search('Government '+word+r'.{0,110}?'+ratio,block)
            if not m: raise ValueError((num,name,word,block[:380]))
            return float(m[1].split()[-1])
        balance, debt=field('deficit'),field('debt')
        if not (-50<balance<30 and 0<debt<300): raise ValueError((num,iso,balance,debt))
        yield dict(iso=iso,fy=fiscal_year,date=date.isoformat(),edition=edition,balance=balance,debt=debt,
                   src=num,page=page if len(pages)>1 else None, caution=iso in RESERVATIONS.get(num,'').split())


def rates():
    # The ECB table suppresses repeated years in some rows. Superscripts are notes, not dates.
    rows = (RAW/'35').read_text('utf8').split('<tbody>')[-1].split('</tbody>')[0]
    year=None
    for tr in re.findall(r'<tr.*?>(.*?)</tr>',rows,re.S):
        cells=[plain(c.encode()) for c in re.findall('<td.*?>(.*?)</td>', tr,re.S)]
        if len(cells)!=6: continue
        if cells[0]: year=int(cells[0])
        if year is None: raise ValueError('ECB table is missing its initial year')
        if year<2008: break
        day,month,*_=cells[1].split()
        date=dt.datetime.strptime(f'{year} {day} {month[:3]}','%Y %d %b').date()
        # Seed January 2009 with the carry-in rate; cover user-set cutoffs beyond May 2026.
        if date<dt.date(2008,12,10): break
        if date<=dt.date(2026,12,26): yield dict(date=date.isoformat(),rate=float(cells[2].replace('−','-')))


def prepare():
    source(35)
    rows=[r for num,v in SOURCES.items() if 'date' in v for r in fiscal(int(num),dt.date.fromisoformat(v['date']))]
    rows.sort(key=lambda x:(x['date'],x['iso']))
    expected={(c,y,e) for c in COUNTRIES for y in range(2008,2026) for e in (1,2)}
    actual=[(x['iso'],x['fy'],x['edition']) for x in rows]
    if len(actual)!=len(expected) or set(actual)!=expected: raise ValueError('incomplete or duplicate fiscal keys')
    bank=sorted(rates(),key=lambda v:v['date'])
    if len(bank)!=len(set(x['date'] for x in bank)) or not bank:raise ValueError('ECB key check')
    return dict(countries=COUNTRIES,rows=rows,rates=bank)



def enrich(rows):
    # Keep both annual amounts from the SAME issue: no revision sneaks into a growth rate.
    from itertools import product
    out={}; pages={}
    for r in rows:
        num=r['src']; iso=r['iso']
        if num not in pages: pages[num]=source(num)
        block=pages[num][(r['page'] or 1)-1].split(COUNTRIES[iso]+' GDP mp ')[1][:500]
        chunks=block.split('(million euro) ')[1].split(' Government')[0].split()
        # PDF text loses cell boundaries. Accept only a unique set of four grouped amounts.
        candidates=[]
        for widths in product((2,3),repeat=4):
            if sum(widths)!=len(chunks):continue
            values=[]; start=0
            for width in widths:
                cell=' '.join(chunks[start:start+width]);start+=width
                if not re.fullmatch(r'[1-9]\d{0,2}(?: \d{3}){1,2}',cell):break
                values.append(int(cell.replace(' ','')))
            if len(values)==4 and all(.6 < b/a < 1.6 for a,b in zip(values,values[1:])):candidates.append(values)
        if len(candidates)!=1:raise ValueError((num,iso,chunks,candidates))
        def ratios(field):
            text=block.split('Government '+field)[1].split('% of GDP')[1].lstrip(') ').split()[:4]
            return [float(v) for v in text]
        debt=ratios('debt');rev=ratios('revenue');gdp=candidates[0]
        if debt[-1]!=r['debt']:raise ValueError((num,iso,debt))
        out[f"{iso}:{r['fy']}:{r['edition']}"]=dict(src=num,gdp=gdp[-1],priorGDP=gdp[-2],priorDebt=debt[-2],revenue=rev[-1])
    return out

if __name__=='__main__':
    result=prepare()
    target=Path('data/panel.json')
    if target.exists() and json.loads(target.read_text('utf8'))!=result:
        raise SystemExit('Source or parser drift: no replacement written; investigate before updating.')
    if not target.exists(): target.write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n','utf8')
    context=enrich(result['rows']);target=Path('data/context.json')
    if target.exists() and json.loads(target.read_text('utf8'))!=context:raise SystemExit('Enrichment drift')
    if not target.exists():target.write_text(json.dumps(context,indent=1)+'\n','utf8')
    print(len(context),'enriched vintages verified')
    print(len(result['rows']),'fiscal rows,',len(result['rates']),'ECB effective dates; frozen panel OK')