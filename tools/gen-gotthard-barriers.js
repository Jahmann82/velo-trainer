#!/usr/bin/env node
/* Packt GT_BAR aus Overpass-Antwort (barrier=guard_rail|wall|retaining_wall|kerb).
   Nutzung:
     curl -sS -A IndoorWatt/0.17.21 -X POST 'https://overpass.openstreetmap.fr/api/interpreter' \
       --data-urlencode 'data=[out:json][timeout:120];(way["barrier"~"guard_rail|wall|retaining_wall|kerb"](46.45,8.50,46.68,8.65););out geom;' \
       > /tmp/gotthard-barriers.json
     node tools/gen-gotthard-barriers.js [/tmp/gotthard-barriers.json]
   Schreibt src/js/33-gfx-gpx-strasse-barrieren.js. */
'use strict';
const fs=require('fs'), path=require('path');
const ROOT=path.join(__dirname,'..');
const osmPath=process.argv[2]||'/tmp/gotthard-barriers.json';
const osm=JSON.parse(fs.readFileSync(osmPath,'utf8'));
const js=fs.readFileSync(path.join(ROOT,'src/js/09-routen-plaene.js'),'utf8');
const gpxMatch=js.match(/"gotthard":\{"name":"[^"]+","src":"[^"]+","d":"([^"]+)"\}/);
if(!gpxMatch) throw new Error('gotthard GPX fehlt');
function decPts(s){var a=s.split(',').map(Number),p=[],q=[0,0,0];for(var i=0;i+2<a.length;i+=3){q=[q[0]+a[i],q[1]+a[i+1],q[2]+a[i+2]];p.push([q[0]/1e5,q[1]/1e5,q[2]/10])}return p}
const pts=decPts(gpxMatch[1]), SEG=5;
const lat0=pts[0][0]*Math.PI/180,kx=Math.cos(lat0)*111320,ky=110540;
const P=[],cum=[0];
pts.forEach(q=>{const x=(q[1]-pts[0][1])*kx,y=(q[0]-pts[0][0])*ky,l=P[P.length-1];if(!l||Math.hypot(x-l[0],y-l[1])>.5)P.push([x,y]);});
for(let i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
const L=cum[cum.length-1], NR=Math.floor(L/SEG);
const mx=new Float32Array(NR), my=new Float32Array(NR); let k=0;
for(let i=0;i<NR;i++){const d=Math.min(L,i*SEG); while(k<P.length-2&&cum[k+1]<d)k++;
  const t=(d-cum[k])/((cum[k+1]-cum[k])||1); mx[i]=P[k][0]+(P[k+1][0]-P[k][0])*t; my[i]=P[k][1]+(P[k+1][1]-P[k][1])*t}
const rx=new Float32Array(NR), ry=new Float32Array(NR);
for(let i=0;i<NR;i++){const j=Math.min(NR-1,i+1),dx=mx[j]-mx[i],dy=my[j]-my[i],l=Math.hypot(dx,dy)||1; rx[i]=dy/l; ry[i]=-dx/l}
function distPtSeg(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1; let t=((px-ax)*dx+(py-ay)*dy)/l2; t=Math.max(0,Math.min(1,t)); const qx=ax+t*dx,qy=ay+t*dy; return [Math.hypot(px-qx,py-qy),qx,qy]}
function llxy(la,lo){return [(lo-pts[0][1])*kx,(la-pts[0][0])*ky]}
const guard=new Uint8Array(NR), wall=new Uint8Array(NR), kerb=new Uint8Array(NR);
for(const e of osm.elements||[]){
  const tags=e.tags||{}, b=tags.barrier, g=e.geometry||[];
  if(!b||g.length<2) continue;
  const kind=b==='guard_rail'?'guard':(b==='kerb'?'kerb':'wall');
  if(!(b==='guard_rail'||b==='wall'||b==='retaining_wall'||b==='kerb')) continue;
  const segs=[];
  for(let i=0;i<g.length-1;i++){const a=llxy(g[i].lat,g[i].lon),bb=llxy(g[i+1].lat,g[i+1].lon); segs.push([a[0],a[1],bb[0],bb[1]])}
  const lim=kind==='guard'?8:(kind==='kerb'?6:18);
  for(let i=0;i<NR;i++){
    let best=1e9,side=0,qx=0,qy=0;
    for(const s of segs){const d=distPtSeg(mx[i],my[i],s[0],s[1],s[2],s[3]); if(d[0]<best){best=d[0];qx=d[1];qy=d[2]; side=((qx-mx[i])*rx[i]+(qy-my[i])*ry[i])>=0?1:2}}
    if(best<=lim){const arr=kind==='guard'?guard:(kind==='kerb'?kerb:wall); arr[i]=arr[i]|side}
  }
}
const pack=new Uint8Array(NR);
for(let i=0;i<NR;i++) pack[i]=(guard[i]&3)|((wall[i]&3)<<2)|((kerb[i]&3)<<4);
const b64=Buffer.from(pack).toString('base64');
const stamp=(osm.osm3s&&osm.osm3s.timestamp_osm_base)||new Date().toISOString();
const out=`/* ========== v0.17.21: Gotthard-Barrieren aus OSM ==========
   Quelle: OpenStreetMap barrier=guard_rail|wall|retaining_wall|kerb entlang der GPX (ODbL).
   Abfrage: Overpass bbox 46.45–46.68 N, 8.50–8.65 E, Stand osm3s ${stamp}.
   bar: Base64 Uint8 je 5-m-Sample: bits0-1 guard_rail Seite (1=+rechts,2=-links,3=beide),
   bits2-3 wall/retaining_wall, bits4-5 kerb. Seite = Vorzeichen der rechten Normalen.
   Neu erzeugen: node tools/gen-gotthard-barriers.js */
var GT_BAR={"n":${NR},"seg":${SEG},"src":"OSM Overpass barrier=guard_rail|wall|retaining_wall|kerb (ODbL)","bar":"${b64}"};
`;
fs.writeFileSync(path.join(ROOT,'src/js/33-gfx-gpx-strasse-barrieren.js'), out);
console.log({NR,guard:guard.reduce((a,v)=>a+(v?1:0),0),wall:wall.reduce((a,v)=>a+(v?1:0),0),kerb:kerb.reduce((a,v)=>a+(v?1:0),0)});
