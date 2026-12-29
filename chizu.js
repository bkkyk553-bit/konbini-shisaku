/* 歩ける地図「紙の町」(コンビニモンスター)。MapLibre GL JS + OpenFreeMap(無料・キーなし)。chizu_kami.js を先に読む
   使い方: const w=new WalkMap(要素,{lat,lon,night,radius,meSVG,buddySVG,onMove,onNear,onTap,onTurn}); w.setPos(lat,lon,acc,speed)
   カメラは自分の後ろから奥を見る。1本指で回す・2本指で拡大縮小・いつも自分が中心。lookAt で店に寄る */
'use strict';
const CZ={
  day:{bg:'#f6e3c3',land:'#f3dbb4',park:'#9fd8ae',parkE:'#7fc295',water:'#8fd0e0',road:'#fffdf8',main:'#ffdf8e',shade:'#b98f60',rail:'#a8907c',txt:'#4a3a30',halo:'#fffaf2',sky:'#a9dfec',hor:'#fdf0dc',edge:'#ffffff',
    bld:[['#e0b482','#f0d2a8'],['#f1ece0','#fffdf6'],['#ffc9b5','#ffe4d8'],['#cfe6df','#eef9f5']]},
  night:{bg:'#38336a',land:'#3d3872',park:'#2f6a6c',parkE:'#265658',water:'#2a5590',road:'#6f67ac',main:'#a184ba',shade:'#1d1a3c',rail:'#58528c',txt:'#f2ebff',halo:'#231f45',sky:'#1b1842',hor:'#4f4684',edge:'#b9afe0',
    bld:[['#6d5a86','#8a76a8'],['#6a6796','#8d8abb'],['#80598a','#a478ab'],['#4f6b94','#6f8db8']]}};
function czDist(a,b,c,d){const k=Math.PI/180,x=(d-b)*k*Math.cos((a+c)/2*k),y=(c-a)*k;return Math.hypot(x,y)*6371000}
function czRing(lat,lon,r){const p=[];for(let i=0;i<=60;i++){const a=i/60*2*Math.PI;p.push([lon+r*Math.cos(a)/(111320*Math.cos(lat*Math.PI/180)),lat+r*Math.sin(a)/110570])}return{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[p]}}}
function czStyle(night){
  const c=night?CZ.night:CZ.day,src='openmaptiles',N=night?'n':'d',cls=(...a)=>['match',['get','class'],a,true,false];
  const w=(a,b)=>['interpolate',['exponential',1.7],['zoom'],14,a,18.5,b];
  const T={source:src,'source-layer':'transportation'},rd={'line-cap':'round','line-join':'round'};
  const line=(id,f,col,wid,x={})=>({id,type:'line',...T,filter:f,layout:rd,paint:{'line-color':col,'line-width':wid,...x}});
  const surf=['!=',['coalesce',['get','brunnel'],''],'tunnel'];
  const big=['all',surf,cls('motorway','trunk','primary','secondary','tertiary')],small=['all',surf,cls('minor','service','track')],path=['all',surf,cls('path')],rail=['all',surf,cls('rail','transit')];
  const name=['coalesce',['get','name:ja'],['get','name']];
  const label=(id,layer,f,size,min)=>({id,type:'symbol',source:src,'source-layer':layer,minzoom:min,filter:f,layout:{'text-field':name,'text-font':['Noto Sans Bold'],'text-size':size,'text-max-width':8,'text-padding':40},paint:{'text-color':c.txt,'text-halo-color':c.halo,'text-halo-width':2.5}});
  /* 紙を1枚のせる: 影 → 白いふち → 色紙 */
  const sheet=(id,layer,f,pat)=>[
    {id:id+'-s',type:'fill',source:src,'source-layer':layer,...(f?{filter:f}:{}),paint:{'fill-color':c.shade,'fill-opacity':.3,'fill-translate':[3,5],'fill-translate-anchor':'viewport'}},
    {id,type:'fill',source:src,'source-layer':layer,...(f?{filter:f}:{}),paint:{'fill-pattern':pat}},
    {id:id+'-e',type:'line',source:src,'source-layer':layer,minzoom:15,...(f?{filter:f}:{}),paint:{'line-color':c.edge,'line-width':w(.8,4)}}];
  const bh=['min',11,['*',.42,['coalesce',['get','render_height'],6]]],kind=['%',['+',['round',['*',3,['coalesce',['get','render_height'],6]]],['floor',['/',['to-number',['id'],0],10]]],4];
  const bf=['!=',['get','hide_3d'],true];
  const trees=(id,layer,f,gap)=>({id,type:'symbol',source:src,'source-layer':layer,minzoom:15.6,...(f?{filter:f}:{}),layout:{'symbol-placement':'line','symbol-spacing':gap,'icon-image':'t0'+N,'icon-size':['interpolate',['exponential',1.8],['zoom'],15.6,.18,18.6,.95],'icon-anchor':'bottom','icon-rotation-alignment':'viewport','icon-pitch-alignment':'viewport','icon-allow-overlap':true,'icon-ignore-placement':true,'symbol-z-order':'viewport-y','icon-padding':0}});
  return{version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources:{[src]:{type:'vector',url:'https://tiles.openfreemap.org/planet'},ring:{type:'geojson',data:{type:'FeatureCollection',features:[]}}},
    sky:{'sky-color':c.sky,'horizon-color':c.hor,'fog-color':c.hor,'sky-horizon-blend':.5,'horizon-fog-blend':.75,'fog-ground-blend':.45},
    light:{anchor:'viewport',color:'#ffffff',intensity:night?.22:.24,position:[1.2,210,40]},
    layers:[
      {id:'bg',type:'background',paint:{'background-pattern':'land'+N}},
      ...sheet('green','landcover',cls('wood','grass','farmland'),'park'+N),
      ...sheet('park','park',null,'park'+N),
      ...sheet('ground','landuse',cls('pitch','track','cemetery','school'),'yard'+N),
      ...sheet('water','water',null,'water'+N),
      {id:'river',type:'line',source:src,'source-layer':'waterway',paint:{'line-color':c.water,'line-width':w(1.5,12)}},
      line('path',path,c.road,w(.8,6),{'line-dasharray':[1.2,1.8],'line-opacity':.8}),
      line('small-s',small,c.shade,w(2,27),{'line-opacity':.3,'line-translate':[2,4],'line-translate-anchor':'viewport'}),
      line('big-s',big,c.shade,w(5,52),{'line-opacity':.34,'line-translate':[3,6],'line-translate-anchor':'viewport'}),
      line('small',small,c.road,w(1.6,26)),
      line('big-e',big,c.edge,w(5.5,54)),line('big',big,c.main,w(4.2,44)),
      line('big-c',big,c.edge,w(.5,3.4),{'line-dasharray':[4,3]}),
      line('rail-s',rail,c.shade,w(2,13),{'line-opacity':.35,'line-translate':[2,4],'line-translate-anchor':'viewport'}),
      line('rail',rail,c.rail,w(1.8,11)),line('rail-t',rail,c.edge,w(.9,6),{'line-dasharray':[.5,.9]}),
      {id:'ring',type:'fill',source:'ring',paint:{'fill-color':'#ffffff','fill-opacity':night?.12:.3}},
      {id:'ring-s',type:'line',source:'ring',paint:{'line-color':c.shade,'line-width':5,'line-opacity':.35,'line-translate':[1,3],'line-translate-anchor':'viewport'}},
      {id:'ring-l',type:'line',source:'ring',paint:{'line-color':night?'#ffd76b':'#ff6f61','line-width':3.5,'line-dasharray':[2.6,1.8]}},
      ...[0,1,2,3].map(i=>({id:'bld'+i,type:'fill-extrusion',source:src,'source-layer':'building',minzoom:14.5,filter:['all',bf,['==',kind,i]],paint:{'fill-extrusion-pattern':`wall${i}${N}`,'fill-extrusion-height':bh,'fill-extrusion-base':0,'fill-extrusion-opacity':1}})),
      {id:'roof',type:'fill-extrusion',source:src,'source-layer':'building',minzoom:14.5,filter:bf,paint:{'fill-extrusion-color':['match',kind,0,c.bld[0][1],1,c.bld[1][1],2,c.bld[2][1],c.bld[3][1]],'fill-extrusion-height':['+',.5,bh],'fill-extrusion-base':bh,'fill-extrusion-opacity':1}},
      trees('tree1','park',null,110),trees('tree2','landcover',cls('wood','grass'),130),
      {...label('road-n','transportation_name',cls('primary','secondary','tertiary','trunk'),11,15.5),layout:{'text-field':name,'text-font':['Noto Sans Bold'],'text-size':11,'symbol-placement':'line'}},
      label('place','place',cls('suburb','quarter','neighbourhood','village','town'),13,14),
      label('station','poi',cls('railway'),15,14)]};
}
/* 地図の模様(紙)。必要になったときに作る */
function czImage(id){
  const night=id.endsWith('n'),c=night?CZ.night:CZ.day,k=id.slice(0,-1),I='#2a2230',g=night?.5:1;
  if(k==='land')return Kami.paper(c.bg,{size:256,grain:g});
  if(k==='park')return Kami.paper(c.park,{size:256,grain:g,draw:(x,S,R)=>{x.lineWidth=5;x.lineCap='round';x.strokeStyle=c.parkE;for(let i=0;i<11;i++){const a=18+R()*(S-36),b=18+R()*(S-36);x.beginPath();x.moveTo(a-8,b-9);x.lineTo(a,b);x.lineTo(a+8,b-9);x.stroke()}}});
  if(k==='yard')return Kami.paper(night?'#4a5f86':'#d9dfa6',{size:256,grain:g});
  if(k==='water')return Kami.paper(c.water,{size:256,grain:g,draw:(x,S)=>{x.lineWidth=7;for(let j=0;j<4;j++){x.strokeStyle=j%2?(night?'#35639f':'#b4e2ec'):(night?'#264e88':'#80c5d7');x.beginPath();for(let i=0;i<=8;i++){const a=i*32-(j%2?16:0),b=32+j*64;x.moveTo(a,b);x.arc(a+16,b,16,Math.PI,0,true)}x.stroke()}}});
  if(/^wall/.test(k)){const i=+k[4];return Kami.paper(c.bld[i][0],{size:128,grain:g,draw:(x,S,R)=>{x.globalAlpha=night?.8:1;const lit='#ffe489';
    if(i===0){x.fillStyle='rgba(120,75,30,.16)';for(let a=0;a<S;a+=16)x.fillRect(a,0,6,S);x.fillStyle=night?lit:'#fff3dc';x.fillRect(20,36,26,30);x.fillRect(80,36,26,30)}
    if(i===1){x.fillStyle=night?'rgba(255,240,200,.4)':'rgba(42,34,48,.30)';for(let b=14;b<S;b+=16)for(let a=8;a<S-8;a+=42)x.fillRect(a,b,24+R()*12,5);x.fillStyle=night?lit:'#8f8a86';x.fillRect(74,40,44,40)}
    if(i===2){x.fillStyle=night?lit:'#ff6f61';x.fillRect(12,16,44,30);x.fillStyle=night?lit:'#ffc23d';x.beginPath();x.arc(92,38,19,0,7);x.fill();x.fillStyle=night?'#c49ad0':'#fff';x.fillRect(12,70,104,10);x.fillRect(12,92,70,10)}
    if(i===3){x.fillStyle=night?lit:I;x.globalAlpha=night?.7:.5;for(let a=14;a<S-14;a+=5+R()*8)x.fillRect(a,18,2+R()*4,46);x.globalAlpha=1;x.fillStyle=night?lit:'#fff';x.fillRect(20,82,30,28);x.fillRect(76,82,30,28)}}})}
  if(/^t\d/.test(k)){const e=document.createElement('canvas');e.width=120;e.height=150;const x=e.getContext('2d');x.lineJoin=x.lineCap='round';
    const body=()=>{x.beginPath();x.rect(53,96,14,44);x.moveTo(60,14);x.arc(60,42,30,0,7);x.moveTo(62,70);x.arc(38,74,28,0,7);x.moveTo(110,74);x.arc(82,74,28,0,7)};
    x.fillStyle=x.strokeStyle='rgba(60,40,20,.22)';x.lineWidth=12;x.save();x.translate(5,5);body();x.fill();x.stroke();x.restore();x.fillStyle=x.strokeStyle=c.edge;x.lineWidth=13;body();x.fill();x.stroke();
    x.fillStyle=night?'#7a6596':'#b98357';x.fillRect(53,96,14,44);x.fillStyle=night?'#3f8a84':'#5fbf84';x.beginPath();x.arc(38,74,28,0,7);x.arc(82,74,28,0,7);x.arc(60,42,30,0,7);x.fill();
    x.fillStyle='rgba(20,60,50,.13)';x.beginPath();x.moveTo(60,12);x.arc(60,42,30,-Math.PI/2,Math.PI/2);x.lineTo(60,102);x.arc(82,74,28,Math.PI*.7,-Math.PI*.6,true);x.fill();
    x.strokeStyle=night?'#6fc0b4':'#a9e3bd';x.lineWidth=4;x.beginPath();x.arc(46,34,8,3.4,5);x.stroke();x.beginPath();x.arc(26,68,8,3.4,5);x.stroke();return e}
  return null}
class WalkMap{
  constructor(el,o){
    this.o=Object.assign({radius:60,night:false},o);this.fov=36.87;this.vel=0;
    this.tgt={lat:o.lat,lon:o.lon};this.pos={...this.tgt};this.bud={lat:o.lat-.00005,lon:o.lon-.00004};this.items=new Map();
    this.cam={lat:o.lat,lon:o.lon,z:this.Z0=18,b:0};this.goal={z:18,b:0};
    const m=this.map=new maplibregl.Map({container:el,style:czStyle(this.o.night),center:[o.lon,o.lat],zoom:18,pitch:this._pitch(18),bearing:0,minZoom:14,maxZoom:19.5,maxPitch:80,maxTileCacheSize:80,
      attributionControl:{compact:true},localIdeographFontFamily:"'Hiragino Sans','Hiragino Maru Gothic ProN',sans-serif",pixelRatio:Math.min(2,window.devicePixelRatio||1),fadeDuration:150});
    for(const h of['dragPan','scrollZoom','boxZoom','dragRotate','keyboard','doubleClickZoom','touchZoomRotate','touchPitch'])if(m[h])m[h].disable();
    m.on('styleimagemissing',e=>{if(m.hasImage(e.id))return;const c=czImage(e.id);if(c)m.addImage(e.id,Kami.data(c),{pixelRatio:2})});
    m.on('click',e=>{if(this.moved)return;if(this.o.onTap)this.o.onTap(e.lngLat)});
    const cc=m.getCanvasContainer();this.sky=document.createElement('div');this.sky.className='cz-sky';this.sky.innerHTML='<i class="c"></i><i class="t"></i>';cc.insertBefore(this.sky,m.getCanvas().nextSibling);
    this._scene();this._gesture(cc);this._size();m.on('resize',()=>this._size());
    this.meEl=this._el('cz-me',this.o.meSVG);if(this.o.meBack)this.meEl.querySelector('.cz-in').insertAdjacentHTML('beforeend','<div class="cz-fl bk">'+this.o.meBack+'</div>');
    this.budEl=this._el('cz-bud',this.o.buddySVG||'');
    this.budM=this._mk(this.budEl,this.bud);this.meM=this._mk(this.meEl,this.pos);
    this.sciEl=document.createElement('div');this.sciEl.className='cz-sci';this.sciEl.innerHTML='<b>✂</b>';this.sciM=new maplibregl.Marker({element:this.sciEl,anchor:'center',subpixelPositioning:true}).setLngLat([o.lon,o.lat]).addTo(m);this.sa=0;
    m.on('load',()=>{this.ready=true;this._ring();setTimeout(()=>{const a=el.querySelector('.maplibregl-ctrl-attrib');if(a){a.classList.remove('maplibregl-compact-show');a.removeAttribute('open')}},6000)});m.on('style.load',()=>this._ring());m.on('move',()=>this._persp());
    this.last=performance.now();const loop=t=>{if(this.dead)return;if(!this.paused)this._tick(t);else this.last=t;requestAnimationFrame(loop)};requestAnimationFrame(loop);
  }
  _pitch(z){return z<=15.4?38:z>=17.4?71:38+(z-15.4)/2*33}
  _size(){const h=this.H=this.map.getContainer().clientHeight||800;this.wd=this.map.getContainer().clientWidth||390;this.up=this.up||0;this._pad();this.f=h/2/Math.tan(this.fov*Math.PI/360);this.camKey='';this._persp()}
  _pad(){const h=this.H,t=h*(.2-.46*this.up);this.cy=h/2+t/2;this.map.setPadding({top:Math.max(0,t),bottom:Math.max(0,-t),left:0,right:0})}
  _scene(){const n=this.o.night;this.sky.querySelector('.c').style.backgroundImage=Kami.clouds(n);this.sky.querySelector('.t').style.backgroundImage=Kami.skyline(n);this.sky.classList.toggle('n',!!n)}
  /* 遠近: 地平線の高さと、奥の紙ほど小さく */
  _persp(){
    const p=this.map.getPitch()*Math.PI/180,hy=this.hy=this.cy-this.f/Math.tan(p),b=this.map.getBearing();
    this.sky.style.display=hy>6?'':'none';if(hy>6){this.sky.style.height=Math.round(hy+3)+'px';this.sky.children[0].style.backgroundPositionX=(-b*820*2/360).toFixed(1)+'px';this.sky.children[1].style.backgroundPositionX=(-b*960*4/360).toFixed(1)+'px'}
    const zf=Math.max(.42,Math.min(1.35,Math.pow(2,(this.cam?this.cam.z:18)-18)*.5+.5));
    const put=(el,m)=>{const q=this.map.project(m.getLngLat()),r=(q.y-hy)/(this.cy-hy),s=Math.max(.2,Math.min(1.5,r))*zf;el.style.setProperty('--p',s.toFixed(3));el.style.zIndex=Math.max(1,Math.round(q.y));el.style.setProperty('--o',r<.2?Math.max(0,(r-.1)*10).toFixed(2):1)};
    if(this.items)for(const it of this.items.values())put(it.el,it.m);
    if(this.budM){put(this.meEl,this.meM);this.meEl.style.zIndex=5000;put(this.budEl,this.budM);put(this.sciEl,this.sciM)}
  }
  _gesture(cc){
    const P=new Map();let two=0,sgn=1,sum=0;const pts=()=>[...P.values()],gap=()=>{const[a,b]=pts();return Math.hypot(a.x-b.x,a.y-b.y)};
    cc.addEventListener('pointerdown',e=>{if(!P.size){this.moved=false;sum=0}P.set(e.pointerId,{x:e.clientX,y:e.clientY});this.vel=0;sgn=e.clientY<this.cy+20?1:-1;if(P.size===2)two=gap()},{passive:true});
    window.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const dx=e.clientX-o.x,dy=e.clientY-o.y;o.x=e.clientX;o.y=e.clientY;sum+=Math.abs(dx)+Math.abs(dy);if(sum<9)return;this.moved=true;
      if(P.size===1){const d=-dx*.34*sgn;this.goal.b+=d;this.vel=d}
      else if(P.size===2){const g=gap();if(two>0&&g>0)this._zoom(Math.log2(g/two));two=g}},{passive:true});
    const up=e=>{if(!P.delete(e.pointerId))return;if(P.size===1)this.vel=0;if(!P.size){if(this.moved)this.goal.b+=this.vel*7;setTimeout(()=>{if(!P.size)this.moved=false},60)}};
    window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
    cc.addEventListener('click',e=>{if(this.moved){e.stopPropagation();e.preventDefault()}},true);
    cc.addEventListener('wheel',e=>{e.preventDefault();this._zoom(-e.deltaY*.0025)},{passive:false});
  }
  _zoom(d){this.look=null;this.goal.z=Math.max(14.6,Math.min(18.7,this.goal.z+d))}
  _el(cls,html){const d=document.createElement('div');d.className='cz-mk '+cls;d.innerHTML='<div class="cz-sc"><i class="cz-sh"></i><div class="cz-in"><div class="cz-fl fr">'+html+'</div></div></div>';return d}
  _mk(el,p){return new maplibregl.Marker({element:el,anchor:'bottom',subpixelPositioning:true}).setLngLat([p.lon,p.lat]).addTo(this.map)}
  setBuddy(svg){this.budEl.querySelector('.cz-fl').innerHTML=svg}
  setNight(n){if(n===this.o.night)return;this.o.night=n;this.map.setStyle(czStyle(n));this._scene()}
  setFollow(){this.look=null;this.goal.z=this.Z0;this.north()}
  north(){this.goal.b=Math.round(this.goal.b/360)*360}
  /* 店に寄る。null でもどる */
  lookAt(p){if(!p){this.look=null;return}this.look={lat:p.lat,lon:p.lon};const P=this.pos,d=czDist(P.lat,P.lon,p.lat,p.lon);
    if(d>4){const a=Math.atan2((p.lon-P.lon)*Math.cos(P.lat*Math.PI/180),p.lat-P.lat)*180/Math.PI;let t=a-this.goal.b;t=((t+540)%360+360)%360-180;this.goal.b+=t}}
  /* GPSの値を入れる。立ち止まっているときの細かいゆれは無視する */
  setPos(lat,lon,acc=10,speed=null){
    const d=czDist(this.tgt.lat,this.tgt.lon,lat,lon);
    if(this.got&&acc>100&&this.acc<60&&d<acc)return false;
    if(this.got&&d<Math.min(12,Math.max(3,acc*.3))&&!(speed>.6))return false;
    this.acc=acc;this.tgt={lat,lon};
    if(!this.got||d>300){this.pos={lat,lon};this.bud={lat:lat-.00005,lon:lon-.00004};this.meM.setLngLat([lon,lat]);this.budM.setLngLat([this.bud.lon,this.bud.lat]);this.cam.lat=lat;this.cam.lon=lon;if(this.ready)this._ring()}
    this.got=true;return true;
  }
  /* 店など。html は中身。戻り値の in が「円の中か」 */
  setItem(key,lat,lon,html,cls,onTap){let it=this.items.get(key);
    if(!it){const el=this._el(cls+' pop',html);it={el,lat,lon,m:this._mk(el,{lat,lon}),in:false};el.addEventListener('click',e=>{e.stopPropagation();if(it.tap&&!this.moved)it.tap()});this.items.set(key,it);it.html=html;Kami.fill(el);this._persp()}
    else if(it.html!==html){it.el.querySelector('.cz-fl').innerHTML=html;Kami.fill(it.el)}
    if(it.cls&&it.cls!==cls)it.el.classList.remove(it.cls);it.el.classList.add(cls);it.cls=cls;it.html=html;it.tap=onTap;return it}
  removeItem(key){const it=this.items.get(key);if(it){it.m.remove();this.items.delete(key)}}
  _ring(){const s=this.map.getSource('ring');if(s){s.setData(czRing(this.pos.lat,this.pos.lon,this.o.radius));this.ringAt={...this.pos}}}
  _camera(dt){
    const c=this.cam,g=this.goal,L=this.look,P=this.pos,k=1-Math.exp(-dt/.22),kz=1-Math.exp(-dt/.16);
    let lat=P.lat,lon=P.lon,z=g.z;if(L){const f=.62,d=czDist(P.lat,P.lon,L.lat,L.lon);lat+=(L.lat-lat)*f;lon+=(L.lon-lon)*f;z=Math.max(15.8,Math.min(18.3,18.3-Math.log2(Math.max(1,d/55))))}
    const far=czDist(c.lat,c.lon,lat,lon),kp=far<2&&!L&&!this.wasLook?1:k;this.wasLook=L||far>2;
    c.lat+=(lat-c.lat)*kp;c.lon+=(lon-c.lon)*kp;c.z+=(z-c.z)*kz;c.b+=(g.b-c.b)*kz;
    const u=this.look?1:0;if(Math.abs(u-this.up)>.002){this.up+=(u-this.up)*k;if(Math.abs(u-this.up)<=.002)this.up=u;this._pad();this.camKey=''}
    const key=c.lat.toFixed(7)+c.lon.toFixed(7)+c.z.toFixed(3)+c.b.toFixed(2);if(key===this.camKey)return;this.camKey=key;
    this.map.jumpTo({center:[c.lon,c.lat],zoom:c.z,bearing:c.b,pitch:this._pitch(c.z)});if(this.o.onTurn)this.o.onTurn(c.b)
  }
  _tick(t){
    const dt=Math.min(.1,(t-this.last)/1000);this.last=t;const P=this.pos,T=this.tgt;
    const gap=czDist(P.lat,P.lon,T.lat,T.lon),k=1-Math.exp(-dt/.9);
    const go=gap>.15;
    if(go){const x0=P.lon,y0=P.lat;P.lat+=(T.lat-P.lat)*k;P.lon+=(T.lon-P.lon)*k;this._face(this.meEl,T.lon-x0,T.lat-y0,1);this.budEl.classList.toggle('rt',this.meEl.classList.contains('left'));this.meM.setLngLat([P.lon,P.lat])}
    this.meEl.classList.toggle('walk',gap>.8);if(gap<=.8&&this.meEl.classList.contains('back')&&t-(this.stopAt||(this.stopAt=t))>2500)this.meEl.classList.remove('back');if(gap>.8)this.stopAt=0;
    const B=this.bud,bd=czDist(B.lat,B.lon,P.lat,P.lon),keep=7,bg=bd>keep+.2;
    if(bg){const f=(bd-keep)/bd*(1-Math.exp(-dt/.35));this._face(this.budEl,P.lon-B.lon,P.lat-B.lat);B.lat+=(P.lat-B.lat)*f;B.lon+=(P.lon-B.lon)*f;this.budM.setLngLat([B.lon,B.lat])}
    this.budEl.classList.toggle('walk',bd>keep+.8);
    if(this.ready&&go&&(!this.ringAt||czDist(P.lat,P.lon,this.ringAt.lat,this.ringAt.lon)>.25))this._ring();
    this.sa+=dt*.16;{const a=this.sa,r=this.o.radius;this.sciM.setLngLat([P.lon+r*Math.cos(a)/(111320*Math.cos(P.lat*Math.PI/180)),P.lat+r*Math.sin(a)/110570]);
      if(!this.sciT||t-this.sciT>90){this.sciT=t;const q=this.map.project([P.lon+r*Math.cos(a+.05)/(111320*Math.cos(P.lat*Math.PI/180)),P.lat+r*Math.sin(a+.05)/110570]),p=this.map.project(this.sciM.getLngLat());this.sciEl.firstChild.style.rotate=(Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI).toFixed(0)+'deg';this._persp()}}
    this._camera(dt);
    if(!this.chk||t-this.chk>400){this.chk=t;
      for(const [key,it] of this.items){it.d=czDist(P.lat,P.lon,it.lat,it.lon);const n=it.in?it.d<this.o.radius+8:it.d<=this.o.radius;if(n!==it.in){it.in=n;it.el.classList.toggle('near',n);if(this.o.onNear)this.o.onNear(key,n,it)}}
      if(this.o.onMove)this.o.onMove(P)}
  }
  _face(el,dx,dy,back){const b=this.map.getBearing()*Math.PI/180,sx=dx*Math.cos(b)-dy*Math.sin(b),sy=dx*Math.sin(b)+dy*Math.cos(b);if(Math.abs(sx)>1e-7&&Math.abs(sx)>Math.abs(sy)*.12)el.classList.toggle('left',sx<0);if(back&&Math.hypot(sx,sy)>1e-6)el.classList.toggle('back',sy>Math.abs(sx)*.35)}
  destroy(){this.dead=true;this.map.remove()}
}
const CZ_CSS=`.maplibregl-canvas-container{touch-action:none!important}
.cz-sky{position:absolute;left:0;right:0;top:0;overflow:hidden;pointer-events:none}.cz-sky i{position:absolute;left:0;right:0;background-repeat:repeat-x}.cz-sky .c{top:0;height:120px;background-size:820px 120px}.cz-sky .t{bottom:-4px;height:62px;background-size:531px 62px;filter:drop-shadow(0 2px 0 rgba(90,60,30,.25))}
.cz-mk{width:88px;height:96px;pointer-events:none;opacity:var(--o,1)!important}.cz-sc{position:absolute;inset:0;transform:scale(calc(var(--p,1)*var(--k,1)));transform-origin:50% 100%;will-change:transform}
.cz-in{position:absolute;inset:0;transform-origin:50% 100%}.cz-fl{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;transition:transform .32s cubic-bezier(.4,0,.3,1.2)}
.cz-fl>svg,.cz-fl>img{width:100%;height:auto;display:block;overflow:visible}.cz-sh{position:absolute;left:16%;right:10%;bottom:-3px;height:11px;border-radius:50%;background:rgba(60,35,15,.26)}
.cz-mk.left .cz-fl{transform:rotateY(180deg)}
.cz-me{width:78px;height:104px}.cz-me .bk{visibility:hidden}.cz-me.back .bk{visibility:visible}.cz-me.back .fr{visibility:hidden}
.cz-bud{width:74px;height:78px}.cz-bud .cz-in,.cz-bud .cz-sh{translate:-46px 4px;transition:translate .6s}.cz-bud.rt .cz-in,.cz-bud.rt .cz-sh{translate:46px 4px}
.cz-mk.walk .cz-in{animation:czw .44s infinite}@keyframes czw{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(4deg)}}
.cz-sci{pointer-events:none}.cz-sci b{display:block;font-size:24px;line-height:1;color:#fff;-webkit-text-stroke:1px #2a2230;scale:var(--p,1);font-family:'Hiragino Sans',sans-serif}
.cz-shop{width:120px;height:112px;margin-top:0;pointer-events:auto;cursor:pointer}.cz-shop{--k:.82}.cz-shop .cz-in{animation:czup .55s cubic-bezier(.3,1.5,.5,1) both}@keyframes czup{0%{transform:perspective(420px) rotateX(88deg)}100%{transform:perspective(420px) rotateX(0)}}`;
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:CZ_CSS}));
/* 歩く自分(オリジナル): つば付き帽子・肩かけカメラ・紙の切り抜き。前と後ろ */
const CZ_ME=(()=>{const legs='<path d="M24,64 V78 M36,64 V78" stroke-width="7"/><path d="M20,79 h8 M35,79 h8" stroke-width="6"/>',body='<path d="M18,42 Q30,34 42,42 L45,66 Q30,71 15,66Z" fill="#3cc7a0"/>',g=s=>`<g stroke="#2a2230" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">${s}</g>`;
  const f=g(legs+body+'<path d="M19,44 L41,62" stroke-width="2.6"/><rect x="33" y="55" width="15" height="11" rx="3" fill="#fff8ee"/><circle cx="41" cy="60.5" r="2.6" fill="#ff6f61" stroke-width="2"/><circle cx="30" cy="25" r="16.5" fill="#ffe0c4"/><path d="M13,22 Q14,5 31,6 Q46,7 46,20 L56,23 Q55,27 45,26 Q30,20 13,22Z" fill="#ffc23d"/>')+'<circle cx="33" cy="30" r="2" fill="#2a2230"/><circle cx="41" cy="30" r="2" fill="#2a2230"/><path d="M35,35 q2.500,2 5,0" fill="none" stroke="#2a2230" stroke-width="2" stroke-linecap="round"/>';
  const b=g(legs+body+'<path d="M41,44 L19,62" stroke-width="2.6"/><rect x="12" y="55" width="13" height="11" rx="3" fill="#fff8ee"/><rect x="25" y="36" width="10" height="7" fill="#ffe0c4"/><circle cx="13.5" cy="28" r="3.6" fill="#ffe0c4"/><circle cx="46.500" cy="28" r="3.6" fill="#ffe0c4"/><path d="M14,22 Q12,37 21,39 L25,36 L30,40 L35,36 L39,39 Q48,37 46,22Z" fill="#a9714b"/><path d="M12,27 Q11,5 30,5 Q49,5 48,27 Q30,22 12,27Z" fill="#ffc23d"/><circle cx="30" cy="6" r="2" fill="#ff6f61"/>');
  const w=s=>`<svg viewBox="-3 -3 66 88" xmlns="http://www.w3.org/2000/svg">${Kami.cut(s,{w:7,sh:0})}</svg>`;return{front:w(f),back:w(b)}})();
