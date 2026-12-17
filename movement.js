'use strict';

// Shared joint geometry for both the stills and the moving form guide.
// Ids are grouped so equipment props only draw where they belong.
const ON_FLOOR=['plank','side-plank','bw-bridge','single-bridge','prone-w','snow-angel','reverse-sweep','bird-dog','st-glute'];
const HORIZONTAL=['prone-w','snow-angel','reverse-sweep','bird-dog','st-glute','st-ham'];
const PUSHERS=['push-up','pike','wall-push','close-push'];

// Props are declared in the same design space as the poses so the bounds fit
// can include them. Without this a chair or wall would drift off a zoomed view.
function propsFor(id){
  if(id==='chair-squat')return [[300,214],[376,256]];
  if(['wall-push','close-push','st-chest','st-calf'].includes(id))return [[72,120],[81,260]];
  return [];
}

// Standing movements are tall and narrow (0.08) while floor holds are wide and
// flat (7.2). Fitting both into one landscape frame shrinks a standing figure to
// a thread, so the frame is measured from the movement itself. Bounds are taken
// across the whole animation, otherwise the view would zoom in and out mid-rep.
function poseFrame(exercise){
  const props=propsFor(exercise[0]);
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(let i=0;i<=4;i++){
    const {pts,support}=poseAt(exercise,i/4);
    for(const p of pts.concat(support.flat(),props)){
      if(p[0]<minX)minX=p[0];if(p[0]>maxX)maxX=p[0];
      if(p[1]<minY)minY=p[1];if(p[1]>maxY)maxY=p[1];
    }
  }
  const pad=20;
  return {minX:minX-pad,maxX:maxX+pad,minY:minY-pad,maxY:maxY+pad};
}

function drawMovement(canvas,exercise,t,thumbnail=false){
  const id=exercise[0];
  const {pts,support}=poseAt(exercise,t);
  const [head,shoulder,elbow,hand,hip,knee,foot]=pts;
  const ctx=canvas.getContext('2d');
  const W=canvas.width,H=canvas.height;
  const ink='#16233d',mid='#425a7d',blue='#2456df',light='#7ea2f0',skin='#e0a17a',farInk='#93a8c5';

  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,W,H);

  // Fit every pose to the frame with one uniform scale, so nothing is squashed
  // and a standing figure fills the height instead of shrinking to a thread.
  const f=poseFrame(exercise);
  const minX=f.minX,maxX=f.maxX,minY=f.minY,maxY=f.maxY;
  const bw=maxX-minX,bh=maxY-minY;
  const scale=Math.min(W/bw,H/bh);
  const tx=(W-bw*scale)/2-minX*scale;
  const ty=(H-bh*scale)/2-minY*scale;

  const capsule=(a,b,r,color)=>{
    ctx.strokeStyle=color;ctx.lineWidth=r*2;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  };
  const dot=(p,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(p[0],p[1],r,0,6.2832);ctx.fill();};
  const lerp=([x,y],[u,v],p)=>[x+(u-x)*p,y+(v-y)*p];
  const shift=([x,y],dx,dy)=>[x+dx,y+dy];

  // Floor sits at the lowest point of the figure, drawn full width in screen space.
  const floorScreen=Math.max(...pts.map(p=>p[1]))*scale+ty;
  ctx.strokeStyle='#d5dfee';ctx.lineWidth=Math.max(1.5,2*scale*0.5);
  ctx.beginPath();ctx.moveTo(0,floorScreen);ctx.lineTo(W,floorScreen);ctx.stroke();

  ctx.setTransform(scale,0,0,scale,tx,ty);

  if(id==='chair-squat'){
    ctx.fillStyle='#96aecb';
    ctx.fillRect(300,214,76,10);
    ctx.fillRect(306,224,8,32);ctx.fillRect(362,224,8,32);
  }
  if(propsFor(id).length&&id!=='chair-squat'){
    ctx.fillStyle='#ccd9e9';ctx.fillRect(72,120,9,140);
  }

  const shoe=(p,sign)=>{
    const toe=shift(p,17*sign,2);
    capsule(p,toe,6,ink);
    capsule(shift(p,-1,5),shift(toe,-1,3),1.6,blue);
  };
  const leg=(a,b,c,color)=>{
    capsule(a,b,9,color);
    capsule(b,c,6,color);
    dot(b,6.5,color);
  };
  const dx=ON_FLOOR.includes(id)?-9:8;
  // Far side first so the near limb reads on top.
  if(id==='rev-lunge'||id==='bird-dog'){
    leg(...support[0].slice(0,3),farInk);
    shoe(support[0][2],1);
  }else{
    leg(hip,shift(knee,dx,0),shift(foot,dx,0),farInk);
    shoe(shift(foot,dx,0),HORIZONTAL.includes(id)?-1:1);
  }
  leg(hip,knee,foot,ink);
  shoe(foot,HORIZONTAL.includes(id)?-1:1);

  // Torso: shoulders wider than hips, tapering at the waist, so the body reads
  // as a person rather than a slab.
  const waist=lerp(shoulder,hip,.62);
  ctx.fillStyle=blue;ctx.beginPath();
  ctx.moveTo(shoulder[0]-16,shoulder[1]);
  ctx.quadraticCurveTo(waist[0]-13,waist[1],hip[0]-12,hip[1]);
  ctx.lineTo(hip[0]+12,hip[1]);
  ctx.quadraticCurveTo(waist[0]+13,waist[1],shoulder[0]+16,shoulder[1]);
  ctx.closePath();ctx.fill();
  capsule(hip,lerp(shoulder,hip,.42),11,ink);

  capsule(shoulder,elbow,7,skin);
  capsule(elbow,hand,5.5,skin);
  capsule(shoulder,lerp(shoulder,elbow,.34),9,light);
  dot(hand,5.5,skin);

  // Neck before the head, so the head always sits on top of it.
  capsule(shift(head,0,8),shoulder,5.5,skin);

  ctx.save();
  ctx.translate(head[0],head[1]);
  ctx.rotate(Math.atan2(shoulder[1]-head[1],shoulder[0]-head[0])-Math.PI/2);
  ctx.fillStyle=skin;ctx.beginPath();
  ctx.ellipse(0,0,11.5,13,0,0,6.2832);ctx.fill();
  // Hair cap, nudged back from the face so the head is not a disc.
  ctx.fillStyle=ink;ctx.beginPath();
  ctx.ellipse(0,-3,11.5,10.5,0,Math.PI,6.2832);ctx.fill();
  ctx.restore();

  ctx.setTransform(1,0,0,1,0,0);
}
