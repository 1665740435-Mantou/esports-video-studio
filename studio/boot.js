async function action(e){
  const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'TEXTAREA' || (b.tagName === 'INPUT' && b.type !== 'checkbox')) return;
  const a = b.dataset.act;
  if(a==='view')return goView(b.dataset.v);
  if(a==='newopen')return newProjectDialog();
  if (a === 'sel') { if (Date.now() - (S.noClick || 0) < 250) return; return selectStage(b.dataset.id); }
  if (a === 'pkstep') return stepBy(+b.dataset.d);
  if(a==='run'||a==='runall'||a==='answerrun')return askRun(a,b);
  if(a==='runConfirm')return confirmJobs();
  if(a==='stop')return stopJob(b.dataset.k);
  if(a==='accept')return acceptJob(b.dataset.k);
  if (a === 'board') return toggleBoard();
  if (a === 'boardclose') return toggleBoard(false);
  if (a === 'detect') return detect(b.dataset.m);

  if (a === 'seg') { const n = +b.dataset.n; if (n === S.seg) return; const dir = n > S.seg ? 'fwd' : 'back'; S.seg = n; S.openReply = null;
    document.querySelectorAll('#segbar .sg').forEach(x => x.setAttribute('aria-selected', String(+x.dataset.n === n)));
    const M = $('#main'), keep = $('#segbar'); M.innerHTML = viewStage(S.sel); $('#segbar').replaceWith(keep);
    updateCmp(S.sel); save(); stagger(M, dir); keep.style.animation = 'none'; moveThumb(true); requestAnimationFrame(() => slide('#segbar .sgs', '[aria-selected=true]')); prefillAnchor(S.sel); return; }
  if (a === 'gosplit') return selectStage('s3s');
  if (a === 'smode') { const d = splitDraft(), v = b.dataset.v; if (v === 'once' && splitLocked()) return toast('The paragraph has already been created and cannot be changed to one-off'); d.mode = v; save();return updateSplitUI(); }
  if (a === 'scount') { const d = splitDraft(), min = splitLocked() ? PROD().count : 2; d.count = Math.max(min, Math.min(12, d.count + +b.dataset.d)); splitDraft(); save();return updateSplitUI(); }
  if (a === 'sconfirm') return confirmSplit();
  if (a === 'status') return setStageStatus(b.dataset.v);
  if (a === 'pick') { const f = formOf(S.sel), m = b.dataset.m; f.agents = f.agents.includes(m) ? f.agents.filter(x => x !== m) : [...f.agents, m].sort((x, y) => S.agents.findIndex(q => q.id === x) - S.agents.findIndex(q => q.id === y)); save();return updateCmp(S.sel); }
  if (a === 'check') { const id = b.dataset.id, st = stageOf(id), x = stState(id); x.checks[+b.dataset.i] = b.checked; save();
    refreshAction(); const n = $('#chkn'); if (n) { n.textContent = `${checksOf(id).filter((_, i) => x.checks[i]).length}/${checksOf(id).length}`; n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); } return; }
  if (a === 'cp') return copy(agentOf(b.dataset.no, b.dataset.m).prompt, b);
  if (a === 'cpcmd') return copy(readCmd(roundOf(b.dataset.no), agentOf(b.dataset.no, b.dataset.m)), b);
  if (a === 'openreply') { S.openReply = b.dataset.k; render(); return document.querySelector(`[data-act=draft][data-k="${b.dataset.k}"]`)?.focus(); }
  if (a === 'closereply') { S.openReply = null; return render(); }
  if (a === 'savereply') return saveReply(b.dataset.k);
  if (a === 'answer') return answerQs(+b.dataset.id);
  if (a === 'merge') return makeMerge(+b.dataset.no, S.mergeBy[b.dataset.no] || 'claude');
  if (a === 'editcard') { S.setFile = 'Roles/' + b.dataset.n + '.md'; S.setDirty = false; S.view = 'set'; return render(); }
  if (a === 'strict') { S.agents.find(x => x.id === b.dataset.m).strict = b.checked; saveAgents(); return toast('Saved, later generated handover sheet effective'); }
  if (a === 'setfile') { if (S.setDirty && !confirmLeave()) return; S.setFile = b.dataset.f; S.setDirty = false; S.revertArm = false; return render(); }
  if(a==='setsave')return saveRule();
  if(a==='ruleCopy'){download(fileBase(S.setFile),S.setText);return closeModal(true)}
  if(a==='setrevert'){
    if(!S.revertArm){S.revertArm=true;b.textContent='Confirm default? Do it again';return}
    return saveRule(true);
  }
  return extraAction(a,b);
}
async function inputEvent(e){const t=e.target,a=t.dataset.act;
  if (a === 'ans') { const r = S.proj.thread.find(m => m.id === +t.dataset.id); r.questions[+t.dataset.i].answer = t.value; save(); return; }
  if (a === 'snote') { stState(t.dataset.id).note = t.value; save(); return; }
  if (a === 'setedit') { if(S.revertArm)$('[data-act=setrevert]').textContent='Restore Default';S.setText = t.value; S.setDirty = true; S.revertArm = false; const s = $('#setstate'); if (s) s.textContent = 'Unsaved Changes'; return; }
  return extraInput(t,a);
}

function handleError(e){console.error(e);toast(e.message||String(e))}
const guard=fn=>e=>{try{Promise.resolve(fn(e)).catch(handleError)}catch(err){handleError(err)}};
async function extraAction(a,b){
  const d=b.dataset;
  switch(a){
    case 'dismiss':return closeModal();
    case 'help':return startHelp();
    case 'starterPick':return b.form.querySelector('.starterFile').click();
    case 'starterClear':starters.delete(b.form);showStarter(b.form);return;
    case 'projects':return projectDialog();
    case 'profile':return profileDialog();
    case 'sampleView':return watchSample(true);
    case 'open':return openProject(d.name);
    case 'backup':return backup();
    case 'import':return $('#projectFile').click();
    case 'history':return historyList();
    case 'old':return restore(await FS.read(fullPath('.history/'+d.name)));
    case 'reload':return showModal('Reload Disk Contents','<p>The currently unsaved changes will be abandoned. Export them first if you want to. </p><div class="endbar"><button class="pri" data-act="backup">Export Progress</button><button data-act="doReload">Load Disk Contents</button></div>');
    case 'doReload':if(isWorking())return toast('Please wait until the current operation is finished');await writeChain;return openProject(S.cur,{force:true});
    case 'reveal':return api('open',{p:d.p.replace(/\/$/,'')});
    case 'allsteps':return showNav();
    case 'jump':closeModal();return selectStage(d.id);
    case 'advance':return advance();
    case 'chooseMode':return $('.mc')?.focus();
    case 'finish':return setStageStatus('done',true);
    case 'forcefinish':closeModal();return setStageStatus('done',d.go==='1',true);
    case 'last':return $('.rd')?.scrollIntoView({block:'start',behavior:reduced()?'instant':'smooth'});
    case 'toquestion':{
      const r=S.proj.thread.find(x=>x.stage===S.sel&&openQ(x)&&(!isPer(S.sel)||x.seg===S.seg)&&x.type==='reply');
      if(r){
        const q=$('[data-act=ans][data-id="'+r.id+'"]');q?.closest('details')?.setAttribute('open','');q?.focus();
        if(!q)toast('The round has been updated to see the latest response. ');
      }return;
    }
    case 'multi':formOf(S.sel).multiMode=d.v;save();return updateCmp(S.sel);
    case 'rescan':await scanOutputs();refreshFiles();return toast('Updated with disk content');
    case 'file':return fileDialog(d.path);
    case 'saveDoc':return saveDoc();
    case 'copydoc':return copy($('#docEdit').value,b);
    case 'cpath':return copy(win(S.fileTarget.p),b);
    case 'attach':{
      const f=$('#attachFile');f.multiple=S.fileTarget.folder;f.accept=f.multiple?'video/*,audio/*,image/*,.txt,.srt,.csv,.json,.md':'.'+S.fileTarget.r.split('.').at(-1)+',.txt';return f.click();
    }
    case 'useTimeline':{
      const text=$('#docEdit').value;const r=S.fileTarget.r;
      if(!closeModal())return;
      goView('motion');return loadCues(text,r);
    }
    case 'posterPlay':return posterPlay(!poster.play);
    case 'demoTime':posterPlay(false);poster.pos=+d.index*4+(reduced()?1.5:0);paintPoster();if(!reduced())posterPlay(true);return;
    case 'demoOpen':{
      const name=freeName('Example · Mountain pass');
      const p=normProj({name,created:nowStr(),studio:{start:'fix',profile:'general',aspect:'wide',fps:60,view:'motion',sel:'s8b',motion:{}}});
      const cues=demoCues();p.production={mode:'once'};p.studio.motion.main={duration:12,start:.2,end:3.4,position:1.35,cues,notes:[],lines:[],selected:cues[0].id,isDemo:true,demoCues:cues.map(c=>c.id),panel:'effects',opened:true,draft:''};
      return createProject(name,{},p);
    }
    default:if(S.proj)return motionClick(a,b);
  }
}
function extraInput(t,a){
  if(t.dataset.cue)return updateCue(t);
  if(a==='ff'){
    const f=formOf(t.dataset.id),k=t.dataset.k;f[k]=t.value;f['custom'+k[0].toUpperCase()+k.slice(1)]=true;save();return;
  }
  if(a==='part'){formOf(t.dataset.id).parts[t.dataset.m]=t.value;save();return}
  if(a==='srange'){splitDraft().segments[+t.dataset.n-1].range=t.value;save();return}
  if(a==='draft'){S.drafts[t.dataset.k]=t.value;save();return}
  switch(t.id){
    case 'docEdit':case 'briefText':case 'noteEdit':S.textDirty=true;break;
    case 'noteDraft':timeline().draft=t.value;save();break;
    case 'postin':U().boardDraft=t.value;save();break;
    case 'navSearch':$('#navHits').innerHTML=navHits(t.value);break;
    case 'rulerPan':pauseMotion();shiftLens(+t.value/fps());break;
    case 'findLines':paintLines(t.value);break;
    case 'posterTime':posterPlay(false);poster.pos=+t.value/60;paintPoster();break;
  }
}
async function changed(e){
  const t=e.target,a=t.dataset.act;
  if(t.type==='file'){
    const selected=[...t.files];t.value='';if(!selected.length)return;
    if(t.classList.contains('starterFile'))return selectStarter(t.form,selected[0]);
    switch(t.id){
      case 'projectFile':if(selected[0].size>24*1024*1024)return toast('Project documents exceed 24 MB. ');return restore(await selected[0].text());
      case 'attachFile':return attachFiles(selected);
      case 'mediaFile':return onLocalFile(selected[0]);
      case 'cueFile':return cueFile(selected[0]);
    }
  }
  if(t.dataset.cue){const c=activeCue();if(c&&player.box){if(!t.validity.valid){t.value=c[t.dataset.cue];t.setCustomValidity('');toast('Enter a valid integer. ')}paintTimeline()}return}
  if(t.name==='profile'||t.name==='start'){updateProjectHint(t.form);return}
  if(a==='rto'){S.replyTo[t.dataset.k]=t.value;save();return}
  if(a==='mergeby'){S.mergeBy[t.dataset.no]=t.value;return}
  if(a==='theme'){setTheme(t.value);return storePrefs()}
  if(a==='mseg'){pauseMotion();S.seg=+t.value;save();renderMotion();return}
  if(a==='rate'){player.speed=+t.value;if(mediaEl())mediaEl().playbackRate=player.speed;else if(player.active)playMotion();return}
  if(t.id==='timePos'){const v=parseTime(t.value);if(Number.isFinite(v)){seek(v);save()}else toast('Please enter min:s:frames or seconds');t.value=tc(timeline().position)}
  if(t.id==='rangeStart'||t.id==='rangeEnd')rangeChange(t.id==='rangeStart'?'start':'end',parseTime(t.value));
}
function fromForm(f){
  const profile=f.profile.value;
  return {start:f.start.value,profile,fps:profile==='bio'?60:+f.fps.value,aspect:profile==='bio'?'wide':f.aspect.value};
}
async function submit(e){
  e.preventDefault();const f=e.target;
  switch(f.dataset.form){
    case 'create':return submitProject(f);
    case 'profile':{
      const u=U();Object.assign(u,fromForm(f),{locked:f.locked.value.trim()});
      for(const t of Object.values(u.motion)){
        for(const c of [...t.cues,...t.notes]){c.start=snap(c.start);c.end=Math.max(snap(c.end),snap(c.start+1/fps()))}
        t.duration=Math.max(1/fps(),snap(t.duration));
      }
      fitRange();closeModal();updateFormDefaults();if(!scopedSteps().some(s=>s.id===S.sel))S.sel=curStage().id;
      save();await scanOutputs();render({enter:true});toast('This item settings are updated. ');return;
    }
    case 'round':return makeRound(f.dataset.id);
    case 'issue':return noteSubmit();
    case 'post':{
      const t=$('#postin'),text=t.value.trim();if(!text)return;
      if(await boardPost('You',text)){U().boardDraft='';save();paintBoard()}return;
    }
  }
}
async function boardPost(who,text){
  if(!S.cur)return;
  const p=boardPath();
  try{if(!await FS.exists(p))await FS.write(p,BOARD_HEAD,null);await FS.append(p,'- '+nowStr()+' ['+who+'] '+oneLine(text)+'\n');await pollBoard();return true}
  catch(e){toast('Local records not written. '+e.message);return false}
}
async function pollBoard(){
  if(!S.cur||boardBusy||document.hidden)return;boardBusy=true;
  try{
    const project=S.cur,raw=await FS.read(boardPath()).catch(()=>null);
    if(project!==S.cur||raw==null)return;
    const list=parseBoard(raw),added=list.length-S.board.length;S.board=list;
    if(S.boardOpen&&added!==0){
      const t=$('#postin'),focused=document.activeElement===t,pos=t?.selectionStart;
      S.boardSeen=list.length;paintBoard(added);
      if(focused){$('#postin').focus({preventScroll:true});$('#postin').setSelectionRange(pos,pos)}
    }
    if(added!==0)renderTools();
  }finally{boardBusy=false}
}
async function detect(id){
  const el=$('#det-'+id);if(el)el.textContent='Checking program position…';
  S.det=await api('detect');
  for(const a of S.agents)a.tool=S.det[a.id]?.tool||P.models.find(m=>m.id===a.id).tool;
  if(S.view==='set'&&S.setFile==='@agents')renderSet();
  toast(S.det[id].state==='found'?'The application was found, the login status was not tested. ':'No program found, hand-overs available. ');
}
async function answerQs(rid){
  const r=S.proj.thread.find(m=>m.id===rid),h=roundOf(r.of),a=agentOf(r.of,r.model);
  if(r.questions.some(q=>!q.answer.trim()))return toast('Please fill in the unanswered questions. ');
  const text=answerText(r,h,a)+'\nPlease continue with the unfinished portion of this round accordingly. \n'+readCmd(h,a);
  if(!await copy(text))return;
  S.proj.thread.push({id:++S.proj.mid,type:'answer',of:r.of,model:r.model,stage:r.stage,seg:r.seg,time:nowStr(),prompt:text});
  r.answered=true;save();render();
}
async function askRun(a,b){
  let items=[];
  if(a==='answerrun'){
    const r=S.proj.thread.find(m=>m.id===+b.dataset.id);
    if(r.questions.some(q=>!q.answer.trim()))return toast('Please fill in the answers to the question. ');
    const h=roundOf(r.of),ag=agentOf(r.of,r.model);
    items=[{h,ag,follow:r,body:ag.prompt+'\n\n'+answerText(r,h,ag)+'\nOnly to be completed. '}];
  }else{
    const h=roundOf(b.dataset.no);
    items=h.agents.filter(ag=>(a==='runall'?!lastReply(h.no,ag.model):b.dataset.m===ag.model)&&S.live[h.no+':'+ag.model]?.status!=='running').map(ag=>({h,ag,body:ag.prompt}));
  }
  if(!items.length||items.some(x=>x.ag.imported||S.det[x.ag.model]?.state!=='found'))return toast('Could not close temporary folder: %s. ');
  const target=items.find(x=>x.ag.model==='claude'),project=S.cur;
  let routeNote='';
  S.jobRequest=null;
  if(target){
    if(S.preparingRoute)return;
    S.preparingRoute=true;
    let check;
    try{check=await api('claudePreflight',{folder:project})}
    catch{check={ok:false,reason:'Could not close temporary folder: %s Claude. Please open the workstation from the desktop. '}}
    finally{S.preparingRoute=false}
    if(S.cur!==project||$('#modal')?.open)return;
    if(!check.ok){
      items=items.filter(x=>x!==target);
      routeNote='<p class="warn" id="routeStop"><b>Paused Claude</b> · '+esc(check.reason)+' Transfer order retained. </p>';
      if(!items.length)return showModal('Claude Not running yet',routeNote+'<div class="endbar"><button class="pri" data-act="dismiss" autofocus>Back</button></div>');
    }else{
      target.claudeApproval=check.grant;
      routeNote='<p class="hint">The server agent is active. The desk cannot determine the actual exit and no request for testing has been sent to the outside world. </p><label class="chk"><input id="verifiedClaude" type="checkbox">I’ve confirmed the use'+(check.custom?'Custom transit services':'Anthropic Services')+'and the designation Claude Specially exported and no fault line activated</label>';
    }
  }
  S.jobRequest=items;
  const names=items.map(x=>agentById(x.ag.model).tool).join(', ');
  showModal('Confirm running on current machine',`${routeNote}<p>Use <b>${esc(names)}</b> Processing“${esc(S.cur)}”. These command line tools may send hand-over content and read project material to the corresponding AI Service, use account levels and write to files. Check the scope and material first. </p>
    ${S.det.gpt?.localProxy&&items.some(x=>x.ag.model!=='claude')?`<label class="chk"><input id="localProxyOnce" type="checkbox">This is the only time ${esc(items.filter(x=>x.ag.model!=='claude').map(x=>agentById(x.ag.model).name).join(", "))} Keep Windows This is the agent</label>`:''}
    ${items.some(x=>x.ag.model==='gemini'&&S.det.gemini?.tool==='Gemini CLI')?'<label class="f">Gemini This model free for space)<input id="geminiRunModel" maxlength="61" list="geminiChoices" placeholder="Use default model for command lines"><datalist id="geminiChoices"><option value="gemini-3.8-flash"></option><option value="gemini-3.5-flash-lite"></option></datalist></label><label class="chk"><input id="geminiTrustOnce" type="checkbox">I’ve checked the project source, this time only Gemini CLI Trust this directory and its configuration, do not save trust settings</label>':''}
    ${items.map(x=>`<details><summary>View to ${esc(agentById(x.ag.model).name)} Tasks</summary><pre>${esc(x.body)}</pre></details>`).join('')}
    <div class="endbar"><button data-act="dismiss" autofocus>Cancel</button><button class="pri" data-act="runConfirm">Confirm run ${items.length}  items</button></div>`);
}
async function confirmJobs(){
  if(S.pendingJob||!S.jobRequest?.length)return;
  if(S.jobRequest.some(x=>x.ag.model==='claude')&&!$('#verifiedClaude')?.checked)return toast('Please confirm on the phone Claude Special exit. Not sent without confirmation. ');
  const items=S.jobRequest;S.jobRequest=null;
  const trustThisRun=$('#geminiTrustOnce')?.checked===true;
  const chosen=$('#geminiRunModel')?.value.trim();
  if(chosen&&!/^gemini-[a-z0-9.-]{2,54}$/i.test(chosen)){S.jobRequest=items;return toast('Please fill in Gemini CLI Supported model name, or left blank. ')}
  for(const item of items)if(item.ag.model==='gemini')item.geminiModel=chosen;
  for(const item of items){item.trustThisRun=item.ag.model==='gemini'&&trustThisRun;item.useLocalProxy=item.ag.model!=='claude'&&$('#localProxyOnce')?.checked===true}
  S.pendingJob=true;closeModal();
  try{await Promise.all(items.map(x=>launchJob(x).catch(handleError)))}finally{S.pendingJob=false}
}
async function launchJob({h,ag,follow,body,trustThisRun,useLocalProxy,geminiModel,claudeApproval}){
  const key=h.no+':'+ag.model,model=ag.model,folder=S.cur;
  let file=ag.file;
  if(follow){file='Handoff/'+pad(h.no)+'_Supplementary_'+model+'_'+Date.now()+'.md';await FS.write(fullPath(file),body,null)}
  const task=await api('start',{model,folder,file,content:body,trustThisRun,useLocalProxy,geminiModel,claudeApproval,approvedRoute:!!claudeApproval});
  if(follow){follow.answered=true;S.proj.thread.push({id:++S.proj.mid,type:'answer',of:h.no,stage:h.stage,seg:h.seg,model,time:nowStr(),prompt:body,file})}
  const agn=agentById(model);
  const run={start:nowStr(),status:'running',cmd:agn.tool+(geminiModel?' · '+geminiModel:''),log:'Handoff/Run/'+task.id+'.log',out:task.out,id:task.id};
  (ag.runs ||= []).push(run);
  const l=S.live[key]={run,id:task.id,status:'running',t0:Date.now(),stage:h.stage,buf:'',folder};
  save();if(S.view==='work')render();renderTools();
  await boardPost('Workspace','#'+pad(h.no)+' '+agn.name+' It’s started · '+stageOf(h.stage).name);
  pollJob(key,l);
}
async function pollJob(key,l){
  if(S.live[key]!==l)return;
  let r;
  try{r=await api('poll',{folder:l.folder,id:l.id});l.misses=0}
  catch(e){if((l.misses=(l.misses||0)+1)<4){setTimeout(()=>pollJob(key,l),1600);return}r={done:true,code:-1,log:e.message}}
  l.buf=cleanOut(r.log||'');paintLog(key);
  if(!r.done){setTimeout(()=>pollJob(key,l),650);return}
  l.reply=r.reply||'';l.run.status=r.stopped?'stopped':r.code===0?'done':'failed';l.run.end=nowStr();l.run.code=r.code;
  await FS.write(fullPath(l.run.log),l.buf).catch(e=>toast(e.message));
  await boardPost('Workspace',agentById(key.split(':')[1]).name+' · '+({done:'Run over. To be received',stopped:'Stopped',failed:'Failed to run, check the log'}[l.run.status]));
  l.status=l.run.status;save();await scanOutputs();
  if(S.view==='work'&&!document.activeElement.matches('textarea,input'))render();else toast('Active status updated to return to handout check. ');renderTools();
}
async function stopJob(key){
  const l=S.live[key];if(!l||l.status!=='running')return;
  await api('stop',{id:l.id,folder:l.folder});toast('Requested to stop. ');
}
async function acceptJob(key){
  const [no,m]=key.split(':'),run=agentOf(+no,m).runs.at(-1);
  if(run?.status!=='done')return;
  const reply=S.live[key]?.reply||await FS.read(fullPath(run.out));if(!reply?.trim())return toast('Reply empty, not accepted. ');
  S.drafts[key]=reply;S.replyTo[key]='';
  if(await saveReply(key)){run.accepted=true;delete S.live[key];save();if(S.view==='work')render()}
}
function keys(e){
  if(e.isComposing)return;
  const target=e.target;
  if($('#modal').open){
    if(target.id==='navSearch'&&e.key==='Enter')$('#navHits button')?.click();
    return;
  }
  if(e.key==='Escape'&&S.boardOpen){toggleBoard(false);return}
  if(e.key==='Enter'&&['timePos','rangeStart','rangeEnd'].includes(target.id))return target.blur();
  if(target.closest('input,textarea,select,[contenteditable]')||e.altKey||e.metaKey||e.ctrlKey)return;
  if(S.proj&&S.view==='work'&&e.key==='/'){e.preventDefault();return showNav()}
  if(!S.proj||S.view!=='motion'||S.boardOpen)return;
  if(e.code==='Space'){e.preventDefault();return player.active?pauseMotion(true):playMotion()}
  const t=timeline();
  if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();seek(t.position+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?10:1)/fps());save()}
  if(e.key.toLowerCase()==='i')rangeChange('start',t.position);
  if(e.key.toLowerCase()==='o')rangeChange('end',t.position);
  if(e.key.toLowerCase()==='m')markAtTime();
}
document.addEventListener('click',guard(action));
document.addEventListener('submit',guard(submit));
document.addEventListener('change',guard(changed));
document.addEventListener('input',guard(inputEvent));
document.addEventListener('keydown',guard(keys));
$('#modal').addEventListener('cancel',e=>{e.preventDefault();if(!S.locking)closeModal()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(player.active)pauseMotion(true);if(poster.play)posterPlay(false);if(S.dirty)flush(true)}
  else syncExternal();
});
addEventListener('focus',syncExternal);
let resizeFrame=0;
addEventListener('resize',()=>{
  cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{
    if(!S.proj)return;
    if(S.view==='work'){moveInd(true);moveThumb(true);slide('#segbar .sgs','[aria-selected=true]',true);centerOn(S.sel,true)}
    if(S.view==='motion'&&$('#timeSurface')){player.rulerWidth=$('#timeSurface').clientWidth;rulerLabels();drawWave();drawTime()}
  });
});
async function boot(){
  try{
    if(location.protocol!=='http:'||location.hostname!=='127.0.0.1'||!auth)throw Error('Please start from Open Video Workstation. Working papers are saved on this machine only. ');
    const hello=await api('hello');S.root=hello.root;S.det=hello.agents;S.allowRuns=hello.runs;S.mode='real';connected=true;
    await ensureWorkspace();await loadProjects();
    const persisted=await FS.exists(prefsPath())?await FS.read(prefsPath()).catch(()=>'{}'):'{}';
    try{prefs={...prefs,...JSON.parse(persisted)}}catch{}
    setTheme(prefs.theme);paintSave();
    const pick=S.projects.includes(prefs.last)?prefs.last:S.projects[0];
    if(pick)await openProject(pick,{force:true});else render();
    setInterval(()=>api('ping').catch(()=>{if(!S.dirty)paintSave('error','Disconnects from the working table. Please double click on the working table. ')}),30000);
  }catch(e){
    console.error(e);
    $('#wrap').innerHTML='<main class="startFail"><h1>Could not close temporary folder: %s</h1><p>'+esc(e.message)+'</p><p>Use Open Video Workstation.cmd”Re-enter. </p></main>';
  }
}
boot();

