/* ========== v0.9 Installation: QR-Code (eingebettet, offline) & App installieren ========== */
var QRC=(function(){
 // QR-Code-Generator, Byte-Modus, Fehlerkorrektur M, Version 1–10 (bis 213 Byte)
 var EC=[0,[10,1,16,0,0],[16,1,28,0,0],[26,1,44,0,0],[18,2,32,0,0],[24,2,43,0,0],[16,4,27,0,0],[18,4,31,0,0],[22,2,38,2,39],[22,3,36,2,37],[26,4,43,1,44]];
 var AL=[0,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
 function gm(x,y){var z=0;for(var i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z&255}
 function rsDiv(n){var r=[],i,j,root=1;for(i=0;i<n-1;i++)r.push(0);r.push(1);for(i=0;i<n;i++){for(j=0;j<n;j++){r[j]=gm(r[j],root);if(j+1<n)r[j]^=r[j+1]}root=gm(root,2)}return r}
 function rsRem(d,dv){var r=dv.map(function(){return 0});d.forEach(function(b){var f=b^r.shift();r.push(0);dv.forEach(function(c,i){r[i]^=gm(c,f)})});return r}
 function utf8(s){var o=[],t=unescape(encodeURIComponent(s));for(var i=0;i<t.length;i++)o.push(t.charCodeAt(i));return o}
 function make(text,forceMask){
  var d=utf8(text),v,e,cap,ccb;
  for(v=1;v<=10;v++){e=EC[v];cap=e[1]*e[2]+e[3]*e[4];ccb=v<10?8:16;if(4+ccb+8*d.length<=cap*8)break}
  if(v>10)throw new Error('Text zu lang für QR');
  var bits=[];function ab(val,n){for(var i=n-1;i>=0;i--)bits.push((val>>>i)&1)}
  ab(4,4);ab(d.length,ccb);d.forEach(function(b){ab(b,8)});ab(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
  var dat=[],i,j;for(i=0;i<bits.length;i+=8){var b=0;for(j=0;j<8;j++)b=(b<<1)|bits[i+j];dat.push(b)}
  for(i=0;dat.length<cap;i++)dat.push(i%2?0x11:0xEC);
  var blocks=[],ecs=[],dv=rsDiv(e[0]),k=0;
  for(i=0;i<e[1]+e[3];i++){var len=i<e[1]?e[2]:e[4],blk=dat.slice(k,k+len);k+=len;blocks.push(blk);ecs.push(rsRem(blk,dv))}
  var all=[],mx=Math.max(e[2],e[4]);for(i=0;i<mx;i++)blocks.forEach(function(bl){if(i<bl.length)all.push(bl[i])});
  for(i=0;i<e[0];i++)ecs.forEach(function(ec){all.push(ec[i])});
  var n=17+4*v,M=[],F=[];for(i=0;i<n;i++){M.push([]);F.push([]);for(j=0;j<n;j++){M[i].push(false);F[i].push(false)}}
  function set(x,y,dk){M[y][x]=dk;F[y][x]=true}
  for(i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  [[3,3],[n-4,3],[3,n-4]].forEach(function(c){for(var dy=-4;dy<=4;dy++)for(var dx=-4;dx<=4;dx++){var x=c[0]+dx,y=c[1]+dy;if(x>=0&&x<n&&y>=0&&y<n){var ds=Math.max(Math.abs(dx),Math.abs(dy));set(x,y,ds!==2&&ds!==4)}}});
  var al=AL[v],L=al.length;for(i=0;i<L;i++)for(j=0;j<L;j++){if((i===0&&j===0)||(i===0&&j===L-1)||(i===L-1&&j===0))continue;for(var ay=-2;ay<=2;ay++)for(var ax=-2;ax<=2;ax++)set(al[i]+ax,al[j]+ay,Math.max(Math.abs(ax),Math.abs(ay))!==1)}
  function fmt(mask){var dd=(0<<3)|mask,r=dd;for(var q=0;q<10;q++)r=(r<<1)^((r>>>9)*0x537);var b=((dd<<10)|r)^0x5412,bt=function(q){return((b>>>q)&1)!==0};
   for(q=0;q<=5;q++)set(8,q,bt(q));set(8,7,bt(6));set(8,8,bt(7));set(7,8,bt(8));for(q=9;q<15;q++)set(14-q,8,bt(q));
   for(q=0;q<8;q++)set(n-1-q,8,bt(q));for(q=8;q<15;q++)set(8,n-15+q,bt(q));set(8,n-8,true)}
  fmt(0);
  if(v>=7){var r=v;for(i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);var vb=(v<<12)|r;for(i=0;i<18;i++){var bt=((vb>>>i)&1)!==0,a=n-11+i%3,bb=Math.floor(i/3);set(a,bb,bt);set(bb,a,bt)}}
  var bi=0;for(var right=n-1;right>=1;right-=2){if(right===6)right=5;for(var vert=0;vert<n;vert++)for(j=0;j<2;j++){var x=right-j,up=((right+1)&2)===0,y=up?n-1-vert:vert;if(!F[y][x]&&bi<all.length*8){M[y][x]=((all[bi>>>3]>>>(7-(bi&7)))&1)!==0;bi++}}}
  function msk(m,x,y){switch(m){case 0:return(x+y)%2===0;case 1:return y%2===0;case 2:return x%3===0;case 3:return(x+y)%3===0;case 4:return(Math.floor(x/3)+Math.floor(y/2))%2===0;case 5:return x*y%2+x*y%3===0;case 6:return(x*y%2+x*y%3)%2===0;default:return((x+y)%2+x*y%3)%2===0}}
  function apply(m){for(var y=0;y<n;y++)for(var x=0;x<n;x++)if(!F[y][x]&&msk(m,x,y))M[y][x]=!M[y][x]}
  function pen(){var p=0,x,y,run,c,dk=0;
   for(var pass=0;pass<2;pass++)for(y=0;y<n;y++){run=1;for(x=1;x<=n;x++){var a=pass?M[x-1]&&M[x-1][y]:M[y][x-1],bq=x<n?(pass?M[x][y]:M[y][x]):null;if(bq===a)run++;else{if(run>=5)p+=run-2;run=1}}
    var line='';for(x=0;x<n;x++)line+=(pass?M[x][y]:M[y][x])?'1':'0';var s2='0000'+line+'0000',ix=-1;while((ix=s2.indexOf('1011101',ix+1))>=0){if(s2.substr(ix-4,4)==='0000'||s2.substr(ix+7,4)==='0000')p+=40}}
   for(y=0;y<n-1;y++)for(x=0;x<n-1;x++){c=M[y][x];if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])p+=3}
   for(y=0;y<n;y++)for(x=0;x<n;x++)if(M[y][x])dk++;p+=Math.floor(Math.abs(dk*20-n*n*10)/(n*n))*10;return p}
  var best=forceMask,bp=1e9;if(best===undefined){for(var m=0;m<8;m++){apply(m);fmt(m);var pp=pen();if(pp<bp){bp=pp;best=m}apply(m)}}
  apply(best);fmt(best);return {size:n,version:v,mask:best,mod:M}}
 function draw(c,text,px){var q=make(text),qz=4,tot=q.size+qz*2,s=Math.max(2,Math.floor((px||c.clientWidth||300)/tot)),x=c.getContext('2d');c.width=c.height=s*tot;x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';
  for(var y=0;y<q.size;y++)for(var xx=0;xx<q.size;xx++)if(q.mod[y][xx])x.fillRect((xx+qz)*s,(y+qz)*s,s,s);return q}
 return {make:make,draw:draw}})();
