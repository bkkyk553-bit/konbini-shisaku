/* 地図のホーム。index.html の S・makeMonster・monSVG・lookAround などを使う */
'use strict';
window.MapHome=(()=>{
  let W=null,on=false,booting=false,watch=null,raw=null,scanAt=null,scanning=false,retryAt=0,card=null,drawnAt=null,tipT=0,failMsg='',started=false,nearAt={};
  const shown=()=>on&&$('home').classList.contains('on');
  const isNight=()=>{const h=new Date().getHours();return Q.has('night')||!Q.has('day')&&(h>=18||h<5)};
  const fmt=d=>d<1000?Math.max(1,Math.round(d))+'m':(d/1000).toFixed(1)+'km';
  const buddy=()=>S.mons[S.buddy]||S.mons[S.order[S.order.length-1]];
  const bow=(m,o)=>monSVG(m,{noBg:1,...(o||{}),tod:formsOf(m).includes(nowTimeKey())?nowTimeKey():bornKey(m)});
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
  /* 会員ランク。今あるデータから出すだけで、強さやごほうびには関係しない */
  const RANK=['新入り','通りがかり','顔なじみ','常連','店長の知り合い','町の常連','深夜の主','コンビニ通','町のヌシ','伝説の客'];
  function rank(){const M=S.order.map(k=>S.mons[k]),e=M.reduce((a,m)=>a+10+(m.unmapped?15:0)+(formsOf(m).length-1)*3,0)+(S.wins||0)*2,lv=Math.floor((1+Math.sqrt(1+e*4/5))/2),a=5*lv*(lv-1),b=5*lv*(lv+1);return{lv,e,n:RANK[Math.min(RANK.length-1,lv-1)],p:(e-a)/(b-a),rest:b-e}}
  function top(){
    const R=rank(),b=buddy();$('mhMem').innerHTML=`<span class="fc">${b?bow(b):eggSVG('nora',0)}</span><span class="tx"><small>${R.n}</small><b>ランク ${R.lv}</b><i><u style="width:${Math.round(R.p*100)}%"></u></i></span>`;
    if(S.rankSeen==null){S.rankSeen=R.lv;save()}else if(R.lv>S.rankSeen){S.rankSeen=R.lv;save();setTimeout(()=>{if(!shown())return;SE.win();Kami.confetti($('mapHome'));$('mhUp').innerHTML=`<small>会員ランクアップ!</small><b>ランク ${R.lv}</b><span>${R.n}</span>`;$('mhUp').classList.remove('on');void $('mhUp').offsetWidth;$('mhUp').classList.add('on');setTimeout(()=>$('mhUp').classList.remove('on'),3200)},700)}}
  const rows=n=>[...W.items].filter(([k])=>!S.mons[k]&&S.known[k]).map(([k,i])=>({k,c:S.known[k],d:czDist(W.pos.lat,W.pos.lon,i.lat,i.lon),i})).sort((a,b)=>a.d-b.d).slice(0,n);
  let nearKey='';
  function near(){
    if(!W||!raw)return;const L=rows(3),key=L.map(x=>x.k+Math.round(x.d/5)+x.i.in).join();if(key===nearKey)return;nearKey=key;
    $('mhNear').innerHTML='<small>近くの店</small>'+(L.length?L.map(x=>`<span class="${x.i.in?'in':''}">${sil(x.k,x.c)}<b>${x.i.in?'いる!':fmt(x.d)}</b></span>`).join(''):'<span><b>なし</b></span>')}
  const silC={};const sil=(k,c)=>silC[k+(c.seen?1:0)]||(silC[k+(c.seen?1:0)]=monSVG(wild(k,c),{sil:!c.seen,noBg:1,map:1}));
  const cols=ch=>CHAINS[ch].cols||['#ff6f61','#ffc23d','#3cc7a0'];
  function sheet(id,on){$(id).classList.toggle('on',on);if(on)ac()}
  function openList(){
    if(!W||!raw)return;SE.tick();const L=rows(40);
    $('mhList').innerHTML=`<div class="rcp"><button class="x" data-x>✕</button><h3>近くの店</h3><div class="sub" style="text-align:center">まだ会っていない店を近い順に</div>${L.length?L.map(x=>`<button class="ln" data-k="${esc(x.k)}">${sil(x.k,x.c)}<span class="nm"><b>${x.c.seen?esc(wild(x.k,x.c).name):'???'}${rareHint(x.c)?' ✨':''}</b><small>${esc(x.c.storeName)}</small></span><i style="background:linear-gradient(${cols(x.c.chain).map((c,i)=>`${c} ${i*33}% ${i*33+34}%`).join()})"></i><em>${x.i.in?'円の中':fmt(x.d)}</em></button>`).join(''):'<div class="notice">750mの中に、まだの店はない。歩いてみよう。</div>'}<div class="ttl"><span>合計</span><b>${L.length}店</b></div><div class="sub" style="text-align:center">影のいないコンビニは「かくれ店」。<br>撮ると★3以上の子が生まれる。</div></div>`;
    $('mhList').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{sheet('mhList',false);openCard(b.dataset.k)});$('mhList').scrollTop=0;sheet('mhList',true)}
  function openMenu(){
    SE.tick();closeCard();const R=rank(),b=buddy(),M=S.order.map(k=>S.mons[k]);
    $('mhMenu').innerHTML=`<div class="bag"><button class="x" data-x>✕</button><div class="mem"><div class="face idle">${b?bow(b):eggSVG('nora',0)}</div><div><small>コンビニモンスター 会員証</small><b>${R.n}</b><div class="rk">ランク ${R.lv}<i><u style="width:${Math.round(R.p*100)}%"></u></i></div><small>あと ${R.rest} でランクアップ</small></div></div>
      <div class="cnt"><div>仲間<b>${M.length}</b></div><div>かくれ店<b>${M.filter(m=>m.unmapped).length}</b></div><div>勝ち<b>${S.wins||0}</b></div></div>
      ${M.length>1?`<h3>つれて歩く子</h3><div class="pickrow">${S.order.slice().reverse().map(k=>`<button class="pick ${b&&b.key===k?'on':''}" data-b="${esc(k)}">${bow(S.mons[k])}<b>${esc(S.mons[k].name)}</b></button>`).join('')}</div>`:''}
      <div class="tags2"><button class="tg a" data-m="dex">${IC.dex}図鑑</button><button class="tg b" data-m="fight">${IC.fight}戦う</button><button class="tg c" data-m="mute">${S.mute?IC.off:IC.on}<span>${S.mute?'音なし':'音あり'}</span></button><button class="tg d" data-m="list">${IC.list}文字で見る</button></div>
      <div class="sub" style="text-align:center">データの控えは図鑑の下にあります ・ 試作 ${VER}</div></div>`;
    const E=$('mhMenu');E.querySelectorAll('[data-b]').forEach(x=>x.onclick=()=>{S.buddy=x.dataset.b;save();SE.ok();W&&W.setBuddy(bow(buddy(),{map:1}));top();openMenu()});
    const A={dex:()=>$('btnDex').click(),fight:()=>openPrep(),mute:()=>{$('btnMute').click();openMenu()},list:()=>{S.mapOff=1;save();classic();renderHome()}};
    E.querySelectorAll('[data-m]').forEach(x=>x.onclick=()=>{if(x.dataset.m!=='mute')sheet('mhMenu',false);A[x.dataset.m]()});sheet('mhMenu',true)}
  const ic=s=>`<svg viewBox="0 0 48 48" fill="none" stroke="#2a2230" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">${s}</svg>`;
  const IC={dex:ic('<path d="M24,12 C18,7 10,7 6,9 V38 C11,36 18,36 24,41 C30,36 37,36 42,38 V9 C38,7 30,7 24,12Z" fill="#fff"/><path d="M24,12 V41 M12,18 h6 M12,25 h6 M30,18 h6 M30,25 h6"/>'),
    fight:ic('<path d="M24,4 L28,15 L39,9 L34,20 L45,24 L34,28 L39,39 L28,33 L24,44 L20,33 L9,39 L14,28 L3,24 L14,20 L9,9 L20,15Z" fill="#fff"/><path d="M24,17 V26 M24,32 v.2" stroke-width="4.500"/>'),
    on:ic('<path d="M6,18 H14 L25,8 V40 L14,30 H6Z" fill="#fff"/><path d="M32,17 Q37,24 32,31 M37,11 Q46,24 37,37"/>'),off:ic('<path d="M6,18 H14 L25,8 V40 L14,30 H6Z" fill="#fff"/><path d="M32,18 L43,30 M43,18 L32,30"/>'),
    list:ic('<path d="M10,5 H38 V43 L33,39 L28.500,43 L24,39 L19.5,43 L15,39 L10,43Z" fill="#fff"/><path d="M17,14 h14 M17,21 h14 M17,28 h8"/>')};
  function draw(){
    if(!W||!raw)return;const P=W.pos;drawnAt={...P};const want=new Map();
    for(const [k,c] of Object.entries(S.known||{}))if(!S.mons[k])want.set(k,{c,d:czDist(P.lat,P.lon,c.lat,c.lon)});
    for(const k of S.order){const m=S.mons[k];if(m&&m.lat!=null)want.set(k,{m,d:czDist(P.lat,P.lon,m.lat,m.lon)})}
    const list=[...want].filter(e=>e[1].d<750).sort((a,b)=>a[1].d-b[1].d).slice(0,36),keep=new Set(list.map(e=>e[0]));
    for(const k of [...W.items.keys()])if(!keep.has(k))W.removeItem(k);
    const nt=isNight();
    for(const [k,{c,m}] of list){const cs=cols((m||c).chain),ck=k+nt+(m?'o'+nowTimeKey()+formsOf(m).length:'u'+(c.seen?1:0));
      const h=cache[ck]||(cache[ck]=Kami.img(Kami.shop(cs,{night:nt}),260,'sh')+Kami.img(m?bow(m,{map:1}):sil(k,c),200,'mo'));
      const up=m?(m.unmapped?'<b class="up fg"></b>':''):rareHint(c)?'<b class="up">✨</b>':'';
      W.setItem(k,(m||c).lat,(m||c).lon,h+up,m?'own':'wildshop',()=>openCard(k)).el.classList.add('cz-shop')}
    near();
    hot();
  }
  function openCard(k){ac();card=k;SE.tick();renderCard();$('mhCard').classList.add('on');$('mapHome').classList.add('look');const o=S.mons[k]||S.known[k];if(W&&o)W.lookAt(o)}
  function closeCard(){card=null;$('mhCard').classList.remove('on');$('mapHome').classList.remove('look');if(W)W.lookAt(null)}
  function renderCard(){
    const k=card,m=S.mons[k],c=(S.known||{})[k];if(!m&&!c)return closeCard();
    const o=m||c,tk=nowTimeKey(),nf=m&&!formsOf(m).includes(tk);
    const w=m?null:wild(k,c);
    const st=[...Array(4)].map((_,i)=>`<i class="${m&&i<=m.rare?'on':''}">★</i>`).join('');
    $('mhCard').innerHTML=`<button class="x" id="mcX">✕</button><div class="stg">${Kami.shop(cols(o.chain),{night:isNight()})}<div class="mo idle" style="--bob:${bobOf(m||w)}">${m?bow(m):monSVG(w,{sil:!c.seen,noBg:1})}</div></div>
      <div class="nm">${m?esc(m.name):c.seen?esc(w.name):'???'}</div><div class="st">${m?st:rareHint(c)?'<span>✨ レアの気配</span>':c.seen?'<span>戦ったことがある相手</span>':'<span>だれかいる</span>'}</div>
      <div class="ln2"><span>お店</span><b>${esc(o.storeName)}${o.town?'('+esc(o.town)+')':''}</b></div><div class="ln2"><span>距離</span><b><em id="mcD"></em> ${mapLink(o.lat,o.lon,'道を見る')}</b></div>
      ${nf?`<div class="ln2"><span>姿</span><b>いま撮ると${LIKE_N[tk]}の姿が見られる</b></div>`:''}
      <div class="row">${m?`<button class="btn mint" id="mcOpen">カードを見る</button>`:`<button class="btn yel" id="mcFight">戦う</button>`}<button class="btn red" id="mcShoot">撮る</button></div>`;
    $('mcX').onclick=closeCard;
    $('mcShoot').onclick=()=>$('btnShoot').click();
    if(m)$('mcOpen').onclick=()=>{closeCard();show('detail');renderDetail(m)};
    else $('mcFight').onclick=()=>{if(!S.order.length){toast('まずは撮って仲間を作ろう');return}w.dist=dist(k);closeCard();
      openPrep(null,w,[...W.items].filter(([x,i])=>x!==k&&i.in&&!S.mons[x]&&S.known[x]).map(([x,i])=>{const f=wild(x,S.known[x]);f.dist=i.d;return f}))};
    cardDist();
  }
  const dist=k=>{const o=S.mons[k]||S.known[k];return czDist(W.pos.lat,W.pos.lon,o.lat,o.lon)};
  function cardDist(){if(!card||!$('mcD'))return;const d=dist(card),i=(W.items.get(card)||{}).in;$('mcD').textContent=i?'円の中。いま会える!':'あと '+fmt(Math.max(1,d-W.o.radius))+' 近づこう';for(const b of['mcFight','mcShoot'])if($(b))$(b).disabled=!i}
  function hot(){$('mhShoot').classList.toggle('hot',[...W.items].some(([x,v])=>v.in&&!S.mons[x]))}
  function onNear(k,i,it){
    hot();near();if(card===k)cardDist();
    if(!i||S.mons[k]||!shown())return;if(nearAt[k]&&Date.now()-nearAt[k]<600000)return;nearAt[k]=Date.now();
    [784,1175,1568].forEach((f,j)=>tone(f,.22,'triangle',.09,j*.11));const c=S.known[k];tip(`${c?c.storeName:'店'}の前に影が飛び出した! 立ち止まってタップ`,8000);noise(.12,.08)}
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
  function resume(){if(!shown()||!W)return;W.paused=false;W.setNight(isNight());$('mapHome').classList.toggle('ngt',isNight());const b=buddy();W.setBuddy(b?bow(b,{map:1}):eggSVG('nora',0));top();draw();if(card)renderCard();startWatch();idle()}
  function pause(){if(W)W.paused=true;stopWatch()}
  function apply(){document.body.classList.toggle('map',shown())}
  function classic(msg){on=false;pause();apply();if(msg)toast(msg)}
  async function begin(){
    if(booting||W)return;booting=true;tip('地図を読みこみ中…');
    try{
      if(!window.maplibregl)await Promise.all([load('lib/maplibre-gl.css',1),withTO(load('lib/maplibre-gl.js'),20000)]);
      const p=S.lastPos||{lat:33.8868,lon:130.8826},b=buddy();
      W=new WalkMap($('mapBox'),{lat:p.lat,lon:p.lon,night:isNight(),meSVG:CZ_ME.front,meBack:CZ_ME.back,buddySVG:b?bow(b,{map:1}):eggSVG('nora',0),onNear,
        onMove:()=>{if(card)cardDist();near()},onTurn:b=>$('mhComp').firstChild.style.transform=`rotate(${(-b).toFixed(1)}deg)`,
        onTap:l=>{if(card)return closeCard();if(watch==='dbg'){const T=W.tgt,d=czDist(T.lat,T.lon,l.lat,l.lng),n=Math.max(1,Math.ceil(d/12));let i=0;clearInterval(begin.t);const a={...T};begin.t=setInterval(()=>{i++;got(a.lat+(l.lat-a.lat)*i/n,a.lon+(l.lng-a.lon)*i/n,8,2);if(i>=n)clearInterval(begin.t)},400)}}});
      setTimeout(()=>{if(on&&W&&!W.ready){classic('地図が出ないので、リストで表示します')}},25000);
      booting=false;if(raw){const r=raw;raw=null;got(r.lat,r.lon,r.acc,0)}resume();
      setTimeout(()=>{if(shown()&&!failMsg)toast('歩きながら画面を見続けないでね。近づいたら音で知らせます')},1200);
    }catch(e){booting=false;W=null;classic('地図が出せないので、リストで表示します')}
  }
  function open(){on=true;S.mapOff=0;save();show('home')}
  function onShow(id){if(!on)return;apply();if(id==='home'){if(!started)return first();if(W)resume();else begin()}else{closeCard();sheet('mhMenu',false);sheet('mhList',false);pause()}}
  function first(){
    if(S.geoOK||DEBUG){started=true;return begin()}
    const sa=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
    $('mhStart').innerHTML=`${eggSVG('nora',0)}<b style="font-size:24px">コンビニモンスター</b><div>近所のコンビニの前に、影が立っている。<br>歩いて近づいて、お店の外観を撮ると<br>その店だけのモンスターが生まれる。</div>
      ${!sa&&/iPhone|iPad/.test(navigator.userAgent)?'<div class="notice" style="background:#fff3c4;margin:0">先に 共有ボタン →「ホーム画面に追加」して、そのアイコンから遊んでね(Safariのデータは引き継がれません)</div>':''}
      <button class="btn big" id="mhGo" style="max-width:300px">はじめる</button><div class="sub">このあと位置情報の許可を聞かれます。<br>歩きスマホはしないこと。人が写らないように撮ってね。</div>`;
    $('mhStart').classList.add('on');$('mhGo').onclick=()=>{ac();started=true;$('mhStart').classList.remove('on');startWatch();begin()}
  }
  function boot(){if(S.mapOff)return;on=true;show('home')}
  $('mhMem').onclick=openMenu;$('mhNear').onclick=openList;$('mhComp').onclick=()=>{if(W){SE.tick();closeCard();W.setFollow()}};
  $('mhShoot').onclick=()=>$('btnShoot').click();
  for(const id of['mhList','mhMenu'])$(id).onclick=e=>{if(e.target===$(id)||e.target.closest('[data-x]')){sheet(id,false);SE.tick()}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else resume()});
  setInterval(()=>{if(shown()&&W&&!document.hidden){scan();if(!$('mhTip').textContent)idle()}},30000);
  return{boot,open,openMenu,openList,openCard,rank,onShow,classic,get W(){return W},got,pos:()=>raw&&W&&(watch==='dbg'||DEBUG&&$('dbgLoc').value!=='gps'||Date.now()-raw.at<8000)?{lat:raw.lat,lon:raw.lon,acc:raw.acc}:null};
})();
