/* 歩ける地図(コンビニモンスター)。MapLibre GL JS + OpenFreeMap(無料・キーなし)
   使い方: const w=new WalkMap(要素,{lat,lon,night,radius,meSVG,buddySVG,onMove,onFollow}); w.setPos(lat,lon,acc,speed) */
'use strict';
const CZ={
  day:{bg:'#fdf0dc',land:'#f9e7cb',park:'#c3ebd2',water:'#93d6e6',road:'#ffffff',edge:'#ecc9a0',main:'#ffe7a6',rail:'#c9b8ad',bld:'#ffd2b8',txt:'#6d5a4e',halo:'#fffaf2',sky:'#bfe9f2',hor:'#fff4e2',ring:'#ff6f61'},
  night:{bg:'#2b2850',land:'#332f5e',park:'#27545c',water:'#1c3b6b',road:'#575090',edge:'#231f45',main:'#8a6fa0',rail:'#474173',bld:'#5b4f8c',txt:'#e9e0ff',halo:'#231f45',sky:'#141230',hor:'#4a3f7c',ring:'#ffc23d'}};
function czDist(a,b,c,d){const k=Math.PI/180,x=(d-b)*k*Math.cos((a+c)/2*k),y=(c-a)*k;return Math.hypot(x,y)*6371000}
function czRing(lat,lon,r){const p=[];for(let i=0;i<=48;i++){const a=i/48*2*Math.PI;p.push([lon+r*Math.cos(a)/(111320*Math.cos(lat*Math.PI/180)),lat+r*Math.sin(a)/110570])}return{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[p]}}}
function czStyle(night){
  const c=night?CZ.night:CZ.day,src='openmaptiles',cls=(...a)=>['match',['get','class'],a,true,false];
  const w=(a,b)=>['interpolate',['exponential',1.6],['zoom'],14,a,18.5,b];
  const line=(id,f,col,wid,x={})=>({id,type:'line',source:src,'source-layer':'transportation',filter:f,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':col,'line-width':wid,...x}});
  const surf=['!=',['coalesce',['get','brunnel'],''],'tunnel'];
  const big=['all',surf,cls('motorway','trunk','primary','secondary','tertiary')],small=['all',surf,cls('minor','service','track')],path=['all',surf,cls('path')];
  const name=['coalesce',['get','name:ja'],['get','name']];
  const label=(id,layer,f,size,min)=>({id,type:'symbol',source:src,'source-layer':layer,minzoom:min,filter:f,layout:{'text-field':name,'text-font':['Noto Sans Bold'],'text-size':size,'text-max-width':8,'text-padding':28},paint:{'text-color':c.txt,'text-halo-color':c.halo,'text-halo-width':2}});
  return{version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources:{[src]:{type:'vector',url:'https://tiles.openfreemap.org/planet'},ring:{type:'geojson',data:{type:'FeatureCollection',features:[]}}},
    sky:{'sky-color':c.sky,'horizon-color':c.hor,'fog-color':c.hor,'sky-horizon-blend':.6,'horizon-fog-blend':.6,'fog-ground-blend':.75},
    light:{anchor:'viewport',color:'#ffffff',intensity:night?.25:.3},
    layers:[
      {id:'bg',type:'background',paint:{'background-color':c.bg}},
      {id:'land',type:'fill',source:src,'source-layer':'landuse',filter:cls('residential','commercial','retail','industrial'),paint:{'fill-color':c.land}},
      {id:'green',type:'fill',source:src,'source-layer':'landcover',filter:cls('wood','grass','farmland'),paint:{'fill-color':c.park}},
      {id:'park',type:'fill',source:src,'source-layer':'park',paint:{'fill-color':c.park}},
      {id:'ground',type:'fill',source:src,'source-layer':'landuse',filter:cls('pitch','track','cemetery','school'),paint:{'fill-color':c.park,'fill-opacity':.6}},
      {id:'water',type:'fill',source:src,'source-layer':'water',paint:{'fill-color':c.water}},
      {id:'river',type:'line',source:src,'source-layer':'waterway',paint:{'line-color':c.water,'line-width':w(1.5,10)}},
      line('path',path,c.edge,w(.8,4),{'line-dasharray':[1,1.6],'line-opacity':.45}),
      line('small-e',small,c.edge,w(2.5,30)),line('big-e',big,c.edge,w(6,54)),
      line('small',small,c.road,w(1.5,24)),line('big',big,c.main,w(4.5,46)),
      line('rail',['all',surf,cls('rail','transit')],c.rail,w(1.5,7)),
      line('rail-t',['all',surf,cls('rail','transit')],c.bg,w(.8,4),{'line-dasharray':[2,2]}),
      {id:'ring',type:'fill',source:'ring',paint:{'fill-color':c.ring,'fill-opacity':.13}},
      {id:'ring-l',type:'line',source:'ring',paint:{'line-color':c.ring,'line-width':3,'line-opacity':.75,'line-dasharray':[2,1.4]}},
      {id:'bld',type:'fill-extrusion',source:src,'source-layer':'building',minzoom:14.5,filter:['!=',['get','hide_3d'],true],paint:{'fill-extrusion-color':c.bld,'fill-extrusion-height':['min',14,['*',.4,['coalesce',['get','render_height'],6]]],'fill-extrusion-base':0,'fill-extrusion-opacity':.72}},
      {...label('road-n','transportation_name',cls('primary','secondary','tertiary','trunk'),11,15.5),layout:{'text-field':name,'text-font':['Noto Sans Regular'],'text-size':11,'symbol-placement':'line'}},
      label('place','place',cls('suburb','quarter','neighbourhood','village','town'),13,14),
      label('station','poi',cls('railway'),14,14)]};
}
class WalkMap{
  constructor(el,o){
    this.o=Object.assign({radius:60,night:false},o);this.follow=true;this.touch=0;
    this.tgt={lat:o.lat,lon:o.lon};this.pos={...this.tgt};this.bud={lat:o.lat-.00005,lon:o.lon-.00004};this.items=new Map();
    const m=this.map=new maplibregl.Map({container:el,style:czStyle(this.o.night),center:[o.lon,o.lat],zoom:17.2,pitch:58,bearing:0,minZoom:14.5,maxZoom:18.6,maxPitch:65,
      attributionControl:{compact:true},localIdeographFontFamily:"'Hiragino Maru Gothic ProN','Hiragino Sans',sans-serif",pixelRatio:Math.min(2,window.devicePixelRatio||1),fadeDuration:150});
    m.touchZoomRotate.enable({around:'center'});m.scrollZoom.enable({around:'center'});m.touchPitch.disable();
    m.on('click',e=>{if(this.o.onTap)this.o.onTap(e.lngLat)});
    m.on('dragstart',e=>{if(e.originalEvent)this.setFollow(false)});
    const c=m.getCanvasContainer();const t=e=>{this.touch=e.touches.length};['touchstart','touchend','touchcancel'].forEach(k=>c.addEventListener(k,t,{passive:true}));
    this.meEl=this._el('cz-me',this.o.meSVG);this.budEl=this._el('cz-bud',this.o.buddySVG||'');
    this.budM=this._mk(this.budEl,this.bud);this.meM=this._mk(this.meEl,this.pos);
    m.on('load',()=>{this.ready=true;this._ring()});m.on('style.load',()=>this._ring());
    this.last=performance.now();const loop=t=>{if(this.dead)return;if(!this.paused)this._tick(t);else this.last=t;requestAnimationFrame(loop)};requestAnimationFrame(loop);
  }
  _el(cls,html){const d=document.createElement('div');d.className='cz-mk '+cls;d.innerHTML='<i class="cz-sh"></i><div class="cz-in">'+html+'</div>';return d}
  _mk(el,p){return new maplibregl.Marker({element:el,anchor:'bottom',subpixelPositioning:true}).setLngLat([p.lon,p.lat]).addTo(this.map)}
  setBuddy(svg){this.budEl.querySelector('.cz-in').innerHTML=svg}
  setNight(n){if(n===this.o.night)return;this.o.night=n;this.map.setStyle(czStyle(n))}
  setFollow(f){if(this.follow===f)return;this.follow=f;if(f)this.map.easeTo({center:[this.pos.lon,this.pos.lat],zoom:Math.max(16.6,this.map.getZoom()),pitch:58,duration:500});if(this.o.onFollow)this.o.onFollow(f)}
  /* GPSの値を入れる。立ち止まっているときの細かいゆれは無視する */
  setPos(lat,lon,acc=10,speed=null){
    const d=czDist(this.tgt.lat,this.tgt.lon,lat,lon);
    if(this.got&&acc>100&&this.acc<60&&d<acc)return false;
    if(this.got&&d<Math.min(12,Math.max(3,acc*.3))&&!(speed>.6))return false;
    this.acc=acc;this.tgt={lat,lon};
    if(!this.got||d>300){this.pos={lat,lon};this.bud={lat:lat-.00005,lon:lon-.00004};this.meM.setLngLat([lon,lat]);this.budM.setLngLat([this.bud.lon,this.bud.lat]);if(this.ready)this._ring();if(this.follow)this.map.jumpTo({center:[lon,lat]})}
    this.got=true;return true;
  }
  /* 店など。el は中身のHTML。戻り値の in が「円の中か」 */
  setItem(key,lat,lon,html,cls,onTap){let it=this.items.get(key);
    if(!it){const el=this._el(cls,html);it={el,lat,lon,m:this._mk(el,{lat,lon}),in:false};el.addEventListener('click',e=>{e.stopPropagation();if(it.tap)it.tap()});this.items.set(key,it)}
    else if(it.html!==html){it.el.querySelector('.cz-in').innerHTML=html}
    if(it.cls&&it.cls!==cls)it.el.classList.remove(it.cls);it.el.classList.add(cls);it.cls=cls;it.html=html;it.tap=onTap;return it}
  removeItem(key){const it=this.items.get(key);if(it){it.m.remove();this.items.delete(key)}}
  _ring(){const s=this.map.getSource('ring');if(s){s.setData(czRing(this.pos.lat,this.pos.lon,this.o.radius));this.ringAt={...this.pos}}}
  _tick(t){
    const dt=Math.min(.1,(t-this.last)/1000);this.last=t;const P=this.pos,T=this.tgt;
    const gap=czDist(P.lat,P.lon,T.lat,T.lon),k=1-Math.exp(-dt/.9);
    const go=gap>.15;
    if(go){const x0=P.lon;P.lat+=(T.lat-P.lat)*k;P.lon+=(T.lon-P.lon)*k;this._face(this.meEl,T.lon-x0,T.lat-P.lat);this.budEl.classList.toggle('rt',this.meEl.classList.contains('left'));this.meM.setLngLat([P.lon,P.lat])}
    this.meEl.classList.toggle('walk',gap>.8);
    const B=this.bud,bd=czDist(B.lat,B.lon,P.lat,P.lon),keep=9,bg=bd>keep+.2;
    if(bg){const f=(bd-keep)/bd*(1-Math.exp(-dt/.35));this._face(this.budEl,P.lon-B.lon,P.lat-B.lat);B.lat+=(P.lat-B.lat)*f;B.lon+=(P.lon-B.lon)*f;this.budM.setLngLat([B.lon,B.lat])}
    this.budEl.classList.toggle('walk',bd>keep+.8);
    if(this.ready&&go&&(!this.ringAt||czDist(P.lat,P.lon,this.ringAt.lat,this.ringAt.lon)>.25))this._ring();
    if(go&&this.follow&&!this.touch&&!this.map.isMoving())this.map.jumpTo({center:[P.lon,P.lat]});
    if(!this.chk||t-this.chk>400){this.chk=t;
      for(const [key,it] of this.items){it.d=czDist(P.lat,P.lon,it.lat,it.lon);it.el.style.setProperty('--s',(it.d<110?1:Math.max(.5,1-(it.d-110)/900)).toFixed(2));const n=it.in?it.d<this.o.radius+8:it.d<=this.o.radius;if(n!==it.in){it.in=n;it.el.classList.toggle('near',n);if(this.o.onNear)this.o.onNear(key,n,it)}}
      if(this.o.onMove)this.o.onMove(P)}
  }
  _face(el,dx,dy){const b=this.map.getBearing()*Math.PI/180,sx=dx*Math.cos(b)-dy*Math.sin(b);if(Math.abs(sx)>1e-7)el.classList.toggle('left',sx<0)}
  destroy(){this.dead=true;this.map.remove()}
}
const CZ_CSS=`.cz-mk{width:64px;height:72px;pointer-events:none}.cz-mk .cz-in{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;transform-origin:50% 100%}
.cz-mk svg{width:100%;height:auto;display:block;overflow:visible}.cz-sh{position:absolute;left:18%;right:18%;bottom:-4px;height:10px;border-radius:50%;background:rgba(30,20,50,.28)}
.cz-me{z-index:5}.cz-me .cz-in{padding:0 8px}.cz-bud{width:54px;height:60px;z-index:2}.cz-bud>*{translate:-26px 4px;transition:translate .6s}.cz-bud.rt>*{translate:26px 4px}.cz-mk.left .cz-in svg{transform:scaleX(-1)}
.cz-mk.walk .cz-in{animation:czw .42s infinite}@keyframes czw{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-6px) rotate(3deg)}}
.cz-shop .cz-in{scale:var(--s,1)}.cz-shop .cz-sh{scale:var(--s,1)}.cz-shop{pointer-events:auto;cursor:pointer;z-index:1}.cz-shop .cz-in{animation:czb 2.6s ease-in-out infinite}@keyframes czb{0%,100%{transform:scale(1,1)}50%{transform:scale(1.04,.95)}}
.cz-shop.near{z-index:4}.cz-shop.near .cz-in{animation:czj .7s infinite}@keyframes czj{0%,100%{transform:translateY(0) scale(1.18,1.1)}50%{transform:translateY(-14px) scale(1.1,1.22)}}`;
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:CZ_CSS}));
/* 歩く自分(オリジナル): つば付き帽子・肩かけカメラ */
const CZ_ME=`<svg viewBox="0 0 60 84"><g stroke="#2a2230" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"><path d="M24,64 V78 M36,64 V78" stroke-width="7"/><path d="M18,42 Q30,34 42,42 L45,66 Q30,71 15,66Z" fill="#3cc7a0"/><path d="M19,44 L41,62" stroke-width="2.6"/><rect x="33" y="55" width="15" height="11" rx="3" fill="#fff8ee"/><circle cx="41" cy="60.5" r="2.6" fill="#ff6f61" stroke-width="2"/><circle cx="30" cy="25" r="16.5" fill="#ffe0c4"/><path d="M13,22 Q14,5 31,6 Q46,7 46,20 L56,23 Q55,27 45,26 Q30,20 13,22Z" fill="#ffc23d"/></g><circle cx="33" cy="30" r="2" fill="#2a2230"/><circle cx="41" cy="30" r="2" fill="#2a2230"/><path d="M35,35 q2.500,2 5,0" fill="none" stroke="#2a2230" stroke-width="2" stroke-linecap="round"/></svg>`;
