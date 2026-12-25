import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {defaults} from './production.mjs';
const root = fileURLToPath(new URL('./', import.meta.url));
const read = name => readFileSync(root + name,'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
const shared=read('kinetics.mjs').replace(/^export \{.*$/m,'');
const js = shared+'\n'+['core','storage','workflow','start','motion','ruler','bridge','sample','boot'].map(f=>read(f+'.js')).join('\n');
const css = read('base.css')+'\n'+read('studio.css')+'\n'+read('motion.css');
const data = defaults(JSON.parse(read('defaults.json')));
const html = read('shell.html')
  .replace('<!-- STYLE -->',()=>'<style>\n'+css+'</style>')
  .replace('<!-- DATA -->',()=>'<script id="defaults" type="application/json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script>')
  .replace('<!-- APP -->',()=>'<script>\n{\n'+js+'\n}\n</script>');
new vm.Script('{\n'+js+'\n}',{filename:'studio.js'});
if(/<\/script/i.test(js) || !html.includes('id="defaults"') || html.includes('<!-- APP -->'))throw Error('Packing is abnormal');
writeFileSync(root+'app.html',html);
console.log('app.html',Buffer.byteLength(html),'bytes',createHash('sha256').update(html).digest('hex').slice(0,16));


// A minimal offline viewport. This cannot read the workbench, projects or the network.
// Both players share the same curve sampler, lettering, geometry and absolute frame grid.
const motion=read('motion.js');
const intro=motion.slice(0,motion.indexOf('const player='));
const frameJS='const S={proj:true},U=()=>({fps:window.frameRate});\n'+shared+'\n'+intro+'\n'+read('frames.js');
new vm.Script(frameJS,{filename:'frames.js'});
if(/<\/script/i.test(frameJS))throw Error('Renderer Template Unusual');
const frameCSS='*{box-sizing:border-box}html,body{margin:0;padding:0;overflow:hidden;background:transparent;font-family:"Microsoft YaHei UI",sans-serif}[hidden]{display:none!important}\n'+read('motion.css').split('#vFrame.aim')[0]+'\n#stage{width:100vw;height:100vh;background:transparent}';
writeFileSync(root+'frames.html','<!doctype html><html lang="en-US"><meta charset="utf-8"><style>'+frameCSS+'</style><body><div id="stage"><div class="mediaWindow"><div class="sourceFrame"></div></div><div class="fxLayers"></div><div id="capLine" hidden></div></div><script>'+frameJS+'</script></body></html>');

