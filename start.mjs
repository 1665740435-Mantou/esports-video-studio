import { createStudio } from './studio/host.mjs'
const studio = await createStudio()
console.log('Open this temporary URL in a local browser. Keep the link private.')
console.log(studio.url)
process.once('SIGINT', async () => {await studio.close()})
