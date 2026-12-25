let viewport,layerData,depth,birds,withScene,subLines,subIndex=0;
window.setupFrame=({rate,aspect,cues,lines,scene,matte})=>{
  window.frameRate=rate;withScene=scene;subLines=lines;
  viewport=document.querySelector('#stage');viewport.className='viewport '+aspect;
  if(scene){
    viewport.querySelector('.sourceFrame').innerHTML=landscape();
    depth=Array.from(viewport.querySelectorAll('[data-depth]'));birds=viewport.querySelector('[data-birds]');
  }
  applyMatte(viewport,matte);layerData=makeLayers(viewport,cues);
};
window.showFrame=f=>{
  const time=f/fps();drawLayers(layerData,time,viewport);
  if(withScene)paintScenery(depth,birds,time%12);
  if(subLines.length){
    const label=document.querySelector('#capLine');
    while(subIndex<subLines.length-1&&frame(subLines[subIndex+1].start)<=f)subIndex++;
    const l=subLines[subIndex];label.textContent=l.text;label.hidden=!(frame(l.start)<=f&&f<frame(l.end));
  }
};
