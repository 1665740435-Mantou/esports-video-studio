const iconPaths={
  plus:'M12 5v14M5 12h14',close:'M6 6l12 12M6 18L18 6',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',go:'M4 12h16m-7-7 7 7-7 7',
  check:'m4 12 5 5L20 6',warn:'M11 4 2 20h20L13 4q-1-1.6-2 0ZM12 9v5m0 3v.2',
  folder:'M3 7V5h7l2 2h9v12H3ZM3 10h18',save:'M4 12v7q0 1 1 1h14q1 0 1-1v-7M12 3v12m-5-5 5 5 5-5',
  import:'M4 14v5q0 1 1 1h14q1 0 1-1v-5M12 16V3M7 8l5-5 5 5',more:'M5 12h.15m6.85 0h.15m6.85 0h.15',
  grid:'M4 4h6v6H4zm10 0h6v6h-6zm0 10h6v6h-6zM4 14h6v6H4z',
  list:'M9 6h12M9 12h12M9 18h12M3 6h.5M3 12h.5M3 18h.5',
  film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4',motion:'M4 5h16q1 0 1 1v12q0 1-1 1H4q-1 0-1-1V6q0-1 1-1ZM10 9l5 3-5 3z',
  set:'M4 7h4m4 0h8M4 17h8m4 0h4M8 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0m4 10a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  comment:'M5 4h14q2 0 2 2v10q0 2-2 2H9l-5 3V6q0-2 1-2zM8 9h9m-9 4h6',
  refresh:'M20 10a8 8 0 0 0-14-3L4 9m0-5v5h5M4 14a8 8 0 0 0 14 3l2-2m0 5v-5h-5',
  pen:'M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3',copy:'M9 9h11v12H9zM5 15H4V3h11v2',doc:'M6 3h8l5 5v13H6zm8 0v5h5M9 12h7m-7 4h5',
  audio:'M4 10v4m4-8v12m4-15v18m4-14v10m4-7v4',
  play:'M7 4v16l13-8z',pause:'M8 5v14m8-14v14',rew:'M5 5v14m14-14L8 12l11 7z',fwd:'M19 5v14M5 5l11 7-11 7z',
  loop:'M6 6h11q4 0 4 4v3M9 3 6 6l3 3m9 9H7q-4 0-4-4v-3m12 4 3 3-3 3',
  eye:'M2 12Q12-3 22 12 12 27 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0',point:'M12 2v5m0 10v5M2 12h5m10 0h5M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0',
  mute:'M3 10h4l5-4v12l-5-4H3zm13-1 5 6m-5 0 5-6',unmute:'M3 10h4l5-4v12l-5-4H3zm13-1q3 3 0 6m3-9q6 6 0 12',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',undo:'M4 10l5-5M4 10l5 5M4 10h11a5 5 0 1 1 0 10h-3',
  clock:'M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M12 7v5l3 2',pin:'M12 21s7-8 7-12a7 7 0 0 0-14 0c0 4 7 12 7 12ZM10 9a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  target:'M8 3H3v5m13-5h5v5m0 8v5h-5M3 16v5h5m0-9h8m-4-4v8',
  cut:'M4 4l16 16M20 4 4 20M3 6a3 3 0 1 0 6 0 3 3 0 0 0-6 0m0 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
  down:'M6 9l6 6 6-6',home:'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  flag:'M5 21V4m0 0c6 0 8 4 14 1v10c-6 3-8-1-14-1',layers:'M2 8l10-5 10 5-10 5zm0 4 10 5 10-5M2 16l10 5 10-5',
  title:'M5 8V5h14v3m-7-3v14m-3 0h6',number:'M10 3 7 21M17 3l-3 18M4 9h17M3 15h17',
  note:'M4 4h16v11l-5 5H4zm11 16v-5h5M8 9h8m-8 4h4',link:'M10 8l3-3a4 4 0 0 1 6 6l-3 3M8 10l-3 3a4 4 0 0 0 6 6l3-3M8 16l8-8'
};
const icon=(name,size=17)=>`<svg aria-hidden="true" class="ico i-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='more'?4:name==='pause'?3:1.8}" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPaths[name]||iconPaths.doc}"/></svg>`;
const iconBtn=(action,name,label,attrs='')=>`<button type="button" data-act="${action}" class="square" title="${esc(label)}" aria-label="${esc(label)}" ${attrs}>${icon(name,18)}</button>`;
const listOptions=(items,sel)=>Object.entries(items).map(([v,l])=>`<option value="${esc(v)}" ${String(sel)===v?'selected':''}>${esc(l)}</option>`).join('');
const field=(l,k,o,v)=>`<label class="formf">${l}<select name="${k}">${listOptions(o,v)}</select></label>`;
const $all=(sel,root=document)=>[...root.querySelectorAll(sel)];
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const safeFocus=(s)=>requestAnimationFrame(()=>$(s)?.focus({preventScroll:true}));
function showModal(title,html,wide='',focus=''){
  const d=$('#modal');S.textDirty=false;S.afterModal=null;
  d.className=wide;d.innerHTML=`<div class="dlgHead"><h2 id="modalTitle">${esc(title)}</h2>${iconBtn('dismiss','close','Close')}</div><div class="dlgBody">${html}</div><div id="dialognotice" role="status"></div>`;
  if(!d.open)d.showModal();
  d.scrollTop=0;
  if(focus)safeFocus(focus);
}
function closeModal(force=false){
  const d=$('#modal');if(!d.open)return true;
  if(S.textDirty&&!force&&!confirmLeave())return false;
  S.textDirty=false;d.close();d.innerHTML='';S.afterModal?.();S.afterModal=null;return true;
}
const routes={
  all:['pen','Start with a pitch','Outline through review'],
  script:['doc','Use a final script','Split into scenes and record narration'],
  voice:['audio','Use a voiceover','Align the script and make a preview'],
  fix:['cut','Edit a video','Mark frames and request revisions']
};
function scopedSteps(){
  const m=S.proj?U().start:'all';
  if(m==='fix')return ['s8b','s8a'].map(stageOf);
  const from=m==='voice'?'s3b':m==='script'?'s3s':'s1';
  return P.stages.slice(P.stages.findIndex(s=>s.id===from));
}
function curStage(){
  const list=scopedSteps();
  return list.find(t=>aggStatus(t.id)!=='done')||list.at(-1);
}
function projectSpecs(u={}){
  return `<div class="setupgrid">${field('Content type','profile',profiles,u.profile||'general')}${field('Output format','aspect',aspects,u.aspect||'wide')}${field('Frame rate','fps',Object.fromEntries(fpsOptions.map(n=>[n,n+' fps'])),u.fps||60)}</div>`;
}
function createForm(name='',p=null){
  return `<form class="makeform" data-form="create" ${p?'data-importing':''}>
    <label class="formf">Project name<input name="newname" id="newname" required maxlength="90" placeholder="For example, coastal roads · First" value="${esc(name)}" autocomplete="off"></label>
    ${p?`<div class="tip">From“${esc(p.name)}”Restores to a new folder. Keeps the original records and drafts, audio and video and external engineering needs to be repositioned. </div>`:
      `<fieldset><legend>Starting point</legend><div class="routegrid">${Object.entries(routes).map(([v,[i,t,sub]],n)=>`<label class="route"><input type="radio" name="start" value="${v}" ${n?'':'checked'}><span class="routebody">${icon(i,21)}<span><b>${t}</b><small>${sub}</small></span></span></label>`).join('')}</div></fieldset>${starterMarkup()}${projectSpecs()}
       <p class="sethint" id="projectHint">Drop a script, voiceover or video here to fill in the project name and starting point. </p>`}
    <div class="endbar"><button class="pri" type="submit">${p?'Restore copy':'Create project'} ${icon('go')}</button>${p?'':'<button type="button" data-act="import">'+icon('import')+' Import project</button>'}</div>
  </form>`;
}
function updateProjectHint(f){
  showStarter(f);
  const bioMode=f.profile.value==='bio',hint=f.querySelector('#projectHint');
  if(bioMode){f.fps.value='60';f.aspect.value='wide'}
  for(const name of ['fps','aspect'])f.elements[name].disabled=bioMode;
  if(hint)hint.textContent=bioMode?'Follow the Black and gold Sample 60 fps, Side sign, clean video, paper only. ':f.start?.value==='fix'?'The time frame is selected only. The original video remains unchanged. ':f.profile.value==='esports'?'The game is about real shots, protecting the position and the scoreboard. ':'Keeps the script, the mix and the subtitles. You can jump to the other steps at any time. ';
}
function newProjectDialog(name='',p=null){
  if(!canLeave())return;
  S.pendingImport=p;showModal(p?'Recovery projects':'New Item',createForm(name,p),'newdlg','#newname');
}
function projectDialog(){
  if(!connected)return;
  const cur=S.proj;
  showModal('Project and backup',`<div class="cmdbar"><button class="pri" data-act="newopen">${icon('plus')} New Item</button><button data-act="import">${icon('import')} Import project</button>${cur?'<button data-act="backup">'+icon('save')+' Export Progress</button>':''}</div>
   ${cur?`<div class="where"><div><strong>${esc(S.cur)}</strong><p class="path">${esc(win(projDir(S.cur)))}</p></div>${iconBtn('reveal','folder','Open the directory of the items','data-p="'+esc(projDir(S.cur))+'"')}</div><div class="cmdbar">
   <button data-act="profile">${icon('set')} Painting and Production Specifications</button><button data-act="history">${icon('clock')} Restore old progress</button></div>`:''}
   <p class="hint">Progress files contain stages, effects, handovers, review records, and some small text. </p>
   ${S.projects.length?`<div class="dlglinks">${S.projects.map(n=>`<button data-act="open" data-name="${esc(n)}">${icon('folder')}<span>${esc(n)}</span>${S.cur===n?icon('check'):icon('next')}</button>`).join('')}</div>`:''}
   <div class="cmdbar"><button class="textbtn" data-act="help">Workstation Usage</button>${cur?'<button class="textbtn" data-act="demoOpen">New stand-alone example</button>':''}</div>
   <div class="theme">${icon('sun')} Interface Appearance<select data-act="theme" aria-label="Interface Appearance">${listOptions({auto:'System',light:'Light',dark:'Dark'},prefs.theme)}</select></div>`);
}
function profileDialog(){
  const u=U();
  showModal('Project Settings',`<form data-form="profile" class="makeform">
  ${field('Common Steps','start',modes,u.start)}
  ${projectSpecs(u)}<p class="sethint" id="projectHint"></p>
  <label class="formf">Project, template or fixed requirements to be followed<textarea name="locked" rows="3" placeholder="For example, use of prior-period works. 0–8 Second confirmed. Subtitles remain as they are. ">${esc(u.locked||'')}</textarea></label>
  <div class="tip">Changes in frame rates translate nodes at the moment of origin, and the transfer orders sent remain as they were. Changes in starting points only adjust the usual steps and historical records are kept. </div>
  <button class="pri">Save to this item</button></form>`);
  updateProjectHint($('#modal form'));
}
function workspaceSettings(){
  return `<h1>Local workspace</h1><p class="mu">The workstation is connected to the server only“_Global setting and Project”. </p>
    <div class="where"><div><b>Work Directory</b><p class="path">${esc(win(S.root))}</p></div><button data-act="reveal" data-p="${esc(projectsPath()+'/')}">${icon('folder')} Project Directory</button></div>
    <div class="cmdbar"><button data-act="projects">Project and backup</button>${S.proj?'<button data-act="profile">Project Settings</button>':''}</div>`;
}
async function historyList(){
  const files=await api('history',{p:projDir(S.cur)});
  showModal('Restore old progress',`<p class="hint">Keep the nearest minute after the modification 12 a snapshot. The selection will be returned to an independent copy, and the original items and materials will remain unchanged. </p><div class="dlglinks">${files.map(f=>`<button data-act="old" data-name="${esc(f)}">${icon('clock')}<span>${new Date(+f.slice(8,21)).toLocaleString('en-US')}</span>${icon('next')}</button>`).join('')||'No earlier snapshots. '}</div>`);
}
function renderTop(){
  const on=!!S.proj;
  $('#proj').innerHTML=on?`<button type="button" data-act="projects" class="selectproject"><span>${esc(S.cur)}</span>${icon('down',14)}</button>${iconBtn('newopen','plus','New Item')}`:'';
  $('#tabs').innerHTML=on?[['work','list','Production'],['motion','motion','Motion & review'],['set','set','Settings']].map(([v,i,l])=>`<button data-act="view" data-v="${v}" ${S.view===v?'aria-current="page"':''}>${icon(i)} ${l}</button>`).join(''):'';
  $('#menuBtn').innerHTML=icon('more',19);renderTools();paintSave(lastError?'error':saveState||'saved',lastError);
}
function renderTools(){
  const el=$('#tools');if(!el)return;
  if(!S.proj){el.innerHTML='';return}
  const n=runningCount(),q=Math.max(0,S.board.length-S.boardSeen);
  const sig=[n,q,S.boardOpen].join('/');
  if(el.dataset.sig!==sig||!el.children.length){
    el.dataset.sig=sig;
    el.innerHTML=`<button type="button" data-act="board" aria-expanded="${S.boardOpen}" title="Team board" aria-label="Team board">${icon('comment',18)}<span>Team board</span>${n?'<i class="spin"></i>':q&&!S.boardOpen?'<b>'+q+'</b>':''}</button>`;
  }
  $all('#stepsList .pk').forEach(b=>b.classList.toggle('running',stageRunning(b.dataset.id)));
}

// Navigator is only replaced when you have a clear choice. Rolling and drag viewing, signaling the line to reverse from the current screen position. 
function activeList(){const steps=scopedSteps();return steps.some(s=>s.id===S.sel)?steps:P.stages}
function showNav(search=''){
  showModal('All steps',`<div class="navfind"><input id="navSearch" aria-label="Search Step" placeholder="Search name, number or position, for example 7b" autocomplete="off" value="${esc(search)}"></div>
    <div id="navHits">${navHits(search)}</div>`,'navdlg','#navSearch');
}
function navHits(search=''){
  const q=search.trim().toLowerCase();
  return P.phases.map(ph=>{
    const ls=P.stages.filter(s=>s.phase===ph.id&&[s.name,ph.name,seatOf(s.seat).name,codeOf(s.id)].join(' ').toLowerCase().includes(q));
    if(!ls.length)return '';
    return `<div class="navrow"><h3>${esc(ph.name)}</h3><div>${ls.map(s=>`<button data-act="jump" data-id="${s.id}" ${s.id===S.sel?'aria-current="step"':''}><span class="st-dot" data-s="${aggStatus(s.id)}"></span><small>${codeOf(s.id)}</small>${esc(s.name)} ${stageQs(s.id)?'<i class="question">'+stageQs(s.id)+'</i>':''}</button>`).join('')}</div></div>`;
  }).join('')||'<p class="hint">No steps to match. Try ”programming” or ”reviewing””. </p>';
}
function statusProgress(){
  let d=0,total=0;
  for(const s of activeList())for(let n=1;n<=(isPer(s.id)?segN():1);n++){total++;if(stState(s.id,n).status==='done')d++}
  return {d,total};
}
function renderProg(){
  const el=$('#prog');if(!el)return;
  const {d,total}=statusProgress();
  el.querySelector('b').textContent=d;el.querySelector('small').textContent='/ '+total;
  el.querySelector('i').style.transform='scaleX('+d/total+')';el.title=(activeList().length===P.stages.length?'All steps':modes[U().start])+' · Done '+d+'/'+total;
}
function stagePill(s){
  const v=aggStatus(s.id),q=stageQs(s.id);
  return `<button class="pk" data-act="sel" data-id="${s.id}" aria-current="${s.id===S.sel?'step':'false'}" title="${esc(phaseOf(s.phase).name+' · '+STATUS[v])}"><span class="st-dot" data-s="${v}"></span><span class="cd">${codeOf(s.id)}</span><span class="nm">${esc(s.name)}</span>${isPer(s.id)?`<span class="sc">${perDone(s.id)}/${segN()}</span>`:''}${q?'<i class="question">'+q+'</i>':''}</button>`;
}
function navShell(){
  return `<nav id="picker" class="picker" aria-label="Production Steps">
    <button class="whereGo" data-act="allsteps" title="Overview and Search  /">${icon('grid')}<span>All steps</span></button>
    <div class="strip">${iconBtn('pkstep','prev','Previous step','data-d="-1"')}
      <div id="track" class="track" tabindex="0" aria-label="Select Step, Left-Right Switch"><div id="stepsList">${activeList().map(stagePill).join('')}<i id="pkInd"></i></div></div>${iconBtn('pkstep','next','Next steps','data-d="1"')}</div>
    <div id="prog"><div><b>0</b><small></small></div><span><i></i></span></div>
    </nav><main id="main"></main>`;
}
const effectMs=235;
function moveInd(instant=false){
  const i=$('#pkInd'),p=$('#stepsList .pk[aria-current=step]');if(!p||!i)return;
  if(instant)i.style.transition='none';
  i.style.transform='translate3d('+(p.offsetLeft+10)+'px,0,0) scaleX('+Math.max(0,p.offsetWidth-20)+')';
  if(instant){void i.offsetWidth;i.style.transition=''}
}
function centerOn(id,instant=false){
  const tr=$('#track'),p=$('#stepsList [data-id="'+id+'"]');if(!p||!tr)return;
  tr.scrollTo({left:Math.max(0,p.offsetLeft+(p.offsetWidth-tr.clientWidth)/2),behavior:instant||reduced()?'instant':'smooth'});
  const ls=activeList(),ix=ls.findIndex(s=>s.id===id);
  $('[data-act=pkstep][data-d="-1"]').disabled=ix===0;
  $('[data-act=pkstep][data-d="1"]').disabled=ix>=ls.length-1;
}
function moveThumb(instant=false){slide('.seg','[aria-pressed=true]',instant)}
function bindTrack(){
  const tr=$('#track');if(!tr)return;
  let drag=null;
  tr.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
    const x=tr.scrollLeft,max=tr.scrollWidth-tr.clientWidth;
    if((e.deltaY>0&&x>=max-1)||(e.deltaY<0&&x<1))return;
    e.preventDefault();tr.scrollLeft=clamp(x+e.deltaY*(e.deltaMode===1?16:1),0,max);
  },{passive:false});
  tr.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.pointerType==='touch')return;
    tr.scrollTo({left:tr.scrollLeft,behavior:'instant'});
    drag={id:e.pointerId,x:e.clientX,s:tr.scrollLeft,moved:false};S.noClick=0;
  });
  tr.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x;
    if(!drag.moved&&Math.abs(dx)>5){drag.moved=true;tr.setPointerCapture(e.pointerId);tr.classList.add('drag')}
    if(drag.moved)tr.scrollLeft=drag.s-dx;
  });
  const end=()=>{if(drag?.moved)S.noClick=Date.now();drag=null;tr.classList.remove('drag')};
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])tr.addEventListener(ev,end);
  tr.addEventListener('pointerleave',()=>{if(!drag?.moved)drag=null});
  tr.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
    e.preventDefault();stepBy(({ArrowLeft:-1,ArrowRight:1,Home:-100,End:100})[e.key]);$('#stepsList [aria-current=step]')?.focus({preventScroll:true})
  }});
}
function stagger(el,dir=true){
  if(!el||!dir||reduced())return;
  const old=el.getAnimations().find(a=>a.id==='nav');
  let opacity=0.78,x=dir==='back'?-10:dir==='fwd'?10:0,y=x?0:5;
  if(old){
    const cs=getComputedStyle(el);const t=new DOMMatrixReadOnly(cs.transform);
    x=t.m41;y=t.m42;opacity=Number(cs.opacity);old.cancel();
  }
  el.animate([{transform:'translate3d('+x+'px,'+y+'px,0)',opacity},{transform:'translate3d(0,0,0)',opacity:1}],{duration:effectMs,easing:'cubic-bezier(.2,.8,.22,1)',id:'nav'});
}
function renderMain(dir){
  const m=$('#main');if(!m||!S.sel)return;
  m.innerHTML=viewStage(S.sel);m.className='stage';
  updateCmp(S.sel);moveThumb(true);slide('#segbar .sgs','[aria-selected=true]',true);
  if(dir)stagger(m,dir);prefillAnchor(S.sel);
}
function render(opts={}){
  renderTop();const w=$('#wrap');
  if(!S.proj){w.className='homewrap';w.innerHTML=homeHTML();setupPoster();return}
  if(S.view==='set')return renderSet();
  if(S.view==='motion')return renderMotion();
  w.className='wrap';S.sel ||= curStage().id;
  if(!$('#track')||$('#stepsList').querySelectorAll('.pk').length!==activeList().length||opts.enter){
    w.innerHTML=navShell();bindTrack();centerOn(S.sel,true);
  }else $('#stepsList').innerHTML=activeList().map(stagePill).join('')+'<i id="pkInd"></i>';
  moveInd(true);renderProg();renderMain(opts.enter);renderTools();
  S.fresh=null;S.freshAr=null;
}
function goView(view){
  if(!S.proj||S.view===view)return;
  if(S.view==='set'&&S.setDirty&&!confirmLeave())return;
  if(S.view==='motion')leaveMotion(false);
  S.view=view;save();render({enter:true});window.scrollTo(0,0);
}
function selectStage(id,opts={}){
  if(!stageOf(id)||!S.proj)return;
  if(S.view==='set'&&S.setDirty&&!confirmLeave())return;
  const old=S.sel,oldLen=activeList().length;
  if(opts.seg&&segMode())S.seg=clamp(+opts.seg,1,segN());
  if(S.view==='motion')leaveMotion(false);
  S.sel=id;S.openReply=null;
  const dir=P.stages.indexOf(stageOf(id))>P.stages.indexOf(stageOf(old))?'fwd':'back';
  if(S.view!=='work'||!$('#track')||oldLen!==activeList().length){S.view='work';render({enter:true})}
  else{
    $all('#stepsList .pk').forEach(x=>x.setAttribute('aria-current',x.dataset.id===id?'step':'false'));
    moveInd();centerOn(id);if(old!==id||opts.seg||opts.force)renderMain(dir);
  }
  if(old!==id||opts.seg||opts.force)save();window.scrollTo({top:0,behavior:'instant'});
  if(opts.target)requestAnimationFrame(()=>{const t=$(opts.target);t?.scrollIntoView({block:'center',behavior:reduced()?'instant':'smooth'});if(t?.matches('textarea,input'))t.focus({preventScroll:true})});
}
function stepBy(d){
  const ls=activeList(),i=ls.findIndex(s=>s.id===S.sel);
  selectStage(ls[clamp(i+d,0,ls.length-1)].id);
}
function updateStatusUI(id){
  const x=stState(id),av=aggStatus(id),sb=$('#stepsList .pk[data-id="'+id+'"]');
  if(sb){
    sb.querySelector('.st-dot').dataset.s=av;sb.title=phaseOf(stageOf(id).phase).name+' · '+STATUS[av];
    if(isPer(id))sb.querySelector('.sc').textContent=perDone(id)+'/'+segN();
  }
  if(S.sel===id&&S.view==='work'){
    $all('.seg button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===x.status)));
    moveThumb();if(isPer(id))refreshSegbar(id);refreshAction();
  }
  renderProg();moveInd();
}
function stageGoal(id){
  if(id==='s4')return 'First '+sampleLength()+' Second Sample. '+(segMode()?'Use the first 1 Queue and material. ':'')+'Checks for entry of an information, movement of the subject, subtitles and a change of scene. A sample has been identified for direct reuse. ';
  if(id==='s5'&&U().profile==='general')return 'Anecdotal sequence of footage is shown orally, indicating the source, entry and entry points, and the person or operation location. ';
  if(isFix()&&id==='s8b')return 'Opens the existing video and indicates the time period to be changed and the expected effect. You can look at the revision in the same place. ';
  if(isFix()&&id==='s8a')return 'Only changes unresolved time periods. Follow the original project and track, produce a new version, check each point. ';
  return stageOf(id).goal;
}
function checksOf(id){
  if(id==='s5'&&U().profile==='general')return ['Every image tip will find the corresponding material','Material with clear source, entry and range','Write down who collects and which lack authority or documentation'];
  if(isFix()&&id==='s8b')return ['Select the original and start time and expressly reserve the entry','The problem corresponds to the expectation that the article by article','The question and the adjacent points in the revision were checked'];
  return stageOf(id).checks;
}
function splitScreen(id){
  return `<div class="stageColumn">${viewSplit(id)}</div><aside class="sidecol"><div id="actionBox">${nextHTML(id)}</div><section class="sec"><h2>Current Settings</h2>${specBlock()}</section></aside>`;
}
function nextTask(id){
  const ls=activeList();let i=ls.findIndex(s=>s.id===id);
  const p=ls.slice(i+1).find(s=>stState(s.id).status!=='done');
  if(p&&p.id!=='s9')return {id:p.id,n:S.seg};
  if(segMode())for(let n=1;n<=segN();n++)if(n!==S.seg){
    const next=ls.find(s=>isPer(s.id)&&stState(s.id,n).status!=='done');if(next)return {id:next.id,n};
  }
  if(p)return {id:p.id,n:S.seg};
  const t=ls.find(s=>s.id!==id&&aggStatus(s.id)!=='done');
  return t?{id:t.id,n:S.seg}:null;
}
function specBlock(){
  return `<button class="speclink" data-act="profile"><span><b>${profiles[U().profile]}</b><small>${specs()}</small></span>${icon('set')}</button>`;
}
function nextHTML(id){
  const x=stState(id),next=nextTask(id),io=stageIO(id),needed=io.inputs.filter(k=>!S.outs[k]),rs=rounds(id);
  const q=stageQs(id,isPer(id)?S.seg:undefined);
  const checks=checksOf(id),count=checks.filter((_,i)=>!x.checks[i]).length;
  const title=next?stageOf(next.id).name+(next.n!==S.seg?' · Segment'+next.n:''):'Last step';
  let line=q?'Yes '+q+' The answer is yours':x.status==='done'?'This phase has been completed':needed.length?'Not yet '+needed.length+' Entry':id==='s3s'?'Select Current Production':count?count+' checks left':'Checked list';
  let action=q?'<button data-act="toquestion" class="pri">Answer '+icon('go')+'</button>':
    x.status!=='done'&&needed.length?`<button data-act="file" data-path="${esc(needed[0])}" class="pri">Supplementary${esc(fileBase(needed[0]))} ${icon('plus',15)}</button>`:
    id==='s3s'&&!PROD()?'<button data-act="chooseMode" class="pri">Select Production</button>':
    x.status==='done'&&next?'<button data-act="advance" class="pri">Go to the next step '+icon('go')+'</button>':
    x.status!=='done'?'<button data-act="finish" class="pri">'+(next?'Finish and continue':'Finish this')+' '+icon('go')+'</button>':'<button data-act="backup" class="pri">Export Progress</button>';
  return `<div class="actionCard"><div class="between"><span>${icon('flag')} Progress</span><small>${STATUS[x.status]}</small></div>
    <strong>${line}</strong>${needed.length&&x.status!=='done'?`<p>${esc(needed.map(k=>fileBase(k)).join(', '))}</p>`:''}
    ${action}
    ${needed.length&&x.status!=='done'&&!q&&id!=='s3s'?'<button class="textbtn" data-act="finish">We’re ready to go to the receiving and inspection</button>':''}
    ${next?`<button class="textbtn" data-act="advance" title="Jump only, not change the current state">Next · ${esc(title)} ${icon('next',14)}</button>`:''}
    ${rs.length?`<button data-act="last" class="textbtn">View handouts #${pad(rs.at(-1).no)} ${icon('down',14)}</button>`:''}
  </div>`;
}
function refreshAction(){const e=$('#actionBox');if(e&&S.sel)e.innerHTML=nextHTML(S.sel)}
function advance(){
  const next=nextTask(S.sel);if(next)selectStage(next.id,{seg:next.n});else toast('Common steps for the current period completed. ');
}
function setStageStatus(v,go=false,forced=false){
  const id=S.sel;
  if(id==='s3s'&&!PROD())return toast('Please select the way to make it. ');
  if(v==='done'&&!forced){
    const remaining=checksOf(id).filter((_,i)=>!stState(id).checks[i]).length;
    const missing=stageIO(id).outputs.filter(f=>!S.outs[f]);
    const q=stageQs(id,isPer(id)?S.seg:undefined), todo=['s8a','s8b'].includes(id)?pendingIssues().length:0;
    const reasons=[q&&q+' Answers pending',remaining&&remaining+' Item not yet ticked',todo&&todo+' The question of the individual screening remains unresolved',missing.length&&'No delivery file found '+missing.map(fileBase).join(', ')].filter(Boolean);
    if(reasons.length)return showModal('There’s a project to be checked',`<ul class="reasons">${reasons.map(s=>'<li>'+esc(s)+'</li>').join('')}</ul><p class="hint">If you have received or received it online, you can confirm it manually. Documents and lists are not automatically completed. </p><div class="endbar"><button class="pri" data-act="dismiss">Back Check</button><button data-act="forcefinish" data-go="${+go}">Checked down line. Marking complete</button></div>`);
  }
  setStatus(id,v);if(go&&stState(id).status==='done')advance();
}
function stageBridge(id){
  const t=timeline(id==='s4'?1:S.seg),per=!isPer(id)?'':segName(S.seg);
  const count=t.cues.length,issues=t.notes.filter(n=>!n.done).length;
  if(id==='s4'&&U().template)return `<div class="jumpbar">${icon('film',22)}<div><b>Selected sample of the current</b><small>${esc(fileBase(U().template.rel))} · ${U().template.actions} A full action</small></div><button data-act="sampleView">Play a sample</button><button data-act="toMotion">Adjusting effects</button></div>`;
  if(id==='s3b')return `<div class="jumpbar">${icon('audio',22)}<div><b>There are ready subtitles or alignment results?</b><small>Import SRT, VTT Or an oral broadcast time axis JSON, Directly locate every sentence. </small></div><button data-act="toMotion" data-import="1">Importing Time Axis</button></div>`;
  if(!['s4','s5','s6b','s7','s8a','s8b'].includes(id))return '';
  return `<div class="jumpbar">${icon('motion',23)}<div><b>${esc(per)} ${profiles[U().profile]} · ${specs()}</b><small>${count?count+' An action node':'No active nodes yet'} · ${issues?issues+' To be changed':'You can directly select local videos'}${id==='s4'&&!S.outs[stageIO(id).inputs.at(-1)]?' · First, we can collect samples':''}</small></div><button data-act="toMotion">${id==='s8b'?'Open the screens':'Adjusting effects'} ${icon('next',14)}</button></div>
   ${id==='s4'?'<div class="samplenote">Just need to get the samples ready. <button class="link" data-act="jump" data-id="s5">List of first-line material</button> · <button class="link" data-act="jump" data-id="s6a">To collect</button></div>':''}`;
}


function fileChips(list,kind){
  return list.length?`<div class="chips" data-kind="${kind}">${list.map(r=>`<button type="button" class="fc" data-act="file" data-path="${esc(r)}" ${S.outs[r]?'data-ok':''} title="${esc(r)} · ${S.outs[r]?'Open or View':'Put in the file'}">${icon(S.outs[r]?'check':r.endsWith('/')?'folder':'plus',14)}<span>${esc(r)}</span></button>`).join('')}</div>`:'<span class="mu">None</span>';
}
function refreshFiles(){
  $all('.fc[data-path]').forEach(b=>{const r=b.dataset.path;b.toggleAttribute('data-ok',!!S.outs[r]);b.innerHTML=icon(S.outs[r]?'check':r.endsWith('/')?'folder':'plus',14)+'<span>'+esc(r)+'</span>'});
  refreshAction();
}
async function fileDialog(r){
  if(!safeRel(r))return toast('Path invalid. ');
  const p=fullPath(r),folder=r.endsWith('/'),exists=await FS.exists(p);
  let content='',rev=null;
  if(exists&&!folder){const snap=await api('snapshot',{p});content=snap.content;rev=snap.rev}
  const where=folder?p.slice(0,-1):p.slice(0,p.lastIndexOf('/'));
  S.fileTarget={r,p,folder,rev,project:S.cur};
  showModal(fileBase(r),`<div class="where"><div><p class="path">${esc(win(p))}</p><small>${folder?'Import will copy to item, the original file remains unchanged. ':exists?'Already in the project, directly edited. ':'New text, or import existing files. '}</small></div>${iconBtn('reveal','folder','Open Directory','data-p="'+esc(where)+'"')}</div>
    ${!folder?`<textarea autofocus rows="10" spellcheck="false" aria-label="Stories" id="docEdit" placeholder="Paste contents or write directly here…">${esc(content)}</textarea>`:''}
    <div class="endbar">${!folder?'<button class="pri" data-act="saveDoc">'+(exists?'Save changes':'Write Item')+'</button>':''}${!exists||folder?'<button data-act="attach">'+icon('import')+' Select Host File</button>':''}${exists&&!folder?'<button data-act="copydoc">'+icon('copy')+' Copy Contents</button>':''}<button data-act="cpath">Copy Path</button>${!folder&&exists&&/Time axis\.json$|\.srt$/i.test(r)?'<button data-act="useTimeline">For screening</button>':''}</div>
    <small class="hint" id="fileProgress"></small>`,'filedlg');
}
async function saveDoc(){
  const {p,r,rev,project}=S.fileTarget;
  if(S.cur!==project)return;
  const t=$('#docEdit').value;
  if(!t.trim())return toast('Please fill in the contents. ');
  if(/\.json$/i.test(r))try{JSON.parse(t)}catch{return toast('JSON Not complete. Inputs retained. ')}
  if(rev!==null){
    const snap=await api('snapshot',{p});
    if(snap.rev!==rev)return toast('This file has a new version. Copy your changes and reopen it. ');
    if(snap.content!==t)await FS.write(fullPath('Handoff/Original/'+Date.now()+'-'+fileBase(r)),snap.content,null);
  }
  await FS.write(p,t,rev);S.textDirty=false;closeModal();await scanOutputs();refreshFiles();toast('Written '+r);
}
async function attachFiles(files,destination=S.fileTarget){
  if(!files?.length||!destination||S.locking)return;
  const {r,p,folder,project}=destination;
  if(project!==S.cur)return;
  S.locking=true;const progress=$('#fileProgress');let done=0,errors=[];
  try{
    for(const f of files){
      if(!validName(f.name)) {errors.push('Filename Not Available');continue}
      if(progress)progress.textContent='Copying '+f.name+' · '+(done+1)+'/'+files.length;
      if(!folder){
        const ext=r.split('.').at(-1).toLowerCase();
        if(!f.name.toLowerCase().endsWith('.'+ext)&&!(ext==='md'&&/\.(txt|markdown)$/i.test(f.name))){errors.push('Please choose .'+ext+' File');continue}
        if(f.size>24*1024*1024){errors.push('Text file is too big');continue}
        const text=(await f.text()).replace(/^\uFEFF/,'');
        if(!text.trim()){errors.push('Selected Documents are Empty');continue}
        if(ext==='json')try{JSON.parse(text)}catch{errors.push('Could not read JSON');continue}
        const ed=$('#docEdit');if(ed){ed.value=text;S.textDirty=true;progress.textContent='Loaded '+f.name+', Click to write after confirming content. '}
        return;
      }
      try{await api('attach',{p:p+f.name},{file:f});done++}catch(e){errors.push(f.name+' · '+e.message)}
    }
    await scanOutputs();refreshFiles();
    if(errors.length&&progress)progress.textContent='Imported '+done+'  items. '+errors.join(' / ');
    else{closeModal();toast('Copyed '+done+' File to '+r)}
  }finally{S.locking=false}
}
async function prefillAnchor(id){
  const f=formOf(id),ref=stageOf(id).anchorFrom;
  if(!ref||f.count||!S.outs[ref.file])return;
  try{
    const p=S.proj,m=(await FS.read(fullPath(ref.file))).match(new RegExp(ref.re));
    if(m&&S.sel===id&&p===S.proj&&S.view==='work'&&!f.count){
      const el=$('[data-k=count]');if(el&&document.activeElement!==el){el.value=f.count=ref.tpl.replace(/\{n\}/g,m[1]);f.anchorAuto=true;if($('#anchorhint'))$('#anchorhint').hidden=false;save()}
    }
  }catch{}
}
async function copy(t,btn){
  if(!t)return toast('No reprogramable content. ');
  try{
    await navigator.clipboard.writeText(t);
    if(!btn){toast('Copyed');return true}
    if(btn._label==null)btn._label=btn.innerHTML;
    btn.classList.add('done');btn.innerHTML=icon('check',15)+' Copyed';clearTimeout(btn._t);
    btn._t=setTimeout(()=>{btn.classList.remove('done');btn.innerHTML=btn._label;btn._label=null},1300);
    return true;
  }catch{
    showModal('Manual Copy',`<p>Clipboard is not available, content is selected. Press Ctrl+C Copy. </p><textarea id="manualCopy" rows="12" readonly>${esc(t)}</textarea>`);
    $('#manualCopy').select();return false;
  }
}
const profileRules=()=>{
  const u=U();
  const base='Current period'+profiles[u.profile]+', '+specs()+'. Keeps the script, sound, subtitle, duration and image direction that has been identified. The project is used first when the parameters are already measured. ';
  const extra=u.profile==='bio'?`“The same black gold-coated tore template is used to check the project’s special visual specifications x48–1872, y40–1066, Gold wire, warm paper edges, duct tape. Subtitling top, bottom 160 px Saves subtitles. Protects right upper watermarks and operating areas. No circle, no arrows, count and explanation of the labels, moves consistently, usually at least every material 4 sec, no hard cuts. Messages are signed on the side only, on the same screen, and are entered from the side of the key operation and exited from the side 440–600 px, y110–880, No recaptions. Enter 24–30 Frame, read 2–4 seconds, exit 16–20 Frame, at least two separates 6 Seconds, no more than three scenes per scene 2 sec, back to the top left corner. None BGM, Original material static, only soft sound for paper moves, −22 Present −19 dBFS, At least it’s less than a voice 8 dB, The original sound is the same time line as the Manpo version, and if two tracks are provided, the time difference is not more than the time difference 0.1 seconds. No oral transmissions without confirmation, no match for the game material. `:
    u.profile==='esports'?'The game scene takes priority over the same game, with scores, dates, numbers and the player’s identity at the bottom of the table HUD, Sniping position and face. Priority is given to the negative to drive the rhythm, and real material covers the main drawings. ':
    'Use real material and verified information to explain the changes. Interviews maintain emoticons, screens closely follow the operation, data stabilize the labels before updating values, and lenses are switched to semantics. No race elements are required for generic videos. ';
  return [base,extra,u.locked?'Project fixation requirements\n'+u.locked:''].filter(Boolean).join('\n');
};
const visualStages=new Set(['s4','s5','s6a','s6b','s7','s8a','s8b']);
async function compose(r,a){
  const id=r.stage,st=stageOf(id),seat=seatOf(r.seat),ag=agentById(a.model),A=x=>win(fullPath(x));
  const L=[`# ${pad(r.no)} · ${st.name}${r.seg?' · Segment'+r.seg:''} / ${ag.name}`,`Projects“${S.cur}”  ${r.time}\nContents  ${win(projDir(S.cur))}`];
  L.push('Current Type'+profiles[U().profile]+'. '+(U().profile==='general'?'Processing generic video fields and actual topics, skipping specialized fields and examples of competition. ':'Part of the match check match number, game time and client. '));
  if(r.seg)L.push(`Only the processing of paragraphs ${r.seg}${segRange(r.seg)?' ('+segRange(r.seg)+')':''}, Output in this paragraph directory. `);
  if(r.mode==='split')L.push('## Split\n'+r.agents.map(x=>'- '+agentById(x.model).name+'  '+x.part).join('\n')+'\nYou’re responsible for this '+a.part+'. All tasks and acceptances are within your limits, avoiding duplication of work with others. ');
  if(r.mode==='same')L.push('This round is independent cross-checking. Only your own delivery documents are processed, and no other results are changed. ');
  L.push('## Targets for the current round\n'+r.goal);
  if(r.note)L.push('## This cycle supplements\n'+r.note);
  if(r.count)L.push('Check Range  '+r.count);
  if(r.mode==='merge')L.push('## Merge\n'+demote(await gfile('Collaboration.md'))+'\n'+r.sources.map(x=>'### '+x.name+'\n'+x.text).join('\n\n'));
  if(r.inputs.length)L.push('## Input\n'+r.inputs.map(x=>'- '+A(x)).join('\n'));
  if(a.outputs.length)L.push('## Deliver to\n'+a.outputs.map(x=>'- '+A(x)).join('\n'));
  if(visualStages.has(id)){
    L.push('## Current production specifications\n'+profileRules());
    if(id==='s4')L.push((bio()?'15 The sculpt sample should contain two staggered sliding, a page flip, subtitles and real big images. ':'Samples only represent the fragments. ')+'Only the material involved in the sample is required to check the file. The new template is not applied to other paragraphs until the sample is confirmed. ');
    if(U().template)L.push(await templateBrief());
    if(r.motion)L.push(r.motion);
  }
  if(st.seat!=='human')L.push('## This cycle of duties\n'+demote(await gfile('Roles/'+seat.name+'.md')));
  L.push('## Checklist\n'+checksOf(id).map((c,i)=>i+1+'. '+c).join('\n'));
  for(const file of st.standards.filter(f=>f!=='Quality checks.md'))L.push(demote(await gfile(file)));
  if(a.strict)L.push(demote(await gfile('Quality checks.md')));
  if(st.seat!=='human')L.push(demote(await gfile('Project rules.md')));
  L.push('Read the in-project collaboration board first.md, Key progress is added only at the end“- Time ['+ag.name+'] Progress. If you cannot read the input document, list the minimum materials that need to be filled and continue to complete the independent part. ');
  return L.join('\n\n');
}
function readCmd(r,a){return 'Read this machine handover sheet and execute it as currently defined. Keep confirmed contents and finish the actual delivery and pending validation. \n'+win(fullPath(a.file))}
async function writeRound(r){
  if(S.locking)return false;
  S.locking=true;
  const f=S.forms[kOf(r.stage,r.seg||S.seg)];
  try{
    const id=r.stage;
    if(visualStages.has(id)&&!r.readyBrief)r.motion=motionBrief(id==='s4'?1:r.seg||S.seg,id);
    for(const a of r.agents){
      a.prompt=r.readyBrief?`# ${r.goal} · ${S.cur}\n\n${r.readyBrief}\n\nDelivery Directory ${a.outputs.map(x=>win(fullPath(x))).join(", ")}\nIndependently preserves the originals and works. Progress is recorded on the project ’ s collaboration board.md, Add Only. `:await compose(r,a);
      const stem='Handoff/'+pad(r.no)+'_'+stageOf(id).name+(r.seg?'_Segment'+r.seg:'')+(r.mode==='merge'?'_Merge':'')+'_'+agentById(a.model).name;
      a.file=stem+'.md';if(await FS.exists(fullPath(a.file)))a.file=stem+'_'+Date.now()+'.md';
      await FS.write(fullPath(a.file),a.prompt,null);
    }
    S.proj.thread.push(r);S.fresh=r.no;
    const ss=stState(id,r.seg||S.seg);if(ss.status!=='done'||r.revision)ss.status='doing';
    if(f&&!r.revision&&r.mode!=='merge'){f.parts={};f.count='';f.note=''}
    save();await flush();
    if(S.view==='work'){
      render();
      if(S.sel===id)requestAnimationFrame(()=>$('#r'+r.no)?.scrollIntoView({behavior:reduced()?'instant':'smooth',block:'center'}));
    }
    return true;
  }catch(e){toast('The handout was not completed and the draft was retained. '+e.message);return false}
  finally{S.locking=false}
}
async function makeRound(id){
  if(S.locking)return;
  if(isPer(id)&&!canStart(S.seg))return blockSeg(S.seg);
  const f=formOf(id),st=stageOf(id);
  if(!f.agents.length||!f.goal.trim())return toast('Please select the recipient and fill out the task. ');
  const multi=f.agents.length>1,split=multi&&f.multiMode!=='same',outs=lines(f.outputs),ins=lines(f.inputs);
  if(split&&f.agents.some(m=>!f.parts[m]?.trim()))return toast('Please assign specific tasks to each recipient or change to independent cross-check. ');
  if(![...ins,...outs].every(safeRel))return toast('Please fill in the relative path within the project, use / Split, don’t write .. or Disk. ');
  const r={id:++S.proj.mid,no:++S.proj.seq,stage:id,type:'handoff',seg:isPer(id)?S.seg:undefined,seat:st.seat,time:nowStr(),
    goal:f.goal.trim(),inputs:ins,outputs:outs,count:f.count.trim(),note:f.note.trim(),mode:!multi?'single':split?'split':'same',
    agents:f.agents.map(m=>({model:m,part:split?f.parts[m].trim():'',strict:!!agentById(m).strict||st.standards.includes('Quality checks.md'),outputs:multi?outs.map(o=>suffix(o,agentById(m).name)):outs}))};
  if(await writeRound(r))toast('Hand over the bill #'+pad(r.no)+' Saved, not yet sent AI. ');
}
async function saveReply(key){
  if(S.locking)return;
  const [no,model]=key.split(':'),n=+no,h=roundOf(n),ag=agentOf(n,model);
  const text=(S.drafts[key]||'').trim();if(!text)return toast('Please fill out the response. ');
  const target=S.replyTo[key],k=repliesOf(n,model).length+1;
  if(target&&(!ag.outputs.includes(target)||!safeRel(target)))return toast('Delivery location is not part of the task. ');
  S.locking=true;
  try{
    const r={id:++S.proj.mid,type:'reply',of:n,model,stage:h.stage,seg:h.seg,time:nowStr(),text,questions:parseQ(text).map(t=>({text:t,answer:''})),savedTo:'',file:'Handoff/'+pad(n)+'_Response_'+agentById(model).name+'_'+k+'.md'};
    if(await FS.exists(fullPath(r.file)))r.file=r.file.replace('.md','_'+Date.now()+'.md');
    if(target){
      const f=forFile(text,target);
      if(/\.json$/i.test(target))try{JSON.parse(f)}catch{return toast('The answer is not complete JSON. The original no file” record is selected first. ')}
      if(await FS.exists(fullPath(target)))return toast('A file with the same name is already available. Please select ” No file saved ” , and then check the changes in the project file. ');
      await FS.write(fullPath(target),f,null);r.savedTo=target;
    }
    await FS.write(fullPath(r.file),text,null);
    const older=lastReply(n,model);if(openQ(older))older.superseded=true;
    S.proj.thread.push(r);
    const all=h.agents.every(a=>lastReply(n,a.model)),qs=h.agents.some(a=>openQ(lastReply(n,a.model)));
    const x=stState(h.stage,h.seg||S.seg);if(x.status!=='done')x.status=all&&!qs?'review':'doing';
    delete S.drafts[key];delete S.replyTo[key];S.openReply=null;S.freshAr=key;save();await scanOutputs();
    if(S.view==='work')render();toast(qs?'We’ve got a record. We still have questions to answer. ':all?'Reply received and reviewed. ':'Reply recorded. ');return true;
  }catch(e){toast('Reply not saved. '+e.message);return false}finally{S.locking=false}
}

