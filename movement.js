'use strict';

// Shared joint geometry for both the stills and the moving form guide.
// Ids are grouped so equipment props only draw where they belong.
const ON_FLOOR=['plank','side-plank','bw-bridge','single-bridge','prone-w','snow-angel','reverse-sweep','bird-dog','st-glute'];
const HORIZONTAL=['prone-w','snow-angel','reverse-sweep','bird-dog','st-glute','st-ham'];
const PUSHERS=['push-up','pike','wall-push','close-push'];
// Which way the face should point for each movement. The head used to be hinged
// off the shoulder direction, which left a push-up looking at the ceiling.
// right = looking along the movement, left = into the wall, down = face down,
// up = lying on your back.
const FACE_LEFT=['wall-push','close-push','st-chest','st-calf'];
const FACE_DOWN=['push-up','pike','plank','side-plank','prone-w','snow-angel','reverse-sweep','bird-dog','st-glute'];
const FACE_UP=['bw-bridge','single-bridge'];
const NOSE_ANGLE=Math.atan2(6,11);
function faceAngle(id){
  if(FACE_LEFT.includes(id))return Math.PI;
  if(FACE_DOWN.includes(id))return Math.PI/2;
  if(FACE_UP.includes(id))return -Math.PI/2;
  return 0;
}

function drawMovement(canvas,exercise,t,thumbnail=false){
  const id=exercise[0];
  const {pts,support}=poseAt(exercise,t);
  const [head,shoulder,elbow,hand,hip,knee,foot]=pts;
  const ctx=canvas.getContext('2d');
  const ink='#182d51',mid='#345075',blue='#245ce8',light='#628fff',skin='#dd956e';
  const shift=([x,y],dx,dy)=>[x+dx,y+dy];
  const lerp=([x,y],[u,v],p)=>[x+(u-x)*p,y+(v-y)*p];
  function circle(p,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(...p,r,0,2*Math.PI);ctx.fill()}
  function limb(a,b,r,s,color){
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const offset=(p,d)=>shift(p,d*Math.sin(angle),-d*Math.cos(angle));
    ctx.fillStyle=color;ctx.beginPath();
    ctx.moveTo(...offset(a,r));ctx.lineTo(...offset(b,s));
    ctx.lineTo(...offset(b,-s));ctx.lineTo(...offset(a,-r));ctx.fill();
    circle(a,r,color);circle(b,s,color);
  }
  const bar=(a,b,r,color)=>limb(a,b,r,r,color);
  function shoe(p,sign,flat=false){
    const toe=shift(p,17*sign,flat?10:3);
    limb(p,toe,6,4,ink);
    bar(shift(p,0,6),shift(toe,0,4),1.4,blue);
  }
  function leg(a,b,c,far=false){
    const color=far?mid:ink;
    limb(a,b,13,7.5,color);
    limb(b,c,7.5,4.5,color);
    limb(lerp(b,c,.25),c,8.3,4.5,color);
    bar(lerp(a,b,.16),lerp(a,b,.65),2,far?'#45628b':'#415679');
  }
  ctx.save();
  ctx.clearRect(0,0,canvas.width,canvas.height);
  // Fit the figure to the canvas. Scaling by canvas/540 alone left most figures
  // using a third of the frame, so each movement is measured over its whole range
  // and then fitted with a little breathing room at the edges.
  const boxPoints=[];
  for(const phase of [0,.25,.5,.75,1]){
    const s=poseAt(exercise,phase);
    boxPoints.push(...s.pts,...s.support.flat());
  }
  // Props live in the same space, so they have to be inside the fit or the chair
  // and the wall get cropped off the edge.
  if(id==='chair-squat')boxPoints.push([300,214],[376,246]);
  if(['wall-push','close-push','st-chest','st-calf'].includes(id))boxPoints.push([72,120],[81,260]);
  const xs=boxPoints.map(p=>p[0]),ys=boxPoints.map(p=>p[1]);
  const bx0=Math.min(...xs),bx1=Math.max(...xs),by0=Math.min(...ys),by1=Math.max(...ys);
  const pad=14;
  const fitX=canvas.width/(bx1-bx0+pad*2),fitY=canvas.height/(by1-by0+pad*2);
  const scale=Math.min(fitX,fitY);
  ctx.translate(canvas.width/2,canvas.height/2);
  ctx.scale(scale,scale);
  ctx.translate(-(bx0+bx1)/2,-(by0+by1)/2);
  // Floor line, drawn across the whole visible width at the figure's floor.
  bar([bx0-pad*2,255],[bx1+pad*2,255],1.4/scale,'#cbd6e9');
  if(id==='chair-squat'){
    ctx.fillStyle='#8ca2c7';ctx.fillRect(300,214,76,10);
    ctx.fillRect(306,224,8,32);ctx.fillRect(362,224,8,32);
  }
  if(id==='wall-push'||id==='close-push'){
    ctx.fillStyle='#c9d6e8';ctx.fillRect(72,120,9,140);
  }
  if(id==='st-chest'){
    ctx.fillStyle='#c9d6e8';ctx.fillRect(72,120,9,140);
  }
  if(id==='st-calf'){
    ctx.fillStyle='#c9d6e8';ctx.fillRect(72,120,9,140);
  }
  const farFloor=id==='plank'||id==='side-plank';
  if(id==='rev-lunge'||id==='bird-dog'){
    leg(...support[0].slice(0,3),true);
    shoe(support[0][2],1);
  }else{
    const dx=ON_FLOOR.includes(id)?-8:7;
    leg(hip,shift(knee,dx,0),shift(foot,dx,0),true);
    shoe(shift(foot,dx,0),HORIZONTAL.includes(id)?-1:1,farFloor);
  }
  leg(hip,knee,foot);
  shoe(foot,HORIZONTAL.includes(id)?-1:1,farFloor);
  bar(head,shoulder,7,skin);
  limb(lerp(shoulder,hip,.85),hip,13,14,ink);
  limb(shoulder,lerp(shoulder,hip,.70),16,12,blue);
  limb(lerp(shoulder,hip,.63),lerp(shoulder,hip,.78),12,14,blue);
  bar(lerp(shoulder,hip,.40),lerp(shoulder,hip,.74),2,light);
  ctx.save();
  ctx.translate(...head);
  // Turn the head so the drawn nose lands on the given face direction.
  ctx.rotate(faceAngle(id)-NOSE_ANGLE);
  circle([0,0],13,skin);
  limb([9,-1],[11,6],5,3,skin);
  limb([-5,-7],[6,-10],10,6,ink);
  limb([-9,-7],[-10,5],7,5,ink);
  circle([-3,1],3,'#f2b08c');
  ctx.restore();
  limb(shoulder,elbow,7.5,5,skin);
  limb(shoulder,lerp(shoulder,elbow,.32),9,8,light);
  limb(elbow,hand,5.5,3.7,skin);
  circle(hand,5,skin);
  ctx.restore();
}
