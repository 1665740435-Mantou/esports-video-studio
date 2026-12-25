import {stat} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {localExe} from './local-tools.mjs';
// Local amplitude envelope. Return 100 peaks/s with perceptual compression.
// The PCM stream goes straight into 10 ms bins. Raw audio is never kept.
const memo=new Map();
function extract(file){
  const exe=localExe('ffmpeg');if(!exe)throw Error('No local found FFmpeg, Still manually available. ');
  return new Promise((resolve,reject)=>{
    const proc=spawn(exe,['-nostdin','-hide_banner','-v','error','-threads','2','-protocol_whitelist','file,pipe','-i',file,'-map','0:a:0','-vn','-sn','-dn','-t','86400','-af','aresample=16000:async=1:first_pts=0','-ac','1','-ar','16000','-c:a','pcm_s16le','-f','s16le','pipe:1'],{shell:false,stdio:['ignore','pipe','pipe'],windowsHide:true,timeout:600000});
    let remaining=0,carry=-1,peak=0,count=0,tail=0,reason='';
    const groups=[];let chunk=Buffer.allocUnsafe(4096);
    const append=()=>{
      chunk[tail++]=Math.min(255,Math.round(Math.sqrt(peak/32768)*255));count++;
      if(tail===chunk.length){groups.push(chunk);tail=0;chunk=Buffer.allocUnsafe(4096)}
      remaining=0;peak=0;
    };
    const eat=x=>{peak=Math.max(peak,Math.abs(x));if(++remaining===160)append()};
    proc.stdout.on('data',buf=>{
      let i=0;
      if(carry>=0&&buf.length){eat((carry|(buf[0]<<8))<<16>>16);carry=-1;i++}
      for(;i+1<buf.length;i+=2)eat(buf.readInt16LE(i));
      if(i<buf.length)carry=buf[i];
    });
    proc.stderr.on('data',buf=>{reason=(reason+buf).slice(-260)});
    proc.once('error',reject);proc.once('close',code=>{
      if(code!==0)return reject(Error('Unable to extract sound wave shape. Confirm that material has decoded tracks. '+(reason?'':' ')));
      if(remaining)append();
      if(!count)return reject(Error('No sound data available. '));
      groups.push(chunk.subarray(0,tail));
      resolve({rate:100,peaks:Buffer.concat(groups,count).toString('base64')});
    });
  });
}
export async function getPeaks(file){
  const s=await stat(file);if(!s.isFile())throw Error('Please select the media in the project first. ');
  const stamp=[s.dev,s.ino,s.size,s.mtimeMs,s.ctimeMs,100,16000].join('/');
  const cur=memo.get(file);if(cur?.stamp===stamp)return cur.value;
  const value=extract(file);memo.set(file,{stamp,value});
  if(memo.size>8)memo.delete(memo.keys().next().value);
  try{return await value}catch(e){if(memo.get(file)?.value===value)memo.delete(file);throw e}
}
