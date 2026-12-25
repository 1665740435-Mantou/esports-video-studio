// Time is stored as seconds. Every in/out is snapped once to the current project's frame grid.
// Ranges are [start,end), so a handoff and a motion sheet agree on adjacent frames.
const uid=()=>crypto.randomUUID().slice(0,12);
const fps=()=>S.proj?U().fps:60;
const frame=t=>Math.round((Number(t)||0)*fps());
const snap=t=>frame(t)/fps();
function tc(t){
  const f=Math.max(0,frame(t)),n=Math.floor(f/fps());
  return (n>=3600?two(Math.floor(n/3600))+':':'')+two(Math.floor(n/60)%60)+':'+two(n%60)+':'+two(f%fps());
}
function clock(t){
  const n=Math.max(0,Math.floor(t));return (n>=3600?two(Math.floor(n/3600))+':':'')+two(Math.floor(n/60)%60)+':'+two(n%60);
}
function parseTime(v){
  const a=String(v).trim().replace(/: /g,':').replace(',','.').split(':');
  if(!a.every(x=>/^\d+(\.\d+)?$/.test(x))||a.length>4)return NaN;
  const f=a.length>=3?+a.pop():0;
  if(f>=fps()||!Number.isInteger(f))return NaN;
  if(a.length>1&&a.slice(1).some(x=>+x>=60))return NaN;
  return snap(a.reduce((n,v)=>n*60+Number(v),0)+f/fps());
}
const presets={
  title:{name:'Title reveal',icon:'title',text:'Along the way',dur:3.4,enter:350,exit:200,desc:'Raise the baseline and stop'},
  note:{name:'Side note',icon:'note',text:'Additional information',dur:3.6,enter:433,exit:300,desc:'- Get in and out. - Get out of the main body'},
  push:{name:'Focus',icon:'point',text:'',dur:4.2,enter:0,exit:0,desc:'Select the drop point in the image'},
  count:{name:'Number Update',icon:'number',text:'',dur:3.4,enter:650,exit:220,desc:'Fixed word width, accurate position at target'},
  chapter:{name:'Chapter acceptance',icon:'layers',text:'Chapter I',dur:3.7,enter:350,exit:250,desc:'Resize Chapter Name back to Top Left'},
  spot:{name:'Local Focus',icon:'target',text:'',dur:2.3,enter:315,exit:250,desc:'Drag bright areas, highlight the operating position on the screen'},
  page:{name:'Turn Page Transition',icon:'doc',text:'',dur:.82,enter:0,exit:0,desc:'Roll paper, cut mirrors while covering the painting'},
  wipe:{name:'Change of scenery mask',icon:'film',text:'',dur:.66,enter:0,exit:0,desc:'I rubbed it in the direction of the change of scenery'}
};
const positions={left:'Left',right:'Right',center:'Centred'};
const palette={ink:'Moo-Green',gold:'Black and gold',light:'Mibeau'};
const pushPeak=c=>c.tail==='cut'?c.end-1/fps():snap(c.start+(c.end-c.start)*.65);
const durationOf=(c)=>frame(c.end)-frame(c.start);
function cueTimes(c){
  const d=Math.max(1,durationOf(c)),enter=Math.round(c.enter*fps()/1000),exit=Math.round(c.exit*fps()/1000);
  const scale=Math.min(1,(d-1)/Math.max(1,enter+exit)),a=Math.min(d-1,Math.round(enter*scale)),b=Math.min(d-a-1,Math.round(exit*scale));
  return {d,a,b,hold:d-a-b};
}
function cuePlan(c){
  const {d,a,b,hold}=cueTimes(c);
  const info={id:c.id,type:c.type,action:presets[c.type].name,start:frame(c.start),endExclusive:frame(c.end),duration:d};
  if(c.type==='push')return {...info,scale:[1,1+c.zoom/100],focus:[c.x,c.y],ease:curveMove,tail:c.tail==='cut'?'Keep to the cut mirror':'Push to 60%, Stop 70%, Smooth Fall',returnScale:c.tail==='cut'?null:1};
  if(['wipe','page'].includes(c.type))return {...info,from:c.side,ease:curveMove,style:c.color,cutFrame:frame(c.start)+Math.round((d-1)*.402)};
  if(c.type==='spot')return {...info,focus:[c.x,c.y],diameter:c.size,style:c.color,enterFrames:a,readFrames:hold,exitFrames:b,enterEase:curves[c.ease],exitEase:curveOut};
  return {...info,text:c.text,side:c.side,color:c.color,enterFrames:a,readFrames:hold,exitFrames:b,enterEase:curves[c.ease],exitEase:curveOut,
    ...(c.type==='count'?{from:c.from,to:c.to,unit:c.unit,demo:c.unverified}:{}),
    ...(c.type==='chapter'?{landFrame:frame(c.start)+Math.min(d-b,Math.round(1.65*fps()))}:{}),
    ...(c.type==='note'?{enterFrom:c.side,exitTo:c.side}:{})};
}
function timeline(n=S.seg){
  const key=segMode()?String(n):'main',u=U();
  if(!u.motion[key])u.motion[key]={duration:15,position:0,start:0,end:3.5,cues:[],notes:[],lines:[],mediaName:'',panel:'effects',selected:'',draft:''};
  const t=u.motion[key];
  if(!Array.isArray(t.notes))t.notes=[];if(!Array.isArray(t.lines))t.lines=[];if(!Array.isArray(t.cues))t.cues=[];
  return t;
}
const pendingIssues=(n=S.seg)=>timeline(n).notes.filter(x=>!x.done);
const sampleCue=(type,start,end,text,side='left')=>({id:uid(),type,start:snap(start),end:snap(end),enter:presets[type].enter,exit:presets[type].exit,ease:'clean',color:bio()?'gold':'ink',side,tail:'smooth',text:text??presets[type].text,zoom:5,x:50,y:48,size:24,from:0,to:100,unit:'%',unverified:type==='count'});
const demoCues=()=>[sampleCue('title',.2,3.4,'Mountain pass'),sampleCue('note',4,7.55,'Coastal roads','left'),{...sampleCue('push',8,12,''),zoom:8,x:72,y:64}];
function homeHTML(){
  return `<main class="start">
  <div class="greeting">
    <div class="eyebrow">${icon('folder',16)} Local workspace</div>
    <h1>New video project</h1>
    ${createForm()}
    ${S.projects.length?`<div class="recent"><strong>Keep it going</strong>${S.projects.slice(0,5).map(n=>`<button data-act="open" data-name="${esc(n)}">${esc(n)} ${icon('next')}</button>`).join('')}</div>`:''}
  </div>
  <section class="posterdesk">
    <div class="postertop"><b>${icon('motion',17)} Motion preview</b><button class="textbtn" data-act="demoOpen">Try it with an example ${icon('go',15)}</button></div>
    <div class="viewport sample" id="homeViewport">${landscape()}<div class="fxLayers"></div></div>
    <div class="playline">${iconBtn('posterPlay','play','Play Example')}<span id="sampleTime" class="time">00:01:00</span><input type="range" min="0" max="719" value="60" aria-label="Example" id="posterTime"><small>12 s</small></div>
    <div class="postersteps">${['Title reveal','Side note','Focus'].map((t,i)=>`<button data-act="demoTime" data-index="${i}"><span>0${i+1}</span>${t}</button>`).join('')}</div>
  </section></main>`;
}
// Original layered scenery doubles as a scrub target. No remote fonts, media or runtime dependencies.
function landscape(){
  const trees=(n,x,y,h,seed)=>Array.from({length:n},(_,j)=>{
    const u=(j*47+seed)%83/83,tx=x+j*23,ty=y+Math.sin(j*.22+seed)*22+u*18;
    return `<use href="#pine" transform="translate(${tx} ${ty}) scale(${(.45+u)*h})"/>`;
  }).join('');
  return `<div class="scene" aria-hidden="true"><svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="sky" x2=".18" y2="1"><stop stop-color="#458c93"/><stop offset=".38" stop-color="#c2d4bd"/><stop offset=".68" stop-color="#ffd897"/><stop offset="1" stop-color="#f29a62"/></linearGradient>
      <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#c2d3b4"/><stop offset="1" stop-color="#3a8785"/></linearGradient>
      <linearGradient id="cliff" x2=".2" y2="1"><stop stop-color="#254d4d"/><stop offset="1" stop-color="#10343a"/></linearGradient>
      <linearGradient id="shade" x2=".45" y2=".8"><stop stop-color="#0e3339" stop-opacity=".22"/><stop offset=".75" stop-color="#011c22" stop-opacity="0"/><stop offset="1" stop-color="#061f21" stop-opacity=".25"/></linearGradient>
      <path id="pine" d="M-3 8v-25l-17 2 10-9-8 1 11-12-7 3 9-15-5 3 11-32 9 29-4-2 9 15-7-3 11 13-8-1 11 10-17-2 1 25Z"/>
    </defs>
    <rect width="1600" height="900" fill="url(#sky)"/>
    <circle cx="1147" cy="293" r="137" fill="#ffe3a2" opacity=".24"/>
    <circle cx="1147" cy="293" r="114" fill="#fff0c0"/>
    <path d="M0 183Q340 110 590 189L343 176 512 204 230 191 67 224 0 218M820 308Q962 279 1086 298l65 7-180 6M1261 189q201-30 339-20v30l-296-5 124-9Z" fill="#fff1d1" opacity=".48"/>
    <g data-depth=".35"><path d="M0 259 119 237 275 291 455 263 543 293 636 305 730 367 804 351 894 397 940 399 983 434 1137 459 1272 432 1380 458 1640 366V690H-30Z" fill="#91ada0"/>
    <path d="m758 408 79-17 22-25 32 4 69-57 26 4 59 84 52 18 13 20 150 4 52-24 46-8 28 3 102-55 90 4v198H700Z" fill="#d0c6a5"/>
    <path d="M-20 276 153 208 311 244 462 293 592 305 678 394 824 422 942 484 1008 523h-1060Z" fill="#648f89"/></g>
    <rect x="0" y="520" width="1600" height="390" fill="url(#sea)"/>
    <g fill="#fbdfaa" opacity=".83" data-depth="0" data-sea="">${Array.from({length:27},(_,j)=>`<rect x="${1094-Math.sin(j*4.8)*43-j*1.1}" width="${55+Math.sin(j)*42+j*2}" y="${527+j*9}" height="${1+j%3}" rx="2"/>`).join('')}</g>
    <g data-depth=".75">
      <path d="M-70 172 118 195 190 223 284 257 356 266 405 307 494 319 627 440 710 471 822 507 882 563 707 575 479 619-60 725Z" fill="#427470"/>
      <path d="M850 546 769 545 642 504 613 487 513 455 485 467 358 422 190 316 14 270-64 289v490l267-43 306-88 60-48 117-11 35-28 144-2Z" fill="#295e5d"/>
      <g fill="#2c6060">${trees(13,85,373,.78,4)}${trees(10,372,471,.6,2)}</g>
      <path d="M1670 435 1534 436 1452 470 1352 488 1338 510 1246 536 1348 541 1526 530 1669 542Z" fill="#66918a"/>
      <path d="M1332 615 1382 591 1458 574 1523 529 1674 479v179l-230-13Z" fill="#427574"/>
    </g>
    <g data-depth="0" data-boat="" style="transform-origin:1148px 684px"><path d="M1106 690l-18 2 28 1 14-2m36-1 35 2-23 1-11-2m-41 7h45l-19 2Z" fill="#fdf7dd" opacity=".52"/><path d="m1122 676 29-66v65z" fill="#fff2d2"/><path d="m1156 678 1-42 19 42z" fill="#e36b3e"/><path d="m1115 681 69 1-12 9h-48Z" fill="#264743"/></g>
    <g data-depth="1.4"><path d="M-99 307 82 319 198 380 331 469 418 531 503 558 492 596 389 630 365 672 591 730 714 802 999 931H-80Z" fill="url(#cliff)"/>
    <g fill="#1a4444">${trees(9,-30,385,1.7,9)}${trees(6,155,458,1.3,8)}${trees(7,302,554,.9,2)}</g>
    <path d="M-52 719C161 594 309 633 472 691S808 750 953 747 1286 651 1420 627L1680 600V930H-50Z" fill="#4e7361"/>
    <path d="M-30 774C180 596 523 710 650 774S1100 793 1241 711L1565 639 1663 666V946H-48Z" fill="#254d44"/>
    <path d="M112 921C232 771 452 830 498 770S284 676 280 628Q279 613 319 605C282 624 295 644 386 668S636 753 557 800 407 829 306 940Z" fill="#e2b67e"/>
    <path d="M212 925C315 811 502 835 536 774S285 677 288 631" fill="none" stroke="#fff0b7" stroke-width="4" stroke-dasharray="24 17"/>
    <g fill="#112f32">${trees(11,-89,835,2.5,11)}${trees(18,1286,825,1.92,2)}${trees(11,1470,691,2.2,3)}</g>
    <path d="M-96 825 13 797 117 826 227 938H-81ZM717 923C904 796 1188 864 1396 747L1677 676V946Z" fill="#102f32"/></g>
    <g fill="none" stroke="#2e5452" stroke-width="3.7" stroke-linecap="round" data-birds><path d="M836 222q12-5 22 6 6-14 19-14M905 198q10-4 17 4 4-10 15-10M865 177q6-2 12 4 4-9 11-8"/></g>
    <rect width="1600" height="900" fill="url(#shade)"/>
  </svg></div>`;
}
const poster={pos:1.3,play:false,id:0};
function setupPoster(){
  const box=$('#homeViewport');if(!box)return;
  poster.cues=demoCues();poster.els=makeLayers(box,poster.cues);
  poster.depth=[...box.querySelectorAll('[data-depth]')];poster.birds=box.querySelector('[data-birds]');
  paintPoster();
}
function paintScenery(depth,birds,pos){
  const u=pos*Math.PI/6;
  for(const el of depth){
    if(el.hasAttribute('data-boat')){
      el.style.transform='translate3d('+(Math.sin(u-.9)*32-15)+'px,'+(2*Math.sin(u*4))+'px,0) rotate('+(Math.cos(u*4)*1.1)+'deg)';
    }else if(el.hasAttribute('data-sea')){
      el.style.transform='translate3d('+(4*Math.sin(u*3))+'px,0,0)';el.style.opacity=String(.72+.11*Math.sin(u*5));
    }else el.style.transform='translate3d('+(-Math.cos(u)*Number(el.dataset.depth)*18)+'px,0,0)';
  }
  if(birds)birds.style.transform='translate3d('+(Math.sin(u)*38+18)+'px,'+(-Math.sin(u*2)*8)+'px,0)';
}
function paintPoster(){
  const box=$('#homeViewport');if(!box)return;
  const t=poster.pos;
  drawLayers(poster.els,t,box);paintScenery(poster.depth,poster.birds,t);
  $('#posterTime').value=Math.round(t*60);$('#posterTime').style.setProperty('--fill',t/12*100+'%');$('#sampleTime').textContent=tc(t);
  $all('.postersteps button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Math.floor(t/4))));
}
function posterPlay(yes){
  cancelAnimationFrame(poster.id);poster.play=yes;
  const b=$('[data-act=posterPlay]');if(!b)return;
  b.innerHTML=icon(yes?'pause':'play');b.setAttribute('aria-label',yes?'Pause examples':'Play Example');
  if(!yes)return;
  const start=performance.now()-poster.pos*1000;
  const tick=now=>{if(!$('#homeViewport')||!poster.play)return;poster.pos=((now-start)/1000)%12;paintPoster();poster.id=requestAnimationFrame(tick)};
  poster.id=requestAnimationFrame(tick);
}
const useMatte=t=>bio()&&(t.matte??!isFix());
function applyMatte(box,on){
  if(!box)return;
  box.classList.toggle('bookMatte',!!on);
  if(!on||box.querySelector('.filmTrim'))return;
  const paper=document.createElement('div');paper.className='filmTrim';
  paper.setAttribute('aria-hidden','true');
  paper.innerHTML='<i class="cutPaper"></i><i class="filmLine"></i><i class="cornerTape"></i><i class="cornerTape end"></i>';
  box.appendChild(paper);
}
function makeLayers(box,cues){
  const layer=box.querySelector('.fxLayers');layer.replaceChildren();
  return cues.map((c,i)=>{
    const el=document.createElement('div');
    el.className='effect '+c.type+' '+c.color+' '+c.side;
    if(c.type==='note')el.innerHTML='<span class="tape"></span><span class="noteLine"></span><strong></strong>';
    if(c.type==='spot'){
      el.style.left=c.x+'%';el.style.top=c.y+'%';el.style.width=c.size+'%';
    }
    if(c.type==='page')el.innerHTML='<div class="leaf"><div class="grain"></div><div class="binding"></div><div class="curl"></div></div>';
    if(c.type==='title')el.innerHTML='<i></i><strong></strong>';
    if(c.type==='count')el.innerHTML='<strong></strong><small></small>';
    if(c.type==='chapter')el.innerHTML='<i></i><strong></strong>';
    const label=el.querySelector('strong'),accent=el.querySelector('i')||el.querySelector('.tape'),unit=el.querySelector('small');
    if(label)label.textContent=c.text||'';if(unit){unit.textContent=c.unit;el.style.setProperty('--count-size',String(Math.max(String(c.from).length,String(c.to).length)+[...c.unit].length*.9+1))}
    el.style.setProperty('--letters',String(Math.max(1,[...c.text].length)));el.classList.toggle('short',c.type==='note'&&[...c.text].length<=8);
    layer.append(el);return {el,c,label,accent,unit,last:null};
  });
}
function drawLayers(layers,time,box,orig=false){
  let z=1,focusX=50,focusY=50;const f=frame(time);
  for(const row of layers){
    const {el,c,label,accent}=row;const local=f-frame(c.start);
    const {d,a,b}=cueTimes(c);
    if(orig||local<0||local>=d){if(row.last!==-1){el.hidden=true;row.last=-1}continue}
    const span=local/Math.max(1,d-1);
    if(c.type==='push'){z=1+pushProgress(c,d,local)*c.zoom/100;focusX=c.x;focusY=c.y;el.hidden=true;continue}
    if(row.last===local)continue;row.last=local;el.hidden=false;
    const phase=a?Math.min(local/a,1):1,arrive=ease(phase,curves[c.ease]),gone=b?ease((local-(d-b-1))/b,curveOut):0;
    const amount=arrive*(1-gone),sign=c.side==='right'?1:-1;
    el.style.opacity=String(Math.min(1,amount*1.55));
    if(c.type==='title'){
      el.style.transform='translate3d(0,'+((1-arrive)*46-gone*24)+'%,0)';
      accent.style.transform='scaleX('+ease(phase*1.4,curveIn)+')';
      label.style.transform='translateY('+((1-ease((phase-.1)/.9,curves[c.ease]))*35)+'%)';
    }else if(c.type==='note'){
      el.style.opacity='1';el.style.transform='translate3d('+(sign*(1-amount)*138)+'%,0,0) rotate('+(sign*(2.7+(1-amount)*2.4))+'deg)';
      accent.style.opacity=String(ease((phase-.42)/.5,curveIn));
    }else if(c.type==='count'){
      const u=ease(phase,curves[c.ease]),v=c.from+(c.to-c.from)*u;
      const num=phase>=1?c.to:c.to>=c.from?Math.floor(v):Math.ceil(v);
      label.textContent=String(num);el.style.transform='translate3d(0,'+((1-amount)*15)+'%,0)';
      label.style.minWidth=Math.max(String(c.from).length,String(c.to).length)+'ch';
    }else if(c.type==='chapter'){
      const at=Math.min(d-b,Math.round(1.65*fps())),q=ease((local-at*.57)/Math.max(1,at*.43),curveMove);
      el.style.transform='translate3d('+(-34*q)+'%,'+(-37*q+(1-amount)*5)+'%,0) scale('+(1-.72*q)+')';
    }else if(c.type==='spot'){
      el.style.opacity=String(amount);
      el.style.transform='translate(-50%,-50%) scale('+(1+(1-amount)*.35)+')';
    }else if(c.type==='page'){
      const p=ease(span,curveMove),fold=Math.sin(p*Math.PI);
      el.style.opacity='1';el.style.transform='translate3d('+(sign*(1-2*p)*125)+'%,0,0) scaleX('+(-sign)+')';
      const sheet=el.firstChild;
      sheet.style.transform='perspective(175cqw) rotateY('+((.5-p)*22)+'deg) skewX('+(-3*fold)+'deg)';
      sheet.lastChild.style.transform='scaleX('+(.42+1.25*fold)+')';
      sheet.lastChild.style.opacity=String(.55+.4*fold);
    }else if(c.type==='wipe'){
      el.style.opacity='1';el.style.transform='translate3d('+(sign*(1-2*ease(span,curveMove))*116)+'%,0,0) skewX(-8deg)';
    }
  }
  const media=box.querySelector('.sourceFrame')||box.querySelector('.scene');
  if(media){
    const x=focusX+'% '+focusY+'%',tr=z===1?'none':'scale('+z.toFixed(6)+')';
    if(media.style.transformOrigin!==x)media.style.transformOrigin=x;
    if(media.style.transform!==tr)media.style.transform=tr;
  }
}

const player={raf:0,active:false,loop:false,speed:1,muted:true,raw:false,layers:[],hist:[],epoch:0,drag:null,urls:new Map(),source:null};
const clipKey=()=>S.cur+'|'+(segMode()?S.seg:'main');
const activeCue=()=>timeline().cues.find(c=>c.id===timeline().selected);
const mediaEl=()=>$('#localVideo');
function leaveMotion(full=false){
  posterPlay(false);stopVideoClock();player.epoch++;cancelAnimationFrame(player.raf);player.active=false;player.drag=null;player.lens=null;
  const video=mediaEl();if(video){video.pause();video.removeAttribute('src');video.load()}
  player.layers=[];player.box=null;
  if(full){for(const {url} of player.urls.values())if(url?.startsWith('blob:'))URL.revokeObjectURL(url);player.urls.clear();player.hist=[];player.raw=false;player.loop=false;player.speed=1;player.muted=true;player.explicitMute=false}
}
function timelineWarnings(t=timeline()){
  const issues=[],ordered=[...t.cues].sort((a,b)=>a.start-b.start);
  let end=-1,prevNote=-100,noteCount=0;
  for(const c of ordered){
    const {d,a,b,hold}=cueTimes(c),name=clock(c.start)+' '+presets[c.type].name;
    if(frame(c.start)<end)issues.push(name+'Override previous action. ');
    end=Math.max(end,frame(c.end));
    if(frame(c.end)>frame(t.duration))issues.push(name+'Over the end of the film. ');
    if(['title','chapter','note'].includes(c.type)&&!c.text.trim())issues.push(name+'Not yet. ');
    if(['title','chapter','note'].includes(c.type)&&hold/fps()<.5+[...c.text].length/5)issues.push(name+'Read it for a short time. ');
    if(c.type==='note'&&[...c.text].length>20)issues.push(name+'More information is signed and it is recommended that the display be streamlined or separated. ');
    if(c.type==='count'&&c.unverified)issues.push(name+'Use demonstration values, please fill in verified numbers. ');
    if(bio()&&c.type==='note'){
      if(c.start-prevNote<6)issues.push(name+'We’re not getting enough from the last one 6 s. ');
      if(a<24||a>30||b<16||b>20||hold<120||hold>240)issues.push(name+'Suggested 24–30 Frame, stop 2–4 Seconds, retreat 16–20 frames. ');
      noteCount++;prevNote=c.start;
    }
    if(bio()&&c.type==='chapter'&&d>2*fps())issues.push(name+'The chapter page should read 2 In seconds to receive the bid. ');
    if(bio()&&noteCount===4&&c.type==='note')issues.push('Four signs have been signed for this paragraph. Please confirm that there are no more than three in the same scene. ');
    if(bio()&&['title','count','spot'].includes(c.type))issues.push(name+'Please sign on the side, so you don’t want to hide the game. ');
    if(c.type==='push'&&c.tail==='cut'&&frame(c.end)<frame(t.duration))issues.push(name+'Please confirm that the spot is exactly where the cut mirror is. ');
  }
  if(t.notes.some(n=>!n.done&&n.end>t.duration+.01))issues.push('The question of the screen is behind the end of the film. Please confirm the version. ');
  if(t.mediaName&&!t.mediaRel)issues.push('Current media is only used for preview. Please enter the source file into the project directory when you hand over. ');
  return uniq(issues);
}
function motionBrief(n=S.seg,stage='s8a',fixOnly=false,issueId=''){
  const u=U(),t=timeline(n),issues=pendingIssues(n).filter(x=>!issueId||x.id===issueId),flags=timelineWarnings(t);
  if(!t.cues.length&&!issues.length&&!t.mediaName&&!t.lines.length)return '';
  const hit=c=>!fixOnly||issues.some(x=>frame(c.start)<frame(x.end)&&frame(c.end)>frame(x.start));
  const L=['## '+(fixOnly?'Partial workback':'Motion & review')+' · '+specs()+(segMode()?' · Segment'+n:''),
    'Time-code min:s:Frame, over an hour plus hour. Frame number from 0 Start with, with, without, an entry point. Just change the scope and keep the other images, duration, sound and subtitles. '];
  if(t.mediaName)L.push('Contrast Document '+(t.mediaRel?win(fullPath(t.mediaRel)):t.mediaName+' (Only local previews, first location of source files)'));
  if(bio())L.push(useMatte(t)?'Black gold frame selected. Main image in x48–1872, y40–1066, Keep the edges and original watermarks. ':'Keeps the current edge of the source. No new frame is enabled this time to avoid overlap. ');
  if(t.mediaName)L.push('Material fit '+(t.fit==='contain'?'Keep scale complete, remaining dark fill. ':'Keep the original ratio in the center and check the edges of the cut. '));
  if(issues.length)L.push('Pending '+issues.length+' Branch\n'+issues.map((x,i)=>`${i+1}. ${tc(x.start)}–${tc(x.end)} [${frame(x.start)}, ${frame(x.end)}) · ${x.text}${x.source&&x.source!==t.mediaName?' (Recorded on '+x.source+')':''}`).join('\n'));
  if(t.cues.some(hit))L.push('Action Parameters\n'+t.cues.filter(hit).sort((a,b)=>a.start-b.start).map((c,i)=>{
    const q=cuePlan(c);
    let detail=c.type==='push'?'The top left corner of the painting is the original, the focus '+c.x+'% / '+c.y+'%, Multiplier 1 → '+q.scale[1].toFixed(2)+', '+q.tail+'. ':
      c.type==='spot'?'Focus '+c.x+'% / '+c.y+'%, The brightness is wide '+c.size+'%, Enter '+q.enterFrames+'f / Stop '+q.readFrames+'f / Back '+q.exitFrames+'f. ':
      ['wipe','page'].includes(c.type)?'From'+positions[c.side]+'Enter, color'+palette[c.color]+'. Change mirrors when covering the drawings. Reference frames '+q.cutFrame+'. ':
      (c.type==='count'?c.unverified?'Number not verified, no illustrative value to be used':c.from+' → '+c.to+c.unit:'“'+c.text+'”')+' · '+(c.type==='chapter'?'Center to Top Left, Set Frame '+q.landFrame:positions[c.side])+' · '+palette[c.color]+' · Enter '+q.enterFrames+'f / Stop '+q.readFrames+'f / Back '+q.exitFrames+'f'+(c.type==='note'?', Exiting side':'');
    return `${i+1}. ${tc(c.start)}–${tc(c.end)} [${q.start}, ${q.endExclusive}) ${q.action} · ${detail} Slow ${(q.enterEase||q.ease).join(',')}${q.exitEase?', Get out of the game '+q.exitEase.join(','):''}`;
  }).join('\n'));
  if(t.lines.length)L.push('Alignment reference '+t.lines.length+' sentence, source file '+(t.lineSource||'Time axis')+'. Only clear-cut tips as active candidates, keeping the sentence and the time code. ');
  if(flags.length&&!fixOnly)L.push('Check first\n'+flags.map(s=>'- '+s).join('\n'));
  if(stage==='s6b')L.push('Filter nodes only for real sound, and non-sound comments are used in context. ');
  return L.join('\n\n');
}
function motionExport(){
  const t=timeline();
  return {format:'video-desk/motion-1',project:S.cur,segment:segMode()?S.seg:null,profile:U().profile,frameRate:fps(),size:pixels[U().aspect],source:t.mediaRel||t.mediaName||null,fit:t.fit==='contain'?'contain':'cover',matte:!!useMatte(t),frameConvention:'zero-based, start inclusive, end exclusive',durationFrames:frame(t.duration),cues:t.cues.map(c=>({...cuePlan(c),editor:c})),issues:t.notes.map(n=>({...n,inFrame:frame(n.start),outFrame:frame(n.end)})),lines:t.lines,lineMeta:t.lineMeta,warnings:timelineWarnings()};
}
function motionHeader(){
  const t=timeline();
  return `<div class="motionHead">
    <div class="mTitle"><h1>Motion & review</h1>${segMode()?`<select data-act="mseg" aria-label="Sub-paragraph a">${listOptions(Object.fromEntries(Array.from({length:segN()},(_,i)=>[i+1,segName(i+1)])),S.seg)}</select>`:''}
      <button class="textbtn" data-act="profile">${specs()} ${icon('set',15)}</button></div>
    <div class="mActions"><button data-act="cueLoad">${icon('import')} Importing Time Axis</button><button data-act="motionExport">${icon('save')} Export action sheet</button>
    <button data-act="brief">${icon('doc')} Create brief</button><button class="pri" data-act="sample" id="sampleBtn">${icon('film')} Export clip</button></div></div>`;
}
function toolsHTML(){
  return `<div class="transport">
    <div class="controls">${iconBtn('mPrev','rew','Previous frame (←)')}${iconBtn('mPlay','play','Play or Pause spaces)')}${iconBtn('mNext','fwd','Next frame (→)')}</div>
    <div class="timeRead"><input type="text" aria-label="Jump to Time Code" spellcheck="false" id="timePos" autocomplete="off"><span>/</span><small id="timeDur"></small></div>
    <div class="ctrlRight">
      <select data-act="rate" aria-label="Play speed">${listOptions({0.25:'0.25×',0.5:'0.5×',1:'1×',1.5:'1.5×',2:'2×'},player.speed)}</select>
      ${iconBtn('mute',player.muted?'mute':'unmute','Preview sound')+iconBtn('loop','loop','Cycle Selection','aria-pressed="'+player.loop+'"')+iconBtn('original','eye','Just look at the original','aria-pressed="'+player.raw+'"')+iconBtn('expand','expand','Full Screen Preview')}
    </div></div>
    <div class="timelinePanel">
      <div class="between">
        <div class="mRange"><button data-act="setIn" title="Set the current position as a point of entry (I)">Entry point <kbd>I</kbd></button><input type="text" id="rangeStart" aria-label="Enter point time code"><span>—</span><input type="text" id="rangeEnd" aria-label="Time code"><button data-act="setOut" title="Set the current position as a point out (O)">Out <kbd>O</kbd></button></div>
        <div class="mRangeTail"><small id="rangeCount"></small><button class="textbtn" data-act="playSel">${icon('play',14)} Try the selection</button></div>
      </div>
      <div id="ruler">
        <div class="rulerText"></div><div id="timeSurface" tabindex="0" role="slider" aria-label="Play Location" aria-valuemin="0">
          <div class="tickGrid"></div><canvas id="wave" aria-hidden="true" hidden></canvas><div class="cueBars"></div><div class="notePins"></div>
          <div class="selection"><button type="button" class="handle" data-drag="start" aria-label="Drag Points"></button><button type="button" class="handle" data-drag="end" aria-label="Drag out a little bit"></button></div>
          <span class="headLine"></span>
        </div>
      </div>
      <div class="zoomRail" hidden><small>Move</small><input type="range" min="0" step="1" id="rulerPan" aria-label="Zoom in time axis"><small id="zoomPos"></small></div>
      <div class="between smallhint"><span>Drag Position · ← → Frame by Frame · Space Play</span><div class="cmdbar"><button class="textbtn" data-act="showWave" hidden>Sound Wave</button><button class="textbtn" data-act="zoomRange">Zoom in</button><button class="textbtn" data-act="fullRange">Select Full</button></div></div>
    </div>`;
}
function renderMotion(){
  leaveMotion(false);
  const t=timeline(),w=$('#wrap');
  if(!t.panel)t.panel='effects';
  if(isFix()&&!t.opened){t.panel='issues';t.opened=true}
  w.className='studio';
  w.innerHTML=`<main class="motionMain">${motionHeader()}<div class="movieGrid">
    <section class="viewer"><div class="fileLine">
      <div class="fileName" id="mediaLabel"></div><div class="cmdbar"><button class="textbtn" data-act="frameFit" id="fitBtn" title="Accomplishment, source information and sample settings" hidden>Paints fit</button>${iconBtn('projectMedia','folder','Select Media in Item')}<button data-act="localMedia">${icon('plus',16)} Open local material</button></div>
    </div>
    <div class="viewBox" id="viewBox">
      <div id="vFrame" class="viewport ${U().aspect}">
        <div class="mediaWindow"><div class="sourceFrame"></div></div>
        <div class="fxLayers"></div><div id="safeLines" hidden></div><div id="capLine" hidden></div>
      </div>
      <div id="frameBadge" hidden></div>
      <div id="mediaDrop" hidden>Unleashing to preview the material</div>
    </div>
    ${toolsHTML()}
    <div id="sampleStatus" hidden></div><div id="motionAlerts"></div>
    </section>
    <aside id="inspector"><div class="tooltabs"></div><section id="toolBody"></section></aside>
  </div></main>`;
  player.box=$('#vFrame');player.missing=false;player.meta=null;player.wave=null;player.waveOn=false;player.depth=[];player.birds=null;player.layers=[];
  applyMatte(player.box,useMatte(t));
  player.raw=false;player.source=null;player.activeCap=null;player.loopOnce=false;
  const stamp=player.epoch;
  mountSource(stamp);restoreSample();
  renderInspector();wireRuler();paintTimeline();drawTime();stagger($('.motionMain'));
  $('#viewBox').addEventListener('dragover',e=>{e.preventDefault();$('#mediaDrop').hidden=false});
  $('#viewBox').addEventListener('dragleave',e=>{if(!e.currentTarget.contains(e.relatedTarget))$('#mediaDrop').hidden=true});
  $('#viewBox').addEventListener('drop',e=>{e.preventDefault();$('#mediaDrop').hidden=true;const f=e.dataTransfer.files?.[0];if(f)onLocalFile(f)});
}
function setMediaTitle(s,small){
  const el=$('#mediaLabel');if(!el)return;
  el.innerHTML=icon('film')+'<span title="'+esc(s)+'">'+esc(s)+'</span><small>'+esc(small)+'</small>';
}
async function mountSource(stamp){
  const t=timeline(),place=$('.sourceFrame');if(!place)return;
  pauseMotion();const data=player.urls.get(clipKey());
  try{
    if(!t.mediaName){
      place.innerHTML=landscape();
      player.depth=$all('[data-depth]',place);player.birds=place.querySelector('[data-birds]');
      setMediaTitle('Ideas','Dragable Video');drawTime();return;
    }
    let url=data?.url;
    if(!url&&t.mediaRel&&safeRel(t.mediaRel))url=await api('media',{p:fullPath(t.mediaRel)});
    if(player.epoch!==stamp||!place.isConnected)return;
    if(!url){return mediaMissing('Reselect your original file to restore preview. ')}
    const image=/\.(png|webp|jpe?g)$/i.test(t.mediaName),audio=/\.(mp3|m4a|wav|aac|ogg|flac)$/i.test(t.mediaName);
    place.innerHTML=image?'<img class="sourceImage" alt="Local image preview">':audio?landscape()+'<audio id="localVideo" preload="auto"></audio>':'<video id="localVideo" preload="auto" playsinline disablepictureinpicture></video>';
    if(!player.explicitMute){player.muted=!audio;$('[data-act=mute]').innerHTML=icon(player.muted?'mute':'unmute')}
    const source=image?place.querySelector('img'):mediaEl();player.source=source;
    source.style.objectFit=t.fit==='contain'?'contain':'cover';
    source.onerror=()=>{if(stamp===player.epoch&&source.isConnected)mediaMissing('Could not close temporary folder: %s MP4 (H.264), WebM Or common audio. ')};
    const ready=()=>{
      if(stamp!==player.epoch||!source.isConnected)return;
      const before=[t.duration,t.start,t.end,t.position].join('/');
      if(!image){
        const len=source.duration;if(!(len>0&&Number.isFinite(len)))return mediaMissing('Could not read media length. ');
        t.duration=Math.max(1/fps(),snap(len));
        if(t.intentAll){t.start=0;t.end=t.duration;t.position=0;delete t.intentAll}
        fitRange();if(t.position>0)source.currentTime=mediaSeekTime(source,t.position);source.muted=player.muted;source.playbackRate=player.speed;
        source.onended=()=>{if(player.loop&&player.active){seek(t.start);playMotion()}else{pauseMotion();seek(t.duration-1/fps())}};
      }
      const label=audio?'Audio · Ideas':image?source.naturalWidth+'×'+source.naturalHeight:source.videoWidth+'×'+source.videoHeight;
      setMediaTitle(t.mediaName,label);
      if(audio&&t.mediaRel)enableWave(true);
      if(!audio){
        $('#fitBtn').hidden=false;
        if(t.mediaRel&&!image)api('metadata',{p:fullPath(t.mediaRel)}).then(info=>{
          if(stamp!==player.epoch||!source.isConnected)return;
          player.meta=info;if(info.audio)enableWave(false);
          setMediaTitle(t.mediaName,label+(info.fps?' · '+info.fps+' fps':''));
          paintAlerts();
        }).catch(()=>{});
      }
      if(player.box){paintTimeline();drawTime();if(before!==[t.duration,t.start,t.end,t.position].join('/'))save()}
    };
    if(image){delete t.intentAll;source.onload=ready}else source.onloadedmetadata=ready;
    source.src=url;
    setMediaTitle(t.mediaName,'Reading');
  }catch(e){if(player.epoch===stamp)mediaMissing(e.message)}
}
function mediaMissing(msg){
  pauseMotion();
  const el=$('.sourceFrame');if(!el)return;
  player.source=null;player.missing=true;player.box?.classList.add('missing');paintAlerts();el.innerHTML=`<div class="mediaMissing"><b>${esc(fileBase(timeline().mediaName))}</b><span>${esc(msg)}</span><button data-act="localMedia">Choose again</button></div>`;
  setMediaTitle(timeline().mediaName,'To be repositioned');
}
function fitRange(){
  const t=timeline(),N=Math.max(1,frame(t.duration));
  t.start=clamp(frame(t.start),0,N-1)/fps();
  t.end=clamp(frame(t.end),frame(t.start)+1,N)/fps();
  t.position=clamp(frame(t.position),0,N-1)/fps();
}
async function projectMedia(){
  const n=S.cur;const list=await api('mediaList',{p:projDir(n)});
  if(n!==S.cur)return;
  showModal('Media in the project',`<div class="cmdbar"><button data-act="localMedia">${icon('import')} Select Host File</button><button data-act="reveal" data-p="${esc(projDir(S.cur))}">${icon('folder')} Open Directory</button></div>
    <p class="hint">Read from output, material and audio directory. Files in the item can be directly continued when they are opened next time. </p><div class="dlglinks">${list.map(p=>`<button data-act="chooseMedia" data-name="${esc(p)}">${icon('film')}<span>${esc(p)}</span>${icon('next')}</button>`).join('')||'Not yet in the media. '}</div>`);
}
function mountNewMedia(name,rel='',url=''){
  const t=timeline();const prior=player.urls.get(clipKey());
  if(prior?.url.startsWith('blob:'))URL.revokeObjectURL(prior.url);
  player.urls.delete(clipKey());
  if(url)player.urls.set(clipKey(),{url});
  if(t.mediaName!==name){t.fit='cover';delete t.waveOn}
  if(t.mediaName!==name&&!t.cues.length&&!t.notes.length&&!t.lines.length)t.intentAll=true;
  if(t.mediaName!==name)player.hist=player.hist.filter(h=>h.key!==clipKey());
  t.mediaName=name;t.mediaRel=rel;t.isDemo=false;
  if(t.demoCues){t.cues=t.cues.filter(c=>!t.demoCues.includes(c.id));t.selected='';delete t.demoCues}
  save();closeModal(true);renderMotion();
}
function onLocalFile(file){
  if(!file||!S.proj)return;
  if(/\.(srt|json|vtt)$/i.test(file.name))return cueFile(file);
  if(!/\.(mp4|m4v|mov|webm|m4a|mp3|wav|aac|flac|ogg|png|jpe?g|webp)$/i.test(file.name))return toast('Please select a video, audio or static image. ');
  pauseMotion();S.mediaPending=file;
  showModal('Open local material',`<div class="where"><div><b>${esc(file.name)}</b><p class="hint">${Math.max(.01,file.size/1048576).toFixed(2)} MB · Only on-line</p></div></div>
    <p class="hint">After copying to the item, the next open can be continued directly. The temporary preview does not copy the file, and the page closes requires a re-selection. Toggle the revision will keep the mark and node. </p>
    <div class="endbar"><button class="pri" data-act="copyMedia">Copy to Item and Open</button><button data-act="temporaryMedia">Only this preview</button></div><small id="copyState"></small>`);
}
async function useLocalFile(copyFile){
  const f=S.mediaPending;if(!f||S.locking)return;
  if(!copyFile){S.mediaPending=null;mountNewMedia(f.name,'',URL.createObjectURL(f));player.urls.get(clipKey()).file=f;return}
  if(!validName(f.name))return toast('Filename is too long or contains special characters, which can be previewed on a temporary basis. ');
  S.locking=true;
  try{
    const folder=/\.(m4a|mp3|wav|flac|aac|ogg)$/i.test(f.name)?'03_Voiceover/':/\.(png|jpe?g|webp)$/i.test(f.name)?'04_Assets/Images/':'04_Assets/Video/';
    const rel=(segMode()?segPath(folder,S.seg):folder)+f.name;
    if(await FS.exists(fullPath(rel))){
      const msg=$('#copyState');if(msg)msg.innerHTML='Document with same name already available, original document unchanged. <button class="link" data-act="chooseMedia" data-name="'+esc(rel)+'">Open existing file in item</button>';return;
    }
    const b=$('[data-act=copyMedia]');if(b){b.disabled=true;b.innerHTML='<i class="spin"></i> Copying on current'}
    await api('attach',{p:fullPath(rel)},{file:f});
    S.mediaPending=null;mountNewMedia(f.name,rel);await scanOutputs();
  }catch(e){toast(e.message)}finally{S.locking=false;const b=$('[data-act=copyMedia]');if(b){b.disabled=false;b.textContent='Copy to Item and Open'}}
}


function drawTime(){
  const t=timeline(),box=player.box;if(!box||!box.isConnected)return;
  drawLayers(player.layers,t.position,box,player.raw);
  if(!t.mediaName)paintScenery(player.depth,player.birds,t.position%12);
  const pos=$('#timePos');if(document.activeElement!==pos)pos.value=tc(t.position);
  const el=$('#timeSurface');
  drawPlayhead(el,t);
  el.setAttribute('aria-valuenow',String(frame(t.position)));
  if(!t.lines.length&&player.activeCap){player.activeCap=null;$('#capLine').hidden=true;$('#capLine').textContent=''}
  if(t.lines.length){
    let lo=0,hi=t.lines.length;
    while(lo<hi){const m=(lo+hi)>>1;if(frame(t.lines[m].start)<=frame(t.position))lo=m+1;else hi=m}
    const line=t.lines[lo-1],text=!player.raw&&t.caps!==false&&line&&frame(line.end)>frame(t.position)?line.text:'';
    if(player.activeCap!==text){player.activeCap=text;$('#capLine').textContent=text;$('#capLine').hidden=!text}
  }
}
function paintTimeline(){
  const t=timeline(),el=$('#timeSurface');if(!el)return;
  player.rulerWidth=el.clientWidth;el.setAttribute('aria-valuemax',String(frame(t.duration)-1));
  $('#timeDur').textContent=tc(t.duration);
  paintTracks();
  player.layers=makeLayers(player.box,t.cues);
  $('[data-act=mute]').disabled=!mediaEl();
  paintSelection();paintAlerts();drawTime();
}
function paintAlerts(){
  const el=$('#motionAlerts');if(!el)return;
  const v=timelineWarnings(),t=timeline();
  if(player.missing)v.unshift('Source to reposition, action and comment to retain. ');
  const w=player.source?.videoWidth||player.source?.naturalWidth,h=player.source?.videoHeight||player.source?.naturalHeight,[W,H]=pixels[U().aspect];
  if(player.meta?.fps&&Math.abs(player.meta.fps-fps())>.08)v.push('Source Average '+player.meta.fps+' fps. Time code and sample by item '+fps()+' fps Calculate, you can check it in the paints. ');
  if(w&&h&&t.fit!=='contain'&&Math.abs(w/h-W/H)>.015)v.push('The drawings are different, and are currently centered. If you want to keep the edge information, choose ” Full Display ” in the drawing fit”. ');
  el.innerHTML=v.length?`<details class="motionFlags"><summary>${icon('warn',16)} ${v.length} strip creation alarms ${icon('down',14)}</summary><ul>${v.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul></details>`:
    `<span>${icon('check',14)} ${t.mediaRel?'Media in the project, switchable and continuing':'Saved time frame and modified records'} · Preview without changing original</span>`;
}
function setPlayUI(){
  const b=$('[data-act=mPlay]');if(!b)return;
  b.innerHTML=icon(player.active?'pause':'play',18);b.setAttribute('aria-label',player.active?'Pause':'Play');
}
function stopVideoClock(){
  player.sequence=(player.sequence||0)+1;
  const o=player.clock;player.clock=null;
  if(o?.v?.cancelVideoFrameCallback)o.v.cancelVideoFrameCallback(o.id);
}
function pauseMotion(remember=false){
  stopVideoClock();cancelAnimationFrame(player.raf);player.active=false;player.loopOnce=false;
  mediaEl()?.pause();setPlayUI();if(remember&&S.view==='motion')save();
}
// The media pipeline rounds timestamps to microseconds. Seeking to the exact
// rational boundary can select the prior frame. Step just inside it, leaving
// the saved project time and audio-only positions untouched.
function mediaSeekTime(source,pos){
  if(!source.videoWidth||pos<=0)return pos;
  return Math.min(pos+.0005,Math.max(0,source.duration-.00001));
}
function seek(v,quiet=false){
  if(!Number.isFinite(v))return;
  const t=timeline();
  if(!quiet&&player.active)pauseMotion();
  t.position=clamp(frame(v),0,Math.max(0,frame(t.duration)-1))/fps();
  if(player.lens&&!player.drag&&(t.position<player.lens.from||t.position>player.lens.to))shiftLens(t.position-player.lens.width*.5,false);
  const el=mediaEl();
  if(el?.readyState>=1){const point=mediaSeekTime(el,t.position);if(Math.abs(el.currentTime-point)>.0001)el.currentTime=point}
  drawTime();
}
async function playMotion(only=false){
  const t=timeline();if(player.active)pauseMotion();
  if(t.mediaName&&!player.source)return toast('Please locate local files first. ');
  const bounded=only||player.loop;
  if(bounded&&(only||t.position<t.start||t.position>=t.end-1/fps()))seek(t.start,true);
  else if(t.position>=t.duration-1/fps())seek(0,true);
  stopVideoClock();const epoch=player.epoch,v=mediaEl(),sequence=player.sequence;
  player.active=true;player.loopOnce=only;setPlayUI();
  if(v){
    try{v.muted=player.muted;v.playbackRate=player.speed;await v.play()}
    catch(e){if(player.active&&player.epoch===epoch&&player.sequence===sequence){pauseMotion();toast('The source can’t play. Try it H.264 or WebM. ')}return}
  }
  if(epoch!==player.epoch||!player.active||player.sequence!==sequence)return;
  let start=performance.now(),base=t.position;
  // For matching rates, use the timestamp of the actual presented video frame.
  // Audio, mismatched frame rates and stale callbacks fall back to the media clock.
  const frameClock=!!(v?.videoWidth&&v.requestVideoFrameCallback&&(!player.meta?.fps||Math.abs(player.meta.fps-fps())<.08));
  const place=n=>{
    const pos=clamp(n,0,frame(t.duration)-1)/fps();
    if(t.position!==pos){t.position=pos;drawTime()}
  };
  if(frameClock){
    const clock=player.clock={v,id:0,last:0};
    const presented=(ms,meta)=>{
      if(player.clock!==clock||!player.active||player.sequence!==sequence)return;
      const current=frame(meta.mediaTime),edge=frame(player.loop||player.loopOnce?t.end:t.duration);
      if(!v.seeking&&current<edge&&(!(player.loop||player.loopOnce)||current>=frame(t.start))){
        clock.last=ms;place(current);
      }
      clock.id=v.requestVideoFrameCallback(presented);
    };
    clock.id=v.requestVideoFrameCallback(presented);
  }
  function tick(now){
    if(!player.active||player.epoch!==epoch||player.sequence!==sequence)return;
    let current=v?v.currentTime:base+(now-start)/1000*player.speed;
    const end=player.loop||player.loopOnce?t.end:t.duration;
    if(current>=end-.0001){
      if(player.loop){base=t.start;start=now;current=t.start;if(player.clock)player.clock.last=0;if(v){v.currentTime=mediaSeekTime(v,base);if(v.paused)v.play().catch(()=>pauseMotion())}}
      else{pauseMotion();seek(end-1/fps(),true);save();return}
    }
    if(!frameClock||!player.clock?.last||now-player.clock.last>Math.max(120,2250/(fps()*player.speed)))place(Math.floor(current*fps()+.00001));
    player.raf=requestAnimationFrame(tick);
  }
  cancelAnimationFrame(player.raf);player.raf=requestAnimationFrame(tick);
}
function rangeChange(part,pos,commit=true){
  const t=timeline();
  if(!Number.isFinite(pos)){paintSelection();return toast('Please enter min:s:Frame, you can also enter seconds directly. ')}
  pauseMotion();
  if(part==='start'){
    t.start=clamp(frame(pos),0,frame(t.duration)-1)/fps();
    if(t.start>=t.end)t.end=Math.min(t.duration,snap(t.start+3.5));
  }else{
    t.end=clamp(frame(pos),1,frame(t.duration))/fps();
    if(t.end<=t.start)t.start=Math.max(0,snap(t.end-3.5));
  }
  fitRange();paintSelection();seek(part==='start'?t.start:t.end-1/fps(),true);if(commit)save();
}
function wireRuler(){
  const el=$('#timeSurface');
  const drag=e=>{
    const d=player.drag;if(!d||e.pointerId!==d.id)return;
    const time=d.from+clamp((e.clientX-d.left)/d.width,0,1)*d.span;
    if(d.part==='seek')seek(time,true);else rangeChange(d.part,time,false);
  };
  el.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.target.closest('[data-act=selectCue],[data-act=seeNote]'))return;
    pauseMotion();const r=el.getBoundingClientRect();
    player.drag={part:e.target.dataset.drag||'seek',left:r.left,width:r.width,id:e.pointerId,from:rulerView().from,span:rulerView().width};
    el.setPointerCapture(e.pointerId);el.classList.add('dragging');drag(e);e.preventDefault();
  });
  const end=e=>{if(!player.drag||player.drag.id!==e.pointerId)return;player.drag=null;el.classList.remove('dragging');save()};
  el.addEventListener('pointermove',drag);
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,end);
  $('#vFrame').addEventListener('pointerdown',e=>{
    const c=activeCue();
    if(!['push','spot'].includes(c?.type)||timeline().panel!=='effects'||player.raw||e.button!==0)return;
    pauseMotion();const b=e.currentTarget.getBoundingClientRect();const el=e.currentTarget;
    rememberHistory();el.setPointerCapture(e.pointerId);
    const move=ev=>{
      c.x=clamp(Math.round((ev.clientX-b.left)/b.width*100),0,100);
      c.y=clamp(Math.round((ev.clientY-b.top)/b.height*100),0,100);
      if(c.type==='spot'){const row=player.layers.find(l=>l.c===c);if(row){row.el.style.left=c.x+'%';row.el.style.top=c.y+'%'}}
      seek(c.type==='spot'?(c.start+c.end)*.5:pushPeak(c),true);positionTarget();
    };
    const done=()=>{el.onpointermove=null;el.onpointerup=null;el.onpointercancel=null;save()};
    el.onpointermove=move;el.onpointerup=done;el.onpointercancel=done;move(e);
  });
}
function positionTarget(){
  const c=activeCue(),visible=['push','spot'].includes(c?.type)&&timeline().panel==='effects'&&!player.raw;
  if(!player.box)return;player.box.classList.toggle('aim',visible);
  let target=$('#aimPoint');
  if(!visible){target?.remove();return}
  if(!target){target=document.createElement('i');target.id='aimPoint';target.innerHTML=icon('point',25);player.box.appendChild(target)}
  target.style.left=c.x+'%';target.style.top=c.y+'%';
  if($('#xy'))$('#xy').textContent=c.x+'% / '+c.y+'%';
}
function rememberHistory(){
  const t=timeline(),{cues,notes,selected,lines,duration,lineSource,lineMeta,caps,start,end,position}=t;
  player.hist.push({key:clipKey(),cues:structuredClone(cues),notes:structuredClone(notes),selected,lines,duration,lineSource,lineMeta,caps,start,end,position});
  if(player.hist.length>30)player.hist.shift();
}
function undoMotion(){
  const idx=player.hist.findLastIndex(x=>x.key===clipKey());
  if(idx<0)return toast('The current subparagraph does not have an action to be revoked. ');
  const {key,...data}=player.hist.splice(idx,1)[0];const t=timeline();if(t.mediaName)data.duration=t.duration;
  Object.assign(t,data);fitRange();seek(t.position);changedMotion();toast('Undoed previous operation');
}
function changedMotion(){
  pauseMotion();save();renderInspector();paintTimeline();
}
function selectCue(id,preview=false){
  const t=timeline(),c=t.cues.find(x=>x.id===id);if(!c)return;
  pauseMotion();player.raw=false;applyMatte(player.box,useMatte(t));$('#frameBadge').hidden=true;t.selected=id;t.panel='effects';t.start=c.start;t.end=c.end;fitRange();
  seek(preview?t.start:Math.min(c.end-1/fps(),c.start+Math.max(.5,c.enter/1000+.15)),true);
  changedMotion();if(preview)playMotion(true);
}
function addCue(type){
  const t=timeline(),base=presets[type];if(!base)return;
  if(bio()&&['title','count','spot'].includes(type))return toast('Please sign the message on the side. ');
  const custom=t.end-t.start<=8&&t.end-t.start>.15&&t.position>=t.start&&t.position<t.end&&!(t.start===0&&t.end===t.duration);
  let start=custom?t.start:t.position;
  if(start>=t.duration-1/fps())start=Math.max(0,t.duration-base.dur);
  let end=custom?t.end:Math.min(t.duration,start+base.dur);
  if(t.selected&&t.start===activeCue()?.start&&t.end===activeCue()?.end&&t.position>=t.start&&t.position<=t.end){
    start=t.end;end=Math.min(t.duration,start+base.dur);
    if(start>=t.duration-.05)return toast('The end of the film is reached. Please select a new range. ');
  }
  if(['wipe','page'].includes(type)&&end-start>1.5)end=start+base.dur;
  if(type==='spot'&&!custom)end=Math.min(t.duration,start+base.dur);
  if(bio()&&type==='chapter')end=Math.min(end,start+2);
  if(frame(end)-frame(start)<3)return toast('The selection is too short. Please choose at least 3 frames. ');
  const c=sampleCue(type,start,end,undefined,['note','page'].includes(type)?'right':'left');
  rememberHistory();t.cues.push(c);t.cues.sort((a,b)=>a.start-b.start);
  selectCue(c.id,!reduced());
}
function cueEditor(c){
  const type=c.type,range=cueTimes(c);
  const row=(k,name,a,b,step,unit)=>`<label class="sliderL">${name}<input type="range" min="${a}" max="${b}" step="${step}" value="${c[k]}" data-cue="${k}"><output>${c[k]}${unit}</output></label>`;
  const inp=(k,l,extra)=>`<label class="formf">${l}<input value="${esc(c[k])}" data-cue="${k}" ${extra}></label>`;
  const sel=(k,l,options)=>`<label class="formf">${l}<select data-cue="${k}">${listOptions(options,c[k])}</select></label>`;
  return `<div class="editCue">
    <div class="between"><h3>${presets[type].name}</h3><button data-act="delCue" class="textbtn">Remove</button></div>
    ${['title','note','chapter'].includes(type)?inp('text','Show Text','maxlength="44"'):''}
    ${type==='count'?`<div class="countset">${inp('from','Start value','type="number" step="1"')}${inp('to','Target value','type="number" step="1"')}${inp('unit','Units','maxlength="8"')}</div>`:''}
    ${type==='push'?`<div class="focusrow">${row('zoom','Push closer',1,12,1,'%')}${sel('tail','End Method',{smooth:'Smooth Fall',cut:'Keep to the cut mirror'})}<span>Drag focus on the image <b id="xy">${c.x}% / ${c.y}%</b></span></div>`:
      `<div class="cue_grid">${['chapter','spot'].includes(type)?'':sel('side','Location',['note','wipe','page'].includes(type)?{left:'Left',right:'Right'}:positions)}${sel('color','Colour',palette)}${['wipe','page'].includes(type)?'':sel('ease','Rhythm',{clean:'Easy',soft:'Soft',fast:'Nice'})}</div>`}
    ${type==='spot'?`<div class="focusrow">${row('size','Light',8,65,1,'%')}<span>Drag the bright zone on the screen <b id="xy">${c.x}% / ${c.y}%</b></span></div>`:''}
    ${['push','wipe','page'].includes(type)?'':row('enter','Enter',100,1200,1,' ms')+row('exit','Exit',80,650,1,' ms')}
    <div class="between"><small class="time" id="cueTime">${tc(c.start)} – ${tc(c.end)}</small><button class="textbtn" data-act="useRange">Applying Selection</button></div>
    <div class="hint" id="holdInfo">${holdText(c)}</div>
  </div>`;
}
function holdText(c){
  const z=cueTimes(c);return ['push','wipe','page'].includes(c.type)?presets[c.type].desc+' · '+z.d+' frames':'Enter '+z.a+' frames · Stop '+z.hold+' frames · Back '+z.b+' frames';
}
function effectsPanel(t){
  const c=activeCue();
  return `<div class="toolsub"><span>Add From Selection</span><button class="textbtn" data-act="safe" aria-pressed="${!!player.safe}">${icon('target',16)} Security zone</button></div>
    ${bio()?`<button class="matteBtn" data-act="matte" aria-pressed="${useMatte(t)}">${icon('layers',16)} Black and gold Frame <span>${useMatte(t)?'Enabled':'Closed'}</span></button>`:''}
    <div class="presetGrid">${Object.entries(presets).filter(([k])=>!bio()||!['title','count','spot'].includes(k)).map(([k,v])=>`<button data-act="addCue" data-type="${k}" title="${v.desc}">${icon(v.icon,19)} ${v.name}</button>`).join('')}</div>
    ${sampleActions()}
    ${c?cueEditor(c):`<div class="tip">Sets the entry and exit points below the axis of time and selects a dynamic effect. You can first replace your material with your own. </div>`}
    <div class="toolsub"><b>Dynamic Node · ${t.cues.length}</b><button class="textbtn" data-act="undoMotion">${icon('undo',15)} Undo</button></div>
    <div class="cueList">${t.cues.map(x=>`<button data-act="selectCue" data-id="${esc(x.id)}" aria-pressed="${t.selected===x.id}"><small>${tc(x.start)}</small><span>${presets[x.type].name} ${esc(x.text)}</span>${icon('next',14)}</button>`).join('')||'<p class="muteline">No active effects added</p>'}</div>`;
}
function issuesPanel(t){
  const pending=pendingIssues().length;
  return `<div class="toolsub"><b>Selection changes</b><button class="textbtn" data-act="markNow">Mark the current frame</button></div>
    <form data-form="issue" class="issueform">
      <textarea id="noteDraft" rows="3" aria-label="Amendments" placeholder="For example, you’ve got a signature covering your face and you’ve slipped right in. Keep your voice. ">${esc(t.draft)}</textarea>
      <div class="tagrow">${['Cover Subject','Too fast','Subtitles Wrong Location','Audio is not synchronized'].map(s=>`<button type="button" data-act="quickNote" data-text="${s}">${s}</button>`).join('')}</div>
      <button class="pri">${icon('pin',15)} Recording of constituency issues</button>
    </form>
    <div class="toolsub"><b>To be changed ${pending} · solved ${t.notes.length-pending}</b><button class="textbtn" data-act="undoMotion">${icon('undo',15)} Undo</button></div>
    <div class="noteList">${[...t.notes].sort((a,b)=>Number(a.done)-Number(b.done)||a.start-b.start).map(x=>`<div class="itemNote" data-resolved="${!!x.done}"><button class="notetitle" data-act="seeNote" data-id="${esc(x.id)}">${icon('play',12)} <span>${tc(x.start)} – ${tc(x.end)}</span></button>
    <p>${esc(x.text)}</p><div class="between"><button class="textbtn" data-act="resolve" data-id="${esc(x.id)}">${icon(x.done?'undo':'check',14)}${x.done?'Reopen':'Tag Resolution'}</button>
    ${x.done?'':'<button class="textbtn" data-act="onlyIssue" data-id="'+esc(x.id)+'">Revise selection</button>'}
    <button class="textbtn" data-act="editIssue" data-id="${esc(x.id)}">Edit</button></div></div>`).join('')||'<p class="muteline">We’ll be able to look back at it a little after the records</p>'}</div>
    ${t.notes.length?'<button class="full" data-act="reviewFile">Save notes</button>':''}
    <button class="full" data-act="revise" ${pending?'':'disabled'}>${icon('doc')} Generate partial return worksheets · ${pending}</button>`;
}
function linesPanel(t){
  return `<div class="toolsub"><b>Narration · ${t.lines.length}  lines</b><button data-act="caps" class="textbtn">${t.caps===false?'Display':'Hide'}Subtitles</button></div>
  <div class="cmdbar"><button data-act="cueLoad">Import subtitles</button><button data-act="projectCues">Read From Project</button>${t.lines.length?'<button data-act="writeLines">Writing Process</button>':''}</div>
  <p class="hint">${esc(t.lineSource||'Support SRT, VTT And the oral axle JSON. Click on the sentence to select the corresponding range, and no changes will be made automatically. ')}</p>
  ${t.lines.length?'<input id="findLines" type="search" placeholder="Search for the original sentence" aria-label="Search for the original sentence"><div id="lineList"></div>':''}`;
}
function paintLines(q='',max=150){
  const el=$('#lineList');if(!el)return;
  const t=timeline(),key=q.toLowerCase(),all=[];
  for(let i=0;i<t.lines.length;i++){const l=t.lines[i];if(!key||l.text.toLowerCase().includes(key))all.push({...l,i})}
  el.innerHTML=all.slice(0,max).map(l=>`<button data-act="line" data-n="${l.i}"><small>${tc(l.start)}</small><span>${esc(l.text)}</span></button>${(Array.isArray(l.cues)?l.cues:[]).map((c,k)=>Number.isFinite(c?.at)?`<button class="cueHint" data-act="lineCue" data-n="${l.i}" data-k="${k}"><small>${tc(c.at)}</small><span>${esc(c.type||'Hint')} · ${esc(c.text||'Position here')}</span></button>`:'').join('')}`).join('')||'<small>No equivalents found</small>';
  if(max<all.length)el.insertAdjacentHTML('beforeend','<button data-act="moreLines" data-max="'+(max+150)+'">Show again '+Math.min(all.length-max,150)+'  lines · Total  '+all.length+'  lines</button>');
}
function renderInspector(){
  const t=timeline(),d=$('#toolBody');if(!d)return;
  const tabs=[['effects','Active effects'],['issues','Review'+(pendingIssues().length?' '+pendingIssues().length:'')],['lines','Narration']];
  $('.tooltabs').innerHTML=tabs.map(([k,title])=>`<button data-act="panel" data-v="${k}" aria-pressed="${t.panel===k}">${title}</button>`).join('');
  d.innerHTML=t.panel==='effects'?effectsPanel(t):t.panel==='issues'?issuesPanel(t):linesPanel(t);
  paintLines();positionTarget();
  $('#safeLines').hidden=!player.safe||player.raw;
  $('[data-act=original]').setAttribute('aria-pressed',String(player.raw));
}


function updateCue(el){
  const c=activeCue(),k=el.dataset.cue;if(!c)return;
  const v=el.type==='number'||el.type==='range'?Number(el.value):el.value;
  if(el.type==='number'&&(!Number.isSafeInteger(v)||Math.abs(v)>1e9||el.value==='')){el.setCustomValidity('Please enter the integer number within a billion');return}
  el.setCustomValidity('');
  if(el.type==='number'&&c.unverified){rememberHistory();c.unverified=false;paintAlerts();save()}
  if(c[k]===v)return;
  if(lastEdit.el!==el||performance.now()-lastEdit.ms>900)rememberHistory();
  lastEdit={el,ms:performance.now()};c[k]=v;
  if(k==='text'){
    const cell=$('.cueList [aria-pressed=true] span');if(cell)cell.textContent=presets[c.type].name+' '+c.text;
  }
  if(el.type==='range')el.nextElementSibling.textContent=v+(['zoom','size'].includes(k)?'%':' ms');
  if($('#holdInfo'))$('#holdInfo').textContent=holdText(c);
  player.layers=makeLayers(player.box,timeline().cues);
  if(!player.active)seek((k==='zoom'||k==='tail')?pushPeak(c):k==='enter'?Math.min(c.end-1/fps(),c.start+c.enter/2000):k==='exit'?c.end-c.exit/2000:c.start+(c.end-c.start)*.5);
  paintAlerts();save();
}
let lastEdit={};
function noteSubmit(){
  const t=timeline(),text=t.draft.trim();if(!text)return toast('Write down what this place is about. ');
  rememberHistory();
  t.notes.push({id:uid(),text,start:t.start,end:t.end,source:t.mediaName,done:false});
  t.draft='';changedMotion();toast('Recorded '+tc(t.start)+' – '+tc(t.end));
}
function editIssue(n){
  showModal('Edit changes',`<textarea id="noteEdit" rows="4">${esc(n.text)}</textarea>
    <label class="chk"><input type="checkbox" id="changeRange">Use current selection ${tc(timeline().start)} – ${tc(timeline().end)}</label>
    <div class="endbar"><button class="pri" data-act="saveIssue" data-id="${esc(n.id)}">Save changes</button><button data-act="removeIssue" data-id="${esc(n.id)}">Remove Record</button></div>`,'','#noteEdit');
}
function markAtTime(){
  const t=timeline();
  pauseMotion();t.start=t.position;t.end=snap(t.start+1/fps());t.panel='issues';changedMotion();safeFocus('#noteDraft');
}
function captionTime(v){
  const m=/^(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{1,3})/.exec(v);
  return m?(+m[1]||0)*3600+Number(m[2])*60+Number(m[3])+Number(m[4].padEnd(3,'0'))/1000:NaN;
}
function readLines(raw,name){
  const s=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
  let data,rows=[];
  if(/\.json$/i.test(name)){
    data=JSON.parse(s);
    if(data.format==='video-desk/motion-1')return {sheet:data};
    rows=Array.isArray(data)?data:data.lines||[];
  }else{
    for(const block of s.split(/\n[ \t]*\n/)){
      const all=block.split('\n'),i=all.findIndex(l=>l.includes('-->'));if(i<0)continue;
      const [a,b]=all[i].trim().split(/\s*-->\s*/);
      rows.push({start:captionTime(a),end:captionTime(b),text:all.slice(i+1).join('\n').replace(/<[^>]+>/g,'')});
    }
  }
  if(!Array.isArray(rows)||!rows.length||rows.length>25000)throw Error('No subtitles to read, support standard SRT, VTT And the strap lines The Quicker. ');
  return {meta:{audio:safeText(data?.audio),duration:Number(data?.duration)||0,mismatches:Array.isArray(data?.mismatches)?data.mismatches:[],alignment:safeText(data?.alignment)},lines:rows.map((l,i)=>{
    const a=Number(l.start),b=Number(l.end);
    if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||a>=b||b>86400||!safeText(l.text).trim())throw Error('Article '+(i+1)+' Article missing original or valid start and end time, original timeline not moved. ');
    return {start:a,end:b,text:l.text,...(Number.isInteger(l.i)?{i:l.i}:{}),...(typeof l.heard==='string'?{heard:l.heard}:{}),cues:Array.isArray(l.cues)?l.cues:[]};
  }).sort((a,b)=>a.start-b.start)};
}
function validateMotion(t){
  if(!(t&&typeof t==='object'&&Number.isFinite(t.duration)&&t.duration>0&&t.duration<=86400))throw Error('The action sheet is invalid for duration. ');
  for(const k of ['notes','cues','lines']){
    if(!Array.isArray(t[k])||t[k].length>(k==='lines'?25000:1600))throw Error('Activation or subtitle entry abnormal. ');
    for(const c of t[k]){
      if(!c||typeof c.text!=='string'||!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<0||c.start>=c.end||c.end>86400)throw Error('Error in the time frame for action or subtitles. ');
      if(k!=='lines'&&!/^[\w-]{1,50}$/.test(c.id))throw Error('Proceedings or review of proceedings ID Invalid. ');
      if(k==='cues'&&(!Object.hasOwn(presets,c.type)||!Object.hasOwn(palette,c.color)||!Object.hasOwn(curves,c.ease)||!Object.hasOwn(positions,c.side)||!['enter','exit','zoom','from','to','x','y'].every(n=>Number.isFinite(c[n]))||c.enter<0||c.enter>10000||c.exit<0||c.exit>10000||c.x<0||c.x>100||c.y<0||c.y>100||c.zoom<0||c.zoom>12||c.type==='spot'&&(!Number.isFinite(c.size)||c.size<8||c.size>65)||typeof c.unit!=='string'))throw Error('Incomplete action parameters. ');
    }
  }
  if(t.mediaRel&&(!safeRel(t.mediaRel)||!/^0[347]_/.test(t.mediaRel)))throw Error('Media access does not belong to this item. ');
}
function loadCues(raw,name){
  const data=readLines(raw,name),t=timeline();let summary;
  if(data.sheet){
    const sheet=data.sheet;
    if(!fpsOptions.includes(sheet.frameRate))throw Error('The active single frame rate is invalid. ');
    const pending={duration:sheet.durationFrames/sheet.frameRate,cues:sheet.cues.map(c=>c.editor),notes:sheet.issues,lines:sheet.lines};
    validateMotion(pending);data.pending=pending;data.meta=sheet.lineMeta;
    summary='To Load '+pending.cues.length+' Node, '+pending.notes.length+' Review of the proceedings and '+pending.lines.length+' Play the current medium. ';
  }else summary='Read '+data.lines.length+' and the last sentence ends at '+tc(captionLimit(data.lines))+'. Keep original text without automatically adding an effect. ';
  S.cueImport={...data,name};
  showModal('Loading the axis',`<strong>${esc(name)}</strong><p>${esc(summary)}</p><p class="hint">Replace the corresponding paragraph only, and may be withdrawn. </p><div class="endbar"><button class="pri" data-act="applyCues">Include in this paragraph</button><button data-act="dismiss">Cancel</button></div>`);
}
function applyCues(){
  const x=S.cueImport,t=timeline();if(!x)return;rememberHistory();pauseMotion();
  if(x.pending){
    const {cues,notes,lines}=x.pending;
    Object.assign(t,{cues,notes,lines,panel:'effects',selected:cues[0]?.id||''});
    if(!t.mediaName)t.duration=x.pending.duration;
  }else{
    t.lines=x.lines;t.panel='lines';if(!t.mediaName)t.duration=Math.max(1,snap(captionLimit(t.lines)));
  }
  t.lineSource=x.name;t.lineMeta=x.meta||{};t.caps=true;fitRange();closeModal(true);S.cueImport=null;
  player.activeCap=null;$('#capLine').hidden=true;changedMotion();
  toast(t.mediaName&&captionLimit(t.lines)>t.duration+.1?'Subtitles over the end of the film. Check the selected version. ':'Loaded in Time Axis. ');
}
async function cueFile(f){
  try{if(f.size>12*1024*1024)throw Error('Please select a less than 12 MB Time-axis File. ');loadCues(await f.text(),f.name)}
  catch(e){toast(e.message)}
}
async function loadProjectCues(){
  for(const r of stageIO('s3b').outputs)if(await FS.exists(fullPath(r)))return loadCues(await FS.read(fullPath(r)),r);
  toast('The sound directory has no time axes. Import from this machine SRT, VTT or JSON. ');
}
async function openBrief(fix=false,issueId=''){
  pauseMotion(true);const t=timeline();
  if(fix&&!pendingIssues().length)return toast('Please record the time period to be changed. ');
  const content=motionBrief(S.seg,'s8a',fix,issueId);
  if(!content)return toast('Select material first or add an action node. ');
  const body=(fix?'Only the following changes are repaired. The images, sounds, duration and finals outside the range remain unchanged. Each restoration will be followed by a review and a feed point to the front and back. ':'This paragraph is completed by following selected nodes. The list does not follow the original project. ')+'\n\n'+profileRules()+'\n\n'+content+'\n\nDeliver new files and editable projects, listing the real output path and the reviewed frame. When no original or project is found, list the missing items, without the iconic base or presentation values. ';
  const f=formOf('s8a'),agent=U().deliveryModel||f.agents[0]||'gpt',ref=U().template?'\n\n'+await templateBrief():'';
  if(t!==timeline()||S.view!=='motion')return;
  S.briefDraft={fix,content:body+ref};
  showModal(fix?'Partial return worksheets':'Movement Transfers',`<p class="hint">${segMode()?'Segment'+S.seg+' · ':''}${fix?(issueId?1:pendingIssues().length)+' A question to be changed':t.cues.length+' An action node'} · Saves only to the current machine. You can change the text before you hand it over to the production. </p>
   <label class="briefSeat">Take over<select id="briefModel">${listOptions(Object.fromEntries(S.agents.map(a=>[a.id,a.name])),agent)}</select> <small>Generate hand-over files only, not automatically</small></label>
   <textarea id="briefText" rows="12" aria-label="Handover Contents">${esc(body+ref)}</textarea>
   <div class="endbar"><button class="pri" data-act="handover">Save video production ${icon('go',15)}</button><button data-act="copyBrief">${icon('copy')} Copy</button><button data-act="downloadBrief">${icon('save')} Export text</button></div>`,'filedlg');
}
async function handover(){
  const u=S.briefDraft,body=$('#briefText').value.trim(),s='s8a';
  if(!body)return toast('Please fill in the handover. ');
  if(isPer(s)&&!canStart(S.seg))return blockSeg(S.seg);
  const t=timeline(),agent=$('#briefModel').value;
  if(S.locking||!S.agents.some(a=>a.id===agent))return;
  U().deliveryModel=agent;
  const r={id:++S.proj.mid,type:'handoff',no:++S.proj.seq,stage:s,seg:isPer(s)?S.seg:undefined,seat:'producer',time:nowStr(),mode:'single',revision:true,readyBrief:body,
    goal:u.fix?'We’re back in work at unresolved time code':'Execute the action sheet',inputs:t.mediaRel?[t.mediaRel]:[],outputs:stageIO(s).outputs,count:'',note:'',agents:[{model:agent,part:'',strict:true,outputs:stageIO(s).outputs}]};
  if(await writeRound(r)){S.textDirty=false;closeModal(true);selectStage('s8a',{force:true,target:'#r'+r.no});toast('Hand over the bill #'+pad(r.no)+' Saved to video production, not automatically run. ')}
}
async function motionClick(a,b){
  const t=timeline(),id=b.dataset.id,c=activeCue(),n=t.notes.find(v=>v.id===id);
  switch(a){
    case 'sample':return sampleDialog();
    case 'sampleStart':return startSample();
    case 'sampleCancel':return cancelSample();
    case 'sampleWatch':return watchSample();
    case 'sampleAdopt':return adoptSample();
    case 'sampleView':return watchSample(true);
    case 'sampleReuse':return reuseSample();
    case 'stampCues':return stampCues();
    case 'savePreview':S.mediaPending=player.urls.get(clipKey())?.file;if(S.mediaPending){await useLocalFile(true);if(t.mediaRel)sampleDialog()}break;
    case 'toMotion':if(S.sel==='s4')S.seg=1;goView('motion');if(b.dataset.import)$('#cueFile').click();break;
    case 'frameFit':return frameDialog();
    case 'fitMode':t.fit=b.dataset.v==='contain'?'contain':'cover';if(player.source)player.source.style.objectFit=t.fit;save();paintAlerts();closeModal(true);return;
    case 'matchRate':{const v=player.meta?.fps;profileDialog();if(v&&fpsOptions.includes(v)&&!bio())$('#modal [name=fps]').value=String(v);return}
    case 'projectMedia':return projectMedia();
    case 'localMedia':$('#mediaFile').click();break;
    case 'copyMedia':return useLocalFile(true);
    case 'temporaryMedia':return useLocalFile(false);
    case 'chooseMedia':if(safeRel(b.dataset.name))mountNewMedia(fileBase(b.dataset.name),b.dataset.name);break;
    case 'mPlay':return player.active?pauseMotion(true):playMotion();
    case 'playSel':return playMotion(true);
    case 'mPrev':case 'mNext':seek(t.position+(a==='mPrev'?-1:1)/fps());save();break;
    case 'loop':player.loop=!player.loop;b.setAttribute('aria-pressed',String(player.loop));if(player.loop&&t.position>=t.end)seek(t.start);break;
    case 'mute':player.explicitMute=true;player.muted=!player.muted;if(mediaEl())mediaEl().muted=player.muted;b.innerHTML=icon(player.muted?'mute':'unmute');break;
    case 'matte':t.matte=!useMatte(t);player.raw=false;$('#frameBadge').hidden=true;applyMatte(player.box,t.matte);renderInspector();drawTime();save();return;
    case 'original':player.raw=!player.raw;applyMatte(player.box,!player.raw&&useMatte(t));b.setAttribute('aria-pressed',String(player.raw));$('#frameBadge').textContent='Just look at the original';$('#frameBadge').hidden=!player.raw;$('#safeLines').hidden=!player.safe||player.raw;positionTarget();drawTime();break;
    case 'safe':player.safe=!player.safe;$('#safeLines').hidden=!player.safe||player.raw;b.setAttribute('aria-pressed',String(player.safe));break;
    case 'expand':return document.fullscreenElement?document.exitFullscreen():$('.viewer').requestFullscreen();
    case 'setIn':case 'setOut':return rangeChange(a==='setIn'?'start':'end',t.position);
    case 'showWave':return waveToggle();
    case 'zoomRange':return zoomRange();
    case 'fullRange':player.lens=null;t.start=0;t.end=t.duration;t.selected='';save();renderInspector();paintTimeline();break;
    case 'panel':t.panel=b.dataset.v;renderInspector();save();stagger($('#toolBody'));break;
    case 'addCue':return addCue(b.dataset.type);
    case 'selectCue':return selectCue(id,false);
    case 'useRange':if(c){rememberHistory();c.start=t.start;c.end=t.end;t.cues.sort((a,b)=>a.start-b.start);changedMotion();toast('Applyed Constituency')}break;
    case 'delCue':if(c){rememberHistory();t.cues=t.cues.filter(x=>x!==c);t.selected='';changedMotion()}break;
    case 'undoMotion':return undoMotion();
    case 'quickNote':t.draft=(t.draft?t.draft+', ':'')+b.dataset.text;$('#noteDraft').value=t.draft;$('#noteDraft').focus();save();break;
    case 'markNow':return markAtTime();
    case 'resolve':if(n){rememberHistory();n.done=!n.done;changedMotion()}break;
    case 'seeNote':if(n){t.start=n.start;t.end=n.end;fitRange();t.panel='issues';seek(t.start);changedMotion();if(t.end-t.start>.2)playMotion(true)}break;
    case 'editIssue':if(n)editIssue(n);break;
    case 'saveIssue':if(n){
      const text=$('#noteEdit').value.trim();if(!text)return toast('Please fill in the change request. ');
      rememberHistory();n.text=text;if($('#changeRange').checked){n.start=t.start;n.end=t.end}n.done=false;closeModal(true);changedMotion();
    }break;
    case 'removeIssue':if(n){rememberHistory();t.notes=t.notes.filter(x=>x!==n);closeModal(true);changedMotion()}break;
    case 'cueLoad':$('#cueFile').click();break;
    case 'applyCues':return applyCues();
    case 'projectCues':return loadProjectCues();
    case 'moreLines':return paintLines($('#findLines').value,+b.dataset.max);
    case 'line':return lineAction(+b.dataset.n);
    case 'lineCue':return lineAction(+b.dataset.n,+b.dataset.k);
    case 'writeLines':return confirmOutputs('lines');
    case 'reviewFile':return confirmOutputs('review');
    case 'saveOutputs':return saveOutputs();
    case 'caps':t.caps=t.caps===false;player.activeCap=null;drawTime();b.textContent=t.caps?'Hide subtitles':'Show subtitles';save();break;
    case 'motionExport':{
      const data=motionExport(),rel=(segMode()?segPath('06_studio/Activation order',S.seg):'06_studio/Activation order')+'-'+Date.now()+'.json';
      await FS.write(fullPath(rel),json(data),null);
      showModal('The action sheet is exported',`<div class="where"><p class="path">${esc(win(fullPath(rel)))}</p>${iconBtn('reveal','folder','Open Folder','data-p="'+esc(fullPath(rel))+'"')}</div>
        <p class="hint">The frame numbers, curves, text, document and oral time can be continued for other items through the Importing Axis. </p>
        <div class="endbar"><button class="pri" data-act="dismiss">Done</button><button data-act="copyExport" data-rel="${esc(rel)}">Copy Path</button></div>`);break;
    }
    case 'copyExport':return copy(win(fullPath(b.dataset.rel)),b);
    case 'brief':return openBrief(false);
    case 'revise':return openBrief(true);
    case 'onlyIssue':if(n&&!n.done)return openBrief(true,n.id);break;
    case 'copyBrief':return copy($('#briefText').value,b);
    case 'downloadBrief':return download(S.cur+'-'+(S.briefDraft.fix?'Partial return worksheets':'Movement Transfers')+'.md',$('#briefText').value);
    case 'handover':return handover();
  }
}

