/* 地図のホーム。index.html の S・makeMonster・monSVG・lookAround などを使う */
'use strict';
window.MapHome=(()=>{
  let W=null,on=false,booting=false,watch=null,raw=null,scanAt=null,scanning=false,retryAt=0,card=null,drawnAt=null,tipT=0,failMsg='',started=false,nearAt={};
  const shown=()=>on&&$('home').classList.contains('on');
  const isNight=()=>{const h=new Date().getHours();return Q.has('night')||h>=18||h<5};
  const fmt=d=>d<1000?Math.max(1,Math.round(d))+'m':(d/1000).toFixed(1)+'km';
  const buddy=()=>S.mons[S.buddy]||S.mons[S.order[S.order.length-1]];
  const bow=m=>monSVG(m,{noBg:1,tod:formsOf(m).includes(nowTimeKey())?nowTimeKey():bornKey(m)});
  const wild=(k,c)=>{const m=makeMonster({key:k,chain:c.chain,storeName:c.storeName,town:c.town,ward:c.ward,tags:c.tags||{},special:c.special,unmapped:false,hour:12,photoHue:null,lat:c.lat,lon:c.lon});m.g.shiny=false;m.night=false;m.wild=true;m.seen=!!c.seen;return m};
  const cache={};
  function load(src,css){return new Promise((ok,ng)=>{const e=document.createElement(css?'link':'script');if(css){e.rel='stylesheet';e.href=src}else e.src=src;e.onload=ok;e.onerror=()=>ng(new Error('地図の部品が読めません'));document.head.appendChild(e)})}
  function tip(t,ms){$('mhTip').textContent=t;clearTimeout(tipT);if(ms)tipT=setTimeout(idle,ms)}
  function idle(){
    if(failMsg)return tip(failMsg);
    if(scanning)return tip('近所のコンビニをさがし中…');
    if(!S.order.length)return tip('影が立っているところがコンビニ。近づいて撮ってみよう');
    const L=['影のいないコンビニを見つけたら大チャンス。「かくれ店」のまぼろしの子がいる'];
    const hid=S.order.filter(k=>S.mons[k].unmapped).length;if(hid)L.push(`かくれ店を ${hid}軒 見つけた。まだまだあるはず`);
    const tk=nowTimeKey(),f=raw&&S.order.map(k=>S.mons[k]).filter(m=>m.lat!=null&&!formsOf(m).includes(tk)&&distM(raw.lat,raw.lon,m.lat,m.lon)<1500)[0];if(f)L.push(`いま撮りに行くと、${f.name} の${LIKE_N[tk]}の姿が見られる`);
    tip(L[Math.floor(Date.now()/60000)%L.length],7000);tipT=setTimeout(()=>{$('mhTip').textContent=''},7000);
  }
  function top(){$('mhCount').textContent=`仲間 ${S.order.length}`+(S.order.some(k=>S.mons[k].unmapped)?` 🚩${S.order.filter(k=>S.mons[k].unmapped).length}`:'');$('mhMute').textContent=S.mute?'🔇':'🔈'}
  function draw(){
    if(!W||!raw)return;const P=W.pos;drawnAt={...P};const want=new Map();
    for(const [k,c] of Object.entries(S.known||{}))if(!S.mons[k])want.set(k,{c,d:czDist(P.lat,P.lon,c.lat,c.lon)});
    for(const k of S.order){const m=S.mons[k];if(m&&m.lat!=null)want.set(k,{m,d:czDist(P.lat,P.lon,m.lat,m.lon)})}
    const list=[...want].filter(e=>e[1].d<750).sort((a,b)=>a[1].d-b[1].d).slice(0,36),keep=new Set(list.map(e=>e[0]));
    for(const k of [...W.items.keys()])if(!keep.has(k))W.removeItem(k);
    for(const [k,{c,m}] of list){const ch=CHAINS[(m||c).chain],cols=ch.cols||['#ff6f61','#ffc23d','#3cc7a0'];
      const sg=`<b class="sg" style="background:linear-gradient(${cols[0]} 0 34%,${cols[1]} 34% 67%,${cols[2]} 67%)"></b>`;
      const ck=k+(m?'o'+nowTimeKey()+formsOf(m).length:'u'+(c.seen?1:0));
      const svg=cache[ck]||(cache[ck]=m?bow(m):monSVG(wild(k,c),{sil:!c.seen,noBg:1}));
      const up=m?(m.unmapped?'🚩':''):rareHint(c)?'✨':'';
      W.setItem(k,(m||c).lat,(m||c).lon,svg+sg+(up?`<b class="up">${up}</b>`:''),m?'own':'wildshop',()=>openCard(k)).el.classList.add('cz-shop')}
    hot();
  }
  function openCard(k){ac();card=k;SE.tick();renderCard();$('mhCard').classList.add('on')}
  function closeCard(){card=null;$('mhCard').classList.remove('on')}
  function renderCard(){
    const k=card,m=S.mons[k],c=(S.known||{})[k];if(!m&&!c)return closeCard();
    const o=m||c,tk=nowTimeKey(),nf=m&&!formsOf(m).includes(tk);
    const w=m?null:wild(k,c);
    $('mhCard').innerHTML=`<button class="x" id="mcX">✕</button><div class="hd">${m?bow(m):monSVG(w,{sil:!c.seen,noBg:1})}<div style="flex:1;min-width:0;padding-right:26px"><b style="font-size:18px">${m?esc(m.name):c.seen?esc(w.name):'???'}</b>${m?` <span style="color:#f2a900">${'★'.repeat(m.rare+1)}</span>`:rareHint(c)?' <span class="sub">✨レアの気配</span>':''}
      <div class="sub">${esc(o.storeName)}${o.town?'('+esc(o.town)+')':''}</div><div class="sub"><b id="mcD"></b> ${mapLink(o.lat,o.lon,'道を見る')}</div></div></div>
      ${m?(nf?`<div class="sub" style="margin-top:6px">いま撮ると、${LIKE_N[tk]}の姿が見られる</div>`:''):''}
      <div class="row">${m?`<button class="btn mint" id="mcOpen">カードを見る</button>`:`<button class="btn yel" id="mcFight">戦う</button>`}<button class="btn" id="mcShoot" style="background:var(--c2)">📷 撮る</button></div>`;
    $('mcX').onclick=closeCard;
    $('mcShoot').onclick=()=>$('btnShoot').click();
    if(m)$('mcOpen').onclick=()=>{closeCard();show('detail');renderDetail(m)};
    else $('mcFight').onclick=()=>{if(!S.order.length){toast('まずは撮って仲間を作ろう');return}w.dist=dist(k);closeCard();
      openPrep(null,w,[...W.items].filter(([x,i])=>x!==k&&i.in&&!S.mons[x]&&S.known[x]).map(([x,i])=>{const f=wild(x,S.known[x]);f.dist=i.d;return f}))};
    cardDist();
  }
  const dist=k=>{const o=S.mons[k]||S.known[k];return czDist(W.pos.lat,W.pos.lon,o.lat,o.lon)};
  function cardDist(){if(!card||!$('mcD'))return;const d=dist(card),i=(W.items.get(card)||{}).in;$('mcD').textContent=i?'円の中!':'あと '+fmt(Math.max(1,d-W.o.radius))+' 近づこう';for(const b of['mcFight','mcShoot'])if($(b))$(b).disabled=!i}
  function hot(){$('mhShoot').classList.toggle('hot',[...W.items].some(([x,v])=>v.in&&!S.mons[x]))}
  function onNear(k,i,it){
    hot();if(card===k)cardDist();
    if(!i||S.mons[k]||!shown())return;if(nearAt[k]&&Date.now()-nearAt[k]<600000)return;nearAt[k]=Date.now();
    [784,1175,1568].forEach((f,j)=>tone(f,.22,'triangle',.09,j*.11));const c=S.known[k];tip(`${c?c.storeName:'店'}の前で影が動いた! 立ち止まってタップ`,8000)}
  async function scan(){
    if(scanning||!raw||Date.now()<retryAt)return;if(scanAt&&czDist(scanAt.lat,scanAt.lon,raw.lat,raw.lon)<700)return;
    scanning=true;idle();const p={...raw};
    try{const a=await lookAround(p.lat,p.lon,1500,2500);rememberKnown(a,p);scanAt=p;scanning=false;draw();
      tip(a.stores.length?`このあたりのコンビニ ${a.stores.length}軒。影のいない店は「かくれ店」`:'このあたりの地図にコンビニがない。見つけたらぜんぶ「かくれ店」!',6000)}
    catch(e){retryAt=Date.now()+60000;scanning=false;tip('店の地図が混んでいます。1分後にもう一度さがします(撮るのはできます)',7000)}
  }
  function got(lat,lon,acc,sp){
    const first=!raw;raw={lat,lon,acc,at:Date.now()};failMsg='';if(!W)return;
    W.setPos(lat,lon,acc,sp);if(first)idle();
    if(!S.lastPos||czDist(S.lastPos.lat,S.lastPos.lon,lat,lon)>100){S.lastPos={lat,lon,at:Date.now()};save()}
    if(!drawnAt||czDist(drawnAt.lat,drawnAt.lon,lat,lon)>50)draw();scan()}
  function startWatch(){
    if(watch!=null)return;
    if(DEBUG&&$('dbgLoc').value!=='gps'){const L=DBG_LOCS[+$('dbgLoc').value];watch='dbg';if(!raw)got(L[1],L[2],10,0);return}
    if(!navigator.geolocation){failMsg='この端末では位置情報が使えません';return idle()}
    watch=navigator.geolocation.watchPosition(p=>{if(!S.geoOK){S.geoOK=1;save()}got(p.coords.latitude,p.coords.longitude,p.coords.accuracy,p.coords.speed)},
      e=>{if(e.code===1){failMsg='位置情報がオフです。設定 > プライバシーとセキュリティ > 位置情報サービス > Safariのウェブサイト をオンにしてね';stopWatch()}else if(!raw)failMsg='位置をさがし中…(空が見える場所だと早い)';idle()},
      {enableHighAccuracy:true,maximumAge:1000,timeout:25000});
  }
  function stopWatch(){if(watch!=null&&watch!=='dbg')navigator.geolocation.clearWatch(watch);watch=null}
  function resume(){if(!shown()||!W)return;W.paused=false;W.setNight(isNight());$('mapHome').classList.toggle('ngt',isNight());const b=buddy();W.setBuddy(b?bow(b):eggSVG('nora',0));top();draw();if(card)renderCard();startWatch();idle()}
  function pause(){if(W)W.paused=true;stopWatch()}
  function apply(){document.body.classList.toggle('map',shown())}
  function classic(msg){on=false;pause();apply();if(msg)toast(msg)}
  async function begin(){
    if(booting||W)return;booting=true;tip('地図を読みこみ中…');
    try{
      if(!window.maplibregl)await Promise.all([load('lib/maplibre-gl.css',1),withTO(load('lib/maplibre-gl.js'),20000)]);
      const p=S.lastPos||{lat:33.8868,lon:130.8826},b=buddy();
      W=new WalkMap($('mapBox'),{lat:p.lat,lon:p.lon,night:isNight(),meSVG:CZ_ME,buddySVG:b?bow(b):eggSVG('nora',0),onNear,
        onMove:()=>{if(card)cardDist()},onFollow:f=>$('mhMe').style.display=f?'none':'',
        onTap:l=>{if(card)return closeCard();if(watch==='dbg'){const T=W.tgt,d=czDist(T.lat,T.lon,l.lat,l.lng),n=Math.max(1,Math.ceil(d/12));let i=0;clearInterval(begin.t);const a={...T};begin.t=setInterval(()=>{i++;got(a.lat+(l.lat-a.lat)*i/n,a.lon+(l.lng-a.lon)*i/n,8,2);if(i>=n)clearInterval(begin.t)},400)}}});
      setTimeout(()=>{if(on&&W&&!W.ready){classic('地図が出ないので、リストで表示します')}},25000);
      booting=false;if(raw){const r=raw;raw=null;got(r.lat,r.lon,r.acc,0)}resume();
      setTimeout(()=>{if(shown()&&!failMsg)toast('歩きながら画面を見続けないでね。近づいたら音で知らせます')},1200);
    }catch(e){booting=false;W=null;classic('地図が出せないので、リストで表示します')}
  }
  function open(){on=true;S.mapOff=0;save();show('home')}
  function onShow(id){if(!on)return;apply();if(id==='home'){if(!started)return first();if(W)resume();else begin()}else{closeCard();pause()}}
  function first(){
    if(S.geoOK||DEBUG){started=true;return begin()}
    const sa=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
    $('mhStart').innerHTML=`${eggSVG('nora',0)}<b style="font-size:24px">コンビニモンスター</b><div>近所のコンビニの前に、影が立っている。<br>歩いて近づいて、お店の外観を撮ると<br>その店だけのモンスターが生まれる。</div>
      ${!sa&&/iPhone|iPad/.test(navigator.userAgent)?'<div class="notice" style="background:#fff3c4;margin:0">先に 共有ボタン →「ホーム画面に追加」して、そのアイコンから遊んでね(Safariのデータは引き継がれません)</div>':''}
      <button class="btn big" id="mhGo" style="max-width:300px">はじめる</button><div class="sub">このあと位置情報の許可を聞かれます。<br>歩きスマホはしないこと。人が写らないように撮ってね。</div>`;
    $('mhStart').classList.add('on');$('mhGo').onclick=()=>{ac();started=true;$('mhStart').classList.remove('on');startWatch();begin()}
  }
  function boot(){if(S.mapOff)return;on=true;show('home')}
  $('mhDex').onclick=()=>$('btnDex').click();$('mhCount').onclick=()=>$('btnDex').click();
  $('mhShoot').onclick=()=>$('btnShoot').click();
  $('mhFight').onclick=()=>{ac();openPrep()};
  $('mhMute').onclick=()=>{$('btnMute').click();top()};
  $('mhList').onclick=()=>{closeCard();S.mapOff=1;save();classic();renderHome()};
  $('mhMe').onclick=()=>W&&W.setFollow(true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else resume()});
  setInterval(()=>{if(shown()&&W&&!document.hidden){scan();if(!$('mhTip').textContent)idle()}},30000);
  return{boot,open,onShow,classic,get W(){return W},got,pos:()=>raw&&W&&(watch==='dbg'||DEBUG&&$('dbgLoc').value!=='gps'||Date.now()-raw.at<8000)?{lat:raw.lat,lon:raw.lon,acc:raw.acc}:null};
})();
