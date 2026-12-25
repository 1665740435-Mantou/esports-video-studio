import fs from 'node:fs/promises';
import {constants} from 'node:fs';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {pushProgress} from './kinetics.mjs';
import {localBrowser,browserOptions,localExe} from './local-tools.mjs';

const aspectSize={wide:[1920,1080],square:[1080,1080],tall:[1080,1920]};
const frame=(s,fps)=>Math.round(s*fps);
const tcTime=(n,fps)=>(n/fps).toFixed(9);
const idText=()=>randomBytes(8).toString('hex');
const assert=(ok,message)=>{if(!ok)throw Error(message)};
const watch=j=>assert(!j.canceled,'Cancelled export. ');
const graphNumber=x=>String(Number(x.toFixed(7)));

// FFmpeg uses one-based input indices for perspective. Generate a balanced
// lookup tree from exactly the same frame values as the live player. Constant
// intervals collapse into a single expression. No user strings enter the graph.
function lensGraph(plan){
  const {rate,start,end,cues}=plan;
  const pushes=cues.filter(c=>c.type==='push').map(c=>({...c,first:frame(c.start,rate),last:frame(c.end,rate)}));
  if(!pushes.length)return '';
  const points=[];
  let i=0;
  const add=(f,x,y,w,h)=>{
    const prev=points.at(-1);const rc=[x,y,w,h].map(graphNumber);
    if(!prev||rc.some((v,i)=>v!==prev.rc[i]))points.push({f:f-start+1,rc});
  };
  for(let f=start;f<end;){
    while(i<pushes.length&&pushes[i].last<=f)i++;
    const c=pushes[i];
    if(!c||c.first>f){add(f,0,0,1,1);f=c?c.first:end;continue}
    const s=1/(1+pushProgress(c,c.last-c.first,f-c.first)*c.zoom/100);
    const x=(1-s)*c.x/100,y=(1-s)*c.y/100;
    add(f,x,y,x+s,y+s);f++;
  }
  const tree=(axis,lo,hi)=>{
    if(hi-lo===1)return points[lo].rc[axis];
    const mid=(lo+hi)>>1,L=tree(axis,lo,mid),R=tree(axis,mid,hi);
    return L===R?L:'if(lt(in,'+points[mid].f+'),'+L+','+R+')';
  };
  const [x,y,w,h]=[0,1,2,3].map(a=>(a%2?'H':'W')+'*('+tree(a,0,points.length)+')');
  return ',perspective='+[x,y,w,y,x,h,w,h].map((s,i)=>(i%2?'y':'x')+Math.floor(i/2)+"='"+s+"'").join(':')+':eval=frame:interpolation=cubic';
}
function prepare(project,request){
  const u=project.studio,rate=u.fps,aspect=u.aspect;
  assert([24,25,30,50,60].includes(rate)&&Object.hasOwn(aspectSize,aspect),'Please check the painting and frame rate. ');
  const segmented=project.production?.mode==='segments';
  const seg=segmented?u.seg:'main',t=u.motion[seg];
  assert(t&&(!segmented||Number.isSafeInteger(seg)&&seg>=1&&seg<=12),'No time frame found. Please re-choice. ');
  const start=frame(t.start,rate),end=Math.min(frame(t.end,rate),request.short?start+rate*(u.profile==='bio'?15:30):Infinity);
  assert(start===request.start&&end===request.end&&end>start&&start>=0&&end<=frame(t.duration,rate)&&t.duration<=86400,'The selection has changed. Please open the export panel again. ');
  const scene=!t.mediaName&&t.isDemo===true;
  assert(scene||typeof t.mediaRel==='string'&&/^0[347]_[^/]+\/.+\.(mp4|mov|m4v|webm|png|webp|jpe?g)$/i.test(t.mediaRel),'Select the video or picture that you want to put in the item. The temporary preview file will not be automatically copied. ');
  const image=!scene&&/\.(png|webp|jpe?g)$/i.test(t.mediaRel);
  const intersects=c=>frame(c.start,rate)<end&&frame(c.end,rate)>start;
  const cues=t.cues.filter(intersects).sort((a,b)=>a.start-b.start);
  let last=-1;
  for(const c of cues){
    assert(['title','note','count','push','wipe','chapter','spot','page'].includes(c.type)&&['ink','gold','light'].includes(c.color)&&['left','right','center'].includes(c.side)&&['clean','soft','fast'].includes(c.ease),'Type of action not supported. ');
    assert(typeof c.text==='string'&&typeof c.unit==='string'&&['start','end','enter','exit','from','to','zoom','x','y'].every(k=>Number.isFinite(c[k]))&&c.zoom>=0&&c.zoom<=12&&c.x>=0&&c.x<=100&&c.y>=0&&c.y<=100&&c.enter>=0&&c.exit>=0,'Incorrect action position or duration. ');
    assert(c.type!=='spot'||Number.isFinite(c.size)&&c.size>=8&&c.size<=65,'Light area size is not valid. ');
    assert(c.type!=='count'||!c.unverified,'Please fill in the confirmed number before exporting. ');
    assert(!['title','note','chapter'].includes(c.type)||c.text.trim(),'Dynamic nodes with unfilled text. ');
    assert(frame(c.end,rate)>frame(c.start,rate),'There’s a movement shorter than a frame. ');
    if(c.type==='push'){assert(frame(c.start,rate)>=last,'Two more at the same time. Please adjust the range. ');last=frame(c.end,rate)}
  }
  const lines=request.subtitles?t.lines.filter(intersects).sort((a,b)=>a.start-b.start):[];
  const [width,height]=aspectSize[aspect];
  return {width,height,aspect,profile:u.profile,matte:!!(u.profile==='bio'&&aspect==='wide'&&(t.matte??(u.start!=='fix'))),rate,start,end,seg,scene,image,cues,lines,media:t.mediaRel,fit:t.fit==='contain'?'contain':'cover',audio:!!request.audio&&!scene&&!image};
}
function inspect(exe,file,j,count=false){
  return new Promise((resolve,reject)=>{
    const proc=spawn(exe,['-v','error','-protocol_whitelist','file,pipe','-of','json',...(count?['-count_frames']:[]),'-show_entries','stream=codec_type,codec_name,width,height,avg_frame_rate,start_time,duration,nb_read_frames,nb_frames:format=duration',file],{windowsHide:true,shell:false,stdio:['ignore','pipe','pipe']});
    j.process=proc;
    let out='',err='';
    proc.stdout.setEncoding('utf8');proc.stdout.on('data',s=>out+=s);proc.stderr.on('data',s=>err+=s);
    proc.on('error',reject);proc.on('close',code=>{
      j.process=null;
      if(code||err.trim())return reject(Error('Media detection failed. '+err.slice(-240)));
      try{resolve(JSON.parse(out))}catch(e){reject(e)}
    });
  });
}
// Reuse a probe until the file identity, size or modification time changes.
const probeCache=new Map();
async function mediaInfo(file,j={}){
  const s=await fs.stat(file),stamp=[s.dev,s.ino,s.size,s.mtimeMs,s.ctimeMs].join('/');
  if(!s.isFile())throw Error('Please select a local file. ');
  const known=probeCache.get(file);if(known?.stamp===stamp)return known.value;
  const bin=localExe('ffprobe');assert(bin,'No local media check tool found. ');
  const value=inspect(bin,file,j);
  probeCache.set(file,{stamp,value});
  if(probeCache.size>96)probeCache.delete(probeCache.keys().next().value);
  try{return await value}catch(e){if(probeCache.get(file)?.value===value)probeCache.delete(file);throw e}
}
export async function metadata(file){
  const info=await mediaInfo(file),v=info.streams?.find(x=>x.codec_type==='video'),a=info.streams?.some(x=>x.codec_type==='audio');
  const [x,y]=(v?.avg_frame_rate||'0/0').split('/').map(Number);
  return {audio:!!a,fps:x>0&&y>0?Number((x/y).toFixed(3)):0,codec:v?.codec_name||'',width:v?.width,height:v?.height};
}
function encoderArgs(plan,source,graph,output,overlay){
  const {rate,start,end,image,scene,audio}=plan;
  const [width,height]=plan.matte?[1824,1026]:[plan.width,plan.height];
  const length=tcTime(end-start,rate);
  const args=['-hide_banner','-nostdin','-v','error','-xerror','-progress','pipe:3','-stats_period','0.4','-filter_complex_threads','4'];
  let filters=[];
  if(!scene){
    args.push('-threads','4','-protocol_whitelist','file,pipe');
    if(image)args.push('-loop','1','-framerate',String(rate));
    else args.push('-ss',tcTime(start,rate));
    args.push('-t',length,'-i',source);
    const contain=plan.fit==='contain';
    const fit='scale='+width+':'+height+':force_original_aspect_ratio='+(contain?'decrease':'increase')+':force_divisible_by=2:flags=lanczos,'+(contain?'pad='+width+':'+height+':(ow-iw)/2:(oh-ih)/2:color=0x101717':'crop='+width+':'+height);
    const base='[0:v:0]fps='+rate+':start_time=0:round=near,'+fit+',setsar=1,format=yuv420p,tpad=stop_mode=clone:stop=1,trim=end_frame='+(end-start)+lensGraph(plan)+(plan.matte?',pad=1920:1080:48:40:color=0x111010':'');
    filters.push(base+(overlay?'[bg]':'[outv]'));
  }
  if(overlay){
    args.push('-f','image2pipe','-framerate',String(rate),'-c:v',scene?'mjpeg':'png','-threads','3','-i','pipe:0');
    filters.push(scene?'[0:v:0]format=yuv420p,setsar=1[outv]':'[bg][1:v:0]overlay=0:0:shortest=1:format=yuv420[outv]');
  }
  if(audio)filters.push('[0:a:0]aresample=48000:async=1:first_pts=0,apad=whole_dur='+length+',atrim=duration='+length+'[outa]');
  args.push('-/filter_complex',graph,'-map','[outv]');
  if(audio)args.push('-map','[outa]','-c:a','aac','-b:a','192k');else args.push('-an');
  args.push('-map_metadata','-1','-map_chapters','-1','-t',length,'-c:v','libx264','-threads','5','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-r',String(rate),'-fps_mode','cfr','-movflags','+faststart','-n',output);
  return {args,filters:filters.join(';\n')};
}
function frameSignature(f,plan){
  const rate=plan.rate;
  let signature='';
  for(const [i,c] of plan.cues.entries()){
    if(c.type==='push')continue;
    const s=frame(c.start,rate),e=frame(c.end,rate);
    if(f<s||f>=e)continue;
    const a=Math.max(frame(c.enter/1000,rate),c.type==='chapter'?frame(1.65,rate):0),b=frame(c.exit/1000,rate);
    const moving=c.type==='wipe'||c.type==='page'||f-s<a||f>=e-b;
    signature+='c'+i+'_'+(moving?f:'h')+'|';
  }
  if(plan.lines.length){
    let lo=0,hi=plan.lines.length;while(lo<hi){const m=(lo+hi)>>1;if(frame(plan.lines[m].start,rate)<=f)lo=m+1;else hi=m}
    if(lo&&frame(plan.lines[lo-1].end,rate)>f)signature+='s'+(lo-1);
  }
  return signature;
}
async function encode(j,exe,plan,source,graph,tmp){
  const {width,height,rate,start,end,scene,aspect}=plan;
  const overlay=scene||plan.matte||!!plan.lines.length||plan.cues.some(c=>c.type!=='push');
  let browser,page,proc;
  try{
    const {args,filters}=encoderArgs(plan,source,graph,tmp,overlay);
    await fs.writeFile(graph,filters,{flag:'wx'});
    watch(j);
    if(overlay){
      j.status='Prepare the picture';
      browser=await localBrowser().launch(browserOptions());j.browser=browser;watch(j);
      page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,offline:true,serviceWorkers:'block'});
      await page.route('**/*',route=>route.abort());
      await page.setContent(await fs.readFile(new URL('frames.html',import.meta.url),'utf8'));
      await page.evaluate(data=>window.setupFrame(data),{rate,aspect,cues:scene?plan.cues:plan.cues.filter(c=>c.type!=='push'),lines:plan.lines,scene,matte:plan.matte});
      await page.evaluate(()=>document.fonts.ready.then(()=>true));
    }
    watch(j);j.status='Synthetic';
    proc=spawn(exe,args,{windowsHide:true,shell:false,stdio:['pipe','ignore','pipe','pipe']});j.process=proc;
    let encErr='',closed=false,streamError;
    proc.stderr.on('data',s=>{encErr=(encErr+s).slice(-1200)});
    proc.stdio[3].on('data',chunk=>{const m=/\bframe=(\d+)/.exec(chunk.toString());if(m)j.frame=Math.max(j.frame,Math.min(j.total,Number(m[1])))});
    proc.stdin.on('error',e=>{streamError=e});
    const done=new Promise((resolve,reject)=>{proc.once('error',reject);proc.once('close',code=>{closed=true;resolve(code)})});
    done.catch(()=>{});
    if(overlay){
      let prev,buf;const cache=new Map();
      const ss=scene?{type:'jpeg',quality:97}:{type:'png',omitBackground:true};
      for(let f=start;f<end;f++){
        watch(j);
        if(closed||streamError)break;
        const key=scene?String(f):frameSignature(f,plan);
        if(prev!==key){
          buf=cache.get(key);
          if(!buf){
            await page.evaluate(n=>window.showFrame(n),f);
            buf=await page.screenshot(ss);
            if(!scene&&(key===''||key.endsWith('_h|'))&&cache.size<16)cache.set(key,buf);
          }
          prev=key;
        }
        try{
          if(!proc.stdin.write(buf))await Promise.race([once(proc.stdin,'drain'),done]);
        }catch(e){streamError=e;break}
        j.frame=Math.max(j.frame,f-start+1);
      }
    }
    proc.stdin.end();
    const result=await done;watch(j);
    assert(result===0&&!streamError,'Synthetic Disruption. '+(encErr.trim()||streamError?.message||'Check local files, please. '));
    j.process=null;
  }finally{
    if(proc&&proc.exitCode==null)proc.kill();
    j.process=null;
    await browser?.close().catch(()=>{});j.browser=null;
  }
}
export function exporter({load,target,rootURL}){
  const jobs=new Map();
  const active=()=>Array.from(jobs.values()).find(j=>!j.done);
  const describe=j=>({id:j.id,seg:j.seg,status:j.status,frame:j.frame,total:j.total,done:j.done,canceled:j.canceled,error:j.error,rel:j.rel,verified:j.verified,canUse:!!j.recipe,adopted:!!j.adopted});
  // Restore only exact segment names from the app's local export folder.
  async function lastSegmentPreview(folder,seg){
    if(!Number.isInteger(seg)||seg<1||seg>12)return null;
    const base=rootURL+'/Projects/'+folder+'/',sub='07_Output/Preview/';
    const previews=await fs.readdir(await target(base+sub),{withFileTypes:true}).catch(()=>[]);
    const list=[];
    for(const file of previews){
      if(!file.isFile())continue;
      const m=/^Segment([1-9]\d?)_Preview_F(\d+)-(\d+)_([a-f0-9]{6})\.mp4$/.exec(file.name);
      if(!m||+m[1]!==seg||+m[3]<=+m[2])continue;
      const rel=sub+file.name;
      try{
        const src=await target(base+rel),s=await fs.stat(src);
        if(s.size)list.push({src,rel,time:s.mtimeMs,total:+m[3]-m[2],key:m[4]});
      }catch{}
    }
    for(const row of list.sort((a,b)=>b.time-a.time)){
      try{
        const streams=(await mediaInfo(row.src)).streams,v=streams.find(x=>x.codec_type==='video'),a=streams.find(x=>x.codec_type==='audio');
        const [x,y]=v.avg_frame_rate.split('/').map(Number),rate=x/y;
        if(v.codec_name!=='h264'||![24,25,30,50,60].includes(rate)||+v.nb_frames!==row.total||!(Math.abs(+v.duration*rate-row.total)<.06))continue;
        return {id:'disk-'+row.key,seg,status:'Last Sample',done:true,total:row.total,frame:row.total,rel:row.rel,restored:true,
          verified:{width:v.width,height:v.height,rate,frames:row.total,seconds:+v.duration,audio:!!a},canUse:false};
      }catch{}
    }
    return null;
  }
  async function render(j,plan,folder){
    const dir=rootURL+'/Projects/'+folder;
    const rel='07_Output/Preview/'+(plan.seg==='main'?'':'Segment'+plan.seg+'_')+(plan.scene?'Example':'Preview')+'_F'+plan.start+'-'+plan.end+'_'+j.id.slice(0,6)+'.mp4';
    const out=await target(dir+'/'+rel),parent=path.dirname(out),graph=path.join(parent,'.filter-'+j.id+'.txt'),tmp=path.join(parent,'.preview-'+j.id+'.mp4');
    const ff=localExe('ffmpeg'),fp=localExe('ffprobe');
    assert(ff&&fp,'Not found FFmpeg and FFprobe. Preview and action sheets are still available. ');
    await fs.mkdir(parent,{recursive:true});watch(j);
    try{
      let source,stamp;
      if(!plan.scene){
        source=await target(dir+'/'+plan.media);const s=await fs.stat(source);
        assert(s.isFile()&&s.size>0,'Could not close temporary folder: %s. ');
        stamp=[s.size,s.mtimeMs];
        const src=await mediaInfo(source,j);watch(j);
        assert(src.streams.some(x=>x.codec_type==='video'),'Please select a video or static picture. ');
        plan.audio=plan.audio&&src.streams.some(x=>x.codec_type==='audio');
      }
      await encode(j,ff,plan,source,graph,tmp);watch(j);j.status='Check Output';
      const info=await inspect(fp,tmp,j,true);watch(j);
      const v=info.streams.find(x=>x.codec_type==='video'),a=info.streams.find(x=>x.codec_type==='audio');
      assert(v?.codec_name==='h264'&&v.width===plan.width&&v.height===plan.height&&+v.nb_read_frames===j.total&&v.avg_frame_rate===plan.rate+'/1'&&Math.abs(+v.duration-j.total/plan.rate)<=.001,'Output frame numbers or specifications are not consistent with the selection, and have not been delivered. Please check the material for a long time. ');
      assert(!plan.audio||a?.codec_name==='aac'&&Math.abs(+a.duration-+v.duration)<.055,'Output sound does not match video duration. ');
      if(source){
        const s=await fs.stat(await target(dir+'/'+plan.media));
        assert(s.size===stamp[0]&&s.mtimeMs===stamp[1],'Change of original film during export, please re-select and try again. ');
      }
      watch(j);await fs.link(tmp,out);
      j.rel=rel;j.verified={width:v.width,height:v.height,rate:plan.rate,frames:j.total,seconds:Number(v.duration),audio:!!a};
      if(!plan.scene){
        const {rate,start,end,width,height,profile}=plan,stamp=await fs.stat(out);
        j.stamp={size:stamp.size,mtime:stamp.mtimeMs};
        const included=plan.cues.filter(c=>frame(c.start,rate)>=start&&frame(c.end,rate)<=end);
        j.recipe={format:'video-desk/motion-1',profile,frameRate:rate,durationFrames:end-start,size:[width,height],source:rel,fit:plan.fit,matte:!!plan.matte,issues:[],lines:[],
          frameConvention:'zero-based, start inclusive, end exclusive',skipped:plan.cues.length-included.length,
          cues:included.map(c=>{
            const first=frame(c.start,rate)-start,last=frame(c.end,rate)-start;
            return {type:c.type,start:first,endExclusive:last,editor:{...c,start:first/rate,end:last/rate}};
          })};
      }
      j.frame=j.total;j.status='Exported';j.complete=true;
    }finally{await fs.unlink(graph).catch(()=>{});await fs.unlink(tmp).catch(()=>{})}
  }
  return {
    active,
    async request(q){
      const {folder,op,id}=q;
      if(op==='renderStart'){
        assert(!active(),'Another sample is being exported. ');
        const project=await load(folder,q.rev);
        const plan=prepare(project,q);
        assert(!active(),'Another sample is being exported. ');
        for(const [k,j] of jobs)if(j.done&&Date.now()-j.ended>3600000)jobs.delete(k);
        assert(q.seg===undefined||q.seg===plan.seg,'The item has been switched. Please reconfirm the current segment. ');
        const job={id:idText(),folder,seg:plan.seg,status:'Checking material',frame:0,total:plan.end-plan.start,done:false,canceled:false};
        jobs.set(job.id,job);
        render(job,plan,folder).catch(e=>{job.error=job.canceled?'':e.message;job.status=job.canceled?'Canceled':'Not Exported'}).finally(()=>{job.done=true;job.ended=Date.now()});
        return describe(job);
      }
      if(op==='renderCurrent'){
        const seg=q.seg??'main';
        if(typeof folder!=='string'||/[\\/]/.test(folder))return null;
        const j=Array.from(jobs.values()).reverse().find(x=>x.folder===folder&&x.seg===seg&&(!x.done||x.verified));
        if(j&&!j.done)return describe(j);
        if(j?.verified&&j.rel){
          const file=await target(rootURL+'/Projects/'+folder+'/'+j.rel);
          const s=await fs.stat(file).catch(()=>null);
          if(s&&(!j.stamp||s.size===j.stamp.size&&s.mtimeMs===j.stamp.mtime))return describe(j);
        }
        return lastSegmentPreview(folder,seg);
      }
      const j=jobs.get(id);assert(j&&folder===j.folder,'No export found. ');
      if(op==='sampleTemplate'){
        assert(j.done&&j.complete&&j.recipe,'Select a sample of completed and using project material. ');
        if(j.adopted)return j.adopted;
        assert(!j.adopting,'This is a sample being archived. ');
        j.adopting=true;
        try{
          const dir=rootURL+'/Projects/'+folder,src=await target(dir+'/'+j.rel),s=await fs.stat(src);
          assert(s.size===j.stamp.size&&s.mtimeMs===j.stamp.mtime,'The exported sample has been changed. Please recheck it. ');
          const suffix=String(Date.now())+'_'+id.slice(0,4),rel='07_Output/Preview/Selected Templates_'+suffix+'.mp4',recipe='06_studio/Sample Parameters_'+suffix+'.json';
          const out=await target(dir+'/'+rel),sheet=await target(dir+'/'+recipe);
          await fs.mkdir(path.dirname(out),{recursive:true});await fs.mkdir(path.dirname(sheet),{recursive:true});
          await fs.writeFile(sheet,JSON.stringify({...j.recipe,source:rel},null,2),{flag:'wx'});
          try{await fs.copyFile(src,out,constants.COPYFILE_EXCL)}catch(e){await fs.unlink(sheet).catch(()=>{});throw e}
          j.adopted={id:j.id,rel,recipe,profile:j.recipe.profile,verified:j.verified,actions:j.recipe.cues.length,skipped:j.recipe.skipped};
          return j.adopted;
        }finally{j.adopting=false}
      }
      if(op==='renderCancel'&&!j.done&&!j.complete){j.canceled=true;j.status='Canceling';j.process?.kill();j.browser?.close().catch(()=>{})}
      return describe(j);
    }
  };
}
