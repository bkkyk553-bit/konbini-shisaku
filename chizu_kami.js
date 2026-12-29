/* 紙の見た目の部品(コンビニモンスター)。index.html と chizu*.js の前に読む */
'use strict';
const Kami=(()=>{
  let n=0;const O='#2a2230';
  /* 絵(SVGの中身)に白いふちと紙の影を付ける。線と塗りを1色にした写しを後ろに敷く */
  function cut(inner,{w=16,sh=1,edge='#fff'}={}){
    const id='kc'+(n++);
    const flat=inner.replace(/<defs>[\s\S]*?<\/defs>/g,'').replace(/<g clip-path[\s\S]*?<\/g>/g,'').replace(/<text[\s\S]*?<\/text>/g,'').replace(/ opacity="[^"]*"/g,'')
      .replace(/fill="(?!none)[^"]*"/g,'fill="currentColor"').replace(/stroke="[^"]*"/g,'stroke="currentColor"').replace(/stroke-width="([\d.]+)"/g,(_,v)=>`stroke-width="${+v+w}"`);
    return `<defs><g id="${id}" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${flat}</g></defs>`+
      (sh?`<use href="#${id}" color="#3a2a20" opacity=".22" transform="translate(5,6)"/>`:'')+`<use href="#${id}" color="${edge}"/>`+inner}
  /* SVG → 画像(地図の上で軽く動かすため)。1枚ずつ作って使い回す */
  const pc=new Map();
  function png(svg,px=220){
    const key=px+svg.replace(/(id="|#)(m|kc|ec)\d+/g,'$1');if(pc.has(key))return pc.get(key);
    const p=new Promise(ok=>{
      const vb=(svg.match(/viewBox="([^"]+)"/)||[0,'0 0 200 200'])[1].split(' ').map(Number),h=Math.round(px*vb[3]/vb[2]);
      const s=svg.replace(/<svg([^>]*)>/,(m,a)=>`<svg${/xmlns/.test(a)?a:a+' xmlns="http://www.w3.org/2000/svg"'} width="${px}" height="${h}">`);
      const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=px;c.height=h;c.getContext('2d').drawImage(im,0,0,px,h);c.toBlob(b=>ok(b?URL.createObjectURL(b):im.src))}catch(e){ok(im.src)}};
      im.onerror=()=>ok('');im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)});
    pc.set(key,p);return p}
  /* 地図用の絵。HTMLの文字は毎回同じにして、置いたあと fill で中身を入れる */
  const reg=[],ri=new Map();
  function img(svg,px,cls=''){const k=px+svg;let i=ri.get(k);if(i==null){i=reg.push(png(svg,px))-1;ri.set(k,i)}return`<img data-ki="${i}" class="${cls}" alt="" draggable="false">`}
  function fill(root){root.querySelectorAll('img[data-ki]:not([src])').forEach(e=>reg[+e.dataset.ki].then(u=>{if(u)e.src=u}))}
  /* 小さな紙のお店。ロゴは使わず、しま模様の色だけ */
  function shop(cols,o={}){
    const [a,b,c]=cols,win=o.night?'#ffe489':'#cdeef2',wall=o.night?'#d9cfe6':'#fffaf0';let s='';
    s+=`<path d="M22,152 V44 H178 V152Z" fill="${wall}" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>`;
    s+=`<rect x="14" y="22" width="172" height="30" rx="3" fill="${a}" stroke="${O}" stroke-width="4"/><g clip-path="none"><rect x="16" y="32" width="168" height="8" fill="${b}"/><rect x="16" y="40" width="168" height="10" fill="${c}"/></g>`;
    s+=`<rect x="32" y="78" width="44" height="52" fill="${win}" stroke="${O}" stroke-width="3.500"/><rect x="124" y="78" width="44" height="52" fill="${win}" stroke="${O}" stroke-width="3.5"/>`;
    s+=`<rect x="82" y="76" width="36" height="76" fill="${win}" stroke="${O}" stroke-width="3.5"/><path d="M100,76 V152" stroke="${O}" stroke-width="3"/>`;
    s+=`<g clip-path="none"><rect x="37" y="104" width="9" height="22" fill="${a}"/><rect x="48" y="98" width="8" height="28" fill="${b==='#FFFFFF'?a:b}"/><rect x="58" y="108" width="12" height="18" fill="#ffc23d"/><rect x="129" y="100" width="12" height="26" fill="#ff8f7f"/><rect x="144" y="106" width="8" height="20" fill="${a}"/><rect x="154" y="96" width="9" height="30" fill="#8fd6b4"/><path d="M36,92 L50,82 M128,94 L144,82" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`;
    let aw='';for(let i=0;i<8;i++)aw+=`<path d="M${20+i*20},52 h20 v14 a10,9 0 0,1 -20,0Z" fill="${i%2?'#fff':a}" stroke="${O}" stroke-width="3"/>`;s+=aw;
    return`<svg viewBox="0 0 200 164" xmlns="http://www.w3.org/2000/svg">${cut(s,{w:13,sh:0})}</svg>`}
  /* 紙の手ざわり(地図の模様・背景) */
  function paper(base,o={}){
    const S=o.size||128,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');let r=o.seed||7;const R=()=>(r=(r*16807)%2147483647)/2147483647;
    x.fillStyle=base;x.fillRect(0,0,S,S);if(o.draw)o.draw(x,S,R);
    const N=o.grain==null?1:o.grain;
    for(let i=0;i<S*2.4*N;i++){x.fillStyle=R()<.5?'rgba(255,255,255,.22)':'rgba(90,60,30,.055)';x.fillRect(R()*S,R()*S,1+R()*1.6,1+R()*1.6)}
    x.lineWidth=.8;for(let i=0;i<10*N;i++){x.strokeStyle=R()<.5?'rgba(255,255,255,.3)':'rgba(90,60,30,.07)';const a=R()*S,b=R()*S;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+8*R(),b+8*R(),a+14*R()-7,b+14*R());x.stroke()}
    return c}
  const data=c=>({width:c.width,height:c.height,data:c.getContext('2d').getImageData(0,0,c.width,c.height).data});
  /* 地平線の町並みと雲。横につながる絵 */
  const uri=s=>`url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  function skyline(night){
    const P=night?['#5a4d8a','#6d5fa3','#4d6f8f','#7a5f92']:['#f3b58c','#f7d38a','#a9d8c8','#f2a39a'],W=960;let s='',x=0,i=0,r=11;const R=()=>(r=(r*16807)%2147483647)/2147483647;const E=night?'#cfc4ea':'#fff';
    let far=`<path d="M0,110 V62 Q60,20 130,58 Q190,14 270,54 Q350,24 430,60 Q500,16 590,52 Q680,22 760,58 Q850,20 960,62 V110Z" fill="${night?'#3f3a70':'#bfe3cf'}" stroke="${E}" stroke-width="4"/>`;
    while(x<W-20){const w=Math.min(W-x,34+R()*46),h=26+R()*42,y=110-h,c=P[i%4],k=i%5;
      s+=`<rect x="${x+2}" y="${y}" width="${w-3}" height="${h+6}" fill="${c}" stroke="${E}" stroke-width="3.5"/>`;
      if(k===0)for(let a=x+8;a<x+w-9;a+=5+R()*5)s+=`<rect x="${a}" y="${y+7}" width="${1.500+R()*2.5}" height="${h*.55}" fill="${night?'#ffe489':O}" opacity=".7"/>`;
      else if(k===1)for(let a=y+9;a<104;a+=7)s+=`<rect x="${x+8}" y="${a}" width="${(w-18)*(.5+R()*.5)}" height="2.5" fill="${O}" opacity=".35"/>`;
      else if(k===2)s+=`<path d="M${x+2},${y} l${(w-3)/2},-15 l${(w-3)/2},15Z" fill="${P[(i+1)%4]}" stroke="${E}" stroke-width="3.5"/>`;
      else for(let a=y+9;a<100;a+=13)for(let b=x+9;b<x+w-12;b+=13)s+=`<rect x="${b}" y="${a}" width="7" height="7" fill="${night?'#ffe489':'#fff'}" opacity="${night?.9:.75}"/>`;
      x+=w;i++}
    return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="112" viewBox="0 0 ${W} 112">${far}${s}</svg>`)}
  function clouds(night){
    const cl=(x,y,k)=>`<path d="M${x},0 V${y}" stroke="${night?'#b9afe0':'#b58f6a'}" stroke-width="1.5" stroke-dasharray="4 3"/><g transform="translate(${x-44*k},${y}) scale(${k})"><path d="M14,40 a14,14 0 0,1 4,-27 a20,20 0 0,1 36,-3 a16,16 0 0,1 26,10 a11,11 0 0,1 -2,20Z" fill="#5a4530" opacity=".16" transform="translate(4,5)"/><path d="M14,40 a14,14 0 0,1 4,-27 a20,20 0 0,1 36,-3 a16,16 0 0,1 26,10 a11,11 0 0,1 -2,20Z" fill="${night?'#8c82c0':'#fff'}"/></g>`;
    const star=(x,y,k)=>`<path d="M${x},0 V${y}" stroke="#b9afe0" stroke-width="1"/><path transform="translate(${x},${y+7}) scale(${k})" d="M0,-8 L2.500,-2.500 L8,-2 L4,2 L5,8 L0,5 L-5,8 L-4,2 L-8,-2 L-2.5,-2.5Z" fill="#ffe489" stroke="#fff" stroke-width="1.5"/>`;
    const sun=night?`<path d="M560,0 V22" stroke="#b9afe0" stroke-width="1.5"/><path d="M566,22 a20,20 0 1,0 16,32 a16,16 0 1,1 -16,-32Z" fill="#ffe489" stroke="#fff" stroke-width="4"/>`:`<path d="M560,0 V20" stroke="#b58f6a" stroke-width="1.5" stroke-dasharray="4 3"/><circle cx="560" cy="42" r="21" fill="#ffc23d" stroke="#fff" stroke-width="5"/><path d="M560,21 V63" stroke="#e59a1f" stroke-width="1.5" opacity=".5"/>`;
    return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="820" height="120" viewBox="0 0 820 120">${cl(110,34,1)}${cl(330,14,.75)}${sun}${cl(720,30,.9)}${night?star(220,26,1)+star(430,50,.7)+star(650,16,.8)+star(30,60,.7):''}</svg>`)}
  /* 紙ふぶき */
  function confetti(el,cols=['#ff6f61','#ffc23d','#3cc7a0','#7fb6e8','#fff']){
    const b=document.createElement('div');b.className='kft';let h='';for(let i=0;i<34;i++){const a=Math.random();h+=`<i style="left:${Math.random()*100}%;background:${cols[i%cols.length]};animation-delay:${(Math.random()*.5).toFixed(2)}s;animation-duration:${(1.5+a*1.3).toFixed(2)}s;width:${7+a*7|0}px;height:${9+Math.random()*9|0}px;--dx:${(Math.random()*120-60)|0}px"></i>`}
    b.innerHTML=h;el.appendChild(b);setTimeout(()=>b.remove(),3600)}
  try{document.documentElement.style.setProperty('--paper',`url(${paper('#fbeed6',{size:160}).toDataURL()})`);document.documentElement.style.setProperty('--paperN',`url(${paper('#332f5e',{size:160,grain:.5}).toDataURL()})`);
    const cb=paper('#d9ae7c',{size:120,draw:(x,S)=>{x.fillStyle='rgba(120,75,30,.10)';for(let i=0;i<S;i+=12)x.fillRect(i,0,5,S)}});document.documentElement.style.setProperty('--card-b',`url(${cb.toDataURL()})`)}catch(e){}
  return{cut,png,img,fill,shop,paper,data,skyline,clouds,confetti};
})();
