// MP4 sample delivery only uses a saved project snapshot. An edit made while
// encoding will apply to the next export. Rendering never starts an AI task.
const sampleJobs=new Map(),sampleTimers=new Map();
const sampleSegment=()=>segMode()?S.seg:'main';
const currentSample=()=>sampleJobs.get(clipKey());
const samplePending=()=>currentSample()&&!currentSample().done;
function updateSampleStatus(){
  const panel=$('#sampleStatus'),b=$('#sampleBtn'),j=currentSample();
  if(!panel||!b)return;
  const label=j&&!j.done?j.status+' · '+Math.floor(100*j.frame/Math.max(1,j.total))+'%':'Export clip';
  b.innerHTML=icon('film')+' '+(j&&!j.done?'Exporting':'Export clip');
  panel.hidden=!j;
  if(!j)return;
  const destination=j.rel?fullPath(j.rel):'';
  panel.innerHTML=j.done?(j.verified?
    `<div class="between"><span>${icon('check',15)} ${segMode()?'Segment'+S.seg+' · ':''}Last Sample · ${j.total} frames${j.restored?'':', Checked'}</span><div class="cmdbar"><button class="textbtn" data-act="sampleWatch">Play a sample</button>${iconBtn('reveal','folder','View Output Directory','data-p="'+esc(destination)+'"')}</div></div>`:
    `<span>${esc(j.error||j.status)}</span>`):
    `<div class="between"><b>${esc(label)}</b><span>${j.frame} / ${j.total} frames</span><button data-act="sampleCancel" class="textbtn" ${j.canceled?'disabled':''}>Cancel Export</button></div><progress value="${j.frame}" max="${j.total}"></progress>`;
}
function sampleDialog(){
  pauseMotion(true);
  const t=timeline(),a=frame(t.start),b=frame(t.end),f=fps(),limit=sampleLength()*f;
  if(samplePending())return $('#sampleStatus').scrollIntoView({block:'nearest'});
  if(t.mediaName&&player.missing)return toast('The current media cannot be opened. Please re-select. ');
  if(!t.mediaName&&!t.isDemo){
    showModal('Select Sample Material',`<p>Select the video or picture for this period, then set the entry and the exit points. The iconic base is exported only in the stand-alone example items. </p><div class="endbar"><button class="pri" data-act="localMedia">Select local material</button><button data-act="projectMedia">Select from Project</button></div>`);return;
  }
  if(t.mediaName&&!t.mediaRel){
    showModal('Please put the material into the project',`<p>“${esc(t.mediaName)}”Only temporary previews are available. Files in this program are required for export. </p><div class="endbar">${player.urls.get(clipKey())?.file?'<button class="pri" data-act="savePreview">Copy the current material to the project</button>':'<button class="pri" data-act="localMedia">Select material again</button>'}<button data-act="projectMedia">Select from Project</button></div><small id="copyState"></small>`);return;
  }
  const movie=/\.(mp4|m4v|mov|webm)$/i.test(t.mediaRel||'');
  if(t.mediaName&&!movie&&!/\.(png|webp|jpe?g)$/i.test(t.mediaRel)){
    return toast('Select a video or a picture first. Separate audio can be used to match the dictation. ');
  }
  const selected=t.cues.filter(c=>frame(c.start)<b&&frame(c.end)>a);
  const source=player.source;
  const w=source?.videoWidth||source?.naturalWidth,h=source?.videoHeight||source?.naturalHeight,[W,H]=pixels[U().aspect];
  const crop=w&&h&&Math.abs(w/h-W/H)>.015;
  const warnings=timelineWarnings({...t,cues:selected,notes:[]});
  if(crop&&t.fit!=='contain')warnings.unshift('The material is different from the project painting, and is medium-size to preview. Please confirm the integrity of the important area. ');
  if(selected.some(c=>['wipe','page'].includes(c.type)))warnings.push('The mask covers only the current negative and the actual replacements are completed at the original project. ');
  const description=(bio()?(useMatte(t)?'Use Black and gold Frame. ':'Keep the original edge. '):'')+(selected.length?'Export active effects within the constituency, hide focus, safe zone and screen tags. ':'This paragraph has no effect and will be captured using the current drawing. ');
  const extra=currentSample()?.verified?'<button class="textbtn" data-act="sampleWatch">Look back at the previous edition</button>':'';
  showModal('Export MP4 Preview',`<div class="sampleInfo"><b>${esc(t.mediaName||'Built-in Example · Mountain pass')}</b><span class="time">${tc(t.start)} — ${tc(t.end)}</span><p>${specs()} · ${b-a} frames · ${((b-a)/f).toFixed(2)} s</p></div>
    <p class="hint">${description} Save to Host“07_Output / Preview, keep the original file. </p>
    ${b-a>limit?`<label class="chk"><input type="checkbox" id="shortSample" checked>Before exporting the selection ${sampleLength()} sec, untick all selections</label>`:''}
    ${movie&&player.meta?.audio!==false?`<label class="chk"><input type="checkbox" id="sampleSound" ${bio()?'':'checked'}>Keep source sound if any)</label>`:''}
    ${t.lines.length?`<label class="chk"><input type="checkbox" id="sampleCaptions">Write subtitles to the image</label>`:''}
    ${warnings.length?'<ul class="reasons">'+warnings.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>':''}
    <div class="endbar"><button class="pri" data-act="sampleStart">${icon('film')} Start Export</button><button data-act="dismiss">Cancel</button>${extra}</div>`);
}
async function startSample(){
  if(samplePending()||S.locking)return;
  const key=clipKey(),seg=sampleSegment(),t=timeline(),short=!!$('#shortSample')?.checked,folder=S.cur,start=frame(t.start),end=Math.min(frame(t.end),short?start+sampleLength()*fps():Infinity);
  const audio=!!$('#sampleSound')?.checked,subtitles=!!$('#sampleCaptions')?.checked;
  S.locking=true;const btn=$('[data-act=sampleStart]');if(btn)btn.disabled=true;
  try{
    save();if(!await mustSave())return;
    const j=await api('renderStart',{folder,seg,start,end,audio,subtitles,short,rev:S.rev});
    sampleJobs.set(key,j);pollSample(folder,j.id,key);if(clipKey()!==key)return;closeModal(true);updateSampleStatus();
    $('#sampleStatus')?.scrollIntoView({block:'nearest'});toast('Start local export, you can continue editing. ');
  }catch(e){toast(e.message)}
  finally{S.locking=false;if(btn)btn.disabled=false}
}
async function cancelSample(){
  const key=clipKey(),j=currentSample(),folder=S.cur;if(!j||j.done)return;
  const result=await api('renderCancel',{folder,id:j.id});if(sampleJobs.get(key)?.id!==j.id)return;sampleJobs.set(key,result);if(clipKey()===key)updateSampleStatus();
}
function pollSample(folder,id,key,delay=500){
  clearTimeout(sampleTimers.get(key));
  sampleTimers.set(key,setTimeout(async()=>{
    try{
      const j=await api('renderPoll',{folder,id});
      if(sampleJobs.get(key)?.id!==id)return;
      sampleJobs.set(key,j);
      if(clipKey()===key)updateSampleStatus();
      if(!j.done)return pollSample(folder,id,key);
      sampleTimers.delete(key);
      if(clipKey()===key){
        toast(j.verified?'Sample Exported · '+j.verified.frames+' frames':j.error||j.status);
        if(j.verified)await scanOutputs();
      }
    }catch(e){
      if(delay<3000)return pollSample(folder,id,key,delay+600);
      if(clipKey()===key)toast('Could not read export progress. You can view the project preview directory. ');
    }
  },delay));
}
async function restoreSample(){
  const folder=S.cur,key=clipKey(),seg=sampleSegment(),before=currentSample();updateSampleStatus();
  if(samplePending())return;
  const j=await api('renderCurrent',{folder,seg}).catch(()=>undefined);
  if(clipKey()!==key||currentSample()!==before||j===undefined)return;
  if(j&&j.seg===seg){sampleJobs.set(key,j);if(!j.done)pollSample(folder,j.id,key)}
  else if(before?.verified)sampleJobs.delete(key);
  updateSampleStatus();
}
async function watchSample(template=false){
  const key=clipKey(),j=template?U().template:currentSample();if(!j?.rel)return;
  pauseMotion(true);const dest=fullPath(j.rel),url=await api('media',{p:dest}),v=j.verified;
  if(clipKey()!==key||(!template&&currentSample()?.id!==j.id))return;
  showModal('Samples Back',`<video id="watchSample" playsinline controls preload="auto" src="${esc(url)}"></video>
   <p class="hint">${v.width} × ${v.height} · ${v.rate} fps · ${v.frames} frames · ${v.seconds.toFixed(2)} s · ${v.audio?'Instant':'Mute'}</p>
   <div class="where"><div class="path">${esc(win(dest))}</div>${iconBtn('reveal','folder','View Output Directory','data-p="'+esc(dest)+'"')}</div>
   <div class="endbar">${j.canUse&&!j.adopted&&U().template?.id!==j.id?'<button class="pri" data-act="sampleAdopt">Select as Current Sample</button>':''}<button data-act="dismiss">Continue Edit</button><button data-act="copyExport" data-rel="${esc(j.rel)}">Copy Path</button></div>`,'filedlg');
}


async function templateBrief(){
  const q=U().template;if(!q)return '';
  if(!await FS.exists(fullPath(q.rel))||!await FS.exists(fullPath(q.recipe)))return 'The sample was selected in this period and the document needs to be repositioned. ';
  return '## Selected Samples for the Period\n'+win(fullPath(q.rel))+'\nAction Parameters '+win(fullPath(q.recipe))+'\nFollow the image style and rhythm. The text, data, lens and sound of this paragraph must still be checked against current material and oral broadcast. ';
}
async function adoptSample(){
  if(S.locking)return;
  const j=currentSample();if(!j?.canUse)return;
  S.locking=true;
  try{
    const ref=await api('sampleTemplate',{folder:S.cur,id:j.id});
    U().template=ref;j.adopted=true;
    save();await flush();await scanOutputs();closeModal(true);
    if(S.view==='motion')renderInspector();
    toast('Templated Template Step. '+(ref.skipped?'Actions across the boundaries of the constituency are kept in video only. ':''));
  }finally{S.locking=false}
}
function sampleActions(){
  const q=U().template;if(!q)return '';
  return `<div class="setSample"><button data-act="sampleView" class="textbtn">${icon('play',14)} Template for the current period</button>${q.actions?'<button class="textbtn" data-act="sampleReuse">Reuse Actions · '+q.actions+'</button>':''}</div>`;
}
async function reuseSample(){
  pauseMotion(true);
  const q=U().template,t=timeline(),project=S.cur;
  if(!q?.recipe)return;
  if(!await FS.exists(fullPath(q.recipe)))return toast('No sample parameters found. Please take the original item 06_studio Move folders together. ');
  const sheet=JSON.parse(await FS.read(fullPath(q.recipe)));
  if(t!==timeline()||S.cur!==project||S.view!=='motion')return;
  const data={duration:sheet.durationFrames/sheet.frameRate,cues:sheet.cues.map(x=>x.editor),notes:[],lines:[]};
  validateMotion(data);
  const anchor=t.start,filtered=data.cues.filter(c=>!bio()||!['title','count','spot'].includes(c.type));
  const cues=filtered.map(c=>({...c,id:uid(),start:snap(anchor+c.start),end:snap(anchor+c.end),color:bio()?'gold':c.color,unverified:c.type==='count'})).filter(c=>c.end<=t.duration+1e-6&&frame(c.start)<frame(c.end));
  if(!cues.length)return toast('Please move the entry point forward or select the corresponding project type for the remaining duration of this paragraph or the action does not apply. ');
  const overlaps=cues.filter(c=>t.cues.some(o=>o.start<c.end&&o.end>c.start));
  S.templatePaste={cues,t};
  showModal('Reuse Actions From Entry Point',`<p>From ${tc(anchor)} Start and put in ${cues.length} actions, keep existing images, oral broadcasts, and tags. Numbers need to be re-checked. Removable. </p>
    <p class="hint">${esc(cues.map(c=>presets[c.type].name+' '+tc(c.start)).join(' · '))}</p>
    ${cues.length<data.cues.length?'<p>Skipped action beyond the end of the film or does not match the current type. </p>':''}
    ${overlaps.length?'<p class="hint">of which '+overlaps.length+' One will overlap with the action already in place and can cancel and replace the entry point. </p>':''}
    <label class="chk"><input type="checkbox" id="reuseText">Bring sample titles, hand-picks and chapter text at the same time</label>
    <div class="endbar"><button class="pri" data-act="stampCues">Enter this paragraph</button><button data-act="dismiss">Cancel</button></div>`);
}
function stampCues(){
  const draft=S.templatePaste,t=timeline();if(!draft||draft.t!==t)return;
  rememberHistory();
  if(!$('#reuseText').checked)for(const c of draft.cues)if(['title','note','chapter'].includes(c.type))c.text='';
  t.cues.push(...draft.cues);t.cues.sort((a,b)=>a.start-b.start);S.templatePaste=null;
  closeModal(true);selectCue(draft.cues[0].id);toast('The action has been copied and the text of this paragraph can be filled in at node. ');
}
