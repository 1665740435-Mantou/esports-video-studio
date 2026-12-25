// Convert the inspector's data into the same files consumed by the production steps.
// Keep captions verbatim. Only the timecode delimiters and indices are formatted.
function asSrt(t){
  const m=Math.round(t*1000);
  return two(Math.floor(m/3600000))+':'+two(Math.floor(m/60000)%60)+':'+two(Math.floor(m/1000)%60)+','+String(m%1000).padStart(3,'0');
}
const captionLimit=rows=>rows.reduce((end,l)=>Math.max(end,l.end),0);
function outputLines(t){
  const rel=stageIO('s3b').outputs,meta=t.lineMeta||{};
  if(!t.lines.length)throw Error('No oral coverage to write. ');
  const data={audio:meta.audio||(/\.(mp3|wav|flac|m4a|ogg|aac)$/i.test(t.mediaRel)?t.mediaRel:''),duration:Math.max(Number(meta.duration)||0,captionLimit(t.lines)),lines:t.lines.map((l,i)=>({...l,i:l.i??i+1})),mismatches:meta.mismatches||[],source:t.lineSource||'',alignment:meta.alignment||'Imports the original timeline. Whether or not to match the current final and sound recording is checked separately. '};
  const srt=t.lines.map((l,i)=>(i+1)+'\n'+asSrt(l.start)+' --> '+asSrt(l.end)+'\n'+l.text).join('\n\n')+'\n';
  return [[rel.find(p=>p.endsWith('.json')),json(data)],[rel.find(p=>p.endsWith('.srt')),srt]];
}
function reviewSheet(t){
  const rows=t.notes.slice().sort((a,b)=>a.start-b.start);
  const context=segMode()?' · '+segName(S.seg):'';
  const L=['# '+S.cur+context+' · Scene records','Current Contrast '+(t.mediaRel||t.mediaName||'No source specified')+'  \n'+specs()+' · '+nowStr(),
    'To be changed '+pendingIssues().length+' Item, Marked '+rows.filter(x=>x.done).length+' entry. Only manual feedback is recorded and does not represent acceptance of the entire film. ','The time code is minutes, seconds, frames, more than an hour plus hour. The frame number is from 0 Start, include entry points, remove the point. '];
  for(const x of rows){
    L.push('## '+(x.done?'Marked Resolution':'To be changed')+' · '+tc(x.start)+' – '+tc(x.end)+'  ['+frame(x.start)+', '+frame(x.end)+')\n\n'+x.text+(x.source?'\n\nVersion on Tag  '+x.source:''));
  }
  const flags=timelineWarnings(t);
  if(flags.length)L.push('## I need to check it again\n\n'+flags.map(f=>'- '+f).join('\n'));
  return [[stageIO('s8b').outputs[0],L.join('\n\n')+'\n']];
}
async function confirmOutputs(kind){
  pauseMotion(true);
  const t=timeline(),project=S.cur,items=kind==='lines'?outputLines(t):reviewSheet(t);
  const docs=[];
  for(const [rel,text] of items){
    const p=fullPath(rel),snap=await FS.exists(p)?await api('snapshot',{p}):null;
    docs.push({p,rel,text,original:snap?.content,rev:snap?.rev??null});
  }
  if(project!==S.cur||S.view!=='motion'||t!==timeline())return;
  const changes=docs.filter(d=>d.text!==d.original);
  if(!changes.length)return toast('Consistent with existing project documents and need not be duplicated. ');
  S.pendingDocs={kind,changes,project,seg:S.seg};
  const backup=changes.some(d=>d.rev!==null);
  showModal(kind==='lines'?'Write oral time axes':'Save notes',`<p>${kind==='lines'?'Original and time numbers are written into the sound folder for direct use of the sample and the production. No final or transliteration is confirmed for you. ':'The records contain questions to be changed and resolved. '}</p>
    ${changes.map(d=>`<details><summary>${d.rev?'Update':'New'} · ${esc(d.rel)}</summary><pre>${esc(d.text.slice(0,6000))}${d.text.length>6000?'\n…Show only the beginning':''}</pre></details>`).join('')}
    ${backup?'<p class="hint">Save the original file to ”Catch” before updating / Original. Others will stop writing when they are modified. </p>':''}
    <div class="endbar"><button class="pri" data-act="saveOutputs">${backup?'Backup original and update':'Write Item'}</button><button data-act="dismiss">Cancel</button></div>`);
}
async function saveOutputs(){
  if(S.locking)return;
  const task=S.pendingDocs;if(!task||S.cur!==task.project||S.seg!==task.seg)return;
  S.locking=true;
  try{
    for(const doc of task.changes){
      const v=await FS.exists(doc.p)?(await api('snapshot',{p:doc.p})).rev:null;
      if(v!==doc.rev)return toast('The disk is updated. Please recheck it after canceling. ');
    }
    for(const doc of task.changes){
      if(doc.rev!==null)await FS.write(fullPath('Handoff/Original/'+Date.now()+'-'+fileBase(doc.rel)),doc.original,null);
      await FS.write(doc.p,doc.text,doc.rev);
    }
    await scanOutputs();
    closeModal(true);S.pendingDocs=null;
    toast(task.kind==='lines'?'Time axis written and used for subsequent sample and production. ':'The documentary records were kept to review steps. ');
  }finally{S.locking=false}
}
function lineAction(i,k){
  const t=timeline(),l=t.lines[i];if(!l)return;
  const cue=k==null?null:l.cues?.[k],start=Number(cue?.at??l.start);
  if(!Number.isFinite(start)||start<0||start>=t.duration)return toast('The starting point is not in the current material. Please check the version. ');
  t.start=snap(start);t.end=snap(cue?Math.min(t.duration,start+(bio()?3.5:3)):l.end);t.selected='';fitRange();seek(t.start);
  if(cue){
    t.panel='effects';renderInspector();paintTimeline();
    toast('Location '+tc(start)+', Select Action to Preview. ');
  }
  else paintSelection();
  save();
}


function frameDialog(){
  const t=timeline(),m=player.meta,src=player.source;pauseMotion(true);
  const w=src.videoWidth||src.naturalWidth,h=src.videoHeight||src.naturalHeight;
  const rate=m?.fps&&m.fps!==fps(),match=rate&&fpsOptions.includes(m.fps)&&!bio();
  showModal('Paints fit',`<div class="sampleInfo"><b>${esc(t.mediaName)}</b>
    <span>Snippet · ${w} × ${h}${m?.fps?' · '+m.fps+' fps':''}${m?' · '+(m.audio?'Instant':'No Track'):''}</span>
    <span>Projects · ${specs()}</span></div>
    <p class="hint">The sample and preview are presented in the same appropriate manner as in the original scale. ${rate?'Time code based on project frame rate, the conversion frame rate may be repeated or jumped. ':''}</p>
    <div class="endbar"><button data-act="fitMode" data-v="cover" class="${t.fit!=='contain'?'pri':''}">Centred</button>
    <button data-act="fitMode" data-v="contain" class="${t.fit==='contain'?'pri':''}">Full Display</button>
    <button data-act="matchRate">${match?'Change '+m.fps+' fps…':'Project Settings'}</button></div>`);
}
