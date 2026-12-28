// Orthographic dot raster. Coastlines: Natural Earth 1:110m. The halo is a locator, not a data series.
const shores=readData('land');
function drawWorld(){
 const canvas=$('#world');if(!canvas)return;
 const ctx=canvas.getContext('2d'),W=600,H=370,rad=Math.PI/180;
 canvas.width=2*W;canvas.height=2*H;ctx.scale(2,2);
 const X=313,Y=184,R=160;
 const lat0=34*rad,lon0=-13;
 function project(lon,lat){const a=(lon-lon0)*rad,b=lat*rad,c=Math.cos(b),s=Math.sin(b),d=Math.cos(a)*c;
  return [X+R*c*Math.sin(a),Y-R*(Math.cos(lat0)*s-Math.sin(lat0)*d),Math.sin(lat0)*s+Math.cos(lat0)*d]}
 function ring(x,y,r,col,w=1){ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()}
 const wash=ctx.createRadialGradient(X+65,Y-65,0,X,Y,R+28);
 [[0,'#123429'],[.67,'#0d2522'],[.85,'#092222'],[.86,'#366b452e'],[1,'#18392900']].forEach(([i,c])=>wash.addColorStop(i,c));ctx.fillStyle=wash;ctx.fillRect(0,0,W,H);
 for(let i=0;i<360;i+=2){let a=i*rad,k=i%30===0?9:i%10===0?5:2;ctx.beginPath();ctx.moveTo(X+Math.cos(a)*(R+12),Y+Math.sin(a)*(R+12));ctx.lineTo(X+Math.cos(a)*(R+12+k),Y+Math.sin(a)*(R+12+k));ctx.strokeStyle=i%30?'#345950':'#83b79b';ctx.lineWidth=.8;ctx.stroke()}
 ring(X,Y,R,'#6dab7d',.9);ring(X,Y,R+6,'#294d43',.8);
 function line(points){ctx.beginPath();let active=false;for(const [x,y,z] of points){if(z<0){active=false;continue}if(active)ctx.lineTo(x,y);else ctx.moveTo(x,y);active=true}ctx.strokeStyle='#468b784f';ctx.lineWidth=.65;ctx.stroke()}
 for(let a=-180;a<180;a+=15)line(seq(-90,90).map(b=>project(a,b)));
 for(let b=-75;b<90;b+=15)line(seq(-180,180).map(a=>project(a,b)));
 for(let b=-70;b<90;b+=1.03){
  const xs=[];for(const poly of shores){let p=poly.at(-1);for(const q of poly){if((p[1]>b)!==(q[1]>b))xs.push(p[0]+(b-p[1])*(q[0]-p[0])/(q[1]-p[1]));p=q}}
  xs.sort((a,c)=>a-c);const dx=1.02/Math.cos(b*rad);
  for(let j=0;j<xs.length-1;j+=2)for(let a=Math.ceil(xs[j]/dx)*dx;a<xs[j+1];a+=dx){let [x,y,z]=project(a,b);if(z<0)continue;
   const lit=z*(1-Math.min(1,Math.abs(y-115)/285)*.78);ctx.fillStyle=`rgba(${Math.round(60+107*lit)},${Math.round(151+90*lit)},${Math.round(152-49*lit)},${.46+.5*lit})`;
   ctx.beginPath();ctx.arc(x,y,.45+z*.62,0,7);ctx.fill()
  }
 }
 const e=events[st.case],fr=e.iso==='FR',el=e.iso==='EL',[px,py]=el?project(23.73,37.98):fr?project(2.35,48.86):project(-3.7,40.42);
 ctx.strokeStyle='#99fcef84';ctx.lineWidth=.75;ctx.setLineDash([2,4]);ctx.beginPath();ctx.moveTo(X-R-31,py);ctx.lineTo(X+R+27,py);ctx.moveTo(px,12);ctx.lineTo(px,H-12);ctx.stroke();ctx.setLineDash([]);
 for(let r of [9,17,27])ring(px,py,r,`rgba(191,255,103,${.9-r/40})`,.9);
 ctx.fillStyle='#ceff73';ctx.shadowColor='#b9ff46';ctx.shadowBlur=16;ctx.beginPath();ctx.arc(px,py,4.2,0,7);ctx.fill();ctx.shadowBlur=0;
 ctx.beginPath();ctx.moveTo(px+5,py-4);ctx.lineTo(px+70,py-61);ctx.lineTo(553,py-61);ctx.strokeStyle='#bdff68';ctx.stroke();
 ctx.fillStyle='#c4ff7a';ctx.font='bold 14px "JetBrains Mono",monospace';ctx.fillText(el?'ATHENS · EL':fr?'PARIS · FR':'MADRID · ES',449,py-69);
 ctx.fillStyle='#bee1dc';ctx.font='12px "JetBrains Mono",monospace';ctx.fillText('FY '+e.fy,469,py-42);
 ctx.strokeStyle='#65b4a157';ctx.beginPath();ctx.ellipse(X,Y,R+87,R*.34,-.39,0,Math.PI*2);ctx.stroke();
}