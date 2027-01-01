#!/usr/bin/env node
/* Packt GT_ROAD aus einer Overpass-Antwort entlang der ganzen Gotthard-GPX
   (Nordrampe ab Andermatt und Südrampe/Tremola). Die Südrampe allein
   (bbox ca. 46.52–46.58 N) reicht nicht: OSM surface=sett liegt auch ab km 9.41.
   Nutzung:
     curl -sS -A IndoorWatt/0.17.19 -X POST 'https://overpass-api.de/api/interpreter' \
       --data-urlencode 'data=[out:json][timeout:90];(way["highway"](46.45,8.50,46.68,8.65););out geom;' \
       > /tmp/gotthard-osm.json
     node tools/gen-gotthard-road.js [/tmp/gotthard-osm.json]
   Schreibt src/js/33-gfx-gpx-strasse-daten.js (surface=sett/cobblestone → Pflaster).
   Laufzeit: gtApplyRoad mappt die 5-m-Samples nach GPX-Distanz; der 2-km-Auslauf ist Asphalt. */
'use strict';
const fs=require('fs'), path=require('path');
const ROOT=path.join(__dirname,'..');
const osmPath=process.argv[2]||'/tmp/tremola-osm.json';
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
function distPtSeg(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1; let t=((px-ax)*dx+(py-ay)*dy)/l2; t=Math.max(0,Math.min(1,t)); return Math.hypot(px-(ax+t*dx),py-(ay+t*dy))}
function llxy(la,lo){return [(lo-pts[0][1])*kx,(la-pts[0][0])*ky]}
const segs=[];
for(const e of osm.elements){const tags=e.tags||{}; if(!tags.surface) continue;
  const surf=String(tags.surface).toLowerCase();
  const code=/^(sett|cobblestone|unhewn_cobblestone)$/.test(surf)?1:/concrete/.test(surf)?2:0;
  const g=e.geometry||[];
  for(let i=0;i<g.length-1;i++){const a=llxy(g[i].lat,g[i].lon),b=llxy(g[i+1].lat,g[i+1].lon); segs.push({a,b,code,hw:tags.highway||'',lanes:+tags.lanes||0,width:parseFloat(tags.width)||0})}}
const surf=new Uint8Array(NR), half=new Uint8Array(NR), mark=new Uint8Array(NR);
let settN=0,aspN=0,conN=0;
for(let i=0;i<NR;i++){let best=1e9,code=0,lanes=2,width=0,hw='';
  for(const s of segs){const d=distPtSeg(mx[i],my[i],s.a[0],s.a[1],s.b[0],s.b[1]); if(d<best){best=d;code=s.code;lanes=s.lanes;width=s.width;hw=s.hw}}
  if(best>18){surf[i]=0;half[i]=32;mark[i]=2;aspN++;continue}
  surf[i]=code; if(code===1)settN++; else if(code===2)conN++; else aspN++;
  let h=width>0?width/2:(lanes>=2?3.2:(lanes===1?2.7:3.15));
  if(/^(track|path|service)$/.test(hw)) h=Math.min(h,2.2);
  if(h<2.4)h=2.4; if(h>4.2)h=4.2; half[i]=Math.round(h*10); mark[i]=code===1?1:2}
const hf=Float32Array.from(half,v=>v/10), lim=.05;
for(let pass=0;pass<4;pass++){for(let i=1;i<NR;i++){if(hf[i]>hf[i-1]+lim)hf[i]=hf[i-1]+lim; if(hf[i]<hf[i-1]-lim)hf[i]=hf[i-1]-lim}
  for(let i=NR-2;i>=0;i--){if(hf[i]>hf[i+1]+lim)hf[i]=hf[i+1]+lim; if(hf[i]<hf[i+1]-lim)hf[i]=hf[i+1]-lim}}
for(let i=0;i<NR;i++) half[i]=Math.round(hf[i]*10);
const b64=s=>Buffer.from(s).toString('base64');
const stamp=(osm.osm3s&&osm.osm3s.timestamp_osm_base)||new Date().toISOString();
const out=`/* ========== v0.17.19: Gotthard-Fahrbahnbelag aus OSM ==========
   Quelle: OpenStreetMap way tags surface/lanes/width entlang der GPX (ODbL).
   surface=sett|cobblestone → Pflaster (1), concrete → 2, sonst Asphalt (0).
   Abfrage: Overpass ways mit highway entlang der ganzen Gotthard-GPX
   (Nord- und Südrampe; bbox ca. 46.45–46.68 N, 8.50–8.65 E), Stand osm3s ${stamp}.
   Die frühere Südrampen-Box allein lässt das Nord-Pflaster ab km 9.41 weg.
   Neu erzeugen: node tools/gen-gotthard-road.js
   surf/rw/mk: Base64 von Uint8 je 5-m-Sample; rw = Halbbreite×10 dm.
   gtApplyRoad liest die Samples nach GPX-Distanz; Auslauf nach dem Ziel = Asphalt. */
var GT_ROAD={"n":${NR},"seg":${SEG},"sett":${settN},"asp":${aspN},"conc":${conN},"src":"OSM Overpass surface=sett|cobblestone|asphalt|concrete (ODbL)","surf":"${b64(surf)}","rw":"${b64(half)}","mk":"${b64(mark)}"};
`;
fs.writeFileSync(path.join(ROOT,'src/js/33-gfx-gpx-strasse-daten.js'), out);
console.log({NR,settN,aspN,conN,out:path.join(ROOT,'src/js/33-gfx-gpx-strasse-daten.js')});
