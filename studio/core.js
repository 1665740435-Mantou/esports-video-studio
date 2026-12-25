const D = JSON.parse(document.getElementById('defaults').textContent);
const P = D.pipeline;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STATUS = {todo:'To do', doing:'In progress', review:'Review', done:'Done', redo:'Revision'};
const pad = n => String(n).padStart(4, '0');
const two = n => String(n).padStart(2, '0');
const nowStr = () => { const d = new Date(); return `${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`; };
const lines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
const stageOf = id => P.stages.find(s => s.id === id);
const seatOf = id => P.seats.find(s => s.id === id) || {id, name: id || 'Unknown job', brief: ''};
const phaseOf = id => P.phases.find(p => p.id === id);
const codeOf = id => { const st = stageOf(id); if (!st) return id; const pi = P.phases.findIndex(p => p.id === st.phase) + 1, same = P.stages.filter(s => s.phase === st.phase); return same.length > 1 ? pi + 'abcdefghijklmnopqrstuvwxyz'[same.indexOf(st)] : String(pi); };
const MODE = {single: 'Solo', same: 'Same thing · Cross-check', split: 'Split', merge: 'Compare and merge'};

const S = {seg:1, mode:'local', desk:null, deskApi:null, root:'', plat:'win32', agents:null, projects:[], cur:null, proj:null, view:'work', sel:null,
  outs:{}, forms:{}, drafts:{}, replyTo:{}, openReply:null, mergeBy:{}, setFile:'@agents', setText:'', setDirty:false, revertArm:false, mtime:0, dirty:false, perm:null, install:null, newOpen:false};

let FS;
const win = p => S.plat === 'win32' ? p.replace(/\//g, '\\') : p;
const G = () => S.root + '/_Settings';
const projDir = n => S.root + '/Projects/' + n;
async function gfile(rel) { try { return await FS.read(G() + '/' + rel); } catch { return D.files[rel] || ''; } }

/* ---------- Agent ---------- */
const defaultAgents = () => P.models.map(m => ({...m,tool:S.det[m.id]?.tool||m.tool}));
const agentById = id => S.agents.find(a => a.id === id) || {id, name: id || 'Unknown', color: '#9a9fa6', strict: false};
async function ensureWorkspace() {
  await FS.mkdir(G() + '/Roles'); await FS.mkdir(S.root + '/Projects');
  let up = 0;
  for (const [rel, txt] of Object.entries(D.files)) {
    const p = G() + '/' + rel;
    if (!(await FS.exists(p))) { await FS.write(p, txt); continue; }
    const old = (D.legacy || {})[rel]; if (!old) continue;
    const cur = (await FS.read(p).catch(() => null))?.replace(/\r\n/g, '\n');
    if (cur && cur !== txt && old.includes(cur)) { await FS.write(p, txt); up++; }
  }
  if (up && S.mode === 'real') setTimeout(() => toast(`Already got it ${up} Update unchanged settings to new edition`), 800);
  const ap = G() + '/agents.json';
  if (!(await FS.exists(ap))) {
    let list = defaultAgents();
    try { const old = await FS.exists(G()+'/Plugin.json')?JSON.parse(await FS.read(G() + '/Plugin.json')):{}; list = list.map(a => ({...a, strict: (old.models || []).find(m => m.id === a.id)?.strict ?? a.strict})); } catch {}
    await FS.write(ap, JSON.stringify({agents: list}, null, 2));
  }
  try { const x = JSON.parse(await FS.read(ap)); S.agents = defaultAgents().map(a => ({...a,strict:!!((x.agents || []).find(y=>y.id===a.id)?.strict??a.strict)})); }
  catch { S.agents = defaultAgents(); }
}
function normProj(p) {
  p.stages = p.stages || {};
  for (const st of P.stages) { const x = p.stages[st.id] || (p.stages[st.id] = {}); x.status = STATUS[x.status] ? x.status : 'todo'; x.checks = Array.isArray(x.checks) ? x.checks : []; x.note = x.note || ''; }
  p.thread = Array.isArray(p.thread) ? p.thread : [];
  for (const m of p.thread) if (m.type === 'handoff' && !Array.isArray(m.agents)) {
    m.agents = [{model: m.model, part: '', strict: !!m.strict, file: m.file, prompt: m.prompt, outputs: m.outputs || []}]; m.mode = 'single';
  }
  for (const m of p.thread) if (m.type === 'handoff') for (const a of m.agents || []) for (const r of a.runs || []) if (r.status === 'running') r.status = 'lost';
  p.seq = Math.max(p.seq || 0, ...p.thread.filter(m => m.type === 'handoff').map(m => m.no || 0), 0);
  p.mid = Math.max(p.mid || 0, ...p.thread.map(m => m.id || 0), 0);
  if (p.production?.mode === 'segments') { const pr = p.production; pr.count = clamp(Math.trunc(+pr.count || 2),2,12); pr.segments = Array.from({length: pr.count}, (_, i) => ({no: i + 1, range: pr.segments?.[i]?.range || ''})); }
  p.version = 5; initStudio(p);for(const t of Object.values(p.studio.motion))validateMotion(t);
  return p;
}
const readme = n => `# ${n}\n\nThis project is managed by Video Studio on-board. \n\n- project.json: Process status, screen tags and dynamic nodes saved by the desktop, do not overwrite external production tools)\n- Handoff/: Original text of each handover order and reply\n- 01_Facts … 08_Recym: phase outputs\n- 06_studio the audio video and the project file should be backed up separately. \n`;
/* ---------- Handoff ---------- */
const demote = t => String(t).replace(/^(#{1,4}) /gm, (m, h) => '#'.repeat(Math.min(6, h.length + 2)) + ' ');
const suffix = (rel, name) => rel.endsWith('/') ? rel + name + '/' : rel.replace(/(\.[^./]+)?$/, m => '.' + name + m);
/* ---------- Segments ---------- */
const PROD = () => S.proj?.production || null;
const segMode = () => PROD()?.mode === 'segments';
const segN = () => segMode() ? PROD().count : 0;
const isPer = id => !!stageOf(id)?.perSeg && segMode();
const SEG_ROOTS = ['03_Voiceover', '04_Assets', '05_Sound', '06_studio', '07_Output'];
const segPath = (rel, n) => { if (/^07_Output\/Preview/.test(rel)) return rel; const [h, ...r] = rel.split('/'); return SEG_ROOTS.includes(h) ? [h, 'Segment' + n, ...r].join('/') : rel; };
const kOf = (id, n = S.seg) => isPer(id) ? `${id}@${n}` : id;
function stState(id, n = S.seg) { const k = kOf(id, n); const x=S.proj.stages[k] ||= {status:'todo', checks:[],note:''}; if(!Array.isArray(x.checks))x.checks=[]; if(!Object.hasOwn(STATUS,x.status))x.status='todo';return x; }
const segRange = n => PROD()?.segments?.[n - 1]?.range || '';
const segName = n => 'Segment' + n + (segRange(n) ? ` (${segRange(n)})` : '');
function stageIO(id, n = S.seg) {
  const st = stageOf(id); let ins = [...st.inputs], outs = [...st.outputs]; if(isFix() && ["s8a","s8b"].includes(id))ins=[];
  if(['script','voice'].includes(U().start)&&id==='s9')ins=ins.filter(f=>!f.endsWith('Writing notes.md'));
  if(id==='s5'&&U().profile==='general'&&['voice','script'].includes(U().start)&&!S.outs?.['01_Facts/facts.csv'])ins=ins.filter(f=>!f.endsWith('facts.csv'));
  if (segMode()) {
    if (st.perSeg) { ins = ins.map(r => segPath(r, n)); outs = outs.map(r => segPath(r, n)); }
    else if (st.segInputs === 'first') ins = ins.map(r => segPath(r, 1));
    else if (st.segInputs === 'all') ins = [...new Set(ins.flatMap(r => segPath(r, 1) === r ? [r] : Array.from({length: segN()}, (_, i) => segPath(r, i + 1))))];
  }
  return {inputs: ins, outputs: outs};
}
function aggStatus(id) {
  if (!isPer(id)) return stState(id).status;
  const ss = Array.from({length: segN()}, (_, i) => stState(id, i + 1).status);
  return ss.every(s => s === 'done') ? 'done' : ss.some(s => s === 'redo') ? 'redo' : ss.some(s => s === 'review') ? 'review' : ss.some(s => s !== 'todo') ? 'doing' : 'todo';
}
const perIds = () => P.stages.filter(s => s.perSeg).map(s => s.id);
function segState(n) { const ss = scopedSteps().filter(t=>t.perSeg).map(t=>stState(t.id, n).status); return ss.every(s => s === 'done') ? 'done' : ss.some(s => s !== 'todo') ? 'active' : 'todo'; }
const activeSegs = () => Array.from({length: segN()}, (_, i) => i + 1).filter(n => segState(n) === 'active');
const canStart = n => !segMode() || segState(n) !== 'todo' || activeSegs().length < (P.parallelMax || 2);
function pickSeg() { if (!segMode()) return 1; const a = activeSegs(); if (a.length) return a[0]; for (let n = 1; n <= segN(); n++) if (segState(n) !== 'done') return n; return 1; }
function formOf(id) {
  const k = kOf(id);
  if (!S.forms[k]) { const st = stageOf(id), io = stageIO(id); S.forms[k] = {agents: [...st.suggest], parts: {}, multiMode:"split", goal: stageGoal(id), inputs: io.inputs.join('\n'), outputs: io.outputs.join('\n'), count: '', note: ''}; }
  return S.forms[k];
}
const rounds = id => S.proj.thread.filter(m => m.type === 'handoff' && m.stage === id && (!isPer(id) || m.seg === S.seg));
const repliesOf = (no, model) => S.proj.thread.filter(m => m.type === 'reply' && m.of === no && m.model === model);
const lastReply = (no, model) => repliesOf(no, model).slice(-1)[0];
const openQ = r => r && !r.answered && !r.superseded && r.questions?.length;
const stageQs = (id, n) => S.proj.thread.filter(m => m.type === 'reply' && m.stage === id && (n == null || m.seg === n) && openQ(m)).length;
async function makeMerge(no, model) {
  const src = S.proj.thread.find(m => m.type === 'handoff' && m.no === no), st = stageOf(src.stage);
  const sources = src.agents.map(a => ({name: agentById(a.model).name, text: lastReply(no, a.model)?.text})).filter(s => s.text);
  if (sources.length < 2) return toast('At least two agent The response is only to merge');
  const r = {id: ++S.proj.mid, type: 'handoff', no: ++S.proj.seq, stage: src.stage, seg: src.seg, seat: src.seat, time: nowStr(), mode: 'merge', mergeOf: no, sources,
    goal: `Comparison of handouts #${pad(no)} Medium ${sources.map(s => s.name).join(', ')} and the delivery of the goods, item by item, and consolidated into one final delivery. `,
    inputs: src.inputs, outputs: src.outputs, count: src.count, note: '',
    agents: [{model, part: '', strict: !!agentById(model).strict || st.standards.includes('Quality checks.md'), outputs: src.outputs}]};
  if(!await writeRound(r))return;
  toast(`Merge the order #${pad(r.no)} Generated, handed ${agentById(model).name}`);
}
function parseQ(t) {
  const out = [], re = /[Ask the author]([\s\S]*?)(?=[Ask the author]|[Delivery List]|[Quantification Check]|[Open|[All finished]|$)/g; let m;
  while ((m = re.exec(t))) { const s = m[1].trim(); if (s) out.push(s); }
  return out;
}
function forFile(text, target) {
  if (/\.(csv|json|srt)$/i.test(target)) { const m = text.match(/```[^\n]*\n([\s\S]*?)```/); if (m) return m[1]; }
  return text;
}
function setStatus(id, v) {
  const ss = stState(id); if (ss.status === v) return;
  if (isPer(id) && v !== 'todo' && !canStart(S.seg)) return blockSeg(S.seg);
  ss.status = v; S.proj.thread.push({id: ++S.proj.mid, type: 'note', stage: id, seg: isPer(id) ? S.seg : undefined, time: nowStr(), text: `${stageOf(id).name}${isPer(id) ? ' · Segment' + S.seg : ''}: ${STATUS[v]}`});
  save(); updateStatusUI(id);
}
function hintFor(id) {
  const f = formOf(id), st = stageOf(id), picked = f.agents.map(agentById);
  const where = isPer(id) ? `Segment${S.seg} Folders` : 'Original Path';
  return !picked.length ? "Pick one to take over or choose a multi-partition. " : picked.length === 1 ? `By ${picked[0].name} Take over. Write it down${where}. ` : f.multiMode==="same"?"Each individual performs the same task and delivers it by name. ":"Only assigned parts per file, by name. ";
}
function updateCmp(id) {
  const f = formOf(id), form = document.querySelector(`form[data-form=round][data-id="${id}"]`); if (!form) return;
  form.querySelectorAll('.ag').forEach(b => b.setAttribute('aria-pressed', String(f.agents.includes(b.dataset.m))));
  form.querySelector('#cmphint').textContent = hintFor(id);
  const multi=f.agents.length>1;form.querySelector('.pw').classList.toggle('on',multi&&f.multiMode!=='same');form.querySelector('.pw').inert=!multi||f.multiMode==='same';form.querySelector('.multichoice').hidden=!multi;form.querySelectorAll('[data-act=multi]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===(f.multiMode||'split'))));
  form.querySelectorAll('.prow').forEach(r => r.classList.toggle('off', !f.agents.includes(r.dataset.m)));
  form.querySelector('.go button.pri').disabled = !f.agents.length;
}
const perDone = id => Array.from({length: segN()}, (_, i) => stState(id, i + 1).status === 'done').filter(Boolean).length;
function segBar(id) {
  const max = P.parallelMax || 2, act = activeSegs();
  const tabs = Array.from({length: segN()}, (_, i) => { const n = i + 1, ss = segState(n), v = stState(id, n).status, q = stageQs(id, n), wait = ss === 'todo' && !canStart(n);
    return `<button class="sg" data-act="seg" data-n="${n}" aria-selected="${n === S.seg}" data-ss="${ss}" ${wait ? 'data-wait' : ''} title="${esc(segName(n) + (wait ? ' · Wait till the front section is finished' : ''))}"><span class="st-dot" data-s="${v}"></span><b>Segment${n}</b>${segRange(n) ? `<small>${esc(segRange(n))}</small>` : ''}${q ? `<span class="q">${q}</span>` : ''}</button>`; }).join('');
  return `<div class="segbar" id="segbar"><div class="sgs" role="tablist" aria-label="Segments"><span class="thumb"></span>${tabs}</div>
    <div class="slots" title="Ongoing number of paragraphs, ceiling ${max}">${Array.from({length: max}, (_, i) => `<i class="${i < act.length ? 'on' : ''}"></i>`).join('')}<span>Parallel ${act.length}/${max}</span></div></div>`;
}
function refreshSegbar(id) { const old = $('#segbar'); if (!old) return; old.outerHTML = segBar(id); slide('#segbar .sgs', '[aria-selected=true]', true); }
function slide(boxSel, activeSel, instant) {
  const box = document.querySelector(boxSel), th = box?.querySelector(':scope > .thumb'), b = box?.querySelector(activeSel); if (!th || !b) return;
  if (instant) th.style.transition = 'none';
  th.style.width = b.offsetWidth + 'px'; th.style.height = b.offsetHeight + 'px'; th.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`; th.style.opacity = 1;
  if (instant) { void th.offsetHeight; th.style.transition = ''; }
}
function splitDraft() {
  if (!S.splitDraft) { const pr = PROD() || {}; S.splitDraft = {mode: pr.mode || '', count: pr.count || 2, segments: (pr.segments || []).map(s => ({...s}))}; }
  const d = S.splitDraft; while (d.segments.length < d.count) d.segments.push({no: d.segments.length + 1, range: ''}); return d;
}
const splitLocked=()=>segMode()&&Array.from({length:segN()},(_,i)=>i+1).some(n=>{
  const t=U().motion[n];
  return t&&(t.mediaName||t.draft||t.cues.length||t.notes.length||t.lines.length)||S.proj.thread.some(m=>m.seg===n)||perIds().some(id=>{
    const st=stState(id,n),f=S.forms[kOf(id,n)];
    return st.status!=='todo'||st.note||st.checks.some(Boolean)||f&&(f.note||f.count||f.customGoal||f.customInputs||f.customOutputs||Object.values(f.parts).some(Boolean));
  });
});
function vizHTML(d) {
  if (d.mode !== 'segments') return '<i class="whole"></i>';
  const max = P.parallelMax || 2;
  return Array.from({length: d.count}, (_, i) => `<i class="${i < max ? 'par' : ''}" style="--k:${i}"><b>${i + 1}</b></i>`).join('');
}
function rowsHTML(d) { return d.segments.slice(0, d.count).map((s, i) => `<label class="srow" style="--k:${i}"><span class="sn">Segment${i + 1}</span><input data-act="srange" data-n="${i + 1}" value="${esc(s.range || '')}" placeholder="Scope of the paragraph, for example: act I - act II"></label>`).join(''); }
function viewSplit(id) {
  const st = stageOf(id), x = stState(id), d = splitDraft(), pr = PROD(), locked = splitLocked(), max = P.parallelMax || 2;
  const card = (v, title, sub) => `<button type="button" class="mc" data-act="smode" data-v="${v}" aria-pressed="${d.mode === v}"><span class="mt"><span class="tick"></span>${title}</span><span class="ms">${sub}</span><span class="viz ${v}">${v === 'once' ? '<i class="whole"></i>' : vizHTML({mode: 'segments', count: d.mode === 'segments' ? d.count : 4})}</span></button>`;
  const cur = pr ? (pr.mode === 'segments' ? `Current: Sub-production · ${pr.count} Segment` : 'Current: one-time production') : 'Not yet';
  return `<div class="meta"><span>${esc(phaseOf(st.phase).name)}</span><span>·</span><span>It’s up to you</span></div>
  <div class="h1"><h1>${esc(st.name)}</h1><span class="cd">${codeOf(id)}</span><span class="tag ${pr ? '' : 's'}" style="align-self:center">${cur}</span></div>
  <p class="goal">${esc(st.goal)}</p>
  <section class="sec filebox"><h2>Finalization of the current period<button class="link push" data-act="rescan">${icon('refresh')} Refresh</button></h2>${fileChips(st.inputs,'in')}<p class="hint">Click on the file to paste or import the finalized text directly. Only selected paragraphs are processed. </p></section>
  <section class="sec"><h2>Choose one</h2><div class="mcs">${card('once', 'One-time production', 'The whole video is finished with the sound check')}${card('segments', 'Sub-production', `Cut into separate sections, and do it at most simultaneously ${max} Segment`)}</div></section>
  <section class="sec scfg ${d.mode === 'segments' ? 'on' : ''}"><div><h2>Break it up</h2>
    <div class="cnt"><button type="button" data-act="scount" data-d="-1" aria-label="A few more">−</button><span class="num" id="snum">${d.count}</span><button type="button" data-act="scount" data-d="1" aria-label="One more">+</button><span class="hint">Segment · At most ${max} Paragraph, paragraph ${max + 1} The first part is to be finished</span></div>
    <div class="vizbig" id="sviz">${vizHTML(d)}</div>
    <div class="srows" id="srows">${rowsHTML(d)}</div></div></section>
  <section class="sec"><div class="go">${locked ? '<p class="hint" style="margin:0 0 10px">The creation of the paragraph has begun: it cannot be changed to one-time, but the number of paragraphs cannot be reduced. </p>' : ''}<button class="pri" data-act="sconfirm" ${d.mode ? '' : 'disabled'}>${pr ? 'Update Production' : 'OK'}</button></div></section>
  <section class="sec"><h2>Notes</h2><textarea rows="3" data-act="snote" data-id="${id}" placeholder="Why do you divide the time of delivery">${esc(x.note)}</textarea></section>`;
}
function updateSplitUI() {
  const d = splitDraft();
  document.querySelectorAll('.mc').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === d.mode)));
  $('.scfg')?.classList.toggle('on', d.mode === 'segments');
  const sv = document.querySelector('.mc[data-v=segments] .viz'); if (sv) sv.innerHTML = vizHTML({mode: 'segments', count: d.mode === 'segments' ? d.count : 4});
  const n = $('#snum'); if (n && n.textContent !== String(d.count)) { n.textContent = d.count; n.classList.remove('flip'); void n.offsetWidth; n.classList.add('flip'); }
  const vz = $('#sviz'); if (vz) vz.innerHTML = vizHTML(d);
  const rows = $('#srows'); if (rows) { const have = rows.children.length;
    if (have < d.count) rows.insertAdjacentHTML('beforeend', rowsHTML(d).split('</label>').slice(have, d.count).map(x => x + '</label>').join(''));
    else for (let i = have - 1; i >= d.count; i--) rows.children[i].remove(); }
  const go = document.querySelector('[data-act=sconfirm]'); if (go) go.disabled = !d.mode;
}
async function confirmSplit() {
  const d = splitDraft(), pr = PROD(), locked = splitLocked();
  if (!d.mode) return toast('One-time or a-point');
  if(d.mode==='segments'&&!d.segments.slice(0,d.count).every(x=>x.range.trim()))return toast('Please complete the scope of each paragraph and facilitate its subsequent adaptation only. ');
  if (locked && d.mode !== 'segments') return toast('The paragraph has already been created and cannot be changed to one-off');
  if (locked && d.count < pr.count) return toast(`We’ve already started to make a few pieces, but we can’t get less ${pr.count}`);
  if (!locked && pr?.mode === 'segments' && d.mode === 'segments' && d.count < pr.count) {
    const lost = []; for (let n = d.count + 1; n <= pr.count; n++) if (S.proj.thread.some(m => m.seg === n)) lost.push(n);
    if (lost.length) return toast(`Segment${lost.join(', Segment')}We have a handover record. We can’t delete it`);
  }
  S.proj.production = d.mode === 'segments'
    ? {mode: 'segments', count: d.count, parallel: P.parallelMax || 2, segments: d.segments.slice(0, d.count).map((s, i) => ({no: i + 1, range: (s.range || '').trim()}))}
    : {mode: 'once'};
  if (d.mode === 'segments') for (let n = 1; n <= d.count; n++) for (const f of ['03_Voiceover', '04_Assets/Video', '04_Assets/Images', '05_Sound', '06_studio', '07_Output/Segments']) await FS.mkdir(projDir(S.cur) + '/' + segPath(f, n)).catch(() => {});
  const x = stState('s3s'); x.status = 'done'; x.checks = [true, d.mode === 'segments' ? d.segments.slice(0, d.count).every(s => (s.range || '').trim()) : true];
  S.proj.thread.push({id: ++S.proj.mid, type: 'note', stage: 's3s', time: nowStr(), text: d.mode === 'segments' ? `Production by: production by segment, total ${d.count} Segment` : 'Production modality: one-time production'});
  reconcileSegments(pr, d); S.seg = pickSeg(); S.splitDraft = null; save(); await flush(); await scanOutputs();
  render();
  refreshAction();
  toast(d.mode === 'segments' ? `Split ${d.count} Section, at most, at the same time ${P.parallelMax || 2} Segment` : 'It’s been identified as one-time production');
}

function viewStage(id) {
  const st = stageOf(id);
  if (st.special === "split")return splitScreen(id);
  const x = stState(id), seat = seatOf(st.seat), f = formOf(id), io = stageIO(id);
  const seg = Object.entries(STATUS).map(([k, v]) => `<button data-act="status" data-id="${id}" data-v="${k}" aria-pressed="${x.status === k}"><span class="st-dot" data-s="${k}"></span>${v}</button>`).join('');
  const ags = S.agents.map(a => `<button type="button" class="ag" style="--c:${a.color}" data-act="pick" data-m="${a.id}" aria-pressed="${f.agents.includes(a.id)}"><span class="tick"></span>${esc(a.name)}</button>`).join('');
  const picked = f.agents.map(agentById);
  const parts = `<div class="pw ${f.agents.length > 1 ? 'on' : ''}"><div><div class="parts">${S.agents.map(a => `<label class="prow ${f.agents.includes(a.id) ? '' : 'off'}" data-m="${a.id}"><span style="display:flex;gap:7px;align-items:center"><span class="dot" style="--c:${a.color}"></span>${esc(a.name)}</span><input data-act="part" data-id="${id}" data-m="${a.id}" value="${esc(f.parts[a.id] || '')}" placeholder="This is only for what, which documents to deliver"></label>`).join('')}</div></div></div>`;
  const cmp = `<form class="cmp" data-form="round" data-id="${id}">
    <div class="ags" role="group" aria-label="To which agent">${ags}</div>
    <div class="hint" id="cmphint">${esc(hintFor(id))}</div><div class="multichoice" ${picked.length>1?"":"hidden"}><button type="button" data-act="multi" data-v="split" aria-pressed="${f.multiMode!=="same"}">Separate division of labour</button><button type="button" data-act="multi" data-v="same" aria-pressed="${f.multiMode==="same"}">Independent cross-check</button></div>${parts}
    ${st.countHint ? `<div class="grid2"><label class="f">Reference counts <span id="anchorhint" ${f.anchorAuto ? '' : 'hidden'} style="color:var(--ok)">· Read from anchor list</span><input data-act="ff" data-id="${id}" data-k="count" value="${esc(f.count)}" placeholder="For example: ${esc(id==='s4'?'Preview '+sampleLength()+' Seconds, total N A shot':st.countHint)}"></label>
    <label class="f">Supplementary information<input data-act="ff" data-id="${id}" data-k="note" value="${esc(f.note)}" placeholder="Additional requirements, exceptions or reservations"></label></div>`
    : `<label class="f">Supplementary information<input data-act="ff" data-id="${id}" data-k="note" value="${esc(f.note)}" placeholder="Additional requirements, exceptions or reservations"></label>`}
    <details><summary>Re-routing, input and delivery path${st.countHint ? '' : ', Reference counts'}</summary><div style="display:grid;gap:10px">
      ${st.countHint ? '' : `<label class="f">Number of anchor points this step is not usually required)<input data-act="ff" data-id="${id}" data-k="count" value="${esc(f.count)}" placeholder="Write when required: Enter N entry, output must correspond to item by item"></label>`}
      <label class="f">This mission<textarea rows="2" data-act="ff" data-id="${id}" data-k="goal">${esc(f.goal)}</textarea></label>
      <div class="grid2"><label class="f">Enter one line)<textarea rows="3" data-act="ff" data-id="${id}" data-k="inputs">${esc(f.inputs)}</textarea></label>
      <label class="f">Deliver to<textarea rows="3" data-act="ff" data-id="${id}" data-k="outputs">${esc(f.outputs)}</textarea></label></div></div></details>
    <div class="go"><button class="pri" ${picked.length ? '' : 'disabled'}>Create brief</button><span class="hint">Only save on this server and send it only after confirmation of running</span></div></form>`;
  const rs = rounds(id).slice().reverse();
  const checks = checksOf(id).map((c, i) => `<label class="chk"><input type="checkbox" data-act="check" data-id="${id}" data-i="${i}" ${x.checks[i] ? 'checked' : ''}>${esc(c)}</label>`).join('');
  return `<div class="stageColumn"><div class="meta"><span>${esc(phaseOf(st.phase).name)}</span><span>·</span><span>${esc(seat.name)}</span>${seat.id !== 'human' ? `<button class="link" data-act="editcard" data-n="${esc(seat.name)}">Roles</button>` : ''}</div>
  <div class="h1"><h1>${esc(st.name)}</h1><span class="cd">${codeOf(id)}</span><div class="seg" role="group" aria-label="Phase State"><span class="thumb"></span>${seg}</div></div>
  ${isPer(id) ? segBar(id) : st.perSeg && !PROD() ? `<div class="nosplit"><span>It’s not a one-time or a segmental one-time production, and it’s now a one-off one-time one. </span><button class="link" data-act="gosplit">Choose how to make it</button></div>` : ''}
  <p class="goal">${esc(stageGoal(id))}</p>${stageBridge(id)}
  <section class="sec filebox"><h2>Project files${isPer(id) ? ` <span class="tag">Segment${S.seg}</span>` : ''}<button type="button" data-act="rescan" class="link push">${icon("refresh")} Refresh</button><button data-act="reveal" data-p="${esc(projDir(S.cur))}" class="link">${icon("folder")} Open folder</button></h2><div class="files"><span class="k">Inputs</span>${fileChips(io.inputs,"in")}<span class="k">Outputs</span>${fileChips(io.outputs,"out")}</div></section>
  ${seat.id === 'human'
    ? `<section class="sec"><h2>Your next step</h2><p class="hint" style="margin:0 0 10px">Open the output file to write your pitch or import an existing draft. </p>
       <details ${rs.length ? 'open' : ''}><summary class="hint" style="cursor:pointer;margin-bottom:10px">Review handoff options</summary>${cmp}<div class="rounds">${rs.map(roundView).join('')}</div></details></section>`
    : `<section class="sec"><h2>Who’s it to</h2>${cmp}<div class="rounds">${rs.map(roundView).join('') || '<div class="none">The resulting handover and the response will stay here. </div>'}</div></section>`}
  </div><aside class="sidecol"><div id="actionBox">${nextHTML(id)}</div><section class="sec checksec"><h2>Checklist <span class="tag n" id="chkn">${checksOf(id).filter((_, i) => x.checks[i]).length}/${checksOf(id).length}</span></h2>${checks}</section>
  <section class="sec"><h2>Notes</h2><textarea rows="3" data-act="snote" data-id="${id}" placeholder="Decision, to be added or reasons for amendment">${esc(x.note)}</textarea></section></aside>`;
}
function runPanel(r, a, key) {
  const live = S.live[key], run = (a.runs || []).slice(-1)[0];
  if (live?.status === 'running') return `<div class="run on"><div class="rl"><span class="spin"></span><b>Running</b><span class="el" data-t0="${live.t0}">00:00</span><span class="mu cmdl" title="${esc(live.run.cmd)}">${esc(live.run.cmd)}</span><button data-act="stop" data-k="${key}">Stop</button></div><pre class="log" id="log-${key.replace(':', '-')}">${esc(live.buf.slice(-12000))}</pre></div>`;
  if (!run || run.accepted) return '';
  const st = run.status, txt = live?.buf;
  const label = st === 'done' ? ['ok', 'Run it. It’s done'] : st === 'stopped' ? ['', 'Stopped'] : st === 'lost' ? ['', 'Last running was interrupted workstation closed or refreshed)'] : ['bad', `Run error, exit code ${esc(run.code ?? 'Unknown')}`];
  return `<div class="run ${label[0]}"><div class="rl"><span class="rs" data-k="${label[0]}"></span><b>${label[1]}</b><span class="mu">${esc(run.end || run.start)}</span>
    ${st === 'done' ? `<button class="pri" data-act="accept" data-k="${key}">Take the answer</button>` : ''}<button data-act="run" data-no="${r.no}" data-m="${a.model}">Rerun</button></div>
    ${txt ? `<details ${st === 'done' ? '' : 'open'}><summary>Run Records · <span class="path">${esc(run.log)}</span></summary><pre class="log">${esc(txt.slice(-12000))}</pre></details>` : `<div class="mu" style="font-size:13px">Run Records: <span class="path">${esc(run.log)}</span></div>`}</div>`;
}
function roundView(r) {
  const runOK = S.allowRuns && !r.agents.some(a=>a.imported);
  const rows = r.agents.map(a => {
    const ag = agentById(a.model), key = r.no + ':' + a.model, rep = lastReply(r.no, a.model), all = repliesOf(r.no, a.model), live = S.live[key];
    const stt = live?.status === 'running' ? ['run', 'Running'] : !rep ? ['wait', 'To be answered<i></i><i></i><i></i>'] : openQ(rep) ? ['q', `${rep.questions.length} One question to answer`] : rep.answered ? ['', 'Answer the question. Wait for it to continue'] : ['ok', 'Reply received'];
    const opened = S.openReply === key, files = a.outputs.filter(o => !o.endsWith('/'));
    const editor = opened ? `<div class="rp"><textarea rows="7" data-act="draft" data-k="${key}" placeholder="Take it ${esc(ag.name)} The full reply is pasted here. The answer is automatically identified. ">${esc(S.drafts[key] || '')}</textarea>
      <div class="row">${files.length ? `<label class="row">Save As<select data-act="rto" data-k="${key}"><option value="">Do Not Save File</option>${files.map(o => `<option value="${esc(o)}" ${S.replyTo[key] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>` : ''}
      <button class="pri" data-act="savereply" data-k="${key}">Save Reply</button><button data-act="closereply">Cancel</button></div></div>` : '';
    const reps = all.map((x, i) => `<details><summary>${all.length > 1 ? `Article ${i + 1} Next reply` : 'Original reply'} · ${esc(x.time)}${x.savedTo ? ` · Save As ${esc(x.savedTo)}` : ''}</summary><pre>${esc(x.text)}</pre></details>`).join('');
    const qs = openQ(rep) ? rep.questions.map((q, i) => `<div class="qq"><div class="t">${esc(q.text)}</div><textarea rows="2" data-act="ans" data-id="${rep.id}" data-i="${i}" placeholder="Your answer">${esc(q.answer)}</textarea></div>`).join('')
      + `<div class="ma">${runOK && S.det[a.model]?.state==="found" ? `<button class="pri" data-act="answerrun" data-id="${rep.id}">Answer and continue running</button>` : ''}<button ${runOK ? '' : 'class="pri"'} data-act="answer" data-id="${rep.id}">Answer and copy</button></div>` : '';
    const busy = live?.status === 'running';
    const acts = `${runOK && !busy && S.det[a.model]?.state==="found" ? `<button class="pri go" data-act="run" data-no="${r.no}" data-m="${a.model}" title="Start in Project Folder ${esc(ag.tool || ag.name)}">Run</button>` : ''}<button data-act="cp" data-no="${r.no}" data-m="${a.model}">Copy prompt</button><button data-act="cpcmd" data-no="${r.no}" data-m="${a.model}" title="For the readable files agent">Copy Read Command</button>${opened || busy ? '' : `<button data-act="openreply" data-k="${key}">Manually Recording Response</button>`}`;
    return `<div class="ar ${S.freshAr === key ? 'fresh' : ''}" id="ar-${key.replace(':', '-')}"><div class="l1"><span class="nm"><span class="dot" style="--c:${ag.color}"></span>${esc(ag.name)}</span>${a.imported ? '<span class="tag">History</span>':a.strict ? '<span class="tag">Reconcile delivery</span>' : ''}<span class="stt ${stt[0] === 'wait' ? 'wait' : ''}" data-k="${stt[0]}">${stt[1]}</span>
      <span class="acts">${acts}</span></div>
      ${a.part ? `<div class="part">Responsible: ${esc(a.part)}</div>` : ''}
      ${runPanel(r, a, key)}
      <details><summary>View the hint · <span class="path">${esc(a.file)}</span></summary><pre>${esc(a.prompt)}</pre></details>${reps}${qs}${editor}</div>`;
  }).join('');
  const replied = r.agents.filter(a => lastReply(r.no, a.model)).length;
  const mergeable = r.mode !== 'merge' && r.agents.length > 1 && replied >= 2;
  const mb = S.mergeBy[r.no] || 'claude';
  const merge = mergeable ? `<div class="merge"><span>Merge, give</span><select data-act="mergeby" data-no="${r.no}" aria-label="By whom">${S.agents.map(a => `<option value="${a.id}" ${a.id === mb ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select><button data-act="merge" data-no="${r.no}">Generate a combined handover order</button></div>` : '';
  const anyIdle = runOK && r.agents.length > 1 && r.agents.every(a=>S.det[a.model]?.state==="found") && r.agents.every(a => S.live[r.no + ':' + a.model]?.status !== 'running') && r.agents.some(a => !lastReply(r.no, a.model));
  return `<article class="rd ${r.no === S.fresh ? 'fresh' : ''}" id="r${r.no}"><div class="rh"><b>#${pad(r.no)}</b><span class="tag">${MODE[r.mode] || ''}</span>${r.mergeOf ? `<span>Merge #${pad(r.mergeOf)}</span>` : ''}<span>${esc(r.time)}</span>${r.count ? `<span>Reference counts: ${esc(r.count)}</span>` : ''}<span style="margin-left:auto">${replied}/${r.agents.length} Received</span>${anyIdle ? `<button class="pri" data-act="runall" data-no="${r.no}">Run All</button>` : ''}</div>${rows}${merge}</article>`;
}

function renderSet() {
  const wrap = $('#wrap'); wrap.className = 'set';
  const rules = Object.keys(D.files).filter(f => !f.startsWith('Roles/')), cards = Object.keys(D.files).filter(f => f.startsWith('Roles/'));
  const item = (f, l) => `<button class="sb" data-act="setfile" data-f="${esc(f)}" ${f === S.setFile ? 'aria-current="true"' : ''}><span class="nm">${esc(l==="Quality checks"?"Delivery reconciliation":l)}</span></button>`;
  const nav = `<h4>Agent</h4>${item('@agents', 'GPT · Claude · Gemini')}<h4>Rules</h4>${rules.map(f => item(f, f.replace(/\.md$/, ''))).join('')}<h4>Roles</h4>${cards.map(f => item(f, f.replace(/^Roles\//, '').replace(/\.md$/, ''))).join('')}<h4>Workspace</h4>${item('@root', 'Workstation Position')}`;
  let pane;
  if (S.setFile === '@agents') pane = `<h1>Agent Connection</h1><p class="mu" style="margin:0">This machine only detects the program location, does not check the login or the amount of consumption. Only when you confirm that you are running the tool will the handover order and the project content be processed. </p>
    ${S.agents.map(a => `<div class="agc" style="--c:${a.color}"><div class="agh"><span class="dot"></span><b>${esc(a.name)}</b><span class="mu">${esc(a.tool || '')}</span><span class="det" id="det-${a.id}">${detHTML(a.id)}</span></div>
      <label class="sw"><input type="checkbox" data-act="strict" data-m="${a.id}" ${a.strict ? 'checked' : ''}>Transfer orders with delivery reconciliation requirements</label>
      <label class="f">This program<span class="path">${esc(S.det[a.id]?.path||"Not connected")}</span></label>
      <div class="bar"><button data-act="detect" data-m="${a.id}">Test</button></div></div>`).join('')}
    <p class="mu" style="font-size:13px;margin:0">Codex Available in current project. Claude Code Check the dedicated agent on this plane before it runs. Gemini Available Gemini CLI or Antigravity CLI. Please confirm your respective login and amount before using. </p>`;
  else if (S.setFile === '@root') pane = workspaceSettings();
  else pane = `<h1>${esc(S.setFile.replace(/^Roles\//, '').replace(/\.md$/, '').replace("Quality checks","Delivery reconciliation"))}</h1>
    <div class="bar"><button class="pri" data-act="setsave">Save</button><button data-act="setrevert">${S.revertArm ? 'Confirm default? Do it again' : 'Restore Default'}</button>${S.mode === 'real' ? `<button data-act="reveal" data-p="${esc(G() + '/' + S.setFile)}">Show in resource manager</button>` : ''}<span class="mu" id="setstate" style="font-size:13px"></span></div>
    <textarea id="setta" data-act="setedit" spellcheck="false" aria-label="Set Contents"></textarea><p class="path" style="margin:0">${esc(win(G() + '/' + S.setFile))}</p>`;
  wrap.innerHTML = `<nav aria-label="Set Item">${nav}</nav><div class="pane">${pane}</div>`; stagger(wrap.querySelector('.pane'), true);
  if (!S.setFile.startsWith('@')) loadSetFile(false);

}
async function loadSetFile(force){
  const ta=$('#setta'),file=S.setFile;if(!ta)return;
  if(!S.setDirty||force){
    ta.disabled=true;S.ruleRev=undefined;
    try{
      const snap=await api('snapshot',{p:G()+'/'+file});
      if(!ta.isConnected||S.setFile!==file)return;
      S.setText=snap.content;S.ruleRev=snap.rev;S.setDirty=false;
    }catch(e){
      if(!ta.isConnected||S.setFile!==file)return;
      if(await FS.exists(G()+'/'+file))return toast('Could not read this setting. Paused change. ');
      if(!ta.isConnected||S.setFile!==file)return;
      S.setText=D.files[file];S.ruleRev=null;S.setDirty=false;
    }
    ta.disabled=false;
  }
  ta.value=S.setText;
  if($('#setstate'))$('#setstate').textContent=S.setDirty?'Unsaved Changes':'';
}
async function saveRule(revert=false){
  if(S.ruleRev===undefined||S.savingRule)return;
  const file=S.setFile,content=revert?D.files[file]:S.setText,rev=S.ruleRev;
  S.savingRule=true;const ta=$('#setta');if(ta)ta.readOnly=true;
  try{
    const result=await FS.write(G()+'/'+file,content,rev);
    if(S.setFile!==file)return;
    S.setText=content;S.ruleRev=result.rev;S.setDirty=false;S.revertArm=false;
    if(ta)ta.value=content;
    if($('#setstate'))$('#setstate').textContent='Saved';
    if(revert)renderSet();
    toast(revert?'Default content of the document restored. ':'Saved on this machine, then the transmission form generated will be new in content. ');
  }catch(e){
    if(e.status===409){
      showModal('Setup updated','<p>The other window changes the same setup. Your text is kept in the edit box for the time being. </p><div class="endbar"><button data-act="ruleCopy" class="pri">Download my version</button><button data-act="dismiss">Back Edit</button></div>');
    }else toast('Save Not Completed. '+e.message)
  }finally{if(ta)ta.readOnly=false;S.savingRule=false}
}

/* ---------- Interactive ---------- */
let toastT;
function toast(t) { const el = $('#modal').open ? ($('#dialognotice') || $('#toast')) : $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
let leaveArm = 0;
function confirmLeave() { if (Date.now() - leaveArm < 4000) { S.setDirty = false; return true; } leaveArm = Date.now(); toast('Set unsaved changes, drop them again'); return false; }
const agentOf = (no, m) => S.proj.thread.find(x => x.type === 'handoff' && x.no === +no)?.agents.find(a => a.model === m);
const roundOf = no => S.proj.thread.find(x => x.type === 'handoff' && x.no === +no);

S.live = {}; S.det = {}; S.boardOpen = false; S.boardSeen = 0; S.board = [];
const BOARD_HEAD = '# Team board\n\nThree agent Share. Read it before you start, and know what others are doing; every stage of progress, add a line at the end: `- Time [Your name] Progress`. Only add, not change what others write. \n\n';
const boardPath = () => projDir(S.cur) + '/' + (P.board || 'Team board.md');
const ANSI = /\x1b\[[0-9;?]*[ -\/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[()][0-9A-Za-z]|\x1b[=>78]/g;
const cleanOut = s => s.replace(ANSI, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
const psq = v => String(v).replace(/'/g, "''");
const oneLine = s => String(s).replace(/\s*\n\s*/g, ' ').trim();
const runningCount = () => Object.values(S.live).filter(l => l.status === 'running').length;
const stageRunning = id => Object.values(S.live).some(l => l.status === 'running' && l.stage === id);
let paintQ = {};
function paintLog(key) {
  if (paintQ[key]) return; paintQ[key] = requestAnimationFrame(() => { paintQ[key] = 0;
    const el = document.getElementById('log-' + key.replace(':', '-')), live = S.live[key]; if (!el || !live) return;
    const stick = el.scrollHeight - el.scrollTop - el.clientHeight < 40; el.textContent = live.buf.slice(-12000); if (stick) el.scrollTop = el.scrollHeight; });
}
function answerText(r, h, a) {
  return `# Reply to the bill of delivery #${pad(r.of)} Questions\n\n` + r.questions.map((q, i) => `${i + 1}. Your problem: \n${q.text}\n\n   My answer: ${q.answer.trim() || ' (No answer: Continue as you judge and mark in delivery])'}`).join('\n\n');
}
function parseBoard(t) { return String(t || '').split(/\r?\n/).map(l => l.match(/^-\s*(\d{4}-\d{2}-\d{2}\s+\d{1,2}:\d{2})?\s*\[([^\]]+)\]\s*(.*)$/)).filter(Boolean).map(m => ({time: m[1] || '', who: m[2], text: m[3]})); }
let boardBusy = false;
const whoColor = w => ({GPT: agentById('gpt').color, Claude: agentById('claude').color, Gemini: agentById('gemini').color, 'Workspace': '#9a9fa6', 'You': '#17191c'})[w] || '#686d75';
function paintBoard(added = 0) {
  const d = $('#drawer'); if (!d||!S.proj) return;
  const run = Object.entries(S.live).filter(([, l]) => l.status === 'running').map(([k, l]) => { const ag = agentById(k.split(':')[1]); return `<span class="rchip" style="--c:${ag.color}"><span class="spin"></span>${esc(ag.name)} · ${esc(stageOf(l.stage)?.name || '')}</span>`; }).join('');
  const items = S.board.slice(-80).map((x, i, arr) => `<li class="${i >= arr.length - added ? 'new' : ''}" style="--c:${whoColor(x.who)}"><span class="who">${esc(x.who)}</span><span class="tx">${esc(x.text)}</span><span class="tm">${esc(x.time.slice(5))}</span></li>`).join('');
  d.innerHTML = `<div class="dh"><b>Team board</b><span class="mu">${esc(S.proj?.name || '')}</span><button class="link" data-act="boardclose">Close</button></div>
    ${run ? `<div class="drun">${run}</div>` : ''}
    <ol class="feed" id="feed">${items || '<li class="emp">This is a summary of the manual recording and running progress of this project. </li>'}</ol>
    <form class="dpost" data-form="post"><input id="postin" value="${esc(S.proj.studio.boardDraft||'')}" placeholder="Record progress or decisions locally"><button class="pri">Records</button></form>
    ${S.mode === 'real' ? `<button class="link" data-act="reveal" data-p="${esc(boardPath())}" style="font-size:12.5px">Open Team board.md</button>` : ''}`;
  const f = $('#feed'); if (f) f.scrollTop = f.scrollHeight;
}
function toggleBoard(open) {
  S.boardOpen = open ?? !S.boardOpen; const d = $('#drawer'); d.classList.toggle('on', S.boardOpen); d.setAttribute('aria-hidden', String(!S.boardOpen)); d.inert=!S.boardOpen;
  if (S.boardOpen) { S.boardSeen = S.board.length; paintBoard(); pollBoard(); } renderTools();
}
function detHTML(id) {
  const d=S.det[id];
  if (!d || d.state === 'checking') return '<span class="dchip"><span class="spin"></span>Testing</span>';
  if (d.state === 'found') return `<span class="dchip ok" title="${esc(d.path)}">Found Program${d.ver ? ' · ' + esc(d.ver) : ''}</span>`;
  if (d.state === 'missing') return '<span class="dchip bad">No command found, copying hand-over order</span>';
  return `<span class="dchip bad" title="${esc(d.err || '')}">Error detected</span>`;
}
setInterval(() => {
  document.querySelectorAll('.el[data-t0]').forEach(e => { const s = Math.floor((Date.now() - +e.dataset.t0) / 1000); e.textContent = `${two(Math.floor(s / 60))}:${two(s % 60)}`; });
  if (runningCount() || S.boardOpen) pollBoard();
}, 1000);
