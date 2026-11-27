import * as base from './envelope-art-continuous.js?base=certificate-flight1';

const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=(v,a,b)=>{const x=clamp((v-a)/(b-a));return x*x*x*(x*(x*6-15)+10);};
const mix=(a,b,t)=>a+(b-a)*t;
const rectMix=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),w:mix(a.w,b.w,t),h:mix(a.h,b.h,t)});
const CLEAR_OF_POCKET = .65;
// Begin lifting once the flap has passed vertical. Keep the card moving as it
// clears the pocket and the presentation takes over.
export function envelopePose(progress) {
  return {
    angle: smooth(progress,.025,.42)*Math.PI*.96,
    lift: smooth(progress,.31,.78),
  };
}

export const isEnvelope=base.isEnvelope;
export const envelopeArt=base.envelopeArt;
export const buildEnvelopeLayers=base.buildEnvelopeLayers;
export const prepareEnvelope=base.prepareEnvelope;
export const envelopeLayout=base.envelopeLayout;
const packagingLayers=new WeakMap();

function fit(width,height,aspect,wr=.9,hr=.88){
  const w=Math.min(width*wr,height*hr*aspect),h=w/aspect;
  return{x:(width-w)/2,y:(height-h)/2,w,h};
}
function imageRect(image,card){
  if(!image)return null;
  const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;
  if(!iw||!ih)return null;
  const margin=card.w*.018,scale=Math.min((card.w-margin*2)/iw,(card.h-margin*2)/ih);
  const w=iw*scale,h=ih*scale;
  return{x:card.x+(card.w-w)/2,y:card.y+(card.h-h)/2,w,h};
}
export function envelopePresentation(width,height,art,gift,progress,target){
  const raw=clamp(progress),layout=base.envelopeLayout(width,height,art,false),pose=envelopePose(raw);
  const start={x:layout.x+layout.w*.09,y:layout.y+layout.h*(.12-pose.lift),w:layout.w*.82,h:layout.h*.69};
  const focus=smooth(raw,CLEAR_OF_POCKET,1);
  const card=rectMix(start,fit(width,height,start.w/start.h,.78,.56),focus);
  const inner=imageRect(gift?.certificateImage,start);
  const image=inner?rectMix(inner,target||fit(width,height,inner.w/inner.h),focus):null;
  return{card,image,packagingOpacity:1-smooth(raw,.72,.98),focus};
}
function drawInsert(ctx,gift,card,image){
  if(image){ctx.drawImage(gift.certificateImage,image.x,image.y,image.w,image.h);return;}
  if(gift.file)return;
  // The sample gift has its own stationery. An uploaded certificate supplies
  // the only surface when one is attached.
  ctx.save();
  ctx.shadowColor='rgba(0,0,0,.24)';ctx.shadowBlur=card.w*.03;ctx.shadowOffsetY=card.h*.025;
  ctx.fillStyle='#fffdfa';ctx.fillRect(card.x,card.y,card.w,card.h);ctx.shadowColor='transparent';
  ctx.fillStyle='#25423c';ctx.textAlign='center';ctx.font=`500 ${card.w*.065}px Georgia`;
  ctx.fillText(gift.title||(gift.lang==='en'?'A gift for you':'Подарок для вас'),card.x+card.w/2,card.y+card.h*.46,card.w*.87);
  if(gift.amount){ctx.font=`${card.w*.045}px Arial`;ctx.fillText(String(gift.amount),card.x+card.w/2,card.y+card.h*.67,card.w*.85);}
  ctx.restore();
}
export function drawEnvelope(ctx,width,height,art,gift,progress=0,options={}){
  const raw=clamp(progress);
  const target=options.certificateFlight?.target();
  const state=envelopePresentation(width,height,art,gift,raw,target);
  const pose=envelopePose(raw);
  const focusing=!options.thumbnail&&state.focus>0;
  const onOverlay=focusing&&state.image&&options.certificateFlight;
  const hidden=options.thumbnail||options.certificateHidden;
  const background=options.background||(options.theme==='dark'?'#0b191b':'#e8f3ef');
  if(focusing){
    ctx.clearRect(0,0,width,height);
    if(!options.transparent){ctx.fillStyle=background;ctx.fillRect(0,0,width,height);}
    if(state.packagingOpacity>0){
      // The hinge is stationary by now. Composite its overlapping strips once.
      let layer=packagingLayers.get(ctx.canvas);
      if(!layer){layer=document.createElement('canvas');packagingLayers.set(ctx.canvas,layer);}
      const ratio=ctx.getTransform().a||1,pw=Math.round(width*ratio),ph=Math.round(height*ratio);
      if(layer.width!==pw||layer.height!==ph||layer.art!==art){
        layer.width=pw;layer.height=ph;layer.art=art;
        const pc=layer.getContext('2d');pc.setTransform(ratio,0,0,ratio,0,0);
        base.drawEnvelope(pc,width,height,art,gift,raw,{pose,transparent:true,drawInsert:null});
      }
      ctx.save();ctx.globalAlpha*=state.packagingOpacity;ctx.drawImage(layer,0,0,width,height);ctx.restore();
    }
    if(!hidden&&!onOverlay)drawInsert(ctx,gift,state.card,state.image);
  }else{
    base.drawEnvelope(ctx,width,height,art,gift,raw,{...options,background,pose,drawInsert:hidden?null:(layer, item,x,y,w,h)=>{
      const card={x,y,w,h};
      drawInsert(layer,item,card,imageRect(item.certificateImage,card));
    }});
  }
  options.certificateFlight?.update(onOverlay&&!hidden?state.image:null,raw);
}

export class EnvelopeScene extends base.EnvelopeScene{
  continuousCertificate = true;
  render(progress=this.progress,elapsed=this.elapsed){
    if(this.disposed)return;
    this.progress=clamp(progress);this.elapsed=elapsed;
    this.ctx.setTransform(this.pixelRatio,0,0,this.pixelRatio,0,0);
    drawEnvelope(this.ctx,this.width,this.height,this.art,this.gift,this.progress,this);
    this.canvas.dataset.phase=this.progress===0?'idle':this.progress<1?'opening':'opened';
  }
  certificateSnapshot(){
    if(!this.gift.certificateImage)return null;
    const rect=envelopePresentation(this.width,this.height,this.art,this.gift,this.progress).image;
    if(!rect)return null;
    return{image:this.gift.certificateImage,quad:[{x:rect.x,y:rect.y},{x:rect.x+rect.w,y:rect.y},{x:rect.x+rect.w,y:rect.y+rect.h},{x:rect.x,y:rect.y+rect.h}]};
  }
  setCertificateVisible(visible){this.certificateHidden=!visible;}
  reset(){this.certificateHidden=false;this.presentationSnapshot=null;super.reset();}
  dispose(){
    const layer=packagingLayers.get(this.canvas);
    if(layer){layer.width=1;layer.height=1;packagingLayers.delete(this.canvas);}
    this.presentationSnapshot=null;
    super.dispose();
    this.canvas.width=1;this.canvas.height=1;
  }
  play({onComplete,onProgress,reducedMotion=false}={}){
    if(this.playing||this.disposed)return false;
    this.onComplete=onComplete;this.onProgress=onProgress;
    this.duration=reducedMotion?.8:5.6;
    this.playElapsed=0;this.playing=true;this.start();return true;
  }
}
