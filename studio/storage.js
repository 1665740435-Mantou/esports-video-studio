// This file is sent to the same loop port only. Text size is limited by the server service. 
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const validName=v=>typeof v==='string'&&v.length>0&&v.length<=120&&!/[\\/:*?"<>|\x00-\x1f]/.test(v)&&!/[. ]$/.test(v)&&!/^(con|nul|aux|prn|com\d|lpt\d)(\.|$)/i.test(v)&&!v.startsWith('.');
const safeRel=v=>typeof v==='string'&&v.replace(/\/$/,'').split('/').every(validName);
const safeText=v=>typeof v==='string'?v:'';
const uniq=arr=>[...new Set(arr)];
const fileBase=path=>path.replace(/\/$/,'').split('/').at(-1);
const fullPath=rel=>projDir(S.cur)+'/'+rel;
const json=v=>JSON.stringify(v,null,2);
const writeText=(p,t,expected)=>api('write',{p,t,expected});
let auth=location.hash.slice(1),connected=false;
try{if(auth)sessionStorage.setItem('studioLocal',auth);else auth=sessionStorage.getItem('studioLocal');history.replaceState(null,'',location.pathname)}catch{}
async function api(op,opts={},ext={}){
  let r;
  try{
    r=await fetch(ext.file?'/attach':'/api',{method:'POST',headers:{'x-studio-key':auth,...(ext.file?{'x-local-dest':encodeURIComponent(opts.p)}:{'Content-Type':'application/json'})},body:ext.file||JSON.stringify({op,...opts}),keepalive:!!ext.keepalive});
  }catch{throw Error('The connection to this machine is interrupted. Please double-click to open the workstation. Unsaved content can be exported first. ')}
  const data=await r.json();
  if(!r.ok)throw Object.assign(Error(data.error||'This machine failed to read and write'),{status:r.status});
  return data.data;
}
FS={read:p=>api('read',{p}),write:writeText,exists:p=>api('exists',{p}),list:p=>api('ls',{p}),mkdir:p=>api('mkdir',{p}),append:(p,t)=>api('append',{p,t}),mtime:p=>api('mtime',{p})};
const projectsPath=()=>S.root+'/Projects';
const prefsPath=()=>G()+'/Workspace.json';
const names=()=>S.projects.map(p=>p.toLocaleLowerCase());
const freeName=base=>{let s=base,i=1;while(names().includes(s.toLowerCase()))s=base.slice(0,109)+' ('+(++i)+')';return s};
const modes={all:'Start with a pitch',script:'Use a final script',voice:'Use a voiceover',fix:'Edit a video'};
const profiles={general:'General',esports:'Esports profile',bio:'Black and gold profile'};
const aspects={wide:'Wide 16:9',tall:'Vertical 9:16',square:'Square 1:1'};
const pixels={wide:[1920,1080],tall:[1080,1920],square:[1080,1080]};
const fpsOptions=[24,25,30,50,60];
let prefs={last:'',theme:'auto'},prefWrites=Promise.resolve();
function setTheme(v){
  prefs.theme=['light','dark','auto'].includes(v)?v:'auto';
  document.documentElement.dataset.theme=prefs.theme==='auto'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):prefs.theme;
  if($('#wave'))drawWave();
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(prefs.theme==='auto')setTheme('auto')});
function storePrefs(){
  const snapshot=json(prefs);
  return prefWrites=prefWrites.catch(()=>{}).then(()=>FS.write(prefsPath(),snapshot)).catch(err=>toast(err.message));
}
function initStudio(p){
  const exists=!!p.studio;
  const u=p.studio={start:'all',profile:exists?'general':'esports',aspect:'wide',fps:60,forms:{},drafts:{},replyTo:{},motion:{},seg:1,sel:'',view:'work',updated:p.created||nowStr(),...p.studio};
  if(u.template&&(!safeRel(u.template.rel)||!safeRel(u.template.recipe)||!u.template.rel.startsWith('07_Output/Preview/')||!u.template.recipe.startsWith('06_studio/')||!Number.isInteger(u.template.actions)||!u.template.verified||!['rate','frames','width','height','seconds'].every(k=>Number.isFinite(u.template.verified[k]))))delete u.template;
  if(!Object.hasOwn(modes,u.start))u.start='all';
  if(!Object.hasOwn(profiles,u.profile))u.profile='general';
  if(!Object.hasOwn(aspects,u.aspect))u.aspect='wide';
  if(!fpsOptions.includes(u.fps))u.fps=60;
  for(const field of ['forms','drafts','replyTo','motion'])if(!u[field]||typeof u[field]!=='object'||Array.isArray(u[field]))u[field]={};
  for(const [k,f] of Object.entries(u.forms)){
    if(!stageOf(k.split('@')[0])||!f||typeof f!=='object'||!Array.isArray(f.agents)||!['goal','inputs','outputs','count','note'].every(n=>typeof f[n]==='string')){delete u.forms[k];continue}
    f.agents=uniq(f.agents.filter(m=>P.models.some(a=>a.id===m))); f.parts=f.parts&&typeof f.parts==='object'?f.parts:{};
  }
  if(!['work','motion'].includes(u.view))u.view='work';
  return u;
}
const U=()=>S.proj.studio;
const isFix=()=>S.proj&&U().start==='fix';
const bio=()=>S.proj&&U().profile==='bio';
const sampleLength=()=>bio()?15:30;
const specs=()=>{const [w,h]=pixels[U().aspect];return w+' × '+h+' · '+U().fps+' fps'};
const isWorking=()=>S.locking||S.switching||runningCount()||S.pendingJob;
let saveTimer,writeChain=Promise.resolve(),prefsTimer,dirtyGen=0,lastError='',saveState='',saveAnim=0;
function rememberState(){
  if(!S.proj)return;
  Object.assign(U(),{sel:S.sel,seg:S.seg,view:S.view==='motion'?'motion':'work',forms:S.forms,drafts:S.drafts,replyTo:S.replyTo,splitDraft:S.splitDraft,updated:nowStr()});
}
function paintSave(state='saved',err=''){
  saveState=state;
  const b=$('#saveBadge');if(!b)return;
  const msg=({saving:'Saving',changed:'modified',saved:'Saved locally',error:'Unsaved',busy:'Reading'})[state];
  b.dataset.state=state;b.title=err||msg+' · Project and backup';
  b.innerHTML=icon(state==='error'?'warn':state==='saving'?'refresh':state==='changed'?'pen':'check')+'<span>'+msg+'</span>';
  if(state==='error'){
    const a=$('#banner');a.hidden=false;a.innerHTML='<span>'+esc(err)+'</span><button data-act="backup">Export the current changes</button><button data-act="reload">Reread Disk</button>';
  }else if(!lastError&&$('#banner')&&!S.noteBar)$('#banner').hidden=true;
}
function save(){
  if(!S.proj||S.switching)return;
  rememberState();dirtyGen++;S.dirty=true;
  clearTimeout(saveTimer);clearTimeout(saveAnim);
  if(!lastError&&saveState!=='changed')paintSave('changed');
  saveTimer=setTimeout(()=>flush(),300);
}
function flush(urgent=false){
  clearTimeout(saveTimer);
  if(!S.proj||!S.dirty)return writeChain;
  const p=S.proj,gen=dirtyGen,dir=fullPath('project.json'),t=json(p);
  const run=async()=>{
    if(p!==S.proj||(!S.dirty&&gen===dirtyGen))return true;
    if(!urgent)saveAnim=setTimeout(()=>{if(!lastError&&S.dirty)paintSave('saving')},130);
    try{
      const r=await api('write',{p:dir,t,expected:S.rev},{keepalive:urgent&&t.length<13000});
      if(S.proj!==p)return true;
      S.rev=r.rev;S.mtime=r.mtime;lastError='';
      if(gen===dirtyGen){S.dirty=false;paintSave()}
      return true;
    }catch(e){lastError=e.message;S.dirty=true;paintSave('error',lastError);return false}
    finally{clearTimeout(saveAnim)}
  };
  writeChain=writeChain.then(run,run);return writeChain;
}
async function mustSave(){
  if(!S.proj)return true;
  if(S.dirty)await flush();else await writeChain;
  if(lastError){toast('Not saved. Please export backup or reload. ');return false}
  return !S.dirty;
}
const canLeave=()=>{if(isWorking()){toast('We’re still working on this. We’ll switch after. ');return false}return !S.setDirty||confirmLeave()};
async function loadProjects(){
  const folders=(await FS.list(projectsPath())).filter(f=>f.dir&&validName(f.name));
  const ok=await Promise.all(folders.map(async f=>{const n=f.name;return await FS.exists(projDir(n)+'/project.json').catch(()=>false)?n:''}));
  S.projects=ok.filter(Boolean).sort((a,b)=>a.localeCompare(b,'zh'));
}
function parseProject(raw){
  const p=typeof raw==='string'?JSON.parse(raw,(k,v)=>{if(['__proto__','constructor','prototype'].includes(k))throw Error('Item contains an illegal field');return v}):raw;
  if(!p||typeof p!=='object'||!validName(p.name)||!p.stages||Array.isArray(p.stages)||typeof p.stages!=='object'||!Array.isArray(p.thread)||p.version>5)throw Error('Please select a video desk v4 or v5 Project documents. ');
  const idOk=n=>Number.isSafeInteger(n)&&n>0&&n<1e9;
  const models=P.models.map(m=>m.id);
  for(const m of p.thread){
    if(!idOk(m.id)||!stageOf(m.stage)||!['handoff','reply','answer','note'].includes(m.type))throw Error('Incomplete project record format. ');
    if(m.type==='handoff'){
      const aa=m.agents||[m];
      if(!idOk(m.no)||!Array.isArray(aa)||!aa.length||!aa.every(a=>models.includes(a.model)&&typeof a.prompt==='string'&&safeRel(a.file)&&a.file.startsWith('Handoff/')&&/\.md$/i.test(a.file)&&Array.isArray(a.outputs)&&a.outputs.every(safeRel)))throw Error('The handover sheet contains an unidentified file path or position. ');
      if(!['single','same','split','merge',undefined].includes(m.mode))throw Error('Wrong handout type. ');
      for(const a of aa)if(a.runs)for(const r of a.runs)if(!['lost','failed','stopped','done','running'].includes(r.status)||r.out&&!safeRel(r.out))throw Error('Run log format not matching. ');
    }
    if(m.type==='reply'&&(!models.includes(m.model)||!idOk(m.of)||typeof m.text!=='string'||m.questions&&!Array.isArray(m.questions)))throw Error('Incomplete reply. ');
    if(m.seg!=null&&(!idOk(m.seg)||m.seg>12))throw Error('Subparagraph numbering is not valid. ');
  }
  if(!Object.values(p.stages).every(x=>x&&typeof x==='object'&&!Array.isArray(x)))throw Error('Stage status invalid. ');
  return normProj(p);
}
async function openProject(name,{force=false}={}){
  if(!validName(name))return;
  if(!force&&!canLeave())return renderTop();
  if(!force&&!(await mustSave()))return renderTop();
  S.switching=true;paintSave('busy');
  try{
    const dir=projDir(name),snap=await api('snapshot',{p:dir+'/project.json'});
    const p=parseProject(snap.content);p.name=name;
    const board=await FS.read(dir+'/Team board.md').catch(()=>'');
    leaveMotion(true);toggleBoard(false);S.live={};S.openReply=null;S.mergeBy={};S.fresh=null;S.noteBar=null;
    S.cur=name;S.proj=p;S.rev=snap.rev;S.mtime=snap.mtime;S.dirty=false;lastError='';dirtyGen++;
    const u=U();S.forms=u.forms;S.drafts=u.drafts;S.replyTo=u.replyTo;S.splitDraft=u.splitDraft||null;
    S.seg=segMode()?clamp(Math.trunc(+u.seg||pickSeg()),1,segN()):1;
    S.sel=stageOf(u.sel)?u.sel:curStage().id;
    S.view=u.view;S.board=parseBoard(board);S.boardSeen=S.board.length;S.outs={};
    prefs.last=name;await storePrefs();
    await scanOutputs();closeModal();render({enter:true});paintSave();window.scrollTo(0,0);
  }catch(e){toast('Failed to open item. '+e.message);if(!S.proj)render();else renderTop()}
  finally{S.switching=false;if(saveState==='busy')paintSave(lastError?'error':'saved',lastError)}
}
async function createProject(name,options={},source=null){
  name=(name||'').trim();
  if(!validName(name))return toast('Use valid project name to avoid slash, colon and end point. ');
  if(names().includes(name.toLowerCase()))return toast('There’s already a project with the same name. Please change the name. ');
  if(!canLeave()||!(await mustSave()))return;
  S.locking=true;
  const dir=projDir(name);
  try{
    const p=source||normProj({name,created:nowStr(),studio:{...options,start:options.start||'all',profile:options.profile||'general',view:options.start==='fix'?'motion':'work'}});
    p.name=name;
    if(!source&&['voice','fix'].includes(options.start))p.production={mode:'once'};
    await api('newdir',{p:dir});
    await Promise.all(P.projectFolders.map(f=>FS.mkdir(dir+'/'+f)));
    await FS.write(dir+'/README.md',readme(name),null);
    const extra=p.transfer;delete p.transfer;
    await FS.write(dir+'/Team board.md',safeText(extra?.board)||BOARD_HEAD,null);
    if(source){
      for(const m of p.thread)if(m.type==='handoff')for(const a of m.agents){
        if(safeRel(a.file)&&/^Handoff\/[^/]+\.md$/.test(a.file)&&!await FS.exists(dir+'/'+a.file))await FS.write(dir+'/'+a.file,a.prompt,null);
        a.imported=true;
      }
      if(extra?.docs&&typeof extra.docs==='object')for(const [k,t] of Object.entries(extra.docs)){
        if(safeRel(k)&&/^0[1-8]_[^/]+\/.*\.(md|txt|json|csv|vtt|srt)$/i.test(k)&&typeof t==='string')await FS.write(dir+'/'+k,t,null);
      }
    }
    await FS.write(dir+'/project.json',json(p),null);await loadProjects();
    S.locking=false;await openProject(name,{force:true});
    if(S.cur===name)toast(source?.studio?.motion?.main?.isDemo?'Separate example opened. You can drag the timeline and modify the effect. ':source?'Reconfirmed as a stand-alone project, old handover sheets reserved for viewing. ':'Project created');
    return S.cur===name;
  }catch(e){toast('Create Failed. '+e.message)}
  finally{S.locking=false}
}
let scanId=0;
async function scanOutputs(){
  if(!S.cur)return;
  const turn=++scanId,p=S.proj;
  const paths=new Set();
  for(const st of P.stages){
    for(let n=1;n<=(isPer(st.id)?segN():1);n++){
      const io=stageIO(st.id,n);for(const f of [...io.inputs,...io.outputs])paths.add(f);
    }
  }
  const a=Array.from(paths), b=await api('scan',{paths:a.map(fullPath)});
  if(p===S.proj&&turn===scanId)S.outs=Object.fromEntries(a.map((r,i)=>[r,b[i]]));
}
async function syncExternal(){
  if(!connected||!S.cur||S.dirty||isWorking()||S.sync||document.hidden)return;
  S.sync=true;const p=S.proj;
  try{
    const m=await FS.mtime(fullPath('project.json'));
    if(p!==S.proj||S.dirty)return;
    if(m!==S.mtime){const snap=await api('snapshot',{p:fullPath('project.json')});if(snap.rev!==S.rev&&!S.dirty&&p===S.proj){const b=$('#banner');S.noteBar=true;b.hidden=false;b.innerHTML='<span>The disk is updated. You can export the current state and load the new version. </span><button data-act="backup">Export Backup</button><button data-act="reload">Load New Version</button>';return}}
    const prev=json(S.outs);await scanOutputs();if(p===S.proj&&S.view==='work'&&prev!==json(S.outs))refreshFiles();
  }catch(e){toast(e.message)}finally{S.sync=false}
}
function download(name,t,type='text/plain;charset=utf-8'){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([t],{type}));a.download=name;a.href=url;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function backup(){
  if(!S.proj)return;
  rememberState();
  const p=structuredClone(S.proj),dir=projDir(S.cur);
  const docs={};let size=0;
  const known=uniq([...Object.keys(S.outs).filter(k=>S.outs[k]),...(U().template?[U().template.recipe]:[])]);
  for(const k of known)if(/\.(md|srt|txt|vtt|csv|json)$/i.test(k)){
    const text=await FS.read(dir+'/'+k).catch(()=>null);if(text!=null&&size+text.length<2000000){docs[k]=text;size+=text.length}
  }
  p.transfer={board:await FS.read(dir+'/Team board.md').catch(()=>''),docs};
  download(p.name+'-Progress-'+nowStr().replace(/\D/g,'')+'.json',json(p),'application/json');toast('Exported progress and handover records, without audio video and engineering materials. ');
}
async function restore(text){
  try{const p=parseProject(text);S.pendingImport=p;newProjectDialog(freeName(p.name.slice(0,108)+' · Restore'),p)}catch(e){toast('Import Failed. '+e.message)}
}
let resetSave;
function saveAgents(){
  const content=json({agents:S.agents.map(({id,strict})=>({id,strict}))});
  clearTimeout(resetSave);resetSave=setTimeout(()=>FS.write(G()+'/agents.json',content).catch(e=>toast(e.message)),120);
}
function updateFormDefaults(){
  for(const [k,f] of Object.entries(S.forms)){
    const [id,n]=k.split('@');if(!stageOf(id))continue;
    const io=stageIO(id,+n||1);
    if(!f.customGoal)f.goal=stageGoal(id);
    if(!f.customInputs)f.inputs=io.inputs.join('\n');
    if(!f.customOutputs)f.outputs=io.outputs.join('\n');
  }
}
function reconcileSegments(prev,d){
  if(prev?.mode!=='segments'&&d.mode==='segments'){
    for(const id of perIds()){
      for(const dict of [S.proj.stages,S.forms])if(dict[id]&&!dict[id+'@1']){dict[id+'@1']=dict[id];delete dict[id]}
      for(const m of S.proj.thread)if(m.stage===id&&!m.seg)m.seg=1;
    }
    const u=U();if(u.motion.main){u.motion[1]=u.motion.main;delete u.motion.main}
    const key=S.cur+'|main';if(player.urls.has(key)){player.urls.set(S.cur+'|1',player.urls.get(key));player.urls.delete(key)}
  }
  for(const [k,f] of Object.entries(S.forms)){
    const [id,n]=k.split('@');if(!stageOf(id))continue;
    const io=stageIO(id,+n||1);if(!f.customInputs)f.inputs=io.inputs.join('\n');if(!f.customOutputs)f.outputs=io.outputs.join('\n');
  }
}
function blockSeg(n){toast('The two current sections are still in production. One of them is completed before the start'+n+'. ')}
addEventListener('pagehide',()=>{if(S.dirty)flush(true)});
addEventListener('beforeunload',e=>{if(S.dirty||S.setDirty||runningCount()||S.locking||S.textDirty){if(S.dirty)flush(true);e.preventDefault();e.returnValue=''}});
