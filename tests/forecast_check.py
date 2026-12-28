"""Independent check: QR via modified Gram-Schmidt, direct SSE search and distances."""
from pathlib import Path
from statistics import fmean,pstdev
from math import dist,fsum,isclose,sqrt,exp
import json,subprocess
load=lambda name:json.loads(Path('data/'+name+'.json').read_text('utf8'))
data=load('panel'); extra=load('context'); spring={(r['iso'],r['fy']):r for r in data['rows'] if r['edition']==1}
def build(year,iso,rich,rate):
    date=f'{year}-05-01'; row=spring[iso,year-1]; label=spring[iso,year]
    assert row['date']<=date<label['date']
    c=extra[f'{iso}:{year-1}:1']; fixed=[row['balance'],row['debt']/100]
    if rate:fixed.append(max((t['date'],t['rate']) for t in data['rates'] if t['date']<=date)[1])
    if rich:fixed.extend([row['debt']-c['priorDebt'],100*(c['gdp']/c['priorGDP']-1),c['revenue']])
    return fixed,label['balance']

def dot(u,v):return fsum(a*b for a,b in zip(u,v,strict=True))
def solve(train,penalty):
    A=[[1]+x for x,y in train]; y=[y for x,y in train]; n=len(A[0]);Q=[];R=[[0.0]*n for _ in range(n)]
    for i in range(1,n):
        row=[0.0]*n;row[i]=sqrt(penalty); A.append(row);y.append(0)
    for i,col in enumerate(zip(*A)):
        for j,q in enumerate(Q):
            R[j][i]=dot(q,col);col=[v-R[j][i]*u for u,v in zip(q,col)]
        R[i][i]=sqrt(dot(col,col));Q.append([v/R[i][i] for v in col])
    b=[0.0]*n
    for i in reversed(range(n)): b[i]=(dot(Q[i],y)-dot(b,R[i]))/R[i][i]
    return lambda x:dot([1]+x,b)

def cart(rows,d):
    def loss(rows):
        avg=fmean(y for x,y in rows);return fsum((y-avg)**2 for x,y in rows)
    best=loss(rows); groups=None
    if d:
        for i in range(len(rows[0][0])):
            values=sorted(set(x[i] for x,y in rows))
            for a,b in zip(values,values[1:]):
                mid=(a+b)/2; left=[r for r in rows if r[0][i]<=mid];right=[r for r in rows if r[0][i]>mid]
                if min(len(left),len(right))<4:continue
                cost=loss(left)+loss(right)
                if cost<best-1e-9:groups=(left,right,i,mid);best=cost
    if not groups:return lambda x:fmean(y for _,y in rows)
    left,right,i,mid=groups; low,high=cart(left,d-1),cart(right,d-1)
    return lambda x:(low if x[i]<=mid else high)(x)

program="""const s=require('./src/science')(require('./src/engine')(require('./data/panel.json')),require('./data/context.json'),require('./data/world.json'));
const a=process.argv.slice(1).map(Number),z=s.compare(...a);
console.log(JSON.stringify([z.models.map(m=>[m.mae,m.rmse,m.bias,z.test.map(t=>m.predict(t.x))]),require('./data/actions.json').map(e=>s.ordinal(s.snapshot(e).base,1.5).p)]))"""
def global_row(y,c,rich,rate):
    assert not rate
    v=world['weo'][c];prior,feature,target=v[y-2009:y-2006]
    b,d,g,r=feature
    return ([b,d/100]+([d-prior[1],(g/prior[2]-1)*100,r] if rich else []),target[0])
world=load('world');count=0
for args in [(2018,1,1,1,7,3,0),(2018,1,0,1,7,3,0),(2012,0,1,10,3,2,0),(2025,1,1,100,13,5,0),
             (2018,1,0,1,7,3,1),(2022,0,0,10,3,4,1)]:
    split,rich,rate,penalty,k,depth,global_mode=args
    keys=sorted((world if global_mode else data)['countries']); row=global_row if global_mode else build
    got,ordinal=json.loads(subprocess.check_output(['node','-e',program,*map(str,args)]))
    rows=[row(y,c,rich,rate) for y in range(2009,2026) for c in keys]
    cut=(split-2009)*len(keys); train,test=rows[:cut],rows[cut:]
    sd=list(map(pstdev,zip(*(x for x,y in train))))
    def scale(v):return [x/d for x,d in zip(v,sd)]
    def knn(query):return fmean(y for x,y in sorted(train,key=lambda r:dist(scale(query),scale(r[0])))[:k])
    models=[lambda x:x[0],solve(train,0),solve(train,penalty),knn,cart(train,depth)]
    for j,model in enumerate(models):
        errors=[]
        for i,(x,y) in enumerate(test):
            pred=model(x);errors.append(pred-y);count+=1
            assert isclose(pred,got[j][3][i],abs_tol=1e-8),(args,j,i,pred,got[j][3][i])
        scores=[fmean(map(abs,errors)),sqrt(fmean(v*v for v in errors)),fmean(errors)]
        assert all(abs(a-b)<1e-8 for a,b in zip(scores,got[j][:3]))
    print('PASS',args,'MAE',[round(t[0],3) for t in got])
# Explicit Greek snapshot, independently evaluate cumulative probabilities.
z=(3-1.6)*.38-(161.9-90)*.018+10.8*.11+(100*(220303/206620-1)-4)*.16+8.9*.045-3*.23
p0=1/(1+exp(z+1.5));p01=1/(1+exp(z-1.5))
assert all(abs(a-b)<1e-10 for a,b in zip([p0,p01-p0,1-p01],ordinal[4]))
print('PASS',count,'method predictions and aggregate errors + Greek ordinal case')