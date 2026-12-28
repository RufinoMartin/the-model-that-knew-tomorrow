"""Verify all point-in-time enrichments, including million-euro group boundaries."""
from pathlib import Path
import json
load=lambda name:json.loads(Path('data/'+name+'.json').read_text('utf8'))
context=load('context'); rows=load('panel')['rows']; keys=set()
for r in rows:
    key=f"{r['iso']}:{r['fy']}:{r['edition']}"; keys.add(key); v=context[key]
    assert v['src']==r['src'] and 0<v['revenue']<100 and 0<v['priorDebt']<300
    assert 0.7 < v['gdp']/v['priorGDP'] < 1.5
assert keys==set(context) and len(keys)==432
for key,expected in {'ES:2011:1':(1051342,1073383,61.2,35.1),'FR:2011:1':(1937261,2000609,82.3,50.7),
                     'ES:2016:2':(1079998,1118522,99.4,37.7),'ES:2024:1':(1498324,1591627,105.1,42.3),
                     'EL:2023:1':(206620,220303,172.7,48.9),'NL:2023:1':(958549,1034086)}.items():
    actual=tuple(context[key][col] for col in ('priorGDP','gdp','priorDebt','revenue'))
    assert actual[:len(expected)]==expected,(key,actual)
print('PASS 432 release-specific enrichment keys, all five cases and Dutch GDP boundary')
