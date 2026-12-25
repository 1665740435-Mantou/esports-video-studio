// The zoom lens is a viewport. In/out, playhead and saved ranges always remain absolute.
function rulerView(){
  const t=timeline();
  return player.lens||{from:0,to:t.duration,width:t.duration};
}
function shiftLens(start,redraw=true){
  const t=timeline(),v=player.lens;if(!v)return;
  const max=frame(t.duration)-frame(v.width),n=clamp(frame(start),0,max);
  v.from=n/fps();v.to=(n+frame(v.width))/fps();
  paintTracks();paintSelection();if(redraw)drawTime();
}
function zoomRange(){
  const t=timeline();pauseMotion();
  if(player.lens){player.lens=null;paintTracks();paintSelection();drawTime();return}
  const full=frame(t.duration),span=frame(t.end)-frame(t.start),onSelection=span<full*.7;
  const width=Math.min(full,onSelection?Math.max(24,Math.round(span*1.4)):Math.max(15,Math.min(12*fps(),Math.round(full/3))));
  if(width>=full)return toast('Shows the whole short film. ');
  player.lens={width:width/fps()};
  shiftLens((onSelection?(t.start+t.end)/2:t.position)-width/fps()/2);
}
function rulerLabels(){
  const el=$('#timeSurface'),t=timeline();if(!el)return;
  const v=rulerView(),detail=v.width<7||!!player.lens,wide=t.duration>=3600;
  const n=clamp(Math.floor(el.clientWidth/(wide?104:detail?83:94)),2,Math.max(2,Math.min(9,Math.floor(v.width))));
  $('.rulerText').innerHTML=Array.from({length:n+1},(_,i)=>'<span>'+(detail?tc(v.from+v.width*i/n):clock(v.from+v.width*i/n))+'</span>').join('');
}
function paintTracks(){
  const t=timeline(),el=$('#timeSurface');if(!el)return;
  if(player.lens&&player.lens.to>t.duration)player.lens=null;
  const v=rulerView(),x=val=>clamp((val-v.from)*100/v.width,0,100);
  const button=$('[data-act=zoomRange]');button.textContent=player.lens?'Restore View':'Zoom in';
  $('.zoomRail').hidden=!player.lens;
  if(player.lens){
    const bar=$('#rulerPan');bar.max=String(frame(t.duration)-frame(v.width));bar.value=String(frame(v.from));
    bar.style.setProperty('--fill',v.from/(t.duration-v.width)*100+'%');
    $('#zoomPos').textContent=tc(v.from)+' – '+tc(v.to);
  }
  rulerLabels();drawWave();
  $('.cueBars').innerHTML=t.cues.filter(c=>c.end>v.from&&c.start<v.to).map(c=>`<button type="button" data-act="selectCue" data-id="${esc(c.id)}" title="${esc(tc(c.start)+' '+presets[c.type].name)}" class="cb ${c.type} ${c.id===t.selected?'selected':''}" style="left:${x(c.start)}%;width:${x(c.end)-x(c.start)}%">${esc(presets[c.type].name)}</button>`).join('');
  $('.notePins').innerHTML=t.notes.filter(n=>n.start>=v.from&&n.start<v.to).map(n=>`<button data-act="seeNote" data-id="${esc(n.id)}" style="left:${x(n.start)}%" class="np ${n.done?'resolved':''}" title="${esc(tc(n.start)+' '+n.text)}" aria-label="${esc(n.text)}"></button>`).join('');
}
function paintSelection(){
  const t=timeline(),selection=$('.selection');if(!selection)return;
  const v=rulerView();
  selection.hidden=t.end<=v.from||t.start>=v.to;
  selection.style.left=clamp((t.start-v.from)/v.width*100,0,100)+'%';
  selection.style.width=clamp((Math.min(t.end,v.to)-Math.max(t.start,v.from))/v.width*100,0,100)+'%';
  selection.querySelector('[data-drag=start]').hidden=t.start<v.from;
  selection.querySelector('[data-drag=end]').hidden=t.end>v.to;
  $('#rangeStart').value=tc(t.start);$('#rangeEnd').value=tc(t.end);
  $('#rangeCount').textContent=(t.end-t.start).toFixed(2)+' s · '+(frame(t.end)-frame(t.start))+' frames';
}
function drawPlayhead(el,t){
  if(player.lens&&!player.drag&&player.active&&(t.position<player.lens.from||t.position>=player.lens.to))shiftLens(t.position-player.lens.width*.12,false);
  const view=rulerView(),head=el.querySelector('.headLine');
  head.hidden=t.position<view.from||t.position>view.to;
  head.style.transform='translate3d('+(((t.position-view.from)/view.width)*player.rulerWidth)+'px,0,0)';
}


function drawWave(){
  const canvas=$('#wave');if(!canvas)return;
  const show=!!player.wave&&player.waveOn;
  canvas.hidden=!show;$('#timeSurface').classList.toggle('withWave',show);
  if(!show)return;
  const {rate,peaks}=player.wave,v=rulerView();
  const ratio=Math.min(2,window.devicePixelRatio||1),width=Math.max(2,Math.round(player.rulerWidth*ratio)),height=Math.round(30*ratio);
  const key=[v.from,v.width,width,height,document.documentElement.dataset.theme].join('|');
  if(canvas.dataset.state===key)return;canvas.dataset.state=key;
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const dx=Math.max(2,Math.round(2.4*ratio)),mid=height/2,n=Math.ceil(width/dx);
  ctx.fillStyle=getComputedStyle(canvas).color;
  for(let i=0;i<n;i++){
    const a=Math.floor((v.from+v.width*i/n)*rate),end=Math.min(peaks.length,Math.ceil((v.from+v.width*(i+1)/n)*rate));
    let max=0;for(let k=a;k<end;k++)max=Math.max(max,peaks[k]);
    const h=Math.max(1,Math.round(max/255*height));ctx.fillRect(i*dx,Math.floor(mid-h/2),dx-1,h);
  }
}
async function waveToggle(auto=false){
  const btn=$('[data-act=showWave]'),t=timeline(),epoch=player.epoch;if(!btn||btn.disabled||!t.mediaRel)return;
  if(!player.wave){
    btn.disabled=true;btn.textContent='Read Wave…';
    try{
      const result=await api('peaks',{p:fullPath(t.mediaRel)});
      if(!btn.isConnected||epoch!==player.epoch)return;
      const binary=atob(result.peaks),peaks=new Uint8Array(binary.length);
      for(let i=0;i<binary.length;i++)peaks[i]=binary.charCodeAt(i);
      player.wave={rate:result.rate,peaks};
    }catch(e){if(btn.isConnected){btn.textContent='Sound Wave';if(!auto)toast(e.message)}return}
    finally{btn.disabled=false}
  }
  player.waveOn=auto||!player.waveOn;
  btn.textContent=player.waveOn?'Hide Wave':'Sound Wave';btn.setAttribute('aria-pressed',String(player.waveOn));drawWave();
  if(!auto){t.waveOn=player.waveOn;save()}
}
function enableWave(auto){
  const b=$('[data-act=showWave]');if(!b)return;
  b.hidden=false;
  if(timeline().waveOn??auto)waveToggle(true);
}
