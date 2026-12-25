// Validate the English workflow before bundling the local editor.
export function defaults(d) {
  const {stages, phases, seats, models} = d.pipeline
  const ids = new Set()
  for (const stage of stages) {
    if (ids.has(stage.id)) throw Error('Duplicate stage: '+stage.id)
    ids.add(stage.id)
    if (!phases.some(p=>p.id===stage.phase)) throw Error('Missing phase: '+stage.phase)
    if (!seats.some(s=>s.id===stage.seat)) throw Error('Unknown role: '+stage.seat)
    for (const path of stage.standards) {
      if (!d.files[path]) throw Error('Missing reference: '+path)
    }
  }
  for (const model of models) delete model.cmd
  return d
}
