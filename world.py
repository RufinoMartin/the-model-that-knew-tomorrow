"""Global teaching panel. Run --check for offline consistency; --refresh-check re-reads the cited public sources without replacing the snapshot."""
import json, re, sys, math, datetime, urllib.request
from pathlib import Path
countries={'AR': 'Argentina', 'AU': 'Australia', 'AT': 'Austria', 'BE': 'Belgium', 'BR': 'Brazil', 'CL': 'Chile', 'FI': 'Finland', 'FR': 'France', 'DE': 'Germany', 'EL': 'Greece', 'IE': 'Ireland', 'IT': 'Italy', 'JP': 'Japan', 'LU': 'Luxembourg', 'NL': 'Netherlands', 'NZ': 'New Zealand', 'PT': 'Portugal', 'RU': 'Russia', 'ES': 'Spain', 'CH': 'Switzerland', 'US': 'United States'}
codes={'AR': 'ARG', 'AU': 'AUS', 'AT': 'AUT', 'BE': 'BEL', 'BR': 'BRA', 'CL': 'CHL', 'FI': 'FIN', 'FR': 'FRA', 'DE': 'DEU', 'EL': 'GRC', 'IE': 'IRL', 'IT': 'ITA', 'JP': 'JPN', 'LU': 'LUX', 'NL': 'NLD', 'NZ': 'NZL', 'PT': 'PRT', 'RU': 'RUS', 'ES': 'ESP', 'CH': 'CHE', 'US': 'USA'}
sources={'AR': 174, 'AU': 175, 'AT': 176, 'BE': 177, 'BR': 178, 'CL': 179, 'FI': 180, 'FR': 181, 'DE': 182, 'EL': 155, 'IE': 183, 'IT': 184, 'JP': 185, 'LU': 186, 'NL': 187, 'NZ': 188, 'PT': 189, 'RU': 156, 'ES': 190, 'CH': 191, 'US': 192}
scale='Aaa Aa1 Aa2 Aa3 A1 A2 A3 Baa1 Baa2 Baa3 Ba1 Ba2 Ba3 B1 B2 B3 Caa1 Caa2 Caa3 Ca C'.split()
fields=['GGXCNL_NGDP','GGXWDG_NGDP','NGDP','GGR_NGDP']
end='2026-12-26'

def ratings(iso,data):
    text=data.decode('utf8')
    if 'Rating: '+countries[iso]+' Credit Rating' not in text:raise ValueError(iso)
    tab=next(t for t in text.split('id="moodys">',1)[1].split('<table') if 'Rating(Outlook)' in t).split('</table>')[0]
    head=' '.join(re.sub('<[^>]+>', ' ',tab.split('<tbody>')[0]).split())
    if 'Moody' not in text.split('Rating(Outlook)')[0][-1300:] or 'Long term Rating' not in head or 'Foreign currency' not in head:raise ValueError(head[:130])
    rows=[]
    for tr in tab.split('<tbody>')[1].split('</tr>'):
        if '<td>' not in tr:continue
        cells=re.findall(r'<td>(.*?)</td>',tr)
        if len(cells)!=8:raise ValueError(iso)
        day,value=cells[:2]
        if not day or not value or day>end or value.startswith('('):continue
        grade=value.split()[0];datetime.date.fromisoformat(day)
        if day<'2008' and grade not in scale:continue
        if (iso,day,grade)==('PT','2013-07-26','NP'):continue
        if grade not in scale:raise ValueError((iso,day,grade))
        rows.append([day,grade])
    assert len(set(day for day,_ in rows))==len(rows)
    ordered=sorted(rows);anchor=[r for r in ordered if r[0]<'2008'][-1];out=[anchor]
    for day,grade in ordered:
        if day>='2008' and grade!=out[-1][1]:out.append([day,grade])
    if iso=='RU':
        assert out[-1]==['2022-03-06','Ca']
        out.append(['2022-03-31',None]) # Withdrawal reported separately; not a numeric grade.
    return out

def fiscal(data):
    d=json.loads(data)['data'];struct,=d['structures'];ds,=d['dataSets']
    assert 'WEO_2026_APR_VINTAGE' in struct['links'][0]['urn']
    series=struct['dimensions']['series'];years=struct['dimensions']['observation'][0]['values']
    assert [a['id'] for a in series]==['COUNTRY','INDICATOR','FREQUENCY']
    assert len(ds['series'])==len(countries)*len(fields)
    vals={}
    for encoded,record in ds['series'].items():
        iso,key,freq=[axis['values'][int(idx)]['id'] for idx,axis in zip(encoded.split(':'),series,strict=True)]
        assert freq=='A'
        for ix,obs in record['observations'].items():
            y=int(years[int(ix)]['value']);k=(iso,y,key)
            if 2007<=y<=2025:
                assert k not in vals and math.isfinite(float(obs[0]));vals[k]=float(obs[0])
    return {c:[[vals[codes[c],y,f] for f in fields] for y in range(2007,2026)] for c in countries}

def make(fetch):
    return dict(countries=countries,codes=codes,grades=scale,start='2008-01-01',end=end,src=sources,
                history={c:ratings(c,fetch(sources[c])) for c in countries},fields=fields,weo=fiscal(fetch(170)))

if __name__=='__main__':
    world=json.loads(Path('data/world.json').read_text('utf8'));refs=json.loads(Path('data/sources.json').read_text('utf8'))
    assert world['countries']==countries and world['codes']==codes and world['src']==sources and world['fields']==fields
    for iso in countries:
        assert len(world['weo'][iso])==19 and refs[str(sources[iso])]['url'].startswith('https://countryeconomy.com/ratings/')
    if '--refresh-check' in sys.argv:
        def fetch(i):
            with urllib.request.urlopen(refs[str(i)]['url'],timeout=25) as response:return response.read(2000000)
        assert make(fetch)==world,'Source drift: investigate the affected series; no snapshot replaced.'
        print('Public source reconstruction matched')
    print('Offline identity and release coverage OK')
