"""Independent reconstruction: SQL time filter + 40-digit Decimal normal equations with pivoting."""
import json, sqlite3, subprocess, itertools
from decimal import Decimal as D, getcontext
from pathlib import Path
getcontext().prec=40
panel=json.loads(Path('data/panel.json').read_text('utf8'))
con=sqlite3.connect(':memory:')
con.executescript('CREATE TABLE fiscal(iso, fy, published, bal, debt, edition); CREATE TABLE ecb(effective, rate);')
con.executemany('INSERT INTO fiscal VALUES(:iso,:fy,:date,:balance,:debt,:edition)',panel['rows'])
con.executemany('INSERT INTO ecb VALUES(:date,:rate)',panel['rates'])
records=list(con.execute('''SELECT f.iso, f.fy+1 AS year, f.bal,f.debt,s.bal,s.debt,y.bal,y.debt,
  (SELECT rate FROM ecb WHERE effective<=(f.fy+1)||'-05-01' ORDER BY effective DESC LIMIT 1)
  FROM fiscal f JOIN fiscal s ON f.iso=s.iso AND f.fy=s.fy AND s.edition=2
  JOIN fiscal y ON f.iso=y.iso AND f.fy+1=y.fy AND y.edition=1
  WHERE f.published<=(f.fy+1)||'-05-01' AND s.published>(f.fy+1)||'-05-01'
  ORDER BY year, f.iso'''))
assert len(records)==12*17
modes=['first','second','future']
cs=list(itertools.product([2012,2016,2018,2020,2022],modes,modes,[True,False]))
script="const l=require('./src/engine.js')(require('./data/panel.json'));console.log(JSON.stringify("+json.dumps(cs)+".map(x=>l.run(...x).test.map(r=>[r.iso,r.year,r.pred]))))"
results=json.loads(subprocess.check_output(['node','-e',script]))
count=0
for (split,a,b,on),predictions in zip(cs,results,strict=True):
    train=[];test=[]
    for iso,year,*vals in records:
        vals=list(map(lambda n:D(str(n)),vals)); off=modes.index(a if year<split else b)*2
        vec=[D(1),vals[off],vals[off+1]/100]+([vals[-1]] if on else [])
        (train if year<split else test).append((iso,year,vec,vals[4]))
    n=len(train[0][2]); cov=[[sum(x[i]*x[j] for _,_,x,_ in train)+D(i==j!=0) for j in range(n)]+[sum(x[i]*y for _,_,x,y in train)] for i in range(n)]
    for i in range(n):
        k=max(range(i,n),key=lambda j:abs(cov[j][i]));cov[k],cov[i]=cov[i],cov[k]
        for j in range(i+1,n):
            f=cov[j][i]/cov[i][i]; cov[j]=[v-f*w for v,w in zip(cov[j],cov[i])]
    beta=[D(0)]*n
    for i in reversed(range(n)):beta[i]=(cov[i][-1]-sum(v*w for v,w in zip(beta,cov[i])))/cov[i][i]
    for (iso,year,x,y),(key,yr,pred) in zip(test,predictions,strict=True):
        assert (iso,year)==(key,yr) and abs(float(sum(v*w for v,w in zip(x,beta)))-pred)<1e-8,(iso,year,a,b,on)
        count+=1
print(f'PASS {len(cs)} fits / {count} predictions against SQLite + Decimal')
