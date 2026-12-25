const curveIn=[.22,1,.36,1],curveOut=[.4,0,1,1],curveMove=[.42,0,.32,1];
const curves={clean:[.22,1,.36,1],soft:[.28,.64,.27,1],fast:[.16,1,.3,1]};
const easeTable=new Map();
function ease(x,c){
  if(x<=0)return 0;if(x>=1)return 1;
  let lut=easeTable.get(c);
  if(!lut){
    const [a,b,k,l]=c;lut=new Float64Array(1001);
    const pos=(t,a,b)=>3*t*(1-t)*(1-t)*a+3*t*t*(1-t)*b+t*t*t;
    for(let i=0;i<=1000;i++){
      let lo=0,hi=1;
      for(let j=0;j<16;j++){const t=(lo+hi)/2;if(pos(t,a,k)<i/1000)lo=t;else hi=t}
      lut[i]=pos((lo+hi)/2,b,l);
    }
    easeTable.set(c,lut);
  }
  const v=x*1000,i=Math.floor(v);return lut[i]+(lut[i+1]-lut[i])*(v-i);
}
const pushProgress=(c,d,local)=>{
  const span=Math.min(1,Math.max(0,local/Math.max(1,d-1)));
  if(c.tail==='cut')return ease(span,curveMove);
  return span<.60?ease(span/.60,curveMove):span<.70?1:1-ease((span-.70)/.30,curveMove);
};

export {curveIn,curveOut,curveMove,curves,ease,pushProgress};
