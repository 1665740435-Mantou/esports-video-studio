import {createRequire} from 'node:module'
import {existsSync} from 'node:fs'
import path from 'node:path'

const require = createRequire(import.meta.url)
export function localExe(name) {
  const file = process.platform === 'win32' ? name+'.exe' : name
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    if (!path.isAbsolute(dir) || dir.startsWith('\\\\')) continue
    const candidate = path.join(dir, file)
    if (existsSync(candidate)) return candidate
  }
  return null
}

export function localBrowser() {
  try { return require('playwright-core').chromium }
  catch { throw Error('Run npm ci to install playwright-core before exporting overlays.') }
}

export function browserOptions() {
  const args = ['--disable-background-networking','--disable-extensions','--disable-component-update',
    '--disable-sync','--no-first-run','--disable-features=OptimizationHints']
  const executablePath = process.env.STUDIO_BROWSER
  if (executablePath) return {headless:true, executablePath, args}
  const hasChrome = process.platform !== 'win32' ||
    existsSync(path.join(process.env.ProgramFiles || '', 'Google','Chrome','Application','chrome.exe'))
  return {headless:true, channel:hasChrome ? 'chrome' : 'msedge', args}
}
