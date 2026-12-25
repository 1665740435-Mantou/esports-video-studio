import http from 'node:http';
import {getPeaks} from './peaks.mjs';
import {exporter,metadata} from './render.mjs';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes,createHash} from 'node:crypto';
import {spawn} from 'node:child_process';

import {pipeline} from 'node:stream/promises';

import {once} from 'node:events';

export const BASE=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const token=()=>randomBytes(24).toString('base64url');
const hash=s=>createHash('sha256').update(s).digest('hex');
const no=(msg,code=400)=>{throw Object.assign(new Error(msg),{httpStatus:code})};
const isMissing=e=>e.code==='ENOENT';
const stat=async p=>fs.lstat(p).catch(e=>{if(isMissing(e))return null;throw e});
const validPart=s=>typeof s==='string' && s.length>0 && s.length<=190 && !/[\\/:*?"<>|\x00-\x1f]/.test(s) && !/[. ]$/.test(s) && !/^(con|nul|aux|prn|com\d|lpt\d)(\.|$)/i.test(s);
const textFile=/\.(?:md|txt|srt|vtt|csv|json|tsv|log)$/i;
const mime={mp4:'video/mp4',mov:'video/quicktime',m4v:'video/mp4',webm:'video/webm',ogg:'audio/ogg',mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',aac:'audio/aac',flac:'audio/flac',jpeg:'image/jpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp'};
const mediaType=p=>Object.hasOwn(mime,path.extname(p).slice(1).toLowerCase()) ? mime[path.extname(p).slice(1).toLowerCase()]:null;
const localPath=dir=>dir.replaceAll('\\','/');
async function entries(d){return fs.readdir(d,{withFileTypes:true}).catch(e=>{if(isMissing(e))return [];throw e})}
async function safeRoot(d) {
  await fs.mkdir(d,{recursive:true});
  const s=await fs.lstat(d);
  if(!s.isDirectory() || s.isSymbolicLink()) no('The workspace requires a real folder. ');
  return fs.realpath(d);
}
async function atomic(p,text) {
  const t=path.join(path.dirname(p),'.write-'+token()+'.tmp');
  try {await fs.writeFile(t,text,{flag:'wx',encoding:'utf8',flush:true}); await fs.rename(t,p)}
  catch(e){await fs.unlink(t).catch(()=>{});throw e}
}
async function readBody(req) {
  const bufs=[];let bytes=0;
  for await (const b of req){bytes+=b.length;if(bytes>32*1024*1024) no('This text is too big. Please process it in batches. ',413);bufs.push(b)}
  try {return JSON.parse(Buffer.concat(bufs).toString())}catch{no('Request format error')}
}
function response(res,data,code=200){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))}
export async function createStudio({root=path.join(BASE,'workspace')}={}){
  root=await safeRoot(root);
  const key=token(),rootURL=localPath(root), media=new Map(),locks=new Map();
  let lastSeen=Date.now(),origin,preventShutdown=0;
  async function serial(k,fn){
    const old=locks.get(k)||Promise.resolve();
    const next=old.then(fn,fn);locks.set(k,next);
    try{return await next}finally{if(locks.get(k)===next)locks.delete(k)}
  }
  async function target(p,allowRoot=false){
    if(typeof p!=='string'||!p.startsWith(rootURL+'/'))no('The path is not in the workspace. ');
    const parts=p.slice(rootURL.length+1).replace(/\/$/,'').split('/');
    if(!parts.every(validPart)||!['Projects','_Settings'].includes(parts[0]))no('Paths are not compliant. Use relative paths within the project. ');
    if(!allowRoot&&parts.length<2)no('Please specify the file. ');
    let f=root;
    for(const part of parts){
      f=path.join(f,part);
      const s=await stat(f);
      if(s?.isSymbolicLink()||(s?.isFile()&&s.nlink>1))no('Skipped the link. Select the entity file in the item. ');
    }
    return f;
  }
  async function read(p) {
    if(!textFile.test(p))no('Only open scripts, lists, time axes and records are supported. ');
    const s=await fs.stat(p);
    if(!s.isFile()||s.size>24*1024*1024)no('Please select a less than 24 MB Text file s. ');
    return (await fs.readFile(p,'utf8')).replace(/^\uFEFF/,'');
  }
  async function write(p,t,expected,append=false){
    if(!textFile.test(p)||typeof t!=='string')no('Only text files from the workstation are allowed. ');
    if(Buffer.byteLength(t)>24*1024*1024)no('This document will exceed 24 MB, The old version is retained. Please delete or create another item, and unsaved changes can be exported for backup. ',413);
    return serial(p.toLocaleLowerCase(),async()=>{
      await fs.mkdir(path.dirname(p),{recursive:true});
      const existing=await stat(p);
      if(expected===null&&existing)no('The same name file already exists. Please change the name. ',409);
      const project=path.basename(p)==='project.json';
      let previous;
      if(existing&&(project||typeof expected==='string')) {
        previous=await read(p);
        if(typeof expected==='string'&&hash(previous)!==expected)no('The item has been changed elsewhere, and the current change is still being kept. Please export a backup before reloading. ',409);
      }else if(!existing&&typeof expected==='string') no('Original file moved. Export backup first. ',409);
      if(append){
        if(project)no('Save the whole project as JSON.')
        if((existing?.size||0)+Buffer.byteLength(t)>24*1024*1024)no('Text exceeds 24 MB.',413)
        await fs.appendFile(p,t)
        return true
      }
      if(project){
        let data;
        try{data=JSON.parse(t)}catch{no('Error in the format of the project file')}
        if(!data?.name||!data.stages||!Array.isArray(data.thread))no('Project data incomplete. ');
        if(previous&&previous!==t){
          const dir=path.dirname(p),bak=path.join(dir,'.history');
          if((await stat(bak))?.isSymbolicLink())no('Backup location cannot be a link. ');
          await fs.mkdir(bak,{recursive:true});
          const old=(await entries(bak)).filter(x=>x.isFile() && /^project-\d{13}\.json$/.test(x.name)).map(x=>x.name).sort().reverse();
          if(!old.length||Date.now()-Number(old[0].slice(8,21))>60000) {
            await atomic(path.join(bak,'project-'+Date.now()+'.json'),previous);
            for(const name of old.slice(11))await fs.unlink(path.join(bak,name)).catch(()=>{});
          }
        }
      }
      if(previous!==t)await atomic(p,t);
      return {rev:hash(t),mtime:(await fs.stat(p)).mtimeMs};
    });
  }
  function detect(){
    return Object.fromEntries(['gpt','claude','gemini'].map(k=>[k,{path:'',localProxy:false,state:'missing'}]));
  }
  async function findMedia(parent,base,out,depth=0) {
    if(depth>5||out.length>=500)return;
    for(const d of await entries(parent)){
      if(out.length>=500)break;
      if(d.name.startsWith('.')||!validPart(d.name)||d.name==='node_modules'||d.isSymbolicLink())continue;
      const p=path.join(parent,d.name);
      if(d.isDirectory())await findMedia(p,base,out,depth+1);
      else if(d.isFile()&&mediaType(p))out.push(localPath(path.relative(base,p)));
    }
  }
  const samples=exporter({rootURL,target,load:async(folder,rev)=>{
    if(!validPart(folder))no('Please select the valid items first. ');
    const raw=await read(await target(rootURL+'/Projects/'+folder+'/project.json'));
    if(hash(raw)!==rev)no('The item has been modified. Save it first and export it. ',409);
    return JSON.parse(raw);
  }});
  async function api(q){
    const {op,p,t}=q;
    if(op==='hello')return {root:rootURL,agents:await detect(),runs:false};
    if(op==='detect')return detect();
    if(op==='ping')return true;
    if(['renderStart','renderPoll','renderCurrent','renderCancel','sampleTemplate'].includes(op))return samples.request(q);
    if(['claudePreflight','start','poll','stop'].includes(op))no('Show version only supports local editing. ');
    if(op==='scan'){
      if(!Array.isArray(q.paths)||q.paths.length>800)no('There’s an error in the number of paths. ');
      const o=[];
      for(const a of q.paths){
        const f=await target(a),s=await stat(f);
        if(!s){o.push(false);continue}
        if(a.endsWith('/')){
          const skip=a.includes('/03_Voiceover/')?/\.(mp3|wav|m4a|aac|flac|ogg|mp4|mov|webm)$/i:a.includes('/07_Output/')?/\.(mp4|mov|m4v|webm|mkv|avi)$/i:a.includes('/04_Assets/')?/\.(mp4|mov|m4v|webm|mkv|avi|jpeg|jpg|png|webp|svg)$/i:null;
          const contains=async (dir,level=0)=>{ for(const e of await entries(dir)){
            if(e.name.startsWith('.')||e.name==='node_modules'||e.isSymbolicLink())continue;
            if(e.isFile()&&(!skip||skip.test(e.name))&&(await stat(path.join(dir,e.name)))?.size)return true;
            if(level<3&&e.isDirectory()&&await contains(path.join(dir,e.name),level+1))return true;
          }return false};
          o.push(s.isDirectory()&&await contains(f));
        }else o.push(s.isFile()&&s.size>0);
      }return o;
    }
    const f=await target(p,['ls','mkdir','open'].includes(op));
    if(op==='ls')return (await entries(f)).filter(e=>!e.isSymbolicLink()&&validPart(e.name)&&!e.name.startsWith('.')).map(e=>({name:e.name,dir:e.isDirectory()}));
    if(op==='mkdir'){await fs.mkdir(f,{recursive:true});return true}
    if(op==='newdir'){if(!/^Projects\/[^/]+$/.test(localPath(path.relative(root,f))))no('Select the folder for the items. ');await fs.mkdir(f);return true}
    if(op==='exists')return !!await stat(f);
    if(op==='mtime')return (await stat(f))?.mtimeMs||0;
    if(op==='read')return read(f);
    if(op==='snapshot'){const content=await read(f);return {content,rev:hash(content),mtime:(await fs.stat(f)).mtimeMs}}
    if(op==='write'||op==='append')return write(f,t,q.expected,op==='append');
    if(op==='open'){
      const s=await stat(f);if(!s)no('File does not exist. ');
      const parent=s.isDirectory()?f:path.dirname(f);
      const explorer=path.join(process.env.SystemRoot||'C:\\Windows','explorer.exe');
      const child=spawn(explorer,[parent],{shell:false,windowsHide:true,detached:true,stdio:'ignore'});
      child.on('error',()=>{});child.unref();return true;
    }
    if(op==='mediaList'){
      const out=[];
      if(!/^Projects\/[^/]+$/.test(localPath(path.relative(root,f))))no('Select the item. ');
      for(const sub of ['07_Output','04_Assets','03_Voiceover'])await findMedia(await target(p+'/'+sub),f,out);
      return out;
    }
    if(op==='peaks'){if(!/^(audio|video)\//.test(mediaType(f)))no('Please select audio or video. ');return getPeaks(f)}
    if(op==='metadata'){if(!mediaType(f))no('Unsupported Media. ');return metadata(f)}
    if(op==='media'){
      if(!mediaType(f)||!(await stat(f))?.isFile())no('This media file cannot be opened. ');
      const id=token();media.set(id,p);if(media.size>100)media.delete(media.keys().next().value);return '/m/'+id;
    }
    if(op==='history'){
      if(!/^Projects\/[^/]+$/.test(localPath(path.relative(root,f))))no('Select the item. ');
      return (await entries(await target(p+'/.history'))).filter(e=>e.isFile()&&/^project-\d{13}\.json$/.test(e.name)).map(e=>e.name).sort().reverse();
    }
    no('Requests not supported. ');
  }
  async function streamMedia(req,res,id){
    const p=media.get(id);if(!p)no('Please re-select the media. ',404);
    const f=await target(p),s=await fs.stat(f);const total=s.size;
    const h={'Content-Type':mediaType(f),'Accept-Ranges':'bytes'};
    let start=0,end=total-1;
    if(req.headers.range){
      const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      start=m?.[1]?Number(m[1]):Math.max(0,total-Number(m?.[2]));
      if(m?.[1]&&m?.[2])end=Math.min(end,Number(m[2]));
      if(!m||(!m[1]&&!m[2])||!Number.isSafeInteger(start)||start<0||start>end){res.writeHead(416,{'Content-Range':'bytes */'+total});res.end();return}
      h['Content-Range']='bytes '+start+'-'+end+'/'+total;
    }
    res.writeHead(req.headers.range?206:200,{...h,'Content-Length':end-start+1});
    if(req.method==='HEAD'||!total)return res.end();
    await pipeline(createReadStream(f,{start,end}),res);
  }
  async function storeFile(req,res){
    const p=decodeURIComponent(req.headers['x-local-dest']||''),f=await target(p);
    if(!/^Projects\/[^/]+\/(?:0[1-8]_[^/]+)\//.test(localPath(path.relative(root,f)))||(!mediaType(p)&&!textFile.test(p)))no('This format should be placed in the project folder. ');
    if(await stat(f))no('File already exists with the same name. Please change the name to protect the original file or process it directly in the folder. ',409);
    await fs.mkdir(path.dirname(f),{recursive:true});
    const tmp=path.join(path.dirname(f),'.input-'+token()+'.tmp');
    const handle=await fs.open(tmp,'wx');
    let bytes=0;
    try{
      for await(const data of req){
        bytes+=data.length;
        if(textFile.test(p)&&bytes>24*1024*1024)no('Text More than 24 MB, Not Imported. ');
        await handle.writeFile(data);
      }
      if(!bytes)no('Empty file not imported. ');
      await handle.sync();await handle.close();
      await fs.link(tmp,f);
      response(res,{data:bytes});
    }finally{await handle.close().catch(()=>{});await fs.unlink(tmp).catch(()=>{})}
  }
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'");
    const {url,method,headers}=req;
    try{
      if('http://'+headers.host!==origin||(headers.origin&&headers.origin!==origin)||headers['sec-fetch-site']==='cross-site')no('For this machine workstation only. ',403);
      if(url==='/'&&method==='GET'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(await fs.readFile(path.join(BASE,'studio','app.html')));return}
      if(url==='/favicon.ico'){res.writeHead(204);res.end();return}
      if(url?.startsWith('/m/')&&['GET','HEAD'].includes(method))return await streamMedia(req,res,url.slice(3));
      if(headers['x-studio-key']!==key||method!=='POST')no('Connection disabled. Double click to open the workstation. ',403);
      lastSeen=Date.now();preventShutdown++;
      try{
        if(url==='/attach')return await storeFile(req,res);
        if(url!=='/api')no('Address does not exist. ',404);
        const q=await readBody(req);
        response(res,{data:await api(q)});
      }finally{preventShutdown--}
    }catch(e){
      if(res.headersSent||res.destroyed){res.end();return}
      const msg=({ENOENT:'File or directory not found. ',EEXIST:'The project or filename already exists. Please change the name. ',EACCES:'No read-write permissions. ',ENOSPC:'Disk space is insufficient. ',EPERM:'File is occupied or without write permission. '})[e.code]||e.message;
      response(res,{error:msg},e.httpStatus||500);
    }
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  origin='http://127.0.0.1:'+server.address().port;
  const close=async()=>{clearInterval(guard);server.closeAllConnections();await new Promise(r=>server.close(r))};
  const guard=setInterval(()=>{
    const now=Date.now();
    if(!samples.active()&&!preventShutdown&&now-lastSeen>900000)close();
  },60000);guard.unref();
  return {origin,key,url:origin+'/#'+key,close,root};
}
