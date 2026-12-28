"""Open-book checks, independently transcribed from national tables and ECB rate history."""
import json, unittest
from pathlib import Path
from collections import Counter

class DataTest(unittest.TestCase):
    def test_snapshots(self):
        path = Path('data/panel.json')
        self.assertTrue(path.exists(), 'missing fiscal release panel')
        d = json.loads(path.read_text(encoding='utf8'))
        records = d['rows']
        countries='AT BE DE EL ES FI FR IE IT LU NL PT'.split()
        self.assertEqual(Counter((x['iso'],x['fy'],x['edition']) for x in records),
                         Counter((c,y,e) for c in countries for y in range(2008,2026) for e in (1,2)))
        for x in records:
            self.assertEqual(x['fy']+1,int(x['date'][:4]))
            self.assertIn(int(x['date'][5:7]), [4] if x['edition']==1 else [10,11])
        sp = [x for x in records if x['iso']=='ES' and x['fy'] in (2011,2024,2025)]
        self.assertEqual([(x['date'],x['balance'],x['debt']) for x in sp[:5]], [
            ('2012-04-23',-8.5,68.5),('2012-10-22',-9.4,69.3),
            ('2025-04-22',-3.2,101.8),('2025-10-21',-3.2,101.6),('2026-04-22',-2.4,100.7)])
        self.assertEqual([x['date'] for x in d['rates']], sorted(set(x['date'] for x in d['rates'])))
        for t,v in [('2012-05-01',0.25),('2018-05-01',-0.4),('2025-05-01',2.25)]:
            self.assertEqual([x['rate'] for x in d['rates'] if x['date']<=t][-1],v)

if __name__=='__main__': unittest.main()
