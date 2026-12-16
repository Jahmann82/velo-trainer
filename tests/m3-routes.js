Object.assign(ROUTES,{
 wald:{id:'wald',name:'Waldrunde Tannengrund',desc:'10 km · kurze, giftige Wellen im Wald',len:10000,
  kp:[[0,420],[.08,440],[.15,425],[.25,470],[.3,455],[.4,430],[.5,445],[.6,500],[.66,480],[.75,440],[.85,450],[.93,425],[1,420]],
  noise:function(f){return 1.5*Math.sin(2*Math.PI*f*37)+.8*Math.sin(2*Math.PI*f*89+2)},
  shape:function(t){var a=2*Math.PI*t;return[Math.cos(a)+.2*Math.cos(3*a+1)+.06*Math.sin(13*a),.9*Math.sin(a)+.15*Math.sin(2*a)+.05*Math.cos(17*a)]},
  theme:{sky:['#4a90d9','#d0e8f5'],fog:'#c8dccf',grass:['#3f7a32','#39722d'],side:['#6b5a40','#625237'],road:['#55585e','#505359'],rumble:['#eeeeee','#33aa33'],lane:'#ffffff',far:'#2f5f2a',bg:'hills',sprites:['pine','tree','pine','tree','rock','pine','tree','chalet']}},
 see:{id:'see',name:'Seeufer Lago Azzurro',desc:'16 km · flach am See, eine steile Rampe',len:16000,
  kp:[[0,200],[.1,203],[.2,198],[.3,202],[.38,200],[.42,245],[.46,250],[.52,215],[.6,202],[.7,199],[.8,204],[.9,200],[1,200]],
  noise:function(f){return .6*Math.sin(2*Math.PI*f*43)+.4*Math.sin(2*Math.PI*f*101+1)},
  shape:function(t){var a=2*Math.PI*t;return[1.6*Math.cos(a)+.1*Math.cos(5*a),.5*Math.sin(a)+.05*Math.sin(7*a)]},
  theme:{sky:['#3e8ee0','#cfeaff'],fog:'#d5e6ee',grass:['#5e9e48','#579642'],side:['#bdb7a8','#b3ad9e'],road:['#5a5d63','#55585e'],rumble:['#ffffff','#e0a020'],lane:'#ffffff',far:'#3d7fae',bg:'lake',sprites:['tree','house','pole','tree','boat','tree','house','boat']}},
 canyon:{id:'canyon',name:'Canyon Rossa',desc:'24 km · lange, gleichmässige Anstiege',len:24000,
  kp:[[0,900],[.1,930],[.2,1010],[.3,1090],[.35,1100],[.45,1030],[.55,960],[.65,1000],[.72,1060],[.78,1065],[.88,960],[.95,910],[1,900]],
  noise:function(f){return 1.2*Math.sin(2*Math.PI*f*31)+.6*Math.sin(2*Math.PI*f*83+1)},
  shape:function(t){var a=2*Math.PI*t;return[Math.cos(a)+.25*Math.sin(2*a)+.04*Math.sin(15*a),.7*Math.sin(a)+.2*Math.cos(3*a)]},
  theme:{sky:['#3a7bd5','#f6d7a7'],fog:'#efd2a8',grass:['#c9874f','#c07f48'],side:['#a8633a','#9e5c35'],road:['#4d4a48','#484543'],rumble:['#ffffff','#cc3333'],lane:'#ffdd55',far:'#b9643a',bg:'desert',sprites:['cactus','rockred','cactus','bush','rockred','cactus','bush']}}
});
