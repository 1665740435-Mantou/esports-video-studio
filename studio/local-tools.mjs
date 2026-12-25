import {createRequire} from 'node:module';
import {existsSync,readdirSync} from 'node:fs';
import path from 'node:path';
const require=createRequire(import.meta.url);
const local=process.env.LOCALAPPDATA||'';
const home=process.env.USERPROFILE||'';
const dirs=p=>{try{return readdirSync(p,{withFileTypes:true}).filter(x=>x.isDirectory()&&!x.isSymbolicLink()).map(x=>path.join(p,x.name)).sort().reverse()}catch{return []}};
export function localExe(name){
  const found=dirs(path.join(local,'Programs','FFmpeg')).map(d=>path.join(d,'bin'));
  const folder=found.concat((process.env.PATH||'').split(path.delimiter)).filter(d=>path.isAbsolute(d)&&!d.startsWith('\\\\')&&!d.includes('workspace')).find(d=>existsSync(path.join(d,name+'.exe')));
  return folder?path.join(folder,name+'.exe'):null;
}
export function localBrowser(){
  const candidates=dirs(path.join(local,'Programs','Python')).map(d=>path.join(d,'Lib','site-packages','playwright','driver','package'));
  candidates.push('playwright','playwright-core');
  for(const p of candidates){
    try{const mod=require(p);if(mod.chromium)return mod.chromium}catch{}
  }
  throw Error('No homepage found Playwright Rendering component. You can first export the action sheet, while other functions are still available. ');
}
export function browserOptions(){
  const args=['--disable-background-networking','--disable-extensions','--disable-component-update','--disable-sync','--no-first-run','--disable-features=OptimizationHints'];
  const cached=dirs(path.join(local,'ms-playwright')).filter(d=>d.includes('chromium_headless_shell-')).map(d=>path.join(d,'chrome-headless-shell-win64','chrome-headless-shell.exe')).find(existsSync);
  if(cached)return {headless:true,executablePath:cached,args};
  const chrome=path.join(process.env.ProgramFiles||'','Google','Chrome','Application','chrome.exe');
  return {headless:true,channel:existsSync(chrome)?'chrome':'msedge',args};
}
