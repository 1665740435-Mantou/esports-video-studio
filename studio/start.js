// Keep selected files in the form, never in the saved project JSON.
const starters=new WeakMap();
const startupTypes={
  script:{accept:'.txt,.md,.markdown',title:'Select Final',hint:'TXT or Markdown'},
  voice:{accept:'.mp3,.m4a,.wav,.aac,.flac,.ogg',title:'Select Sound',hint:'Audio copy to current sound directory'},
  fix:{accept:'.mp4,.m4v,.mov,.webm,.jpg,.jpeg,.webp,.png',title:'Select a video or a picture',hint:'Selectable provisional preview, save original'}
};
function starterMarkup(){
  return `<div class="starter" hidden><input type="file" class="starterFile" hidden>
    <div class="starterRow"><button type="button" data-act="starterPick">${icon('plus')} <b></b></button><span class="starterName"></span><button data-act="starterClear" type="button" class="textbtn" hidden>Remove</button></div>
    <label class="chk starterOption" hidden><input name="copyStarter" type="checkbox" checked>Copy to local item. Continue previewing next time open</label></div>`;
}
function showStarter(f){
  const el=f.querySelector('.starter');if(!el)return;
  const kind=f.start.value,rule=startupTypes[kind];
  let file=starters.get(f);
  if(file&&kindFor(file)!==kind){starters.delete(f);file=null}
  el.hidden=!rule;
  if(!rule)return;
  el.querySelector('.starterFile').accept=rule.accept;
  el.querySelector('b').textContent=file?'Replacement':rule.title;
  const nm=el.querySelector('.starterName');
  nm.textContent=file?file.name+' · '+(file.size<1024?file.size+' B':file.size<1048576?(file.size/1024).toFixed(1)+' KB':(file.size/1048576).toFixed(2)+' MB'):rule.hint+' · Could be added later';
  nm.title=file?.name||'';
  el.querySelector('[data-act=starterClear]').hidden=!file;
  el.querySelector('.starterOption').hidden=!(file&&kind==='fix');
}
function kindFor(file){
  const ext='.'+file.name.split('.').at(-1).toLowerCase();
  return Object.keys(startupTypes).find(k=>startupTypes[k].accept.split(',').includes(ext));
}
function selectStarter(f,file){
  const kind=kindFor(file);
  if(!kind||!file.size)return toast('Select valid scripts, audio, videos or pictures. ');
  if(kind==='script'&&file.size>24*1024*1024)return toast('Scripts exceeded 24 MB, Import with the following entries. ');
  const previous=starters.get(f),input=f.elements.newname;
  if(!input.value.trim()||previous&&input.value===f.dataset.autoName){
    let base=file.name.replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|\x00-\x1f]/g,' ').replace(/^\.+|\.+$/g,'').trim().slice(0,74);
    const name=freeName(validName(base)?base:'Video projects');
    input.value=name;f.dataset.autoName=name;
  }
  f.start.value=kind;starters.set(f,file);updateProjectHint(f);
}
function starterForm(){
  return $('#modal[open] form[data-form=create]:not([data-importing])')||(!$('#modal').open&&$('.homewrap form[data-form=create]'));
}
document.addEventListener('dragover',e=>{
  if(!Array.from(e.dataTransfer?.types||[]).includes('Files'))return;
  const f=starterForm();
  if(f){e.preventDefault();f.classList.add('fileHover')}
});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget){const f=starterForm();if(f)f.classList.remove('fileHover')}});
document.addEventListener('drop',e=>{
  const f=starterForm();if(!f)return;
  e.preventDefault();f.classList.remove('fileHover');
  if(e.dataTransfer?.files?.length!==1)return toast('New items are selected by one document and other materials are built and added. ');
  selectStarter(f,e.dataTransfer.files[0]);
});
async function submitProject(f){
  if(f.hasAttribute('data-importing'))return createProject(f.newname.value,{},S.pendingImport);
  const options=fromForm(f),file=starters.get(f),copyFile=!!f.elements.copyStarter?.checked;
  if(file&&options.start==='voice'&&!validName(file.name))return toast('The sound file is too long. Please change the name to a short one. ');
  if(!await createProject(f.newname.value,options)||!file)return;
  const name=S.cur,folder=projDir(name);
  try{
    if(options.start==='fix'){
      onLocalFile(file);return await useLocalFile(copyFile);
    }
    S.locking=true;
    if(options.start==='script'){
      const text=(await file.text()).replace(/^\uFEFF/,'');
      if(!text.trim()||text.includes('\0'))throw Error('Finalised as empty or unreadable by encoding, choose UTF-8 File. ');
      await FS.write(folder+'/02_Script/Final script.md',text,null);toast('Imported final, original text retained. ');
    }else if(options.start==='voice'){
      const rel='03_Voiceover/'+file.name;
      toast('Copying local feed…');
      await api('attach',{p:folder+'/'+rel},{file});
      Object.assign(timeline(),{mediaName:file.name,mediaRel:rel,intentAll:true,panel:'lines'});save();
      toast('Imported sound matching to the mouth. ');
    }
    await scanOutputs();refreshFiles();
  }catch(e){toast('Project created, file to be added. '+e.message)}
  finally{S.locking=false}
}
function startHelp(){
  showModal('Workstation Usage',`<div class="howTo">
    <h3>There’s already a video in there</h3>
    <p>Drag files into a new project page or select ” Only existing video ” . Copying to the project can continue several times, while temporary previews are suitable for first viewing → Full Display”. </p>
    <h3>Relocation, retain the rest</h3>
    <p>Play or pause with space, arrow key to frame, hold Shift Move at once 10 Frame. Press I Set Points, O Set Point, Press M Marks the current frame. Clicking the time code allows you to enter the seconds or minutes, seconds, frames. The frame at the point of entry is not counted in the selection. </p>
    <p>The review is done. </p>
    <h3>Subtitles, action and samples</h3>
    <p>Import subtitles on ” oral ” and click on location after searching the original sentence. Select the movement in the selection area and click on the image to move the focus. Modify the entry point to ” Apply the selection ” . Export the sample to cost machine MP4, Motion-acting card to keep adjustable parameters. </p>
    <h3>General video and character ambition</h3>
    <p>The generic video can change the frame and frame 60 fps, 15 Second samples, peer-to-peer sign and no match. Press / You can search the process. </p>
    <h3>This is the file and handover</h3>
    <p>The items, scripts, media and progress are on this machine. Export progress without audio video, and the entire migration is done by copying the project folder. Generate the handover sheet and write only local files. Click and confirm running AI The tool is only available when the task and account size are available. </p>
    <div class="endbar"><button data-act="dismiss" class="pri">Okay</button>${S.proj?'<button data-act="projects">Project and backup</button>':''}</div></div>`);
}
