// SPDX-FileCopyrightText: 2026 1665740435-Mantou
// SPDX-License-Identifier: MIT
import {createStudio} from '../studio/host.mjs'
import {mkdtemp, readFile, rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'

// Produce a one-second calibration card in a new workspace. No existing project is read.
const root = await mkdtemp(join(tmpdir(), 'studio-calibration-'))
let app
try {
  app = await createStudio({root})
  const headers = {'x-studio-key':app.key}
  async function api(op, fields={}) {
    const res = await fetch(app.origin+'/api',{method:'POST',headers,body:JSON.stringify({op,...fields})})
    const {data,error} = await res.json()
    assert.equal(res.status,200,error)
    return data
  }
  const folder = 'Calibration'
  const dir = (await api('hello')).root+'/Projects/'+folder
  const rel = '04_Assets/card.mp4'
  const file = join(root,'input.mp4')
  execFileSync('ffmpeg',['-v','error','-nostdin','-f','lavfi','-i',
    'color=c=0x16364d:s=640x360:r=24:d=1,drawbox=x=60:y=64:w=520:h=232:c=0x58dbb6:t=6',
    '-f','lavfi','-i','anullsrc=r=48000:cl=mono:d=1','-c:v','libx264','-c:a','aac',file])
  const attached = await fetch(app.origin+'/attach',{method:'POST',
    headers:{...headers,'x-local-dest':encodeURIComponent(dir+'/'+rel)},body:await readFile(file)})
  assert.equal(attached.status,200)
  const meta = await api('metadata',{p:dir+'/'+rel})
  assert.equal(meta.fps,24)
  const wave = await api('peaks',{p:dir+'/'+rel})
  assert.equal(wave.rate,100)
  assert.ok(Buffer.from(wave.peaks,'base64').length>=100)
  const lines = [{start:0,end:1,text:'Calibration / 24 fps'}]
  const main = {start:0,end:1,duration:1,mediaName:'card.mp4',mediaRel:rel,cues:[],lines}
  const project = {name:folder,stages:{},thread:[],studio:{fps:24,aspect:'wide',profile:'news',motion:{main}}}
  const {rev} = await api('write',{p:dir+'/project.json',t:JSON.stringify(project),expected:null})
  let job = await api('renderStart',{folder,rev,start:0,end:24,audio:true,subtitles:true})
  for (let n=0; !job.done && n<300; n++) {
    await sleep(200)
    job = await api('renderPoll',{folder,id:job.id})
  }
  if (!job.done) await api('renderCancel',{folder,id:job.id})
  assert.ok(job.verified,job.error || 'Export timed out')
  assert.equal(job.verified.frames,24)
  assert.equal(job.verified.audio,true)
  const adopted = await api('sampleTemplate',{folder,id:job.id})
  const sheet = JSON.parse(await api('read',{p:dir+'/'+adopted.recipe}))
  assert.equal(sheet.durationFrames,24)
  console.log(JSON.stringify({input:meta,output:job.verified,recipeFrames:sheet.durationFrames}))
} finally {
  await app?.close()
  await rm(root,{recursive:true,force:true,maxRetries:4})
}
