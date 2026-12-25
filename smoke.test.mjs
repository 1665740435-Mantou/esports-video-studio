import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createStudio} from './studio/host.mjs'

test('Stale edits cannot overwrite a newer replay note',async t=>{
  const root=await mkdtemp(join(tmpdir(),'studio-test-'))
  const app=await createStudio({root})
  t.after(async()=>{await app.close();await rm(root,{recursive:true,force:true})})
  const api=async body=>{
    const res=await fetch(app.origin+'/api',{method:'POST',headers:{
      'content-type':'application/json','x-studio-key':app.key
    },body:JSON.stringify(body)})
    const {data,error}=await res.json()
    return {data,error,status:res.status}
  }
  assert.match(await (await fetch(app.origin)).text(),/Video Studio/)
  const {data}=await api({op:'hello'})
  assert.equal(data.runs,false)
  const p=data.root+'/Projects/Test/Review.md'
  const first=await api({op:'write',p,t:'Article 120 Frame Checking Game Timer',expected:null})
  assert.equal(first.status,200)
  const next={op:'write',p,t:'Checked. Keep the original shot',expected:first.data.rev}
  assert.equal((await api(next)).status,200)
  assert.equal((await api({...next,t:'Earlier comments'})).status,409)
  assert.equal((await api({op:'read',p})).data,next.t)
})
