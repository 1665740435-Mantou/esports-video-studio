// SPDX-FileCopyrightText: 2026 1665740435-Mantou
// SPDX-License-Identifier: MIT
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createStudio} from '../studio/host.mjs'

async function start(t) {
  const root = await mkdtemp(join(tmpdir(),'studio-api-'))
  const app = await createStudio({root})
  t.after(async()=>{await app.close();await rm(root,{recursive:true,force:true})})
  const headers = {'x-studio-key':app.key}
  const post = body=>fetch(app.origin+'/api',{method:'POST',headers,body:JSON.stringify(body)})
  const call = async body => {
    const res = await post(body)
    assert.equal(res.status,200)
    return (await res.json()).data
  }
  const dir = (await call({op:'hello'})).root+'/Projects/Card'
  return {app,call,post,dir,headers}
}

test('two simultaneous revisions allow exactly one update', async t => {
  const {call,post,dir} = await start(t)
  const p = dir+'/review.md'
  const {rev} = await call({op:'write',p,t:'draft',expected:null})
  const results = await Promise.all(['left','right'].map(t=>post({op:'write',p,t,expected:rev})))
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409])
  assert.equal((await call({op:'snapshot',p})).content,results[0].ok?'left':'right')
})

test('attachments stay intact on duplicate import, range reads use inclusive byte bounds',async t=>{
  const {app,call,dir,headers} = await start(t)
  const p = dir+'/04_Assets/probe.wav'
  const attach = body => fetch(app.origin+'/attach',{method:'POST',body,headers:{
    ...headers,'x-local-dest':encodeURIComponent(p)}})
  assert.equal((await attach('0123456789')).status,200)
  assert.equal((await attach('overwrite')).status,409)
  const url = app.origin+await call({op:'media',p})
  const get = range=>fetch(url,{headers:{range}})
  assert.equal(await (await get('bytes=2-4')).text(),'234')
  assert.equal(await (await get('bytes=-2')).text(),'89')
  for(const value of ['bytes=-','bytes=-0','bytes=10-','bytes=4-2']) {
    const response = await get(value)
    assert.equal(response.status,416,value)
    assert.equal(response.headers.get('content-range'),'bytes */10')
  }
})

test('append honours expected revisions and project writes are validated',async t=>{
  const {post,call,dir} = await start(t)
  const p = dir+'/notes.md'
  const {rev} = await call({op:'write',p,t:'opening',expected:null})
  await call({op:'append',p,t:' shot',expected:rev})
  assert.equal((await post({op:'append',p,t:' stale',expected:rev})).status,409)
  assert.equal(await call({op:'read',p}),'opening shot')
  assert.equal((await post({op:'write',p:dir+'/project.json',t:'null',expected:null})).status,400)
})
